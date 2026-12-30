'use client';
// Chap menyu (kompyuter) va telefon sarlavhasidagi bo'limlar qatori (asl render.js → renderNav)
import GuideCard from '@/components/shared/GuideCard';
import SbToggle from '@/components/SbToggle';
import { type Pin, PINNED, PINNED_CATS } from '@/lib/nav-menu';
import { useToday } from '@/lib/planner/use-today';
import { langOf, pt } from '@/lib/planner/i18n';
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { guidesHref, useCatalog, useCatalogApi, type CatalogState } from '@/lib/catalog/store';
import { localHref } from '@/lib/i18n/spa';
import { totalOf } from '@/lib/catalog/util';
import { matchItem } from './Content';
import SearchBox from './SearchBox';
import { AccountButton } from '@/components/account/Account';
import { useLocked } from '@/lib/account/gate';
import CommunityLink from './CommunityLink';
import { DEFAULT_COLLECTIONS_COUNT } from './collections/count';

/** Telefonda chap menyu — ☰ tugmasi bilan ochiladigan yon panel (qo'llanma sahifalaridagidek) */
export const useMobMenu = create<{ open: boolean; setOpen: (v: boolean) => void }>(set => ({ open: false, setOpen: v => set({ open: v }) }));

/** Logo va nom: istalgan bo'limdan bosh sahifaga (sahifa qayta yuklanmaydi; Ctrl/⌘ bilan havola odatdagidek yangi oynada) */
export function useGoHome() {
  const api = useCatalogApi();
  return (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const s = api.getState();
    if (s.filters.length) s.clearAll();
    s.setCat('home');
    useMobMenu.getState().setOpen(false);
  };
}

const IDLE = 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50';

/** Bo'limlar bo'yicha mos resurslar soni (qidiruv / filtrga qarab) */
function useCounts() {
  const api = useCatalogApi();
  const data = useCatalog(s => s.data);
  const cq = useCatalog(s => s.cq);
  const filters = useCatalog(s => s.filters);
  return useMemo(() => {
    const s: CatalogState = api.getState();
    const m: Record<string, number> = {};
    data.forEach(c => { if (c.id !== 'my_apps') m[c.id] = c.items.filter(i => matchItem(s, i, c)).length; });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cq, filters, api]);
}

