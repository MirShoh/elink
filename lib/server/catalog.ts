// Katalog: data.js (shifrlangan) + admin paneldan qo'shilgan/o'zgartirilgan resurslar (baza: site_resources)
// − o'chirilganlar (deleted_resources). Asl server.js → buildAll() / assets.js → decodeData() bilan bir xil qoida.
// Baza javoblari Next Data Cache'da (CATALOG_TAG tegi bilan) — admin resursni saqlasa updateTag(CATALOG_TAG)
// keshni darhol tozalaydi va katalogdan foydalangan barcha sahifalar keyingi so'rovda qayta yig'iladi.
// Vaqt bo'yicha yangilash yo'q (Vercel limiti tejaladi); bazada qo'lda (SQL bilan) o'zgartirilsa — CATALOG_MAX_AGE.
import 'server-only';
import fs from 'fs';
import path from 'path';
import { META, host, slugify } from '@/lib/catalog-meta';
import crypto from 'crypto';
import { dbGet, dbConfigured } from './db';
import { CATS, norm, type Lang } from '@/lib/i18n/core';
import { newsFirst, tashkentToday } from '@/lib/news';
import CLOSED from '@/lib/closed.json';
import LOGOS from '@/lib/logos.json';
import { isClosed, type Closed } from '@/lib/closed';
import type { Category, Item, SiteResourceRow } from '@/lib/types';

const DATA_KEY = 'elink_uz_2026_secure';
const ROOT = process.cwd();
export const CATALOG_TAG = 'catalog';
/** Xavfsizlik to'ri: admin panelsiz (bazada to'g'ridan-to'g'ri) qilingan o'zgarishlar ham bir kunda ko'rinadi */
const CATALOG_MAX_AGE = 86400;
const CACHE = { tags: [CATALOG_TAG], revalidate: CATALOG_MAX_AGE };

let RAW: Category[] | null = null;
function rawCatalog(): Category[] {
  if (RAW) return RAW;
  const src = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
  const m = src.match(/_D\s*=\s*"([^"]+)"/);
  if (!m) throw new Error('data.js: _D topilmadi');
  const b = Buffer.from(m[1], 'base64');
  for (let i = 0; i < b.length; i++) b[i] ^= DATA_KEY.charCodeAt(i % DATA_KEY.length);
  const data = JSON.parse(b.toString('utf8'));
  if (!Array.isArray(data) || !data.length) throw new Error("data.js: bo'sh katalog");
  RAW = data;
  return data;
}

// Admin paneldan qo'shilgan / o'zgartirilgan resurslar — katalogga qo'shish (asl catalog-merge.js)
export function applySiteResources(data: Category[], rows: SiteResourceRow[] | null) {
  if (!Array.isArray(data) || !Array.isArray(rows) || !rows.length) return data;
  const low = (s: unknown) => String(s || '').toLowerCase();
  for (const sr of rows) {
    if (!sr || !sr.name || !sr.url) continue;
    if (sr.is_active === false) {   // o'chirib qo'yilgan — katalogdan olib tashlanadi
      data.forEach(c => { if (Array.isArray(c.items)) c.items = c.items.filter(i => low(i && i.n) !== low(sr.name)); });
      continue;
    }
    let foundCat: Category | null = null, foundIdx = -1;
    for (const c of data) {
      const idx = (c.items || []).findIndex(i => low(i && i.n) === low(sr.name));
      if (idx !== -1) { foundCat = c; foundIdx = idx; break; }
    }
    const base: Partial<Item> = foundCat ? foundCat.items[foundIdx] : {};
    const item: Item = Object.assign({}, base, {
      n: sr.name, u: sr.url || base.u || '', d: sr.description || base.d || '',
      t: sr.tags && sr.tags.length ? sr.tags : (base.t || ['web']),
      v: sr.verified != null ? sr.verified : (base.v != null ? base.v : true),
      _fromAdmin: true,
    });
    if (sr.logo_url) item.logoUrl = sr.logo_url;
    // "Yangi" belgisi: muddati tugaganini ko'rsatishda tekshiriladi (lib/news.ts); bu yerda faqat ma'lumot
    if (sr.news && sr.news.trim() && sr.news_until) {
      item.nw = { t: sr.news.trim(), u: String(sr.news_until).slice(0, 10), a: sr.news_at || undefined };
      if (sr.news_ru && sr.news_ru.trim()) item.nw.ru = sr.news_ru.trim();
      if (sr.news_en && sr.news_en.trim()) item.nw.en = sr.news_en.trim();
    } else delete item.nw;
    // "Homiy" (Featured): muddati ko'rsatishda tekshiriladi (lib/sponsored.ts)
    if (sr.sponsored_until) item.sp = String(sr.sponsored_until).slice(0, 10); else delete item.sp;
    if (sr.sponsored_until && sr.sponsored_home) item.spH = true; else delete item.spH;
    if (sr.android) item.androidUrl = sr.android;
    if (sr.ios) item.iosUrl = sr.ios;
    const target = sr.category_id ? data.find(c => c.id === sr.category_id) : null;
    if (foundCat) {
      if (target && target.id !== foundCat.id) { foundCat.items.splice(foundIdx, 1); target.items.unshift(item); }
      else foundCat.items[foundIdx] = item;
    } else {
      const cat = target || data.find(c => c.id === 'uzbekistan') || data[1];
      if (cat) { cat.items = cat.items || []; cat.items.unshift(item); }
    }
  }
  return data;
}

