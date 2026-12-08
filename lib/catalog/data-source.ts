// Katalog ma'lumoti: brauzerda — /catalog-data/<til>.js yuklagan window.__ELINK_DATA (layout'da beforeInteractive),
// serverda (SSR) — CatalogPage qo'ygan globalThis.__ELINK_SSR[til]. Shunday qilib katalog HTML/RSC ichiga
// qo'shilmaydi (asl sahifa ham katalogni alohida data.js dan olardi).
import type { Category } from '@/lib/types';
import type { Lang } from '@/lib/i18n/core';

type G = typeof globalThis & { __ELINK_DATA?: Category[]; __ELINK_SSR?: Partial<Record<Lang, Category[]>> };

export function setSsrCatalog(lang: Lang, data: Category[]) {
  const g = globalThis as G;
  (g.__ELINK_SSR ||= {})[lang] = data;
}

export function readCatalog(lang: Lang): Category[] {
  const g = globalThis as G;
  if (typeof window !== 'undefined') return Array.isArray(g.__ELINK_DATA) ? g.__ELINK_DATA : [];
  return (g.__ELINK_SSR && g.__ELINK_SSR[lang]) || [];
}

/** 404 sahifasi brauzerda chiziladi va layout'dagi beforeInteractive skript u yerda ishlamaydi — faylni o'zi yuklaydi */
export function whenCatalog(lang: Lang): Promise<Category[]> {
  const g = globalThis as G;
  if (Array.isArray(g.__ELINK_DATA)) return Promise.resolve(g.__ELINK_DATA);
  return new Promise(res => {
    addEventListener('elink-data', () => res(g.__ELINK_DATA || []), { once: true });
    const el = document.createElement('script');
    el.src = '/catalog-data/' + lang + '.js';
    el.onerror = () => res([]);
    document.head.appendChild(el);
  });
}
