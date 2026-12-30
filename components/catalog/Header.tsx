'use client';
// Telefon sarlavhasi va kompyuterdagi yuqori panel (sarlavha, natijalar soni, til, tungi rejim, bo'lim ichida qidiruv,
// saralash menyusi). Asl index.html + render.js → setupTheme, setCat (sarlavha), setSortMode/toggleTopSortDrop,
// widgets.js BLOK 2 (yuqoridagi mavzu tugmasi).
import { useEffect, useRef, useState } from 'react';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { localHref } from '@/lib/i18n/spa';
import { FILTERS, totalOf } from '@/lib/catalog/util';
import { LangSwitch } from './bits';
import { AccountButton } from '@/components/account/Account';
import { useLocked } from '@/lib/account/gate';
import SearchBox from './SearchBox';
import { MobileNav, SortSelect, useGoHome, useMobMenu } from './Sidebar';

/** html.dark holati (bosh skript qo'ygan) — o'zgarishini kuzatadi */
function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const sync = () => setDark(html.classList.contains('dark'));
    sync();
    const ob = new MutationObserver(sync);
    ob.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);
  return dark;
}
export function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.lh_theme = dark ? 'dark' : 'light';
}

export function MobileHeader() {
  const goHome = useGoHome();
  const t = useCatalog(s => s.t);
  const lang = useCatalog(s => s.lang);
  const prefix = useCatalog(s => s.prefix);
  const total = useCatalog(s => totalOf(s.data));
  const dark = useDark();
  return (
    <header className="md:hidden glass border-b border-slate-200/60 dark:border-slate-800/60 z-40 shrink-0 pt-safe" role="banner" aria-label={t('Mobil sarlavha')}>
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => useMobMenu.getState().setOpen(true)} aria-label={t('Menyuni ochish')} aria-controls="mainSidebar"
            className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 active:scale-95 transition-transform">
            <i className="fa-solid fa-bars text-sm" aria-hidden="true" />
          </button>
          <a href={localHref(prefix, '/')} onClick={goHome} aria-label={t('eLink - Bosh sahifa')} className="ny-hat relative w-8 h-8 rounded-xl shrink-0 shadow-md">
            <img src="/images/eLink_Logo-128.png" width={128} height={128} alt={t('eLink logotipi')} className="w-full h-full object-cover rounded-xl" />
          </a>
          <div>
            <a href={localHref(prefix, '/')} onClick={goHome} className="font-black text-slate-900 dark:text-white cursor-pointer hover:text-violet-600 dark:hover:text-violet-400 transition-colors select-none" style={{ display: 'block', fontSize: 16, lineHeight: 1.25, letterSpacing: '-.025em' }}>e<span className="text-violet-500">Link</span></a>
            <p id="mobResCount" className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none" aria-live="polite">{t(total + ' ta resurs')}</p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          <LangSwitch lang={lang} small />
          <button id="themeBtnMob" onClick={toggleTheme} aria-label={t('Tungi/Kunduzgi rejim')} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
            <i id="themeIcoMob" className={dark ? 'fa-solid fa-sun text-sm' : 'fa-solid fa-moon text-sm'} aria-hidden="true" />
          </button>
          <AccountButton lang={lang} variant="icon" />
        </div>
      </div>
      <SearchBox mob />
      {/* Telefonda menyu qatori ko'rsatilmaydi (bo'limlar — bosh sahifadagi kartalar orqali) */}
    </header>
  );
}

const TOP_SORT_LABELS: Record<string, string> = { def: 'Standart', popular: '🔥 Mashhur', az: 'A → Z', za: 'Z → A' };
const TOP_SORT_ICONS: Record<string, string> = { def: 'fa-bars-staggered', az: 'fa-arrow-down-a-z', za: 'fa-arrow-up-a-z', popular: '' };

