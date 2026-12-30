'use client';
// Shaxsiy ro'yxat, Saqlanganlar va "Kun tartibim" faqat kirganlar uchun. Akkaunt yoqilmagan saytda (ACCOUNT bo'sh) hammasi ochiq qoladi.
import { useSyncExternalStore } from 'react';
import { ACCOUNT_WAYS } from '@/lib/nav-menu';
import { getState, subscribe } from './saved';

export const OPEN = 'el-acc-open';
export const openAccount = () => window.dispatchEvent(new Event(OPEN));
/** Kirmagan: shaxsiy bo'limlar yopiq */
export const locked = () => { const s = getState(); return ACCOUNT_WAYS.length > 0 && !s.user && !s.off; };
export const useLocked = () => useSyncExternalStore(subscribe, locked, () => false);

// Kirmagan odam boshlagan ish (yurakcha, yangi ish) kirgach o'zi oxiriga yetadi. Google boshqa sahifaga olib ketadi, shuning uchun sessionStorage
const WANT = 'el_acc_want';
export function askFor(kind: 'fav' | 'plan', value: string) {
  try { sessionStorage.setItem(WANT, JSON.stringify([kind, value, Date.now()])); } catch { /* xotira yopiq */ }
  openAccount();
}
export const dropWant = () => { try { sessionStorage.removeItem(WANT); } catch { /* */ } };
/** Kirgandan keyin bir marta beriladi. Qaytaradi: kuzatishni to'xtatish */
export function onWant(kind: 'fav' | 'plan', run: (value: string) => void) {
  const f = () => {
    if (!getState().user) return;
    try {
      const w = JSON.parse(sessionStorage.getItem(WANT) || 'null');
      if (!Array.isArray(w) || w[0] !== kind) return;
      sessionStorage.removeItem(WANT);
      if (Date.now() - w[2] < 900_000 && typeof w[1] === 'string') run(w[1]);
    } catch { /* */ }
  };
  f();
  return subscribe(f);
}
