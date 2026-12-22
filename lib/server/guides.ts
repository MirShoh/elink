// "Qanday qilinadi?" — vazifa qo'llanmalari: qanday/<slug>.md  →  /how-to/<slug>/  (asl qanday.js + seo.js dagi qismlar)
//
// Fayl tuzilishi (namuna: qanday/_namuna.md):
//   ---                                  ← sarlavha qismi (frontmatter)
//   title, description, cluster, short, price, duration, where, checked, draft, related: [..], sources: (- Nomi | https://..)
//   ---
//   Markdown matn. "## Qadamma-qadam" ichidagi raqamli ro'yxat → HowTo qadamlari; "## Tez-tez beriladigan savollar" → FAQ.
//   [[My.gov.uz]] → katalogdagi resursga tugma;  [[OneID|https://id.egov.uz/]] → istalgan saytga tugma.
// Ruscha/inglizcha: qanday/ru/*.md, qanday/en/*.md (o'sha nomli tarjimalar).
import 'server-only';
import fs from 'fs';
import path from 'path';
import { marked } from 'marked';
import { P, type Lang } from '@/lib/i18n/core';
import { favicon, host as hostOf } from '@/lib/catalog-meta';
import { Ls } from '@/components/seo/guide-i18n';
import { getSeo } from './seo-data';
import type { GuideListItem, Item } from '@/lib/types';

marked.setOptions({ mangle: false, headerIds: false });

const ROOT = process.cwd();
const QDIR = path.join(ROOT, 'qanday');

export type GuideMeta = {
  title?: string; description?: string; cluster?: string; short?: string; price?: string; duration?: string; where?: string;
  checked?: string; draft?: boolean; related?: string[]; sources?: string[]; keywords?: string[];
  [k: string]: unknown;
};
export type Guide = { slug: string; meta: GuideMeta; body: string; hosts: string[] };
export type GuideSet = { lang: Lang; tasks: Guide[]; published: Guide[]; drafts: Guide[]; bySlug: Map<string, Guide> };

export const esc = (s: unknown) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function parseFrontmatter(src: string): { meta: GuideMeta; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta: GuideMeta = {};
  let listKey: string | null = null;
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { (meta[listKey] as string[]).push(item[1].trim()); continue; }
    const kv = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === '') { meta[k] = []; listKey = k; continue; }
    listKey = null;
    if (/^\[.*\]$/.test(v)) meta[k] = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    else if (v === 'true' || v === 'false') meta[k] = v === 'true';
    else meta[k] = v.replace(/^["']|["']$/g, '');
  }
  return { meta, body: m[2] };
}

// Qidiruv uchun matnni bir xil ko'rinishga keltirish (brauzerdagi GuideHub dagi norm() bilan bir xil bo'lishi shart)
const CYR: Record<string, string> = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l',
  'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh',
  'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
export const searchNorm = (s: unknown) => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] || c)
  .replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

/* eslint-disable @typescript-eslint/no-explicit-any */
type Tok = any;

// HowTo qadamlari va FAQ ni markdown tokenlaridan ajratib olish
export function extractStructured(body: string) {
  const tokens: Tok[] = marked.lexer(body);
  const steps: string[] = [], faq: { q: string; a: string }[] = [];
  let section = '', q: { q: string; a: string } | null = null;
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) { section = t.text.toLowerCase(); q = null; continue; }
    if (/^(qadamma-qadam|пошагово|step by step)/.test(section) && t.type === 'list' && t.ordered) {
      t.items.forEach((it: Tok) => steps.push(textOf(marked.parseInline(it.text.split('\n')[0]))));
    }
    if (/^(tez-tez|частые вопросы|faq)/.test(section)) {
      if (t.type === 'heading' && t.depth === 3) { q = { q: textOf(marked.parseInline(t.text)), a: '' }; faq.push(q); }
      else if (q && t.raw.trim()) q.a += (q.a ? ' ' : '') + textOf(marked.parse(t.raw));
    }
  }
  return { steps: steps.map(s => s.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1')), faq };
}

// Bazaviy hisoblash miqdori (BHM). O'zgarganda faqat shu yerni yangilang — narxlar va kalkulyator shundan hisoblanadi.
export const BHM = { value: 440000, since: '2026-09-01' };
export const som = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
// "~0,8 BHM", "≈1 BHM", "≈ 35% BHM" → taxminiy so'm; son bo'lmasa (masalan "BHM ning kichik ulushi") → null
export function bhmToSom(price: string | undefined): number | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(%)?\s*BHM/i.exec(price || '');
  if (!m) return null;
  const k = parseFloat(m[1].replace(',', '.')) / (m[2] ? 100 : 1);
  return k > 0 && k < 10000 ? BHM.value * k : null;
}

