// "Yangi" belgisi (admin paneldan resursga qo'yiladi: site_resources.news*, muddat news_until gacha).
// Faol bo'lsa: kartada "Yangi" belgisi + qisqa eslatma, resurs o'z kategoriyasida eng tepada turadi.
import type { Item } from './types';

export type News = {
  /** eslatma (shu tilda; o'zbekcha katalogda — o'zbekcha) */
  t: string;
  ru?: string;
  en?: string;
  /** oxirgi kun, YYYY-MM-DD (Toshkent vaqti bilan shu kun oxirigacha) */
  u: string;
  /** qo'yilgan vaqt (ISO) — bir nechta yangi bo'lsa, eng yangisi tepada */
  a?: string;
};

/** Bugungi sana Toshkent vaqti bilan, YYYY-MM-DD */
export const tashkentToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tashkent' });

export function newsActive(nw: unknown, today = tashkentToday()): nw is News {
  const n = nw as News | undefined;
  return !!n && typeof n.t === 'string' && !!n.t.trim() && typeof n.u === 'string' && n.u >= today;
}

/** Tepaga chiqadimi: "taklif" tegi bor resurs (Takliflar'dan o'z bo'limiga ko'chgan) "Yangi" belgisini saqlaydi, lekin joyida turadi */
export const newsOnTop = (i: Pick<Item, 'nw' | 't'>, today?: string) => newsActive(i.nw, today) && !i.t?.includes('taklif');

/** Faol eslatma matni (yoki ''), tanlangan tilda; tarjimasi bo'lmasa — o'zbekcha */
export function newsText(i: Pick<Item, 'nw'>, lang: 'uz' | 'ru' | 'en' = 'uz', today?: string) {
  const n = i.nw;
  if (!newsActive(n, today)) return '';
  return (lang !== 'uz' && n[lang]) || n.t;
}

/** Faol "Yangi" resurslar oldinga (eng yangisi birinchi), qolganlari o'z tartibida */
export function newsFirst<T extends Pick<Item, 'nw'>>(items: T[], today = tashkentToday()): T[] {
  const on = items.filter(i => newsOnTop(i, today));
  if (!on.length) return items;
  on.sort((a, b) => String((b.nw as News).a || '').localeCompare(String((a.nw as News).a || '')));
  return [...on, ...items.filter(i => !on.includes(i))];
}
