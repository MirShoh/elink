'use client';
// Ommabop qatori, oxirgi ochilganlar, yopishqoq bo'lim paneli, aylantirish ko'rsatkichi va "tepaga" tugmasi
// (asl render.js → renderTrending, setupTrendingScroll, renderRecent, setupScroll; widgets.js BLOK 4)
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Category, Item } from '@/lib/types';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import ItemIcon from './ItemIcon';
import { openUrl } from './bits';
import { isHomeSponsored } from '@/lib/sponsored';
import { countSponsorViews } from '@/lib/sponsor-views';

/** Tepadagi yopishqoq qator. 2026-12-19 gacha "Ommabop" (eng ko'p klik) edi — endi "Homiylar": "Bosh sahifa" tarifini
 *  sotib olganlar (bo'limdan qat'i nazar). Homiy yo'q bo'lsa qator ko'rinmaydi. Tartib har kirishda tasodifiy */
export function Trending() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const cq = useCatalog(s => s.cq);
  const data = useCatalog(s => s.data);
  const gridRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const [top, setTop] = useState<(Item & { _cat: Category })[]>([]);
  useEffect(() => {
    const all: (Item & { _cat: Category })[] = [];
    const seen = new Set<string>();
    data.forEach(c => {
      if (c.id !== 'my_apps') c.items.forEach(i => { if (!seen.has(i.n) && isHomeSponsored(i)) { seen.add(i.n); all.push({ ...i, _cat: c }); } });
    });
    for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
    setTop(all.slice(0, 7));
    if (window.matchMedia('(min-width: 768px)').matches) countSponsorViews(all.slice(0, 7).map(i => i.n));
  }, [data]);
  const hidden = !!(cq && cq.trim()) || !top.length;

  // Tepa panel (.ct-bar) ham yopishqoq: shu qator ostida tursin, uni yopib qo'ymasin (balandlik --sp-h da)
  useEffect(() => {
    const el = boxRef.current, ms = document.getElementById('mainContent'); if (!el || !ms) return;
    const set = () => ms.style.setProperty('--sp-h', el.offsetHeight + 'px');
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); ms.style.removeProperty('--sp-h'); };
  }, []);

  // Sichqoncha chetga yaqinlashsa — qator o'zi suriladi
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const grid = gridRef.current; if (!grid) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, w = rect.width, zone = 90, maxSpeed = 5;
    cancelAnimationFrame(raf.current);
    if (x > w - zone) {
      const speed = maxSpeed * ((x - (w - zone)) / zone);
      const scroll = () => { grid.scrollLeft += speed; if (grid.scrollLeft < grid.scrollWidth - grid.clientWidth) raf.current = requestAnimationFrame(scroll); };
      raf.current = requestAnimationFrame(scroll);
    } else if (x < zone) {
      const speed = maxSpeed * ((zone - x) / zone);
      const scroll = () => { grid.scrollLeft -= speed; if (grid.scrollLeft > 0) raf.current = requestAnimationFrame(scroll); };
      raf.current = requestAnimationFrame(scroll);
    }
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div id="trendingSection" ref={boxRef} className={`${hidden ? 'hidden ' : 'hidden md:block '}sticky top-0 z-40 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-700/40 shadow-sm`}>
      <div className="max-w-screen-2xl mx-auto px-4 md:px-6 py-2.5">
        <div className="flex items-center gap-3" onMouseMove={onMove} onMouseLeave={() => cancelAnimationFrame(raf.current)}>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm" title={t('Pullik joylashuv — resurs egasi homiylik qilgan')}>
              <i className="fa-solid fa-star text-white text-[10px]" />
            </div>
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider hidden sm:inline">{t('Homiylar')}</span>
          </div>
          <div className="flex flex-nowrap overflow-x-auto gap-2.5 px-1.5 pt-1.5 pb-2 -mx-1.5 -my-1.5 no-sc flex-1" id="trendingGrid" ref={gridRef}>
            {top.map((item, idx) => {
              const rawUrl = (item.u || '').trim();
              const safeRawUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
              const isMob = item.t?.includes('mobil');
              const hasWeb = !!item.t?.includes('web');
              const click = () => {
                const s = api.getState();
                if (isMob || item.androidUrl) { s.openPlatformModal(item.n, safeRawUrl, hasWeb, true); return; }
                s.addClick(item.n); setTimeout(() => api.getState().rerenderClickFor(item.n), 50); openUrl(safeRawUrl);
              };
              return (
                <div key={item.n} onClick={click} className="trend-card trend-sp group" title={item.d}>
                  <div className="shrink-0"><ItemIcon item={item} cls="w-7 h-7 rounded-lg shadow-sm object-contain" /></div>
                  <span className="text-[11px] font-bold text-slate-800 dark:text-white">{item.n}</span>
                  <span className="badge-sp">★ {t('Homiy')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Asl renderRecent: #recentGrid sahifada yo'q bo'lgani uchun faqat bo'sh blok ko'rinadi (oxirgi ochilganlar bo'lsa).
// O'sha xatti-harakat saqlangan — kartalar chizilmaydi.
export function Recent() {
  const has = useCatalog(s => s.recentlyVisited.length > 0);
  return <div id="recentSection" className={has ? 'mb-3' : 'hidden mb-3'} style={has ? { display: 'flex' } : undefined} />;
}

const GR_MAP: Record<string, string> = {
  'from-violet-400': 'linear-gradient(to bottom,#a78bfa,#7c3aed)',
  'from-emerald-400': 'linear-gradient(to bottom,#34d399,#059669)',
  'from-sky-400': 'linear-gradient(to bottom,#38bdf8,#0284c7)',
  'from-blue-400': 'linear-gradient(to bottom,#60a5fa,#2563eb)',
  'from-orange-400': 'linear-gradient(to bottom,#fb923c,#ea580c)',
  'from-rose-400': 'linear-gradient(to bottom,#fb7185,#e11d48)',
  'from-amber-400': 'linear-gradient(to bottom,#fbbf24,#d97706)',
  'from-teal-400': 'linear-gradient(to bottom,#2dd4bf,#0d9488)',
  'from-indigo-400': 'linear-gradient(to bottom,#818cf8,#4338ca)',
  'from-pink-400': 'linear-gradient(to bottom,#f472b6,#db2777)',
  'from-cyan-400': 'linear-gradient(to bottom,#22d3ee,#0891b2)',
  'from-green-400': 'linear-gradient(to bottom,#4ade80,#16a34a)',
  'from-lime-400': 'linear-gradient(to bottom,#a3e635,#65a30d)',
  'from-fuchsia-400': 'linear-gradient(to bottom,#e879f9,#a21caf)',
  'from-purple-400': 'linear-gradient(to bottom,#c084fc,#7e22ce)',
  'from-red-400': 'linear-gradient(to bottom,#f87171,#dc2626)',
  'from-yellow-400': 'linear-gradient(to bottom,#facc15,#ca8a04)',
};
const grStyle = (el: Element | null) => {
  const parts = (el && el.className && typeof el.className === 'string' ? el.className : '').split(' ');
  for (const p of parts) if (GR_MAP[p]) return GR_MAP[p];
  return 'linear-gradient(to bottom,#8b5cf6,#ec4899)';
};

/**
 * Yopishqoq bo'lim paneli (widgets.js BLOK 4): bo'lim sarlavhasi tepadan o'tib ketganda shu bo'lim nomi va soni.
 * #appsContainer dagi h3 lar kuzatiladi (DOM o'lchovi — shuning uchun IntersectionObserver + MutationObserver).
 * Asl skript aylantirish konteynerini "mainScroll" deb qidirgani uchun ko'rsatkich chizig'i (csb-progress) hech
 * qachon to'lmasdi — o'sha ko'rinish saqlangan.
 */
export function StickyCatBar() {
  const [st, setSt] = useState<{ name: string; count: string; gr: string } | null>(null);
  useEffect(() => {
    const cont = document.getElementById('appsContainer');
    if (!cont) return;
    let observer: IntersectionObserver | null = null;
    let tm: ReturnType<typeof setTimeout> | null = null;
    let currentIdx = -1;
    const observeSections = () => {
      if (observer) { observer.disconnect(); observer = null; }
      currentIdx = -1;
      const h3s = cont.querySelectorAll('h3');
      if (!h3s.length) { setSt(null); return; }
      const sections = [...h3s].map(h3 => {
        const wrap = h3.parentElement;
        const cnt = wrap ? wrap.querySelector('span.text-xs') : null;
        return { h3, stripe: wrap ? wrap.querySelector('.rounded-full') : null, name: (h3.textContent || '').trim(), count: cnt ? (cnt.textContent || '').replace(' ta', '').trim() : '' };
      });
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const idx = sections.findIndex(s => s.h3 === entry.target);
          if (idx < 0) return;
          if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
            let lastAbove = -1;
            for (let j = 0; j < sections.length; j++) if (sections[j].h3.getBoundingClientRect().top < 50) lastAbove = j;
            if (lastAbove >= 0 && lastAbove !== currentIdx) {
              currentIdx = lastAbove;
              const s = sections[lastAbove];
              setSt({ name: s.name, count: s.count, gr: grStyle(s.stripe) });
            }
          } else if (entry.isIntersecting && idx === 0) {
            if (sections[0].h3.getBoundingClientRect().top > 0) { setSt(null); currentIdx = -1; }
          }
        });
      }, { root: null, threshold: 0, rootMargin: '-50px 0px 0px 0px' });
      sections.forEach(s => observer!.observe(s.h3));
    };
    const mo = new MutationObserver(() => { if (tm) clearTimeout(tm); tm = setTimeout(observeSections, 140); });
    mo.observe(cont, { childList: true, subtree: false });
    observeSections();
    return () => { mo.disconnect(); observer?.disconnect(); if (tm) clearTimeout(tm); };
  }, []);
  const [last, setLast] = useState({ name: '', count: '', gr: 'linear-gradient(to bottom,#8b5cf6,#ec4899)' });
  useEffect(() => { if (st) setLast(st); }, [st]);
  return (
    <div id="catStickyBar" className={st ? 'csb--visible' : undefined}>
      <div className="csb-inner">
        <div className="csb-stripe" id="csbStripe" style={{ background: last.gr }} />
        <span className="csb-name" id="csbName">{last.name}</span>
        <span className="csb-count" id="csbCount">{last.count ? last.count + ' ta' : ''}</span>
      </div>
      <div className="csb-progress" id="csbProgress" />
    </div>
  );
}