// Chop etiladigan ro'yxat uchun: "Kerakli narsalar" va "Qadamma-qadam" bandlari oddiy matn sifatida
export function extractLists(body: string) {
  const tokens: Tok[] = marked.lexer(body.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1'));
  const need: string[] = [], steps: string[] = [];
  let section = '';
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) { section = t.text.toLowerCase().replace(/[ʻʼ‘’`]/g, "'"); continue; }
    if (t.type !== 'list') continue;
    const items = t.items.map((it: Tok) => textOf(marked.parseInline(it.text.split('\n')[0])));
    if (/^(kerakli|что понадобится|what you need)/.test(section) && !need.length) need.push(...items);
    if (/^(qadamma-qadam|пошагово|step by step)/.test(section) && !steps.length) steps.push(...items);
  }
  return { need, steps };
}

// Ayrim qo'llanmalar ostida mos kalkulyatorga havola
export const CALC_FOR: Record<string, string> = { 'ish-stajini-tekshirish': 'staj', 'pensiyaga-chiqish': 'staj', 'kredit-tarixini-tekshirish': 'kredit' };
export const CALC_NAMES: Record<string, string> = { bhm: "BHM → so'm kalkulyatori", staj: 'Ish stajini hisoblash', kredit: "Kredit bo'yicha oylik to'lov" };
export const CLUSTER_ICONS: Record<string, string> = {
  'Shaxsiy hujjatlar': 'fa-id-card', 'Raqamli kirish': 'fa-fingerprint', 'Soliq va biznes': 'fa-receipt', "Ta'lim": 'fa-graduation-cap',
  "Moliya va to'lovlar": 'fa-credit-card', 'Transport': 'fa-car', 'Ish va pensiya': 'fa-briefcase', "Sog'liq": 'fa-heart-pulse',
  'Xorij va migratsiya': 'fa-plane', 'Ijtimoiy yordam': 'fa-hand-holding-heart', 'Tanlovlar': 'fa-trophy',
};

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
// 180 kundan ko'p tekshirilmagan qo'llanma sahifasida ogohlantirish chiqadi
export const staleDays = (d: string | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? Math.floor((Date.now() - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 864e5) : 0; };
export const uzDate = (d: string | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${+m[3]}-${MONTHS[+m[2] - 1]}, ${m[1]}` : (d || ''); };

// ── Fayllarni o'qish

function readDir(lang: Lang): Guide[] {
  const dir = lang === 'uz' ? QDIR : path.join(QDIR, lang);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).sort()
    .filter(f => f.endsWith('.md') && !f.startsWith('_') && (lang === 'uz' || fs.existsSync(path.join(QDIR, f))))
    .map(f => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { slug: f.replace(/\.md$/, ''), meta, body, hosts: [] as string[] };
    })
    .filter(t => t.meta.title);
}

// [[Nom]] / [[Nom|https://...]] → tugma (HTML markdown ichiga qo'yiladi); hosts — ishlatilgan saytlar
function button(name: string, url: string | undefined) {
  const u = /^https?:\/\//.test(url || '') ? url : '';
  return u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener"><img src="${favicon(hostOf(u))}" alt="" width="24" height="24" loading="lazy">${esc(name)}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : esc(name);
}
function expandButtons(t: Guide, byName: Map<string, Item>): string {
  t.hosts = [];
  return t.body.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_all, name: string, link: string) => {
    const n = name.trim();
    const u = link ? link.trim() : (byName.get(n.toLowerCase()) || ({} as Item)).u;
    const h = hostOf(u);
    if (h && !t.hosts.includes(h)) t.hosts.push(h);
    return button(n, u);
  });
}

