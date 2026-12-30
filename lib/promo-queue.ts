// E'lon oynalari navbati (Community, reklama). Har oyna brauzerda bir marta, ketma-ket va orada tanaffus bilan chiqadi:
//  1-kun — faqat tanishtiruv; 2-tashrif kunidan — Community; undan kamida 7 kun keyin — reklama.
// Sahifa ochilishi bilan emas: odam saytdan 40 soniya foydalangach, yozmayotgan va boshqa oyna ochiq bo'lmagan tinch paytda.
import { useEffect, useRef } from 'react';

export type PromoState = { days: number; day: string; last: number };   // nechta har xil kuni kirgan, oxirgi kun, oxirgi e'lon vaqti
export type PromoRule = { key: string; after: string[]; minDays: number };

export const GAP_MS = 7 * 864e5;
export const ACTIVE_S = 40;   // sahifada shuncha soniya faol bo'lgach
export const QUIET_MS = 3000; // oxirgi harakatdan keyin shuncha tinchlik
const STATE = 'el_promo';

export const COMMUNITY: PromoRule = { key: 'el_cm_promo', after: ['lh_onboarded'], minDays: 2 };
export const ADVERTISE: PromoRule = { key: 'el_ad_promo', after: ['lh_onboarded', 'el_cm_promo'], minDays: 3 };

export function visited(s: Partial<PromoState> | null, today: string): PromoState {
  const p = { days: Number(s?.days) || 0, day: String(s?.day || ''), last: Number(s?.last) || 0 };
  return p.day === today ? p : { ...p, day: today, days: p.days + 1 };
}
/** Shu e'lon navbati keldimi (get — localStorage o'quvchi) */
export function isDue(r: PromoRule, s: PromoState, get: (k: string) => string | null, now: number): boolean {
  return !get(r.key) && r.after.every(k => !!get(k)) && s.days >= r.minDays && now - s.last >= GAP_MS;
}

const read = (): PromoState => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STATE) || 'null'); } catch { /* buzilgan yozuv — boshidan */ }
  const d = new Date();
  return visited(s, `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
};
/** Navbatdan tashqari oyna (bayram tabrigi) ko'rsatildi — keyingi e'lonlar odatdagi tanaffusni undan sanaydi */
export const deferPromos = () => { try { localStorage.setItem(STATE, JSON.stringify({ ...read(), last: Date.now() })); } catch { /* private mode */ } };
export const markPromo = (key: string) => { try { localStorage.setItem(key, '1'); } catch { /* private mode */ } };

/** show — navbat kelganda bir marta chaqiriladi. link — e'lon olib boradigan manzil: uni o'zi ochgan odamga e'lon kerak emas */
export function usePromo(rule: PromoRule, link: string | null, show: () => void) {
  const cb = useRef(show);
  cb.current = show;
  useEffect(() => {
    if (!link) return;
    try {
      const s = read();
      localStorage.setItem(STATE, JSON.stringify(s));
      if (localStorage.getItem(rule.key)) return;
      if (location.hash.startsWith('#import') || location.pathname.startsWith('/share-') || new URLSearchParams(location.search).get('list')) return;
    } catch { return; }

    let active = 0, touched = Date.now();
    const evs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'];
    const onAct = () => { touched = Date.now(); };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (a && (a as HTMLAnchorElement).href.includes(link)) { markPromo(rule.key); stop(); }
    };
    const tm = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const quiet = Date.now() - touched;
      if (quiet < 15_000) active++;                                       // sahifa ochiq qolib ketgan vaqt sanalmaydi
      if (active < ACTIVE_S || quiet < QUIET_MS || quiet > 60_000) return;
      const f = document.activeElement;
      if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return;       // yozayotgan odamga xalaqit bermaydi
      if (document.querySelector('.salyut,[role="dialog"][aria-modal="true"]:not(.hidden)')) return;
      try {
        const s = read();
        if (localStorage.getItem(rule.key)) return stop();                // boshqa tabda ko'rsatilgan
        if (!isDue(rule, s, k => localStorage.getItem(k), Date.now())) return;
        // Ko'rsatilgan payti belgilanadi — yopmasdan chiqib ketsa ham qayta chiqmaydi
        localStorage.setItem(rule.key, '1');
        localStorage.setItem(STATE, JSON.stringify({ ...s, last: Date.now() }));
      } catch { return stop(); }
      stop();
      cb.current();
    }, 1000);
    function stop() {
      clearInterval(tm);
      evs.forEach(e => document.removeEventListener(e, onAct, true));
      document.removeEventListener('click', onClick, true);
    }
    evs.forEach(e => document.addEventListener(e, onAct, { capture: true, passive: true }));
    document.addEventListener('click', onClick, true);
    return stop;
  }, [rule, link]);
}
