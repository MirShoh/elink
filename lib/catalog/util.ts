// Katalog ilovasining kichik yordamchilari (asl core.js / render.js dagi umumiy funksiyalar)
import type { Category, Item } from '@/lib/types';

export function safeParse<T>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (e) {
    return fallback;
  }
}

// HTML belgilarini (&#39; &amp; ...) oddiy matnga qaytaradi. Katalog tavsiflari shunday saqlangan,
// shaxsiy ro'yxatga ko'chganda ikki marta qochirilib "Ta&#39;lim" bo'lib ko'rinardi.
export function unEnt(s: unknown): string {
  let v = String(s == null ? '' : s);
  for (let i = 0; i < 2 && /&(#39|#x27|quot|amp|lt|gt|nbsp);/.test(v); i++)
    v = v.replace(/&(#39|#x27|quot|amp|lt|gt|nbsp);/g, (m, k) => ({ '#39': "'", '#x27': "'", quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ' } as Record<string, string>)[k]);
  return v;
}

// Papka / ro'yxat nomi: HTML teglarini (<b>, <i> ...) va ortiqcha bo'shliqni olib tashlaydi.
// Nomlar sahifaga doim xavfsiz (matn sifatida) chiqadi, shuning uchun teg yozilsa "<b>foydali</b>" bo'lib ko'rinardi.
export function cleanName(s: unknown, max = 40): string {
  return unEnt(s).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function getDomain(url: unknown): string { try { return new URL(String(url)).hostname.replace('www.', ''); } catch (e) { return ''; } }
export function hostOf(u: unknown): string { try { return new URL(String(u)).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } }

export function getFallbackColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const colors = ['ef4444', 'f97316', 'f59e0b', '10b981', '14b8a6', '06b6d4', '3b82f6', '6366f1', '8b5cf6', 'd946ef', 'f43f5e'];
  return colors[Math.abs(hash) % colors.length];
}

export const PALETTES: [string, string][] = [
  ['#6366f1', '#8b5cf6'], ['#ec4899', '#f97316'], ['#06b6d4', '#6366f1'],
  ['#10b981', '#06b6d4'], ['#f59e0b', '#ef4444'], ['#8b5cf6', '#ec4899'],
  ['#14b8a6', '#3b82f6'], ['#f97316', '#fbbf24'], ['#d946ef', '#6366f1'],
  ['#ef4444', '#f97316'], ['#84cc16', '#10b981'], ['#a855f7', '#ec4899'],
  ['#0ea5e9', '#06b6d4'], ['#f43f5e', '#fb7185'], ['#7c3aed', '#4f46e5'],
  ['#059669', '#84cc16'], ['#ea580c', '#f59e0b'], ['#be185d', '#9333ea'],
  ['#0284c7', '#0ea5e9'], ['#16a34a', '#15803d'], ['#dc2626', '#b91c1c'],
  ['#7c3aed', '#c026d3'], ['#0891b2', '#0e7490'], ['#ca8a04', '#b45309'],
];
/** Nomdan barqaror rang juftligi (logo topilmasa — gradient globus) */
export function paletteFor(name: unknown): [string, string] {
  let hash = 0;
  const s = String(name || '');
  for (let i = 0; i < s.length; i++) hash = s.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function globeSVG(c1: string) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${c1}"/>` +
    `<circle cx="32" cy="32" r="18" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.2"/>` +
    `<line x1="14" y1="32" x2="50" y2="32" stroke="rgba(255,255,255,0.7)" stroke-width="1.7"/>` +
    `<line x1="32" y1="14" x2="32" y2="50" stroke="rgba(255,255,255,0.7)" stroke-width="1.7"/>` +
    `<path d="M32 14 Q20 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.7"/>` +
    `<path d="M32 14 Q44 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.7"/>` +
    `</svg>`
  )}`;
}

export const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const isMobileUA = () => typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Katalogdagi jami resurslar (shaxsiy ro'yxatsiz) */
export const totalOf = (data: Category[]) => data.reduce((a, c) => c.id !== 'my_apps' ? a + c.items.length : a, 0);

export function findItem(data: Category[], name: string): Item | null {
  for (const c of data) for (const i of c.items) if (i.n === name) return i;
  return null;
}

/** Nusxa olish: clipboard bo'lmasa — eski usul */
export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const t = document.createElement('input'); t.value = text;
    document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t);
  }
}

export const MAX_HIST = 5;
export const FILTERS = [
  { id: 'bepul', label: 'Bepul', icon: 'fa-solid fa-check-circle', color: 'emerald' },
  { id: 'mobil', label: 'Ilova', icon: 'fa-solid fa-mobile-screen-button', color: 'sky' },
  { id: 'web', label: 'Veb', icon: 'fa-solid fa-globe', color: 'blue' },
];
export const CAT_TITLES: Record<string, string> = {
  home: 'Bosh sahifa',
  all: 'Barcha resurslar',
  favorites: 'Saqlanganlar',
  my_apps: "Shaxsiy ro'yxat",
  collections: 'Tavsiyalar',
};