function NavBtn({ onClick, icon, label, count, extraClass = '', countClass = '' }: { onClick: () => void; icon: string; label: string; count: number | string; extraClass?: string; countClass?: string }) {
  const t = useCatalog(s => s.t);
  const isActive = extraClass.includes('nav-active') || extraClass.includes('bg-violet-100') || extraClass.includes('bg-rose-50') || extraClass.includes('bg-violet-50');
  return (
    <button onClick={onClick} title={t(label)} aria-label={t(`${label}${count ? ` (${count} ta)` : ''}`)} aria-current={isActive ? 'page' : undefined}
      className={`sb-nav-item ${extraClass} w-full flex items-center justify-between px-3 py-1 rounded-xl transition-all text-sm group`}>
      <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
        <i className={`fa-solid ${icon} w-4 text-center text-xs opacity-55 group-hover:opacity-100 transition-opacity shrink-0`} aria-hidden="true" />
        <span className="truncate text-left">{t(label)}</span>
      </div>
      {count ? <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${countClass} shrink-0 font-bold`} aria-hidden="true">{count}</span> : null}
    </button>
  );
}

const TONES = {
  violet: { on: 'nav-active font-bold', icon: '', cnt: 'bg-slate-200 dark:bg-slate-700/80 text-slate-500', cntOn: 'bg-violet-200 dark:bg-violet-500/30 text-violet-600 dark:text-violet-300' },
  rose: { on: 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 font-bold', icon: '', cnt: 'bg-rose-100 dark:bg-rose-500/20 text-rose-500', cntOn: 'bg-rose-200 dark:bg-rose-500/30 text-rose-600' },
  amber: { on: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold', icon: 'text-amber-500', cnt: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300', cntOn: 'bg-amber-200 dark:bg-amber-500/30 text-amber-700' },
};

export function Sidebar() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);
  const data = useCatalog(s => s.data);
  const activeCat = useCatalog(s => s.activeCat);
  const planN = useToday().left, lock = useLocked();
  const myCount = useCatalog(s => s.customApps.length);
  const favCount = useCatalog(s => s.favorites.length);
  const collCount = useCatalog(s => s.collectionsCount ?? DEFAULT_COLLECTIONS_COUNT);
  const counts = useCounts();
  const guidesN = useCatalog(s => s.guides.length);
  const total = totalOf(data);
  const setCat = (id: string) => () => api.getState().setCat(id);

  const goHome = useGoHome();
  const allActive = activeCat === 'all';
  const mob = useMobMenu(s => s.open);
  const closeMob = () => useMobMenu.getState().setOpen(false);
  // Bo'lim tanlanganda telefondagi menyu yopiladi; Escape ham yopadi
  useEffect(() => { closeMob(); }, [activeCat]);
  useEffect(() => {
    if (!mob) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeMob(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mob]);

  const pin = (p: Pin) => {
    const shut = !!p.own && lock;
    const n = shut ? 0 : p.count === 'my' ? myCount : p.count === 'fav' ? favCount : p.count === 'picks' ? collCount
      : p.count === 'cat' ? (data.find(c => c.id === p.cat)?.items || []).length : p.count === 'plan' ? planN : 0;
    if (p.hideEmpty && !n) return null;
    const on = p.cat ? activeCat === p.cat : false;
    const newB = <>{p.isNew ? <span className="guide-new" aria-hidden="true">{t('Yangi')}</span> : null}{shut ? <i className="acc-lock fa-solid fa-circle-user" aria-hidden="true" /> : null}</>;
    const name = p.page ? pt(langOf(prefix), p.label) : t(p.label);
    if (p.page) return (
      <a key={p.id} href={prefix + p.page} data-pre="" aria-label={name + (n ? ` (${pt(langOf(prefix), 'Bugun {n} ta ish qoldi', { n })})` : '')} title={name}
        className={`sb-nav-item w-full flex items-center justify-between px-3 py-1 rounded-xl transition-all text-sm group ${IDLE}`}>
        <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
          <i className={`fa-solid ${p.icon} w-4 text-center text-xs opacity-55 group-hover:opacity-100 transition-opacity shrink-0`} aria-hidden="true" />
          <span className="truncate text-left">{name}</span>
        </div>
        <span className="flex items-center gap-1 shrink-0">
          {n ? <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-slate-200 dark:bg-slate-700/80 text-slate-500" aria-hidden="true">{n}</span> : null}{newB}
        </span>
      </a>);
    const tone = TONES[p.tone || 'violet'];
    return (
      <button key={p.id} onClick={setCat(p.cat as string)} title={t(p.label)} aria-label={t(`${p.label}${n ? ` (${n} ta)` : ''}`)} aria-current={on ? 'page' : undefined}
        className={`sb-nav-item w-full flex items-center justify-between px-3 py-1 rounded-xl transition-all text-sm group ${on ? tone.on : IDLE}`}>
        <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
          <i className={`fa-solid ${p.icon} w-4 text-center text-xs ${tone.icon || 'opacity-55 group-hover:opacity-100 transition-opacity'} shrink-0`} aria-hidden="true" />
          <span className="truncate text-left">{t(p.label)}</span>
        </div>
        <span className="flex items-center gap-1 shrink-0">
          {n ? <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${on ? tone.cntOn : tone.cnt}`} aria-hidden="true">{n}</span> : null}{newB}
        </span>
      </button>);
  };

  return (
    <>
    {mob ? <div className="md:hidden fixed inset-0 z-[85] bg-slate-900/45" aria-hidden="true" onClick={closeMob} /> : null}
    <aside id="mainSidebar" role="navigation" aria-label={t('Asosiy menyu')} className={`w-[17rem] ${mob ? 'mob-open flex fixed inset-y-0 left-0 z-[90] shadow-2xl max-w-[85vw] md:static md:z-20 md:shadow-none' : 'hidden'} md:flex flex-col border-r border-slate-200/60 dark:border-slate-800/60 glass z-20 shrink-0 h-screen`}>
      <div className="p-4 pb-1.5 shrink-0">
        <div className="sb-brand flex items-center gap-3 mb-4">
          <a href={localHref(prefix, '/')} onClick={goHome} title={t('Bosh sahifa')} className="w-9 h-9 rounded-xl shrink-0 hover:scale-105 transition-transform active:scale-95 overflow-hidden">
            <img src="/images/eLink_Logo-128.png" width={128} height={128} alt={t('eLink logotipi')} className="w-full h-full object-cover" />
          </a>
          <div className="sb-logo-label min-w-0 flex-1">
            <h1 onClick={goHome} title={t('Bosh sahifa')} className="text-[17px] font-black text-slate-900 dark:text-white leading-tight tracking-tight cursor-pointer hover:text-violet-600 dark:hover:text-violet-400 transition-colors select-none">e<span className="text-violet-500">Link</span> <span className="sr-only">{t("— O'zbekiston onlayn resurslar katalogi")}</span></h1>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest" id="sidebarCount">{t(`${total} ta resurs`)}</p>
          </div>
          <span className="hidden md:contents"><SbToggle label={t("Menyuni yig'ish / ochish")} /></span>
          <button type="button" onClick={closeMob} aria-label={t('Yopish')} className="md:hidden w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
        </div>
        <SearchBox />
        <SortSelect id="sSort" labels={['Standart tartib', '🔥 Eng mashhur', 'A → Z', 'Z → A']} />
        <ClearFilters />
      </div>

      <div id="sidebarPinned" className="shrink-0 px-3 pt-1 pb-1 space-y-0">
        {/* Tepa bandlar — umumiy ro'yxatdan (lib/nav-menu.ts), statik sahifalar menyusi bilan bir xil */}
        {PINNED.filter(p => !p.low).map(pin)}
        <div className="h-px w-full bg-slate-100 dark:bg-slate-800/80 mt-1.5 mb-0.5" />
      </div>
      <div className="sb-cat-label shrink-0 px-3 pt-2 pb-1.5 flex items-center gap-2">
        <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-700/60" />
        <p className="text-[9px] font-black text-violet-400 dark:text-violet-500 uppercase tracking-[0.1em] px-0.5">{t('Kategoriyalar')}</p>
        <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-700/60" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-2 space-y-0" id="sidebarNav">
        <GuideCard lang={langOf(prefix)} href={guidesHref({ prefix, guideDrafts })} n={guidesN} />
        <NavBtn onClick={setCat('all')} icon="fa-border-all" label="Barchasi" count={total}
          extraClass={allActive ? 'nav-active' : IDLE}
          countClass={allActive ? 'bg-slate-300 dark:bg-slate-600 text-slate-600 dark:text-slate-200' : 'bg-slate-200 dark:bg-slate-700/80 text-slate-500'} />
        {PINNED.filter(p => p.low && p.id !== 'guides').map(pin)}
        {data.map(c => {
          if (c.id === 'my_apps' || PINNED_CATS.has(c.id) || !(c.items || []).length) return null;   // bo'sh bo'lim (hali bo'sh Takliflar) ko'rsatilmaydi
          const isAct = activeCat === c.id;
          return (
            <NavBtn key={c.id} onClick={setCat(c.id)} icon={c.icon} label={c.title} count={counts[c.id] || 0}
              extraClass={isAct ? 'nav-active' : IDLE}
              countClass={isAct ? 'bg-violet-200 dark:bg-violet-500/25 text-violet-600 dark:text-violet-300' : 'bg-slate-100 dark:bg-slate-800/80 text-slate-400'} />
          );
        })}
      </div>

      <div className="shrink-0 p-3 border-t border-slate-200/60 dark:border-slate-800/60 space-y-2">
        <div data-stats-slot className="md:hidden" />
        <div className="sb-bottom-btns flex flex-col gap-2">
          <AccountButton lang={langOf(prefix)} variant="side" />
          <CommunityLink variant="sidebar" />
          <button onClick={() => api.getState().openSuggestModal()} aria-label={t('Yangi resurs taklif qilish')} className="sb-bottom-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 transition-all text-white text-xs font-bold shadow-md shadow-emerald-500/20">
            <i className="fa-solid fa-lightbulb" aria-hidden="true" /> <span className="sb-bottom-text">{t('Resurs taklif qilish')}</span>
          </button>
        </div>
        <button id="themeBtn" aria-label={t('Mavzuni almashtirish')} className="hidden"><i id="themeIco" aria-hidden="true" /><span id="themeTxt" /></button>
      </div>
      {/* shareBtn hidden — faqat setupShare() uchun kerak, ko'rinmaydi */}
      <button id="shareBtn" aria-label={t('Ulashish')} className="hidden" />
    </aside>
    </>
  );
}

