'use client';
// Butun sayt uchun bitta yuklanish chizig'i: ichki havola bosilib, sahifa kechiksa, tepada ko'rinadi (styles/account.css → #elBar)
import { useEffect } from 'react';

export default function NavBusy() {
  useEffect(() => {
    const c = document.documentElement.classList;
    let tm = 0, end = 0;
    const clear = () => { clearTimeout(tm); clearTimeout(end); c.remove('el-nav'); };
    const on = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
      if (a.pathname + a.search === location.pathname + location.search) return;
      clear();
      tm = window.setTimeout(() => c.add('el-nav'), 150);   // tez ochilsa ko'rinmaydi
      end = window.setTimeout(clear, 20_000);               // o'tish bekor qilingan bo'lsa
    };
    document.addEventListener('click', on); window.addEventListener('pageshow', clear);
    return () => { clear(); document.removeEventListener('click', on); window.removeEventListener('pageshow', clear); };
  }, []);
  return <div id="elBar" aria-hidden="true" />;
}
