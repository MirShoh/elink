'use client';
// Yangi yil tabrigi va aksiya oynasi: har brauzerda bir marta, sahifa ochilgach bir necha soniyadan keyin, tinch paytda.
// Boshqa e'lon oynalari (lib/promo-queue.ts) shu oynadan keyin kamida 7 kun kutadi.
import '@/styles/sale.css';
import { useEffect, useRef, useState } from 'react';
import { P, type Lang } from '@/lib/i18n/core';
import { PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import { deferPromos } from '@/lib/promo-queue';
import { NEWS_NOW } from '@/lib/account/news';
import { SALE_POP_KEY, SALE_TEXT } from '@/lib/sale';
import NyDecor from './NyDecor';
import Price from './Price';

const WAIT_S = 5;
const SKIP = /\/(advertise|sponsor|terms|planner)\/|^\/share-/;   // reklama sahifasida taklif o'zi ko'rinadi; qolganlari — ish oynalari
const PLANS: ListingPlan[] = ['featured', 'fast'];

/** needIntro — katalogda: avval tanishtiruv oynasi ko'rilgan bo'lsin */
export default function SalePopup({ lang, needIntro = false }: { lang: Lang; needIntro?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const x = SALE_TEXT[lang] || SALE_TEXT.uz, pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;

  useEffect(() => {
    if (!document.documentElement.classList.contains('sale')) return;
    const seen = () => { try { return !!localStorage.getItem(SALE_POP_KEY); } catch { return true; } };
    if (seen()) return;
    if (location.pathname.includes('/advertise/')) { try { localStorage.setItem(SALE_POP_KEY, '1'); } catch { /* */ } return; }
    if (SKIP.test(location.pathname) || location.hash.startsWith('#import') || new URLSearchParams(location.search).get('list')) return;
    let s = 0;
    const tm = setInterval(() => {
      if (document.visibilityState === 'hidden' || ++s < WAIT_S) return;
      if (seen()) return clearInterval(tm);
      if (needIntro && !localStorage.getItem('lh_onboarded')) return;
      if (sessionStorage.getItem(NEWS_NOW)) return clearInterval(tm);          // shu tashrifda "eLink yangilandi" oynasi chiqdi: ikkita oyna ketma-ket bo'lmasin
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;   // yozayotgan odamga xalaqit bermaydi
      if (document.querySelector('.salyut,dialog[open],[role="dialog"][aria-modal="true"]:not(.hidden)')) return;
      clearInterval(tm);
      try { localStorage.setItem(SALE_POP_KEY, '1'); } catch { return; }
      deferPromos();
      setOpen(true);
    }, 1000);
    return () => clearInterval(tm);
  }, [needIntro]);
  useEffect(() => { if (open && !ref.current?.open) ref.current?.showModal(); }, [open]);

  if (!open) return null;
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} role="dialog" aria-modal="true" aria-labelledby="salepopT" className="salepop" onClose={() => setOpen(false)} onClick={e => { if (e.target === ref.current) close(); }}>
      <div className="salepop-in">
        <button type="button" className="salepop-x" onClick={close} aria-label={x.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
        <div className="salepop-top">
          <NyDecor />
          <span className="ny-gold salepop-y" aria-hidden="true">2027</span>
          <h2 id="salepopT"><span className="sale-soon">{x.soon}</span><span className="sale-now">{x.now}</span></h2>
          {/* Qorli tepaliklar — pastki qismga o'tish */}
          <svg className="salepop-hill" viewBox="0 0 420 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20Q70-4 160 16T320 14T420 10V34H0Z" fill="currentColor" opacity=".35" /><path d="M0 26Q90 8 200 24T420 20V34H0Z" fill="currentColor" /></svg>
        </div>
        <div className="salepop-b">
        <p>{x.wish}</p>
        <div className="salepop-offer">
          <b>{x.offer}</b>
          <ul>{PLANS.map(p => <li key={p}><span>{pt.items[p][0]}<small>{pt.perMonth}</small></span><b><Price plan={p} lang={lang} /></b></li>)}</ul>
        </div>
        <a className="salepop-go" href={P(lang, '/advertise/')}>{x.go}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></a>
        <button type="button" className="salepop-later" onClick={close}>{x.later}</button>
        </div>
      </div>
    </dialog>
  );
}