function SortDrop() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const sortMode = useCatalog(s => s.sortMode);
  const touched = useCatalog(s => s.sortTouched);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('click', off);
    return () => document.removeEventListener('click', off);
  }, []);
  const icon = touched ? TOP_SORT_ICONS[sortMode] : 'fa-arrow-up-wide-short';
  const opt = (v: string, ico: React.ReactNode, label: string) => {
    const active = touched && sortMode === v;
    return (
      <button key={v} onClick={() => { api.getState().setSortMode(v); setOpen(false); }} role="option" aria-selected={v === 'def'} data-top={v}
        className={`top-sort-opt w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-all text-left${active ? ' bg-violet-50 dark:bg-violet-500/10 text-violet-600 font-bold' : ''}`}>
        {ico}{t(label)}
      </button>
    );
  };
  return (
    <div className="relative" id="topSortDropWrap" ref={wrapRef}>
      <button id="topSortDropBtn" onClick={() => setOpen(o => !o)} aria-label={t('Saralash tartibini tanlash')} aria-haspopup="listbox" aria-expanded="false" className="flex items-center justify-between gap-2 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-slate-600 dark:text-slate-300 hover:border-violet-400 dark:hover:border-violet-500 transition-all shadow-sm cursor-pointer min-w-[130px]">
        <span className="flex items-center gap-1.5">
          <i id="topSortDropIcon" className={icon ? `fa-solid ${icon} text-violet-400 text-[10px]` : undefined} aria-hidden="true" />
          <span id="topSortDropLabel">{t(touched ? (TOP_SORT_LABELS[sortMode] || 'Standart') : 'Standart')}</span>
        </span>
        <i className="fa-solid fa-chevron-down text-[9px] text-slate-400 transition-transform duration-200" id="topSortChevron" style={open ? { transform: 'rotate(180deg)' } : undefined} aria-hidden="true" />
      </button>
      <div id="topSortDropMenu" role="listbox" aria-label={t('Saralash variantlari')} className={`${open ? '' : 'hidden '}absolute top-full right-0 mt-1.5 glass rounded-xl shadow-xl z-[80] overflow-hidden border border-slate-200/80 dark:border-slate-700/60 min-w-[145px]`}>
        <div className="p-1.5 space-y-0.5">
          {opt('def', <><i className="fa-solid fa-bars-staggered text-slate-400 text-[10px] w-3" aria-hidden="true" /> </>, 'Standart')}
          {opt('popular', <><span className="text-[12px] w-3 flex justify-center" aria-hidden="true">🔥</span> </>, 'Mashhur')}
          {opt('az', <><i className="fa-solid fa-arrow-down-a-z text-slate-400 text-[10px] w-3" aria-hidden="true" /> </>, 'A → Z')}
          {opt('za', <><i className="fa-solid fa-arrow-up-a-z text-slate-400 text-[10px] w-3" aria-hidden="true" /> </>, 'Z → A')}
        </div>
      </div>
      <SortSelect id="topSort" labels={['Standart', '🔥 Mashhur', 'A → Z', 'Z → A']} />
    </div>
  );
}

