// Ulashilgan ro'yxatlar: kodlash, tarix (lh_my_shares_v2), statistika RPC lari (asl builder.js boshi va _slCount/_slSaved)
import LZString from 'lz-string';
import type { Category, Item } from '@/lib/types';
import { track } from '@/lib/catalog/api';
import { createSharedList, getSharedList, getShareViews, updateSharedList } from '@/lib/actions/public';
import { listsUi, type SharedData } from '@/lib/catalog/lists';


// Eski havolalar: asl saytda LZString hech qachon yuklanmagani uchun #s= havolalari amalda base64 bo'lgan.
// Yangi havolalar lz-string bilan (asl kodning LZ yo'li); ochishda ikkalasi ham tushuniladi.
export function encodeShareList(data: unknown): string | null {
  try {
    return LZString.compressToEncodedURIComponent(JSON.stringify(data));
  } catch (e) { return null; }
}
export function decodeShareList(str: string): SharedData | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(str);
    if (json) { try { return JSON.parse(json); } catch (e) { /* base64 bo'lishi mumkin */ } }
  } catch (e) { /* */ }
  try {
    return JSON.parse(decodeURIComponent(escape(atob(str))));
  } catch (e) { return null; }
}

export type CatItem = Item & { _catId: string; _catTitle: string };
export function getAllCatalogItems(data: Category[]): CatItem[] {
  const all: CatItem[] = [];
  data.forEach(cat => {
    if (cat.id === 'my_apps') return;
    cat.items.forEach(item => all.push({ ...item, _catId: cat.id, _catTitle: cat.title }));
  });
  return all;
}

export function enrichFromCatalog(data: Category[], item: Item): Item {
  if (item._enriched) return item;
  let found: Item | null = null;
  for (const c of data) { if (c.id === 'my_apps') continue; found = c.items.find(ci => ci.n === item.n) || null; if (found) break; }
  if (found) {
    return {
      ...item,
      logoUrl: found.logoUrl || (found.logo_url as string) || item.logoUrl || '',
      androidUrl: found.androidUrl || item.androidUrl || '',
      iosUrl: found.iosUrl || item.iosUrl || '',
      _enriched: true,
    };
  }
  return { ...item, _enriched: true };
}

// key — tahrir kaliti (faqat shu brauzerda; havolani o'sha manzilda yangilash uchun), folder — qaysi papkadan ulashilgan
export type ShareHist = { url: string; title?: string; code?: string | null; ts: number; count?: number; key?: string; folder?: string };
export const SHARE_HIST_KEY = 'lh_my_shares_v2';
export function getShareHistory(): ShareHist[] {
  try { return JSON.parse(localStorage.getItem(SHARE_HIST_KEY) || '[]'); } catch (e) { return []; }
}
export function saveShareHistory(entries: ShareHist[]) {
  try { localStorage.setItem(SHARE_HIST_KEY, JSON.stringify(entries.slice(0, 30))); } catch (e) { /* */ }
  listsUi.setState(s => ({ histVer: s.histVer + 1 }));
}
export function addShareToHistory(entry: ShareHist) {
  const all = getShareHistory();
  const old = all.find(h => h.url === entry.url);
  const hist = all.filter(h => h.url !== entry.url);
  // Yangilashda eski yozuvdagi kalit/papka yo'qolmasin
  hist.unshift({ ...(old?.key ? { key: old.key } : {}), ...(old?.folder ? { folder: old.folder } : {}), ...entry });
  saveShareHistory(hist);
}
/** Shu brauzer tahrirlay oladigan (kaliti bor) ulashilgan havolalar */
export const editableShares = () => getShareHistory().filter(h => h.code && h.key);

export function genShortCode(len = 8) {
  const ch = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = ''; for (let i = 0; i < len; i++) s += ch[Math.floor(Math.random() * ch.length)]; return s;
}

/** Ro'yxatni shu brauzerda yaratgan odam (ulashgan ro'yxatlari tarixida bor) — sonlarni faqat u ko'radi */
export function isMyShare(code: string | null | undefined) {
  return !!code && getShareHistory().some(h => h.code === code);
}
const isBot = () => navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent);

// Resurs ulashilgan ro'yxatdan (yoki undan saqlangan shaxsiy ro'yxatdan) ochildi: bir sessiyada bir marta,
// botlar va ro'yxat egasining o'zi sanalmaydi
export function slCount(code: string, idx: number, src?: string) {
  try {
    if (!/^[a-z0-9_-]{4,32}$/i.test(code || '') || !(idx >= 0 && idx < 500)) return;
    if (isBot()) return;
    if (isMyShare(code)) return;
    const key = 'slc:' + code + ':' + idx;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    track({ e: 'list_item', id: code, idx: idx | 0, src: src === 'saved' ? 'saved' : 'link' }).catch(() => {});
  } catch (e) { /* */ }
}
// Ro'yxat papka qilib saqlandi: bir brauzerdan bir marta, egasining o'zi sanalmaydi
export function slSaved(code: string) {
  try {
    if (!/^[a-z0-9_-]{4,32}$/i.test(code || '') || isMyShare(code)) return;
    if (isBot()) return;
    const key = 'sls:' + code;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    track({ e: 'list_save', id: code }).catch(() => {});
  } catch (e) { /* */ }
}

/** shared_lists qatori: ma'lumot + ko'rishlar + kliklar. Topilmasa null (tarmoq xatosida throw) */
export async function fetchSharedList(code: string): Promise<{ data: SharedData; views: number; clicks: unknown } | null> {
  const row = await getSharedList(code);
  if (!row) return null;
  const raw = row.data;
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return data ? { data, views: row.views || 0, clicks: row.item_clicks } : null;
}
export const incrementListViews = (code: string) => track({ e: 'list_view', id: code }).catch(() => {});
export const insertSharedList = (code: string, data: unknown) => createSharedList(code, JSON.stringify(data));
export const updateSharedListLink = (code: string, key: string, data: unknown) => updateSharedList(code, key, JSON.stringify(data));
export const fetchShareViews = (ids: string[]) => getShareViews(ids);
/** Papka manbasi (src: share-<kod>) bo'yicha nom → ro'yxatdagi o'rni (asl _slIndex) */
const _slIdxCache: Record<string, Promise<Record<string, number>>> = {};
export function slIndex(code: string, unEnt: (s: unknown) => string) {
  if (!_slIdxCache[code]) _slIdxCache[code] = getSharedList(code)
    .then(row => {
      const raw = row ? row.data : null;
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const map: Record<string, number> = {};
      ((data && data.items) || []).forEach((it: Item, i: number) => { const k = unEnt(it.n || '').trim().toLowerCase(); if (k && !(k in map)) map[k] = i; });
      return map;
    }).catch(() => ({}));
  return _slIdxCache[code];
}

/** Ulashilgan ro'yxat oynasini ochish (asl showListPage) */
export function showListPage(data: SharedData, code: string | null, views: number) {
  listsUi.setState({ sl: { data, code, views, n: Date.now() } });
}