/** Yuqoridagi ingichka aylantirish ko'rsatkichi (asl #scrollProgress) */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ms = document.getElementById('mainContent'); if (!ms) return;
    const on = () => {
      const max = ms.scrollHeight - ms.clientHeight;
      if (ref.current) ref.current.style.width = (max > 0 ? (ms.scrollTop / max) * 100 : 0) + '%';
    };
    ms.addEventListener('scroll', on, { passive: true });
    return () => ms.removeEventListener('scroll', on);
  }, []);
  return <div id="scrollProgress" ref={ref} className="fixed top-0 left-0 right-0 h-0.5 z-[100] w-0 pointer-events-none" />;
}

export function ScrollTop() {
  const t = useCatalog(s => s.t);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ms = document.getElementById('mainContent'); if (!ms) return;
    const on = () => setShow(ms.scrollTop > 220);
    ms.addEventListener('scroll', on, { passive: true });
    return () => ms.removeEventListener('scroll', on);
  }, []);
  return (
    <button id="scrollTop" onClick={() => document.getElementById('mainContent')?.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t('Sahifa tepasiga qaytish')}
      className={`fixed bottom-6 right-5 w-11 h-11 rounded-2xl bg-slate-900/90 dark:bg-violet-600 text-white shadow-xl flex items-center justify-center z-50 transition-all duration-300 backdrop-blur-md hover:scale-110 active:scale-95 group${show ? '' : ' opacity-0 translate-y-4 pointer-events-none'}`}>
      <i className="fa-solid fa-chevron-up text-sm transition-transform group-hover:-translate-y-0.5" aria-hidden="true" />
    </button>
  );
}
