// eLink yordamchi (AI'siz, bepul): savolga mos qo'llanmalar va katalog resurslarini topadi (asl assistant.js).
// GET /api/yordam?q=...  →  { answers, guides, resources, categories }
// Matn bir xil ko'rinishga keltiriladi (kirill → lotin, o'/o‘ → o), so'z oxiridagi qo'shimchalar
// ("pasportni", "soliqqa") ham topiladi.
import 'server-only';
import fs from 'fs';
import path from 'path';
import { catIntro, catName, type Lang } from '@/lib/i18n/core';
import { descFor } from './catalog';
import { getSeo, type SeoCat } from './seo-data';
import { cardTime, extractStructured, getGuideIndex, getGuideSet, type Guide } from './guides';
import { smallTalk, type TalkAnswer } from './assistant-talk';

// Matnni bir xil ko'rinishga keltirish (asl assistant.js norm()). guides.ts dagi searchNorm'dan farqi: ь/ъ
// to'g'ri olib tashlanadi ("объявление" → "obyavlenie"). searchNorm o'zgartirilmaydi — undan sarlavha
// manzillari (#anchor) yasaladi va ular eski sayt bilan bir xil qolishi kerak.
const CYR: Record<string, string> = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l',
  'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh',
  'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => (c in CYR ? CYR[c] : c))
  .replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Savoldagi ma'nosiz so'zlar (o'zbek, rus, ingliz)
const STOP = new Set(('qanday qilib qilish qilaman qilsam qilsa kerak kerakmi uchun nima nimani nega qayerda qayerdan qachon bilan va yoki ham men menga '
  + 'meni mening bu shu u biz siz sizga bormi bor yoq qanaqa qaysi qaysi qanday qilinadi olsam olaman bolsa bolada iltimos salom yordam bering ber '
  + 'olaman olsam olmoqchiman ochaman ochsam ochish ochmoqchiman tolayman tolasam tolamoqchiman qidiryapman qidiraman qidirish topaman '
  + 'topsam topish bilmoqchiman bilsam istayman xohlayman '
  + 'kak gde chto dlya ili eto mne nado mozhno pomogite poluchit oformit sdelat nayti kupit oplatit hochu khochu kuda '
  + 'uchit izuchit izuchat vyuchit nauchitsya skachat '
  + 'how what where to the a an for in of is get').split(' '));

// So'z boshi (qo'shimchalarsiz): "pasportni" → "pasport", "soliqqa" → "soliq"
const SUFFIX = /(larning|larini|lardan|larga|larda|ning|lari|imiz|ingiz|dagi|niki|lar|dan|ga|ka|qa|da|ni|ini|im|ing|si|i)$/;
// Ruscha qo'shimchalar (kirilldan lotinga o'girilgan ko'rinishda): "английского" → "angliysk", "налоги" → "nalog"
const RU_SUFFIX = /(iyami|yami|ami|ogo|ego|omu|emu|iyu|uyu|yuyu|aya|yaya|iye|oye|iy|yy|oy|ey|ov|ev|am|yam|om|em|ax|yax|ix|ie|oe|ye|a|ya|o|e|i|u|yu)$/;
const stem = (w: string) => {
  if (w.length <= 5) return w;
  const uz = w.replace(SUFFIX, '');
  if (uz !== w) return uz;
  const ru = w.replace(RU_SUFFIX, '');
  return ru.length >= 4 ? ru : w;
};

export function tokens(s: string) {
  return norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w)).map(stem).filter(w => w.length > 1);
}

type Doc = { words: string[]; weight: number }[];
// Hujjat maydonlari: [matn, og'irlik]
const makeDoc = (fields: [unknown, number][]): Doc => fields.map(([text, weight]) => ({ words: norm(text).split(' ').filter(Boolean), weight }));