type SetMemo = { v: string; sets: Partial<Record<Lang, GuideSet & { md: Map<string, string> }>>; index: Partial<Record<Lang, GuideSet>> };
let MEMO: SetMemo | null = null;

async function memo(): Promise<{ m: SetMemo; byName: Map<string, Item> }> {
  const seo = await getSeo();
  if (!MEMO || MEMO.v !== seo.st.version) MEMO = { v: seo.st.version, sets: {}, index: {} };
  return { m: MEMO, byName: seo.catalogByName };
}

/** Bir tildagi qo'llanmalar (sahifalar uchun: hosts shu tildagi matndan) */
export async function getGuideSet(lang: Lang): Promise<GuideSet & { md: Map<string, string> }> {
  const { m, byName } = await memo();
  const hit = m.sets[lang];
  if (hit) return hit;
  const tasks = readDir(lang);
  const md = new Map(tasks.map(t => [t.slug, expandButtons(t, byName)]));
  const set = { lang, tasks, published: tasks.filter(t => !t.meta.draft), drafts: tasks.filter(t => t.meta.draft), bySlug: new Map(tasks.map(t => [t.slug, t])), md };
  m.sets[lang] = set;
  return set;
}

/**
 * Ro'yxat uchun (asl seo.js → TASKS[lang]): o'zbekchasi — o'sha to'plam; ruscha/inglizcha — faqat sarlavha qismi,
 * hosts o'zbekcha qo'llanmadan (katalog kartalaridagi belgi, sitemap, yordamchi uchun).
 */
export async function getGuideIndex(lang: Lang): Promise<GuideSet> {
  const { m } = await memo();
  const hit = m.index[lang];
  if (hit) return hit;
  const uz = await getGuideSet('uz');
  let set: GuideSet;
  if (lang === 'uz') set = uz;
  else {
    const dir = path.join(QDIR, lang);
    const list = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.md') && uz.bySlug.has(f.slice(0, -3))).sort()
      .map(f => {
        const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
        const slug = f.slice(0, -3);
        return { slug, meta, body, hosts: uz.bySlug.get(slug).hosts || [] };
      })
      .filter(t => t.meta.title);
    set = { lang, tasks: list, published: list.filter(t => !t.meta.draft), drafts: list.filter(t => t.meta.draft), bySlug: new Map(list.map(t => [t.slug, t])) };
  }
  m.index[lang] = set;
  return set;
}

const listItem = (lang: Lang, t: Guide): GuideListItem => ({
  slug: t.slug, title: t.meta.title, cluster: t.meta.cluster || '', duration: t.meta.duration || '', href: P(lang, `/how-to/${t.slug}/`),
  hosts: t.hosts, draft: !!t.meta.draft, checked: t.meta.checked || '',
  ...(t.meta.new_until ? { nw: String(t.meta.new_until).slice(0, 10) } : {}),
  ...(t.meta.top ? { top: true } : {}),
  ...(Array.isArray(t.meta.keywords) && t.meta.keywords.length ? { kw: t.meta.keywords.map(String).join(', ') } : {}),
  ...(t.meta.description ? { ds: String(t.meta.description) } : {}),
});

/** Chop etilgan qo'llanmalar ro'yxati (drafts=true — qoralamalar bilan). Asl /qanday.json bilan bir xil. */
export async function getGuideList(lang: Lang, opts: { drafts?: boolean } = {}): Promise<GuideListItem[]> {
  const set = await getGuideIndex(lang);
  return (opts.drafts ? set.tasks : set.published).map(t => listItem(lang, t));
}