async function fetchDeleted(): Promise<Set<string>> {
  if (!dbConfigured()) return new Set();
  const rows = await dbGet<{ name: string }[]>('/rest/v1/deleted_resources?select=name', 6000, CACHE);
  return new Set((Array.isArray(rows) ? rows : []).map(x => String(x.name || '').toLowerCase()).filter(Boolean));
}
async function fetchSiteResources(): Promise<SiteResourceRow[] | null> {
  if (!dbConfigured()) return null;
  const rows = await dbGet<SiteResourceRow[]>('/rest/v1/site_resources?select=*', 6000, CACHE);
  return Array.isArray(rows) ? rows : null;
}

// Tavsif tarjimalari (i18n/<til>.json) + admin kiritgan tarjimalar (site_resources.description_ru/_en)
let DESC_FILE: Record<'ru' | 'en', Record<string, string>> | null = null;
function descFiles() {
  if (DESC_FILE) return DESC_FILE;
  const out = { ru: {}, en: {} } as Record<'ru' | 'en', Record<string, string>>;
  for (const l of ['ru', 'en'] as const) {
    try { out[l] = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', l + '.json'), 'utf8')).d || {}; } catch { out[l] = {}; }
  }
  DESC_FILE = out;
  return out;
}

export type CatalogState = {
  /** Birlashtirilgan katalog (o'zbekcha). my_apps — bo'sh, brauzer to'ldiradi */
  data: Category[];
  /** site_resources server tomonida qo'shildi — brauzer qayta qo'llamaydi (asl window.DATA_MERGED) */
  merged: boolean;
  siteRes: SiteResourceRow[] | null;
  exclude: Set<string>;
  /** Tavsif tarjimalari: o'zbekcha (normallashtirilgan) → tarjima */
  desc: Record<'ru' | 'en', Record<string, string>>;
  /** Har yangilanishda o'zgaradi (kesh kalitlari uchun) */
  version: string;
};

// Yopilgan xizmatlar (lib/closed.json): "closed" — belgi va muqobillar bilan qoladi (bo'lim oxirida), "hidden" — domeni yo'qolgan
// saytlar ko'rsatilmaydi (faqat manzili ham mos kelsa: admin yangi manzil kiritsa, resurs yana ko'rinadi)
function applyClosed(data: Category[], today: string) {
  const closed = CLOSED.closed as Record<string, { d?: string; to?: string; alts?: string[] }>, hidden = CLOSED.hidden as Record<string, string>;
  const names = new Set(data.flatMap(c => (c.items || []).map(i => String(i.n).toLowerCase())));
  for (const c of data) {
    if (!Array.isArray(c.items)) continue;
    c.items = c.items.filter(i => { const h = hidden[String(i.n).toLowerCase()]; return !h || host(i.u) !== h; });
    for (const i of c.items) {
      const x = Object.hasOwn(closed, String(i.n).toLowerCase()) ? closed[String(i.n).toLowerCase()] : null;
      if (!x) continue;
      const cl: Closed = { a: (x.alts || []).filter(a => names.has(a.toLowerCase())), s: slugify(i.n) };
      if (x.d) cl.d = x.d;
      if (x.to) cl.to = x.to;
      i.cl = cl;
      if (isClosed(cl, today)) delete i.nw;
    }
    // Tartib: odatdagilar, Takliflar'dan ko'chganlar ('taklif' tegi), yopilganlar
    const rank = (i: Item) => (isClosed(i.cl, today) ? 2 : i.t?.includes('taklif') ? 1 : 0);
    if (c.items.some(rank)) c.items = c.items.map((i, k) => [rank(i), k, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
}

// Google favicon'i yo'q saytlar uchun o'zimizdagi logolar (public/logos/<domen>.png, ro'yxat — lib/logos.json). Admin logosi ustun turadi
const LOGO_HOSTS = new Set<string>(LOGOS);
function applyLogos(data: Category[]) {
  for (const c of data) for (const i of c.items || []) {
    if (i.logoUrl) continue;
    const h = host(i.u);
    // Bitta domendagi turli resurslar (VS Code kengaytmalari) uchun — nomi bo'yicha: "claude-code-vs-code"
    const k = LOGO_HOSTS.has(h) ? h : h === 'marketplace.visualstudio.com' && LOGO_HOSTS.has(slugify(i.n)) ? slugify(i.n) : '';
    if (k) i.logoUrl = `/logos/${k}.png`;
  }
}

let STATE: CatalogState | null = null;

function build(exclude: Set<string>, siteRes: SiteResourceRow[] | null, version: string): CatalogState {
  const data: Category[] = JSON.parse(JSON.stringify(rawCatalog()));
  if (siteRes) applySiteResources(data, siteRes);
  if (exclude.size) data.forEach(c => { if (Array.isArray(c.items)) c.items = c.items.filter(i => !exclude.has(String(i && i.n || '').toLowerCase())); });
  // Faol "Yangi" resurslar o'z kategoriyasida eng tepada
  const today = tashkentToday();
  applyClosed(data, today);
  applyLogos(data);
  data.forEach(c => { if (Array.isArray(c.items)) c.items = newsFirst(c.items, today); });
  // Bo'lim manzili uchun slug (?url=otmlar) — brauzer shu bilan URL yozadi va o'qiydi
  data.forEach(c => { if (c && META[c.id]) c.sl = META[c.id][0]; });
  const files = descFiles();
  const desc = { ru: { ...files.ru }, en: { ...files.en } };
  for (const r of siteRes || []) {
    const d = r && norm(r.description);
    if (!d) continue;
    for (const l of ['ru', 'en'] as const) { const t = norm(r['description_' + l]); if (t) desc[l][d] = t; }
  }
  const total = data.reduce((n, c) => n + (c.items || []).length, 0);
  return { data, merged: Array.isArray(siteRes), siteRes, exclude, desc, version: `${total}-${version}` };
}

/** Joriy katalog. Baza javoblari Data Cache'dan keladi (tez); ular o'zgarmagan bo'lsa yig'ilgan katalog qayta ishlatiladi. */
export async function getCatalog(): Promise<CatalogState> {
  const [exclude, siteRes] = await Promise.all([fetchDeleted().catch(() => new Set<string>()), fetchSiteResources().catch(() => null)]);
  // Mazmunga bog'liq versiya: barcha instance'larda bir xil (katalog fayli ?v= xeshi ham shunga tayanadi)
  // "Yangi" belgisi bor bo'lsa, katalog har kuni qayta yig'iladi (muddati tugagani tepadan tushadi)
  const day = siteRes?.some(r => r && r.news && r.news_until) ? tashkentToday() : '';
  const version = crypto.createHash('sha1').update(JSON.stringify([[...exclude].sort(), siteRes, day, LOGOS])).digest('hex').slice(0, 12);
  if (STATE && STATE.version.endsWith('-' + version)) return STATE;
  STATE = build(exclude, siteRes, version);
  return STATE;
}

export const descFor = (st: CatalogState, d: string | undefined, lang: Lang) =>
  lang === 'uz' || !d ? d : (st.desc[lang][norm(d)] || d);
export const hasDescFor = (st: CatalogState, d: string | undefined, lang: Lang) =>
  lang === 'uz' || !d || !!st.desc[lang][norm(d)];

/**
 * Katalog ilovasi uchun tanlangan tildagi nusxa (asl i18n-ru.js tarjimoni brauzerda qilgan ish, endi serverda):
 * kategoriya nomi va resurs tavsifi almashtiriladi, asl o'zbekchasi _t0 / _d0 da qoladi (qidiruv ikkalasida ham topadi).
 */
export function catalogForLang(st: CatalogState, lang: Lang, spaCats?: Record<string, string>): Category[] {
  if (lang === 'uz') return st.data;
  const k = lang === 'ru' ? 0 : 2;
  return st.data.map(c => {
    const title = (spaCats && spaCats[c.id]) || (CATS[c.id] ? CATS[c.id][k] : c.title);
    return {
      ...c, _t0: c.title, title,
      items: (c.items || []).map(i => {
        const t = i.d ? st.desc[lang][norm(i.d)] : null;
        const x = t ? { ...i, _d0: i.d, d: t } : i;
        // Eslatma shu tilda (tarjimasi bo'lmasa — o'zbekcha); brauzerga faqat keraklisi boradi
        return x.nw ? { ...x, nw: { t: x.nw[lang] || x.nw.t, u: x.nw.u, a: x.nw.a } } : x;
      }),
    };
  });
}
