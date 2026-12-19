// "Homiy" (Featured) joylashuv: pullik resurs o'z bo'limi tepasida va qidiruvda birinchi turadi.
// Ma'lumot: site_resources.sponsored_until (YYYY-MM-DD, Toshkent vaqti bilan shu kun oxirigacha) → Item.sp;
// sponsored_home = true ("Bosh sahifa" tarifi) → Item.spH: bosh sahifadagi "Homiylar" qatorida ham turadi.
// Muddat tugagach o'zi o'chadi — hech kim qo'lda olib tashlamaydi.
import type { Item } from './types';
import { tashkentToday } from './news';

/** Bir bo'limda ko'pi bilan nechta homiy joy */
export const SPONSOR_SLOTS = 3;

export function sponsoredActive(sp: unknown, today = tashkentToday()): sp is string {
  return typeof sp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp) && sp >= today;
}

/** Faqat lokal ko'rish uchun (productionda ishlamaydi): ?homiy=Nom1,Nom2 — bo'lim tepasi, ?bosh=Nom — bosh sahifa ham.
 *  Serverda (statik bo'lim sahifalari) — DEV_HOMIY / DEV_HOMIY_BOSH muhit o'zgaruvchilari */
const previews: Record<string, Set<string>> = {};
function sponsorPreview(kind: 'homiy' | 'bosh'): Set<string> {
  if (previews[kind]) return previews[kind];
  const set = previews[kind] = new Set<string>();
  if (process.env.NODE_ENV !== 'production') {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get(kind)
      : kind === 'bosh' ? process.env.DEV_HOMIY_BOSH : process.env.DEV_HOMIY;
    if (q) q.split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(n => set.add(n));
  }
  return set;
}

/** Bosh sahifa tarifi: bosh sahifada (va bo'lim tepasida) */
export const isHomeSponsored = (i: Pick<Item, 'n' | 'sp' | 'spH' | 'isCustom'>, today?: string) =>
  !i.isCustom && ((!!i.spH && sponsoredActive(i.sp, today)) || sponsorPreview('bosh').has(String(i.n).toLowerCase()));

/** Bo'lim tepasi (ikkala pullik tarif ham) */
export const isSponsored = (i: Pick<Item, 'n' | 'sp' | 'spH' | 'isCustom'>, today?: string) =>
  !i.isCustom && (sponsoredActive(i.sp, today) || sponsorPreview('homiy').has(String(i.n).toLowerCase()) || isHomeSponsored(i, today));

/** Ro'yxatni ikkiga ajratadi: homiylar (ko'pi bilan SPONSOR_SLOTS, muddati uzoqrog'i emas — kiritilgan tartibda) va qolganlari */
export function splitSponsored<T extends Pick<Item, 'n' | 'sp' | 'spH' | 'isCustom'>>(items: T[], today?: string): [T[], T[]] {
  const sp: T[] = [];
  const rest: T[] = [];
  for (const i of items) (sp.length < SPONSOR_SLOTS && isSponsored(i, today) ? sp : rest).push(i);
  return [sp, rest];
}