/** Saytga oid o'zbekcha qo'llanmalar (resurs kartalaridagi "Qanday qilinadi?" belgisi) */
export async function guidesByHost(): Promise<Map<string, Guide[]>> {
  const uz = await getGuideSet('uz');
  const map = new Map<string, Guide[]>();
  uz.published.forEach(t => (t.hosts || []).forEach(h => {
    if (!map.has(h)) map.set(h, []);
    map.get(h).push(t);
  }));
  return map;
}

// ── Qo'llanma sahifasi: bo'limlar

const KINDS: [RegExp, string, string][] = [
  [/^qadamma-qadam|^пошагово|^step by step/, 'steps', 'fa-list-ol'], [/^kerakli|^что понадобится|^what you need/, 'need', 'fa-clipboard-check'],
  [/^ko'p uchraydigan xatolar|^xatolar|^частые ошибки|^common mistakes/, 'warns', 'fa-triangle-exclamation'],
  [/^tez-tez|^savol|^частые вопросы|^faq/, 'faq', 'fa-circle-question'], [/^kimga kerak|^кому нужно|^who needs/, 'prose', 'fa-user-check'],
  [/^narx|^стоимость|^цена|^price|^cost/, 'prose', 'fa-coins'], [/^amal qilish|^срок действия|^validity/, 'prose', 'fa-calendar-days'],
  [/^akkaunt|^tasdiq|^подтвержд|^verif/, 'prose', 'fa-shield-halved'],
];
const kindOf = (title: string) => {
  const t = title.toLowerCase().replace(/[ʻʼ‘’`]/g, "'");
  for (const [re, kind, icon] of KINDS) if (re.test(t)) return { kind, icon };
  return { kind: 'prose', icon: 'fa-file-lines' };
};
const idOf = (title: string) => searchNorm(title).replace(/ /g, '-') || 'bolim';   // kirill sarlavhalar ham lotin manzilga
const parse = (tokens: Tok[]) => { const t: Tok = tokens.slice(); t.links = {}; return marked.parser(t); };
/** Har bir yuqori darajadagi token alohida HTML blok (<p>, <ul>, <table> ...) — React elementiga aylantirish uchun */
const blocks = (tokens: Tok[]) => tokens.map(tk => parse([tk])).filter(Boolean);

export type GuideSection = {
  /** '' — sarlavhasiz kirish qismi */
  id: string; title: string; kind: string; icon: string;
  before: string[]; after: string[];
  /** steps/warns: band HTML; need: band ichki (inline) HTML */
  items: string[] | null;
  faqLead: string[]; faq: { q: string; a: string }[];
};

function renderSections(md: string, L: (s: string) => string): { sections: GuideSection[]; toc: { id: string; title: string }[] } {
  const tokens: Tok[] = marked.lexer(md);
  const raw: { title: string; tokens: Tok[] }[] = [];
  let cur = { title: '', tokens: [] as Tok[] };
  for (const tk of tokens) {
    if (tk.type === 'heading' && tk.depth === 2) { if (cur.title || cur.tokens.length) raw.push(cur); cur = { title: tk.text, tokens: [] }; }
    else cur.tokens.push(tk);
  }
  raw.push(cur);
  const toc: { id: string; title: string }[] = [];
  const sections = raw.map((sec): GuideSection => {
    const base = { before: [] as string[], after: [] as string[], items: null as string[] | null, faqLead: [] as string[], faq: [] as { q: string; a: string }[] };
    if (!sec.title) return { ...base, id: '', title: '', kind: 'intro', icon: '', after: blocks(sec.tokens).map(L) };
    const { kind, icon } = kindOf(sec.title);
    const id = idOf(sec.title);
    toc.push({ id, title: sec.title });
    const s: GuideSection = { ...base, id, title: sec.title, kind, icon };
    if (kind === 'steps' || kind === 'need' || kind === 'warns') {
      const listIdx = sec.tokens.findIndex(tk => tk.type === 'list');
      const list = sec.tokens[listIdx];
      s.before = listIdx > 0 ? blocks(sec.tokens.slice(0, listIdx)).map(L) : [];
      s.after = (listIdx >= 0 ? blocks(sec.tokens.slice(listIdx + 1)) : blocks(sec.tokens)).map(L);
      if (list) {
        const itemHtml = (it: Tok) => parse(it.tokens.length ? it.tokens : [{ type: 'paragraph', text: it.text, tokens: (marked.lexer(it.text)[0] as Tok)?.tokens || [] }]);
        s.items = list.items.map((it: Tok) => L(kind === 'need' ? marked.parseInline(it.text) : itemHtml(it)));
      }
    } else if (kind === 'faq') {
      let q: { q: string; tokens: Tok[] } | null = null;
      const qs: { q: string; tokens: Tok[] }[] = [], lead: Tok[] = [];
      for (const tk of sec.tokens) {
        if (tk.type === 'heading' && tk.depth === 3) { q = { q: tk.text, tokens: [] }; qs.push(q); }
        else if (q) q.tokens.push(tk); else lead.push(tk);
      }
      s.faqLead = blocks(lead).map(L);
      s.faq = qs.map(x => ({ q: L(marked.parseInline(x.q)), a: L(parse(x.tokens)) }));
    } else s.after = blocks(sec.tokens).map(L);
    return s;
  });
  return { sections, toc };
}

export type GuideView = {
  guide: Guide;
  sections: GuideSection[];
  toc: { id: string; title: string }[];
  facts: [string, string, string][];
  priceSom: number | null;
  calc: string | undefined;
  lists: { need: string[]; steps: string[] };
  related: Guide[];
  sources: { n: string; u: string }[];
  graph: Record<string, unknown>[];
};

/** Qo'llanma sahifasi uchun tayyor ma'lumot (ruscha/inglizcha HTML bo'laklari shu tilga o'girilgan) */
export async function getGuideView(lang: Lang, slug: string): Promise<GuideView | null> {
  const set = await getGuideSet(lang);
  const t = set.bySlug.get(slug);
  if (!t) return null;
  const m = t.meta;
  const site = 'https://elink.uz';
  const url = `${site}/how-to/${t.slug}/`;
  const L = (s: string) => Ls(lang, s);
  const { sections, toc } = renderSections(set.md.get(slug), L);
  const { steps, faq } = extractStructured(t.body);
  const facts = ([['fa-coins', 'Narxi', m.price], ['fa-clock', 'Muddati', m.duration], ['fa-location-dot', 'Qayerda', m.where]] as [string, string, string][]).filter(f => f[2]);
  const related = (m.related || []).map(s => set.bySlug.get(s)).filter(r => r && (!r.meta.draft || m.draft));
  const sources = (m.sources || []).map(s => { const [n, u] = s.split('|').map(x => x.trim()); return { n, u }; })
    .filter(s => /^https?:\/\//.test(s.u || ''));
  const graph: Record<string, unknown>[] = [
    { '@type': 'Article', '@id': url + '#article', headline: m.title, description: m.description || m.short || '',
      inLanguage: 'uz', url, dateModified: m.checked || undefined,
      publisher: { '@id': `${site}/#organization` }, isPartOf: { '@id': `${site}/#website` } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'eLink', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Qanday qilinadi?', item: `${site}/how-to/` },
      { '@type': 'ListItem', position: 3, name: m.title, item: url } ] },
  ];
  if (steps.length) graph.push({ '@type': 'HowTo', name: m.title, inLanguage: 'uz',
    step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) });
  if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq.map(f => ({
    '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return { guide: t, sections, toc, facts, priceSom: bhmToSom(m.price), calc: CALC_FOR[t.slug], lists: extractLists(t.body), related, sources, graph };
}
