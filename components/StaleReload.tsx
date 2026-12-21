'use client';
// Eski ochiq oynani yangilash: Telegram / Instagram ichki brauzeri yig'ilgan oynani kunlab saqlaydi va qayta ochilganda
// sahifani yangilamaydi — foydalanuvchi saytning eski versiyasini ko'radi (2026-12-21: telefonda ☰ menyu yo'q edi).
// Sahifa 3 soatdan ko'p fonda turib qayta ko'rinsa — bir marta yangilanadi (forma to'ldirilayotgan bo'lsa yangilanmaydi).
import { useEffect } from 'react';

const MAX_HIDDEN = 3 * 3600e3;

export default function StaleReload() {
  useEffect(() => {
    let hiddenAt = 0;
    const loaded = Date.now();
    const busy = () => {
      const a = document.activeElement as HTMLInputElement | null;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.value) return true;
      return !!document.querySelector('[role=dialog] input:not([type=hidden])');
    };
    const on = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      if ((away > MAX_HIDDEN || Date.now() - loaded > 24 * 3600e3) && navigator.onLine && !busy()) location.reload();
    };
    document.addEventListener('visibilitychange', on);
    const show = (e: PageTransitionEvent) => { if (e.persisted && Date.now() - loaded > MAX_HIDDEN) location.reload(); };
    addEventListener('pageshow', show);
    return () => { document.removeEventListener('visibilitychange', on); removeEventListener('pageshow', show); };
  }, []);
  return null;
}