/** Bo'lim ichida qidiruv (faqat aniq bir kategoriya ochiq bo'lsa) */
function CatSearch() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const query = useCatalog(s => s.query);
  const searchPh = useCatalog(s => s.searchPh);
  const activeCat = useCatalog(s => s.activeCat);
  const ref = useRef<HTMLInputElement>(null);
  const isSpecificCat = activeCat !== 'all' && activeCat !== 'home' && activeCat !== 'favorites' && activeCat !== 'my_apps' && activeCat !== 'collections';
  const clearCat = () => { api.getState().clearSearch(); ref.current?.focus(); };
  return (
    <div id="catSWrap" className={isSpecificCat ? 'relative' : 'hidden relative'} style={isSpecificCat ? { display: 'flex' } : undefined}>
      <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px] pointer-events-none z-10" aria-hidden="true" />
      <label htmlFor="catSrc" className="sr-only">{t('Kategoriyada qidirish')}</label>
      <input ref={ref} id="catSrc" type="text" autoComplete="off" spellCheck={false} placeholder={t(searchPh ?? 'Kategoriyada qidirish...')}
        aria-label={t('Kategoriyada qidirish')} value={query}
        onChange={e => api.getState().setQuery(e.target.value, { fromCat: true })}
        onKeyDown={e => { if (e.key === 'Escape') clearCat(); if (e.key === 'Enter') { const s = api.getState(); s.commitHist(s.query); s.renderNow(); } }}
        onBlur={() => { const s = api.getState(); s.commitHist(s.query); }}
        className="w-52 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 placeholder-slate-400 transition-all shadow-sm" />
      <button id="catClr" onClick={clearCat} aria-label={t('Qidiruvni tozalash')} className={`absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all z-10${query ? '' : ' opacity-0 pointer-events-none'}`}>
        <i className="fa-solid fa-xmark text-[10px]" aria-hidden="true" />
      </button>
    </div>
  );
}

export function TopBar() {
  const goHome = useGoHome();
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const lang = useCatalog(s => s.lang);
  const activeCat = useCatalog(s => s.activeCat);
  const cq = useCatalog(s => s.cq);
  const storedTitle = useCatalog(s => s.pageTitle);
  const resultCount = useCatalog(s => s.resultCount);
  const filters = useCatalog(s => s.filters);
  const prefix = useCatalog(s => s.prefix);
  const home = activeCat === 'home' && !(cq || '').trim() && !filters.length;   // bosh sahifada saralaydigan ro'yxat yo'q
  const shut = useLocked() && (activeCat === 'my_apps' || activeCat === 'favorites');
  const dark = useDark();
  // Bosh sahifa / Barchasi'da qidirilganda sarlavha "Bosh sahifa" bo'lib qolmasin (asl _setSearchTitle)
  const title = activeCat === 'home' || activeCat === 'all'
    ? ((cq || '').trim() ? 'Qidiruv natijalari' : (activeCat === 'home' ? 'Bosh sahifa' : 'Barcha resurslar'))
    : storedTitle;
  return (
    // Ko'rinishi statik sahifalar tepa paneli (components/seo/Shell.tsx, .topbar) bilan bir xil: "eLink › bo'lim nomi"
    <div className="ct-bar glass hidden md:flex">
      <div className="ct-crumbs">
        <a href={localHref(prefix, '/')} onClick={goHome}><i className="fa-solid fa-house" aria-hidden="true" /><span>eLink</span></a>
        <i className="fa-solid fa-chevron-right sep" aria-hidden="true" />
        <h2 id="pageTitle">{t(title)}</h2>
        <div className="flex items-center gap-2 min-w-0">
          <span id="resultCount">{resultCount ? t(resultCount) : ''}</span>
          <div id="activeBadges" className="flex gap-1.5">
            {filters.map(f => {
              const fo = FILTERS.find(x => x.id === f);
              const label = fo?.label || f;
              return (
                <span key={f} className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400">
                  {t(label)} <button onClick={() => api.getState().toggleFilter(f)} aria-label={t(`${label} filtrini olib tashlash`)} className="hover:text-red-500 ml-0.5 leading-none" aria-hidden="false">×</button>
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <LangSwitch lang={lang} />
        <button id="themeBtnTop" onClick={toggleTheme} aria-label={t('Tungi/Kunduzgi rejim')} className="ct-btn">
          <i id="themeIcoTop" className={dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon'} aria-hidden="true" />
          <span className="hidden lg:inline">{t(dark ? 'Kunduzgi rejim' : 'Tungi rejim')}</span>
        </button>
        <CatSearch />
        {home || shut ? null : <SortDrop />}
        <AccountButton lang={lang} variant="top" />
      </div>
    </div>
  );
}
