// eLink yordamchi (AI'siz, bepul): savolga mos qo'llanmalar va katalog resurslarini topadi.
// GET /api/yordam?q=...  →  { guides: [...], resources: [...] }
// Matn bir xil ko'rinishga keltiriladi (kirill → lotin, o'/o‘ → o), so'z oxiridagi qo'shimchalar
// ("pasportni", "soliqqa") ham topiladi. Keyinchalik shu natijalar AI modelga kontekst sifatida beriladi.
'use strict';

const CYR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l',
  'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh',
  'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
const norm = s => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] || c)
  .replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Savoldagi ma'nosiz so'zlar (o'zbek, rus, ingliz)
const STOP = new Set(('qanday qilib qilish qilaman qilsam qilsa kerak kerakmi uchun nima nimani nega qayerda qayerdan qachon bilan va yoki ham men menga '
  + 'meni mening bu shu u biz siz sizga bormi bor yoq qanaqa qaysi qaysi qanday qilinadi olsam olaman bolsa bolada iltimos salom yordam bering ber '
  + 'olaman olsam olmoqchiman ochaman ochsam ochish ochmoqchiman tolayman tolasam tolamoqchiman qidiryapman qidiraman qidirish topaman '
  + 'topsam topish bilmoqchiman bilsam istayman xohlayman '
  + 'kak gde chto dlya ili eto mne nado mozhno pomogite poluchit oformit sdelat nayti kupit oplatit hochu khochu kuda '
  + 'how what where to the a an for in of is get').split(' '));

// So'z boshi (qo'shimchalarsiz): "pasportni" → "pasport", "soliqqa" → "soliq"
const SUFFIX = /(larning|larini|lardan|larga|larda|ning|lari|imiz|ingiz|dagi|niki|lar|dan|ga|ka|qa|da|ni|ini|im|ing|si|i)$/;
const stem = w => (w.length > 5 ? w.replace(SUFFIX, '') : w);

function tokens(s) {
  return norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w)).map(stem).filter(w => w.length > 1);
}

// Hujjat maydonlari: [matn, og'irlik]
function makeDoc(fields) {
  return fields.map(([text, weight]) => ({ words: norm(text).split(' ').filter(Boolean), weight }));
}

function scoreDoc(doc, qTokens) {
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

const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

function buildIndex({ cats, tasks }) {
  const guides = tasks.map(t => ({
    slug: t.slug, title: t.meta.title, short: t.meta.short || '', duration: t.meta.duration || '', draft: !!t.meta.draft,
    doc: makeDoc([[t.meta.title, 6], [(t.meta.keywords || []).join(' '), 5], [t.meta.cluster, 2], [(t.hosts || []).join(' '), 3],
      [t.meta.short, 1.5], [t.meta.description, 1]]),
  }));
  const resources = [];
  for (const c of cats) for (const i of c.items) {
    resources.push({ n: i.n, u: i.u, d: i.d || '', cat: c.name, host: hostOf(i.u),
      doc: makeDoc([[i.n, 5], [hostOf(i.u).replace(/\./g, ' '), 3], [c.name, 3], [i.d, 1.5], [(i.t || []).join(' '), 0.5]]) });
  }
  const categories = cats.map(c => ({ slug: c.slug, name: c.name, icon: c.icon, count: c.items.length,
    doc: makeDoc([[c.name, 5], [c.intro, 1]]) }));
  return { guides, resources, categories };
}

function search(index, q, { drafts = false } = {}) {
  const qt = tokens(q).slice(0, 12);
  if (!qt.length) return { guides: [], resources: [], categories: [] };
  const top = (list, n, min) => list.map(x => ({ x, s: scoreDoc(x.doc, qt) })).filter(r => r.s >= min)
    .sort((a, b) => b.s - a.s).slice(0, n);
  const g = top(index.guides.filter(x => drafts || !x.draft), 3, 2.5);
  const r = top(index.resources, 6, 2.5);
  const c = top(index.categories, 2, 2.5);
  return {
    guides: g.map(({ x }) => ({ slug: x.slug, title: x.title, short: x.short, duration: x.duration })),
    resources: r.map(({ x }) => ({ n: x.n, u: x.u, d: x.d, cat: x.cat, host: x.host })),
    categories: c.map(({ x }) => ({ slug: x.slug, name: x.name, icon: x.icon, count: x.count })),
  };
}

module.exports = { buildIndex, search, norm, tokens };
