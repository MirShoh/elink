'use client';
// Sahifa tepasidagi Yangi yil tabrigi va aksiya chizig'i. Ko'rinishi <html class="sale-bar"> ga bog'liq (lib/sale.ts),
// shuning uchun ochilishda sahifa sakramaydi. Yopilsa, shu brauzerda qayta chiqmaydi.
import '@/styles/sale.css';
import { P, type Lang } from '@/lib/i18n/core';
import { SALE_KEY, SALE_TEXT } from '@/lib/sale';

export default function SaleBar({ lang }: { lang: Lang }) {
  const x = SALE_TEXT[lang] || SALE_TEXT.uz;
  const close = () => {
    document.documentElement.classList.remove('sale-bar');
    try { localStorage.setItem(SALE_KEY, '1'); } catch { /* private mode */ }
  };
  return (
    <aside className="salebar" aria-label={x.until}>
      <a href={P(lang, '/advertise/')}>
        <i className="fa-solid fa-gift" aria-hidden="true" />
        <span className="salebar-t"><b><span className="sale-soon">{x.soon}</span><span className="sale-now">{x.now}</span></b> <span className="salebar-l">{x.offer}</span><span className="salebar-s">{x.short}</span></span>
        <span className="salebar-go">{x.go}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></span>
      </a>
      <button type="button" onClick={close} aria-label={x.close} title={x.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
    </aside>
  );
}