function scoreDoc(doc: Doc, qTokens: string[]) {
  let score = 0, matched = 0;
  for (const t of qTokens) {
    let best = 0;
    for (const f of doc) {
      for (const w of f.words) {
        const s = w === t ? 1 : (t.length >= 3 && w.startsWith(t)) ? 0.8 : (w.length >= 4 && t.startsWith(w)) ? 0.6 : 0;
        if (s * f.weight > best) best = s * f.weight;
      }
    }
    if (best > 0) matched++;
    score += best;
  }
  // Ko'p so'zli savolda hamma so'z topilgan hujjat oldinda
  return matched ? score * (0.5 + 0.5 * matched / qTokens.length) : 0;
}

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

// Tezkor javoblar fayli: qanday/_savollar.md
//   ### Savol matni?
//   kalit: qo'shimcha so'zlar, ruscha variantlar          ← ixtiyoriy
//   havola: /how-to/slug/                                 ← ixtiyoriy
//   Javob matni (1–3 gap).
function loadQuickFaq() {
  let src = '';
  try { src = fs.readFileSync(path.join(process.cwd(), 'qanday', '_savollar.md'), 'utf8'); } catch { return []; }
  return src.split(/^###\s+/m).slice(1).map(block => {
    const lines = block.split(/\r?\n/);
    const q = lines.shift().trim();
    let keys = '', link = '';
    const body: string[] = [];
    for (const l of lines) {
      const m = l.match(/^(kalit|havola):\s*(.*)$/i);
      if (m) { if (/kalit/i.test(m[1])) keys = m[2]; else link = m[2].trim(); }
      else if (l.trim() && !l.startsWith('#')) body.push(l.trim());
    }
    return { q, a: body.join(' '), keys, link };
  }).filter(x => x.q && x.a);
}

