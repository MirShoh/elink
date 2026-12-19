// "Rasmiy" (ko'k ✓) belgisi 2026-12-19 dan faqat: (1) davlat tashkilotlari — "Davlat xizmatlari" (gov_uz) bo'limidagi
// barcha resurslar; (2) "Bosh sahifa" ($9.99) homiyligi faol resurslar — muddat tugasa belgi ham yo'qoladi.
// Bazadagi verified qiymati o'zgarmaydi (admin panelda avvalgidek) — bu faqat saytda ko'rsatish qoidasi.
import type { Category, Item } from './types';
import { isHomeSponsored } from './sponsored';

export const VERIFIED_CATS = new Set(['gov_uz']);
const cache = new WeakMap<Category[], Set<string>>();

/** Davlat bo'limidagi resurs nomlari (kichik harfda); bir xil data uchun bir marta hisoblanadi */
export function govNames(data: Category[]): Set<string> {
  let s = cache.get(data);
  if (!s) {
    s = new Set();
    for (const c of data) if (VERIFIED_CATS.has(c.id)) for (const i of c.items || []) if (i && i.n) s.add(String(i.n).toLowerCase());
    cache.set(data, s);
  }
  return s;
}

export const showVerified = (data: Category[], i: Pick<Item, 'n' | 'sp' | 'spH' | 'isCustom'>) =>
  !i.isCustom && (govNames(data).has(String(i.n || '').toLowerCase()) || isHomeSponsored(i));
