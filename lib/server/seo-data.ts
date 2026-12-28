// Statik sahifalar (kategoriya, resurs) uchun katalogdan yasalgan tuzilmalar — asl seo.js → build() boshlanishi.
// Katalog versiyasi (st.version) o'zgarguncha xotirada saqlanadi.
import 'server-only';
import { META, slugify, stripEmoji, safeUrl, host } from '@/lib/catalog-meta';
import { getCatalog, type CatalogState } from './catalog';
import type { Item } from '@/lib/types';
import { norm } from '@/lib/i18n/core';
import { similarIndex } from '@/lib/similar';
import { isClosed } from '@/lib/closed';

export type SeoCat = { id: string; name: string; icon: string; slug: string; intro: string; items: Item[] };
export type ResEntry = { c: SeoCat; i: Item; k: number };
export type SeoData = {
  st: CatalogState;
  cats: SeoCat[];
  /** slug → kategoriya */
  catBySlug: Map<string, SeoCat>;
  total: number;
  /** resurs slug → { kategoriya, resurs, tartib raqami } */
  res: Map<string, ResEntry>;
  slugOf: Map<Item, string>;
  /** nom (kichik harfda) → resurs — qo'llanmalardagi [[Nom]] tugmalari uchun */
  catalogByName: Map<string, Item>;
};

let MEMO: { v: string; d: SeoData } | null = null;

function build(st: CatalogState): SeoData {
  const cats: SeoCat[] = st.data
    .filter(c => c && c.id !== 'my_apps' && Array.isArray(c.items) && c.items.length)
    .map(c => {
      const meta = META[c.id] || [];
      const items = c.items.filter(i => i && i.n && safeUrl(i.u));
      return { id: c.id, name: stripEmoji(c.title), icon: /^fa-[a-z0-9-]+$/.test(c.icon || '') ? c.icon : 'fa-folder', slug: meta[0] || slugify(c.title) || c.id, intro: meta[1] || '', items };
    })
    .filter(c => c.items.length);
  const total = cats.reduce((n, c) => n + c.items.length, 0);

  // Har bir resurs uchun barqaror manzil: /r/<nomdan-slug>/ (takrorlansa — domen qo'shiladi)
  const res = new Map<string, ResEntry>();
  const slugOf = new Map<Item, string>();
  for (const c of cats) c.items.forEach((i, k) => {
    const h = host(i.u);
    let s = slugify(i.n) || slugify(h) || 'resurs';
    if (s.length > 60) s = s.slice(0, 60).replace(/-+$/, '');
    if (res.has(s)) { const s2 = `${s}-${slugify(h)}`.slice(0, 80); s = s2; let n = 2; while (res.has(s)) s = `${s2}-${n++}`; }
    res.set(s, { c, i, k }); slugOf.set(i, s);
  });

  const catalogByName = new Map<string, Item>();
  cats.forEach(c => c.items.forEach(i => { const k = i.n.toLowerCase(); if (!catalogByName.has(k)) catalogByName.set(k, i); }));
  return { st, cats, catBySlug: new Map(cats.map(c => [c.slug, c])), total, res, slugOf, catalogByName };
}

let SIM: { d: SeoData; of: (i: Item) => Item[] } | null = null;
/** Mazmunan o'xshash resurslar (12 tagacha). Indeks birinchi so'rovda yasaladi (~0,1 s), katalog o'zgarguncha saqlanadi */
export function similarTo(d: SeoData, item: Item): Item[] {
  if (SIM?.d !== d) {
    const items = d.cats.flatMap(c => c.items.map(i => ({ c, i })));
    const at = new Map(items.map((x, k) => [x.i, k]));
    const find = similarIndex(items.map(({ c, i }) => ({ cat: c.id, name: i.n, text: [i.n, i.d, d.st.desc.ru[norm(i.d || '')], d.st.desc.en[norm(i.d || '')]].filter(Boolean).join(' ') })));
    SIM = { d, of: i => { const k = at.get(i); return k == null ? [] : find(k, 24).map(x => items[x].i).filter(x => !isClosed(x.cl)).slice(0, 12); } };
  }
  return SIM.of(item);
}

export async function getSeo(): Promise<SeoData> {
  const st = await getCatalog();
  if (!MEMO || MEMO.v !== st.version) MEMO = { v: st.version, d: build(st) };
  return MEMO.d;
}