const plain = (s: string) => String(s || '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim();

type Index = {
  guides: { slug: string; title: string; short: string; duration: string; draft: boolean; doc: Doc }[];
  resources: { n: string; u: string; d: string; cat: string; host: string; doc: Doc }[];
  categories: { slug: string; name: string; icon: string; count: number; doc: Doc }[];
  answers: { q: string; a: string; link: string; title: string; doc: Doc }[];
};

// lang: 'uz' | 'ru' | 'en' — qo'llanmalar va katalog o'sha tilda; umumiy savollar fayli (_savollar.md) faqat o'zbekcha
function buildIndex({ cats, tasks, lang = 'uz', prefix = '' }: { cats: SeoCat[]; tasks: Guide[]; lang?: Lang; prefix?: string }): Index {
  // Tezkor javoblar: umumiy savollar fayli + har bir qo'llanmadagi "Tez-tez beriladigan savollar"
  const answers = (lang === 'uz' ? loadQuickFaq() : []).map(f => ({ q: f.q, a: plain(f.a), link: f.link, title: '',
    doc: makeDoc([[f.q, 6], [f.keys, 5], [f.a, 1]]) }));
  for (const t of tasks) {
    if (t.meta.draft) continue;
    for (const f of extractStructured(t.body).faq) {
      answers.push({ q: f.q, a: plain(f.a), link: `${prefix}/how-to/${t.slug}/`, title: t.meta.title,
        doc: makeDoc([[f.q, 6], [t.meta.title, 2], [(t.meta.keywords || []).join(' '), 2], [f.a, 1]]) });
    }
  }
  const guides = tasks.map(t => ({
    slug: t.slug, title: t.meta.title, short: t.meta.short || '', duration: cardTime(t.meta), draft: !!t.meta.draft,
    doc: makeDoc([[t.meta.title, 6], [(t.meta.keywords || []).join(' '), 5], [t.meta.cluster, 2], [(t.hosts || []).join(' '), 3],
      [t.meta.short, 1.5], [t.meta.description, 1]]),
  }));
  const resources: Index['resources'] = [];
  for (const c of cats) for (const i of c.items) {
    resources.push({ n: i.n, u: i.u, d: i.d || '', cat: c.name, host: hostOf(i.u),
      // Ruscha/inglizcha nomlar ko'pincha brend — asosiy ma'no tavsifda, shuning uchun uning og'irligi kattaroq
      doc: makeDoc([[i.n, 5], [hostOf(i.u).replace(/\./g, ' '), 3], [c.name, 3], [i.d, lang === 'uz' ? 1.5 : 3.2], [(i.t || []).join(' '), 0.5]]) });
  }
  const categories = cats.map(c => ({ slug: c.slug, name: c.name, icon: c.icon, count: c.items.length,
    doc: makeDoc([[c.name, 5], [c.intro, 1]]) }));
  return { guides, resources, categories, answers };
}

export type YordamResult = {
  answers: ({ q: string; a: string; link: string; title: string } | TalkAnswer)[];
  guides: { slug: string; title: string; short: string; duration: string }[];
  resources: { n: string; u: string; d: string; cat: string; host: string }[];
  categories: { slug: string; name: string; icon: string; count: number }[];
};

function search(index: Index, q: string, { drafts = false, lang = 'uz' as Lang } = {}): YordamResult {
  // Oddiy suhbat (salom, nima qila olasan, rahmat...) — tayyor javob, qidiruvsiz
  const talk = smallTalk(norm(q), lang);
  if (talk) return { guides: [], resources: [], categories: [], answers: [talk] };
  const qt = tokens(q).slice(0, 12);
  if (!qt.length) return { guides: [], resources: [], categories: [], answers: [] };
  const top = <T extends { doc: Doc }>(list: T[], n: number, min: number) => list.map(x => ({ x, s: scoreDoc(x.doc, qt) })).filter(r => r.s >= min)
    .sort((a, b) => b.s - a.s).slice(0, n);
  const g = top(index.guides.filter(x => drafts || !x.draft), 3, 2.5);
  const r = top(index.resources, 6, 2.5);
  const c = top(index.categories, 2, 2.5);
  // Tezkor javob: savol so'zlarining kamida yarmi mos kelishi kerak (tasodifiy javob chiqmasin)
  const minA = Math.max(4, qt.length * 2.2);
  const a = top(index.answers || [], 2, minA);
  return {
    answers: a.map(({ x }) => ({ q: x.q, a: x.a.length > 420 ? x.a.slice(0, 417) + '…' : x.a, link: x.link, title: x.title })),
    guides: g.map(({ x }) => ({ slug: x.slug, title: x.title, short: x.short, duration: x.duration })),
    resources: r.map(({ x }) => ({ n: x.n, u: x.u, d: x.d, cat: x.cat, host: x.host })),
    categories: c.map(({ x }) => ({ slug: x.slug, name: x.name, icon: x.icon, count: x.count })),
  };
}

// Indekslar katalog versiyasi bo'yicha; ruscha/inglizchasi birinchi savolda quriladi (ko'p tashrif o'zbekcha)
let MEMO: { v: string; idx: Partial<Record<Lang, Index>> } | null = null;

async function indexFor(lang: Lang): Promise<Index> {
  const seo = await getSeo();
  if (!MEMO || MEMO.v !== seo.st.version) MEMO = { v: seo.st.version, idx: {} };
  const hit = MEMO.idx[lang];
  if (hit) return hit;
  let idx: Index;
  if (lang === 'uz') {
    const set = await getGuideSet('uz');
    idx = buildIndex({ cats: seo.cats, tasks: set.published.concat(set.drafts) });
  } else {
    const cats = seo.cats.map(c => ({ ...c, name: catName(c.id, c.name, lang), intro: catIntro(c.id, c.intro, lang),
      items: c.items.map(i => ({ ...i, d: descFor(seo.st, i.d, lang) })) }));
    const set = await getGuideIndex(lang);
    idx = buildIndex({ cats, tasks: set.published.concat(set.drafts), lang, prefix: '/' + lang });
  }
  MEMO.idx[lang] = idx;
  return idx;
}

/** Savol bo'yicha qidiruv. lang: null — o'zbekcha */
export async function yordamSearch(q: string, lang: Lang | null, drafts: boolean): Promise<YordamResult> {
  let idx: Index;
  try { idx = await indexFor(lang || 'uz'); }
  catch (e) {
    console.error('[yordam] ' + (lang || 'uz') + ' indeksi yaratilmadi:', (e as Error).message);
    idx = await indexFor('uz');
  }
  return search(idx, q, { drafts, lang: lang || 'uz' });
}
