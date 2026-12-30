'use client';
// Yangi yil kechasi salyuti: har tashrifda bir marta o'zi chiqadi, yarim tunda (sahifa ochiq bo'lsa) 10 soniyalik sanoq bilan.
// Tugmasi bilan qayta otiladi. Qorni o'chirgan (lh_ny_off) yoki "kamroq harakat" tanlagan odamga o'zi chiqmaydi.
// Test va lokal manzilda kun kutilmaydi; ?salyut=sanoq — yarim tunni oldindan ko'rish.
import '@/styles/sale.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { COUNT_S, SALYUT, salyutPhase, untilCount, type Phase } from '@/lib/salyut';

const LABEL: Record<Lang, string> = { uz: 'Salyut otish', ru: 'Запустить салют', en: 'Launch fireworks' };
// Salyutda "2027" chiqqan bo'ladi, shuning uchun "kirib kelgan" (aksiya matnidagi "kirib kelayotgan" emas)
const WISH: Record<Lang, string> = { uz: 'Kirib kelgan yangi yilingiz bilan!', ru: 'С наступившим Новым годом!', en: 'Happy New Year!' };
const SOUND: Record<Lang, [string, string]> = { uz: ['Ovozni yoqish', "Ovozni o'chirish"], ru: ['Включить звук', 'Выключить звук'], en: ['Sound on', 'Sound off'] };
const SKIP = /\/(sponsor|planner)\/|^\/share-/;   // ish oynalari va hisobotda o'zi chiqmaydi
const MID = Date.parse(SALYUT.midnight);
const countWords = (n: number) => [...Array.from({ length: n }, (_, i) => String(n - i)), '2027'];

export default function Salyut({ lang }: { lang: Lang }) {
  const [phase, setPhase] = useState<Phase>('off');
  const stop = useRef<(() => void) | null>(null), busy = useRef(false), alive = useRef(true);

  const play = useCallback(async (count = 0, loud?: HTMLAudioElement) => {
    if (busy.current) { if (!count) return; stop.current?.(); }
    busy.current = true;
    try {
      const { runSalyut } = await import('./salyut-show');
      if (!alive.current) return;
      stop.current = runSalyut({ words: count ? countWords(count) : ['2027'], count: count > 0, wish: WISH[lang] || WISH.uz, loud, sound: SOUND[lang] || SOUND.uz, onEnd: () => { busy.current = false; stop.current = null; } });
    } catch { busy.current = false; }
  }, [lang]);

  useEffect(() => {
    alive.current = true;
    if (!('WebGL2RenderingContext' in window)) return;   // juda eski qurilma: tugma ham chiqmaydi
    const preview = !/^(www\.)?elink\.uz$/.test(location.hostname);
    const now0 = Date.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || now0 >= Date.parse(SALYUT.until) || (!preview && Date.parse(SALYUT.from) - now0 > 864e5)) return;
    let demo = preview && new URLSearchParams(location.search).get('salyut') === 'sanoq';
    let quiet = SKIP.test(location.pathname) || location.hash.startsWith('#import') || !!new URLSearchParams(location.search).get('list');
    try { quiet ||= localStorage.getItem('lh_ny_off') === '1'; } catch { /* */ }
    const seen = (p: Phase, set = false) => { try { const k = 'el_salyut_' + p; if (set) sessionStorage.setItem(k, '1'); return !!sessionStorage.getItem(k); } catch { return true; } };
    let s = 0, counted = false, tm2: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = Date.now(); let p = salyutPhase(now);
      if (p === 'off' && preview && now < MID) p = 'eve';
      setPhase(p);
      if (p === 'off' || document.visibilityState === 'hidden') return;
      if (++s < 2 || quiet) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
      if (document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]:not(.hidden)')) return;
      if (demo) { demo = false; seen(p, true); void play(COUNT_S); return; }
      if (p === 'eve' && untilCount(now) === null) {
        // Raqamlar soat bilan bir vaqtda almashsin: keyingi to'liq soniyada boshlanadi
        const rem = (MID - now) / 1000, n = Math.floor(rem);
        if (counted || n < 2) return;
        counted = true; seen('new', true); seen('eve', true);
        tm2 = setTimeout(() => void play(n), (rem - n) * 1000);
      } else if (!seen(p) && !(p === 'eve' && MID - now < 45_000)) { seen(p, true); void play(); }   // yarim tunga oz qolgan bo'lsa sanoqni kutadi
    };
    tick();
    const tm = setInterval(tick, 1000);
    return () => { alive.current = false; clearInterval(tm); clearTimeout(tm2); stop.current?.(); };
  }, [play]);

  // Ovoz bosilgan zahoti boshlanadi (telefon brauzerlari faqat shunga ruxsat beradi), tomosha uni o'z vaqtiga moslaydi
  const fire = () => {
    if (busy.current) return;
    const a = new Audio('/sounds/salyut-eve.m4a'); a.play().catch(() => { });
    void play(0, a);
  };
  if (phase === 'off') return null;
  return (
    <button type="button" className="ny-btn on sal-btn" onClick={fire} aria-label={LABEL[lang]} title={LABEL[lang]}>
      <svg viewBox="-12 -12 24 24" width="20" height="20" fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path stroke="#f59e0b" d="M0-4.5V-10M0 4.5V10M4.5 0H10M-4.5 0H-10" /><path stroke="#a855f7" d="M3.2-3.2 6.6-6.6M-3.2 3.2-6.6 6.6M3.2 3.2 6.6 6.6M-3.2-3.2-6.6-6.6" />
      </svg>
    </button>
  );
}