/** Yashirin saralash ro'yxati (asl #sSort / #topSort — tanlov menyudagi tugmalar bilan sinxron) */
export function SortSelect({ id, labels }: { id: string; labels: string[] }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const sortMode = useCatalog(s => s.sortMode);
  return (
    <select id={id} aria-label={t('Saralash tartibi')} aria-hidden="true" className="hidden" value={sortMode} onChange={e => api.getState().setSortMode(e.target.value)}>
      {['def', 'popular', 'az', 'za'].map((v, i) => <option key={v} value={v}>{t(labels[i])}</option>)}
    </select>
  );
}

function ClearFilters() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const has = useCatalog(s => s.filters.length > 0 || s.sortMode !== 'def');
  return <button id="clrFilters" onClick={() => api.getState().clearAll()} aria-label={t('Filtrlarni tozalash')} className="hidden" style={{ opacity: has ? 1 : 0, pointerEvents: has ? 'auto' : 'none' }} />;
}

/** Telefon: bo'limlar qatori (asl #mobNav) */
export function MobileNav() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);
  const data = useCatalog(s => s.data);
  const sugN = (data.find(c => c.id === 'suggested')?.items || []).length;
  const activeCat = useCatalog(s => s.activeCat);
  const lock = useLocked();
  const myCount = useCatalog(s => lock ? 0 : s.customApps.length);
  const favCount = useCatalog(s => lock ? 0 : s.favorites.length);
  const counts = useCounts();
  const total = totalOf(data);
  const s = () => api.getState();
  const favActive = activeCat === 'favorites';
  const allActive = activeCat === 'all';
  const pill = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';
  return (
    <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto no-sc items-center" id="mobNav" aria-hidden="true">
      <button onClick={() => s().setCat('home')} aria-label={t('Bosh sahifa')} aria-current={activeCat === 'home' ? 'page' : undefined} className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full border transition-all ${activeCat === 'home' ? 'pill-active' : pill}`}><i className="fa-solid fa-house text-[11px]" aria-hidden="true" /></button>
      <button onClick={() => s().ext.openCustomModal?.()} aria-label={t("Yangi resurs qo'shish")} className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/20 transition-all active:scale-95"><i className="fa-solid fa-plus" aria-hidden="true" /></button>
      <button onClick={() => s().setCat('my_apps')} aria-label={t(`Shaxsiy ro'yxat${myCount ? ` (${myCount} ta)` : ''}`)} aria-current={activeCat === 'my_apps' ? 'page' : undefined} className={`flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${activeCat === 'my_apps' ? 'pill-active' : pill}`}>{t('🛠️ Shaxsiy')}{myCount ? <> <span className="text-[9px] bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 px-1 rounded-full font-black" aria-hidden="true">{myCount}</span></> : null}</button>
      <button onClick={() => s().setCat('favorites')} aria-label={t(`Saqlanganlar${favCount ? ` (${favCount} ta)` : ''}`)} aria-current={favActive ? 'page' : undefined} className={`flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${favActive ? 'bg-rose-500 text-white border-transparent shadow-lg shadow-rose-500/30' : pill}`}>
        <i className="fa-solid fa-heart" aria-hidden="true" />{favCount ? <> <span className={`text-[9px] ${favActive ? 'bg-white/25' : 'bg-rose-100 text-rose-500'} px-1 rounded-full font-black`} aria-hidden="true">{favCount}</span></> : null}
      </button>
      <CommunityLink variant="pill" />
      <a href={guidesHref({ prefix, guideDrafts })} aria-label={t("Qanday qilinadi? — qadamma-qadam qo'llanmalar")} className="guide-pill flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"><i className="fa-solid fa-book-open" aria-hidden="true" />{t("Qo'llanmalar")}</a>
      {sugN ? <button onClick={() => s().setCat('suggested')} aria-label={t(`Takliflar (${sugN} ta)`)} aria-current={activeCat === 'suggested' ? 'page' : undefined} className={`flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap ${activeCat === 'suggested' ? 'pill-active' : pill}`}><i className="fa-solid fa-lightbulb text-amber-500" aria-hidden="true" />{t('Takliflar')}</button> : null}
      <button onClick={() => s().setCat('all')} aria-label={t(`Barcha resurslar (${total} ta)`)} aria-current={allActive ? 'page' : undefined} className={`flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${allActive ? 'pill-active' : pill}`}>{t('Barchasi ')}<span className={`text-[9px] ${allActive ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'} px-1.5 rounded-full font-black`} aria-hidden="true">{total}</span></button>
      {data.map(c => {
        if (c.id === 'my_apps' || PINNED_CATS.has(c.id) || !(c.items || []).length) return null;   // bo'sh bo'lim (hali bo'sh Takliflar) ko'rsatilmaydi
        const cnt = counts[c.id] || 0;
        const isAct = activeCat === c.id;
        return (
          <button key={c.id} onClick={() => s().setCat(c.id)} aria-label={t(`${c.title} (${cnt} ta)`)} aria-current={isAct ? 'page' : undefined} className={`flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap ${isAct ? 'pill-active' : pill}`}>{c.title} <span className={`text-[9px] ${isAct ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'} px-1.5 rounded-full font-black`} aria-hidden="true">{cnt}</span></button>
        );
      })}
    </div>
  );
}
