'use client';
// Asosiy kontent (asl render.js → renderContent): bosh sahifa / bo'limlar / qidiruv natijalari / saqlanganlar,
// "Qanday qilinadi?" qatori, "hech narsa topilmadi". Bo'lim almashganda bir lahza skelet, so'ng birinchi 2 bo'lim
// darhol, qolganlari bo'sh vaqtda (requestIdleCallback) birma-bir — 3000+ karta DOM ni birdan to'ldirmaydi.
import Gate from '@/components/account/Gate';
import { useLocked } from '@/lib/account/gate';
import { langOf } from '@/lib/planner/i18n';
import { countSponsorViews } from '@/lib/sponsor-views';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Category, Item } from '@/lib/types';
import { guidesHref, useCatalog, useCatalogApi, type CatalogState } from '@/lib/catalog/store';
import { SEARCH } from '@/lib/catalog/search';
import { GUIDE_ICONS, guideIsNew, guideStripList } from '@/lib/catalog/guides';
import { copyText } from '@/lib/catalog/util';
import { logMiss } from '@/lib/catalog/miss';
import Card from './Card';
import { newsFirst, newsOnTop } from '@/lib/news';
import { splitSponsored } from '@/lib/sponsored';
import HomeView from './HomeView';
// Tavsiyalar va shaxsiy ro'yxat — o'z bo'limi ochilganda yuklanadi (bosh sahifa JS'ini og'irlashtirmaydi)
const CollectionsView = dynamic(() => import('./collections/CollectionsView'), { loading: () => <SkelGrid /> });
const MyAppsView = dynamic(() => import('./myapps/MyAppsView'), { loading: () => <SkelGrid /> });

// flat — qidiruv natijalari: bitta ro'yxat, faqat moslik bo'yicha tartib (homiylar tepada), kartada bo'lim nomi
type Sec = { heading: string | null; gr: string; catId: string | null; items: Item[]; flat?: boolean; catOf?: Map<Item, string> };

const GRID = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 md:gap-3';

export function SkelCard({ footer = true }: { footer?: boolean }) {
  return (
    <div className="skel-card glass rounded-2xl p-4 flex flex-col h-full">
      <div className="flex items-start gap-3 mb-3">
        <div className="skel-box w-11 h-11 rounded-2xl shrink-0" />
        <div className="flex-1 pt-1 space-y-2">
          <div className="skel-box h-3.5 w-3/4 rounded-lg" />
          <div className="skel-box h-2.5 w-1/3 rounded-lg" />
        </div>
      </div>
      <div className="space-y-1.5 flex-1">
        <div className="skel-box h-2.5 w-full rounded-lg" />
        <div className="skel-box h-2.5 w-5/6 rounded-lg" />
      </div>
      {footer && (
        <div className="mt-3 pt-2 border-t border-slate-100/80 dark:border-slate-800/50 flex justify-between">
          <div className="skel-box h-2.5 w-8 rounded-lg" />
          <div className="flex gap-1.5">
            <div className="skel-box w-7 h-7 rounded-xl" />
            <div className="skel-box w-7 h-7 rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
export function SkelGrid({ id, footer, className }: { id?: string; footer?: boolean; className?: string }) {
  return <div id={id} className={className ? `${GRID} ${className}` : GRID} aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <SkelCard key={i} footer={footer} />)}</div>;
}

const matchItem = (s: CatalogState, item: Item, cat: Category | null) => {
  const q2 = s.cq.trim();
  const textOk = !q2 || SEARCH.score(item, cat, s.cq) > 0;
  const tagOk = !s.filters.length || s.filters.every(f => item.t && item.t.includes(f));
  return textOk && tagOk;
};
export { matchItem };
// Joriy bo'lim yoki filtrda topilmasa — butun katalogda (filtrsiz) nechta mos resurs bor
const elsewhereCount = (s: CatalogState, all: Category[]) => {
  if (!s.cq.trim()) return 0;
  const seen = new Set<string>();
  all.forEach(c => c.items.forEach(i => { if (SEARCH.score(i, c, s.cq) > 0) seen.add(i.n.toLowerCase()); }));
  return seen.size;
};
export function sortItems(s: CatalogState, arr: Item[]) {
  if (s.sortMode === 'az') return [...arr].sort((a, b) => a.n.localeCompare(b.n));
  if (s.sortMode === 'za') return [...arr].sort((a, b) => b.n.localeCompare(a.n));
  if (s.sortMode === 'popular') return [...arr].sort((a, b) => s.getClicks(b.n) - s.getClicks(a.n));
  // Qidiruvda — eng mos natijalar oldinda
  if (s.cq.trim()) return [...arr].sort((a, b) => SEARCH.score(b, null, s.cq) - SEARCH.score(a, null, s.cq));
  return arr;
}
const isHomeView = (s: Pick<CatalogState, 'activeCat' | 'cq' | 'filters'>) => s.activeCat === 'home' && !(s.cq && s.cq.trim()) && !s.filters.length;

/** "Qanday qilinadi?" qatori (asl _buildGuideStrip) */
function GuideStrip() {
  const t = useCatalog(s => s.t);
  const guides = useCatalog(s => s.guides);
  const cq = useCatalog(s => (s.cq || '').trim());
  const activeCat = useCatalog(s => s.activeCat);
  const data = useCatalog(s => s.data);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);
  const list = useMemo(() => guideStripList(guides, cq, activeCat, data), [guides, cq, activeCat, data]);
  if (!list) return null;
  const h = (slug?: string) => guidesHref({ prefix, guideDrafts }, slug);
  return (
    <section className="gs animate-fade-up" aria-label={t("Qanday qilinadi? — qo'llanmalar")}>
      <div className="gs-head"><span className="gs-ic" aria-hidden="true"><i className="fa-solid fa-book-open" /></span>
        <div><b>{t(cq ? "Mos qo'llanmalar" : 'Qanday qilinadi?')}</b><small>{t(cq ? `"${cq.slice(0, 40)}" bo'yicha qadamma-qadam yo'riqnoma` : 'Davlat xizmatlarini onlayn bajarish — qadamma-qadam')}</small></div>
        <a className="gs-all" href={h()}>{t(`Hammasi ${guides.length} `)}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></a></div>
      <div className="gs-row">{list.map(g => (
        <a key={g.slug} className="gs-card" href={h(g.slug)}><i className={`fa-solid ${GUIDE_ICONS[g.cluster] || 'fa-book-open'} gs-ci`} aria-hidden="true" />
          {guideIsNew(g) ? <span className="badge-new gs-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{t('Yangi')}</span> : null}<span className="gs-t">{g.title}</span>{g.duration ? <span className="gs-d"><i className="fa-solid fa-clock" aria-hidden="true" />{t(g.duration.length > 34 ? g.duration.slice(0, 32) + '…' : g.duration)}</span> : null}</a>
      ))}</div>
    </section>
  );
}
export const hasGuideStrip = (s: CatalogState) => !!guideStripList(s.guides, (s.cq || '').trim(), s.activeCat, s.data);

/** Bo'lim (sarlavha + kartalar to'ri). Tepada faqat homiylar (pullik joylashuv), keyin "Yangi", keyin odatiy tartib */
function Section({ s, deferred }: { s: Sec; deferred: boolean }) {
  const api = useCatalogApi();
  const t = useCatalog(st => st.t);
  const [vis, setVis] = useState(!deferred);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!deferred) return;
    const r = requestAnimationFrame(() => setVis(true));
    return () => cancelAnimationFrame(r);
  }, [deferred]);
  useEffect(() => { if (!copied) return; const tm = setTimeout(() => setCopied(false), 1800); return () => clearTimeout(tm); }, [copied]);

  // 2026-12-19: kliklar bo'yicha "Top 3" ko'tarish olib tashlandi — tepadagi joy faqat homiylarga (pullik joylashuv).
  // "Homiy" resurslar (ko'pi bilan 3 ta) — bo'lim va qidiruv natijalarining eng tepasida, keyin "Yangi" belgililar
  const finalItems = useMemo(() => {
    const [spon, items] = splitSponsored(s.items);
    const sp = spon.map(i => ({ i, sp: true }));
    if (s.flat) return [...sp, ...items.map(i => ({ i, sp: false }))];
    const isNew = (i: Item) => newsOnTop(i);
    return [...sp, ...items.filter(isNew).map(i => ({ i, sp: false })), ...items.filter(i => !isNew(i)).map(i => ({ i, sp: false }))];
  }, [s.items, s.flat]);
  // Ko'rsatilgan homiylar — hisobot uchun "ko'rildi" sanog'i
  const spKey = finalItems.filter(x => x.sp).map(x => x.i.n).join('\n');
  useEffect(() => { if (spKey && vis) countSponsorViews(spKey.split('\n')); }, [spKey, vis]);

  const shareCat = async () => {
    const st = api.getState();
    const url = s.catId ? ('https://elink.uz/?url=' + encodeURIComponent(st.catSlug(s.catId))) : 'https://elink.uz';
    const title = s.heading ? s.heading + ' — E-Link UZ' : 'E-Link UZ';
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && navigator.share) {
      try { await navigator.share({ title, text: title + ' — barcha resurslar!', url }); return; } catch (e) { /* */ }
    }
    await copyText(url);
    setCopied(true);
    st.showToast(`"${title}" havolasi nusxalandi!`, 'fa-link text-violet-400');
  };

  return (
    <div className="animate-fade-up" style={deferred ? (vis ? { opacity: 1, transform: 'translateY(0)', transition: 'opacity .2s ease-out, transform .2s ease-out' } : { opacity: 0, transform: 'translateY(6px)' }) : undefined}>
      {s.heading && (
        <div className="flex items-center gap-3 mb-1.5">
          <div className={`w-1 h-5 rounded-full bg-gradient-to-b ${s.gr}`} />
          <h3 className="text-base font-black text-slate-800 dark:text-white">{s.heading}</h3>
          <span className="text-xs font-bold text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-md">{t(`${s.items.length} ta`)}</span>
          <button onClick={shareCat}
            className={`ml-auto flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors border border-transparent hover:border-violet-200 dark:hover:border-violet-500/20${copied ? ' text-emerald-500 border-emerald-200' : ''}`}>
            {copied
              ? <><i className="fa-solid fa-check text-[10px]" /><span className="hidden sm:inline">{t('Nusxalandi')}</span></>
              : <><i className="fa-solid fa-share-nodes text-[10px]" /><span className="hidden sm:inline">{t('Ulashish')}</span></>}
          </button>
        </div>
      )}
      <div className={GRID}>
        {finalItems.map(({ i, sp }, k) => <Card key={k} item={i} sponsored={sp} catLabel={s.catOf?.get(i)} />)}
      </div>
    </div>
  );
}

/** Birinchi 2 bo'lim darhol, qolganlari bo'sh vaqtda birma-bir (asl _renderSectionsProgressively) */
function Sections({ sections }: { sections: Sec[] }) {
  const FIRST_BATCH = 2;
  const [n, setN] = useState(FIRST_BATCH);
  useEffect(() => {
    if (n >= sections.length) return;
    const ric = typeof requestIdleCallback !== 'undefined';
    const id = ric ? requestIdleCallback(() => setN(x => x + 1)) : setTimeout(() => setN(x => x + 1), 16);
    return () => { if (ric) cancelIdleCallback(id as number); else clearTimeout(id as ReturnType<typeof setTimeout>); };
  }, [n, sections.length]);
  return <>{sections.slice(0, n).map((s, k) => <Section key={(s.catId || 'x') + k} s={s} deferred={k >= FIRST_BATCH} />)}</>;
}

/** Bo'sh saqlanganlar — maxsus yo'riqnoma */
function FavEmpty() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  return (
    <div className="animate-fade-up flex flex-col items-center text-center py-12 px-4">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center text-white text-3xl shadow-lg shadow-rose-400/30 mb-5">
        <i className="fa-solid fa-heart" />
      </div>
      <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">{t("Saqlanganlar bo'sh")}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-6">
        {t('Yoqtirgan resursingizni saqlash uchun istalgan kartaning ')}<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 font-bold text-xs border border-rose-200 dark:border-rose-500/30"><i className="fa-regular fa-heart text-[10px]" />{t(' yurakcha')}</span>{t(' belgisini bosing')}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-md w-full mb-6 text-left">
        <div className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20">
          <i className="fa-solid fa-globe text-violet-500 text-base mb-1.5 block" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('Veb-saytlar')}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{t('Sevimli saytlaringiz')}</p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
          <i className="fa-solid fa-robot text-emerald-500 text-base mb-1.5 block" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('AI vositalar')}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{t("Eng ko'p ishlatadiganlar")}</p>
        </div>
        <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-100 dark:border-sky-500/20">
          <i className="fa-solid fa-mobile-screen-button text-sky-500 text-base mb-1.5 block" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('Mobil ilovalar')}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{t('Qulay ilova havolalar')}</p>
        </div>
      </div>
      <button onClick={() => api.getState().setCat('all')} className="flex items-center gap-2 bg-gradient-to-r from-rose-400 to-pink-500 hover:opacity-90 text-white font-bold rounded-xl px-5 py-3 text-sm transition-all shadow-lg shadow-rose-400/25 active:scale-[0.98]">
        <i className="fa-solid fa-border-all text-sm" />{t(" Barcha resurslarga o'tish")}
      </button>
    </div>
  );
}

type View =
  | { kind: 'collections' } | { kind: 'my_apps' } | { kind: 'favEmpty' } | { kind: 'home' }
  | { kind: 'sections'; sections: Sec[]; total: number }
  | { kind: 'guidesOnly' } | { kind: 'none' };

function computeView(s: CatalogState, all: Category[]): View {
  if (s.activeCat === 'collections') return { kind: 'collections' };
  if (s.activeCat === 'my_apps') return { kind: 'my_apps' };
  const sections: Sec[] = [];
  let totalFound = 0;
  if (s.activeCat === 'favorites') {
    const fItems: Item[] = [];
    all.forEach(c => c.items.forEach(i => { if (s.favorites.includes(i.n) && matchItem(s, i, c)) fItems.push(i); }));
    if (!fItems.length) return { kind: 'favEmpty' };
    sections.push({ heading: null, gr: 'from-rose-400 to-rose-600', catId: null, items: sortItems(s, fItems) });
    totalFound = fItems.length;
  } else if (isHomeView(s)) {
    return { kind: 'home' };
  } else {
    const _all = s.activeCat === 'all' || s.activeCat === 'home';
    // "Barchasi": admin "Yangi" belgisi qo'ygan resurslar eng tepada alohida bo'limda (o'z kategoriyasida ham tepada turadi)
    if (_all && !s.cq.trim() && s.sortMode === 'def') {
      const nw = newsFirst(all.flatMap(c => c.items.filter(i => newsOnTop(i) && matchItem(s, i, c))));
      if (nw.length) sections.push({ heading: s.t('Yangi'), gr: 'from-emerald-500 to-cyan-500', catId: null, items: nw });
    }
    // Qidiruv "Barchasi"da: barcha bo'limlardagi mos resurslar bitta ro'yxatda, eng mosi tepada
    if (_all && s.cq.trim()) {
      const catOf = new Map<Item, string>();
      const seen = new Set<string>();
      const found: Item[] = [];
      all.forEach(c => c.items.forEach(i => {
        if (!matchItem(s, i, c)) return;
        const k = i.n.toLowerCase();
        if (seen.has(k)) return;   // bir xil nomdagi resurs ikki bo'limda bo'lsa — bir marta
        seen.add(k); found.push(i); if (c.title) catOf.set(i, c.title);
      }));
      if (found.length) sections.push({ heading: null, gr: 'from-violet-500 to-fuchsia-500', catId: null, items: sortItems(s, found), flat: true, catOf });
      totalFound = found.length;
    } else all.forEach(c => {
      if (!_all && s.activeCat !== c.id) return;
      const items = sortItems(s, c.items.filter(i => matchItem(s, i, c)));
      if (!items.length) return;
      totalFound += items.length;
      sections.push({ heading: (_all || s.cq.trim()) ? c.title : null, gr: c.gr, catId: c.id, items });
    });
  }
  if (totalFound === 0) {
    // Resurs topilmasa ham mos qo'llanma bo'lsa ("jarima") — "hech narsa topilmadi" o'rniga qo'llanmalar
    if (s.cq.trim() && hasGuideStrip(s)) return { kind: 'guidesOnly' };
    return { kind: 'none' };
  }
  // Qidiruvda bo'limlar ham eng mos natijasi bo'yicha tartiblanadi
  if (s.cq.trim() && s.sortMode === 'def') sections.sort((a, b) => SEARCH.score(b.items[0], null, s.cq) - SEARCH.score(a.items[0], null, s.cq));
  return { kind: 'sections', sections, total: totalFound };
}

export default function Content() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const activeCat = useCatalog(s => s.activeCat);
  const cq = useCatalog(s => s.cq);
  const filters = useCatalog(s => s.filters);
  const sortMode = useCatalog(s => s.sortMode);
  const favKey = useCatalog(s => (s.activeCat === 'favorites' ? s.favorites.join('|') : ''));
  const data = useCatalog(s => s.data);
  const customApps = useCatalog(s => s.customApps);
  const guides = useCatalog(s => s.guides);

  // Ko'rinish kaliti o'zgarsa — bir lahza skelet (asl renderContent: avval skelet, setTimeout 0 dan keyin natija)
  const key = `${activeCat}\n${cq}\n${filters.join(',')}\n${sortMode}\n${favKey}`;
  const [shown, setShown] = useState(key);
  useEffect(() => {
    if (shown === key) return;
    const tm = setTimeout(() => setShown(key), 0);
    return () => clearTimeout(tm);
  }, [key, shown]);
  const skel = shown !== key;
  const prefix = useCatalog(s => s.prefix), shut = useLocked() && (activeCat === 'my_apps' || activeCat === 'favorites');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => computeView(api.getState(), api.getState().allData()), [shown, data, customApps, guides, api]);

  // Natijalar soni (yuqoridagi #resultCount); shaxsiy ro'yxat / tavsiyalar o'zi yozadi
  useEffect(() => {
    if (shut) api.setState({ resultCount: '' });
    if (shut || skel || view.kind === 'collections' || view.kind === 'my_apps') return;
    api.setState({ resultCount: view.kind === 'sections' ? `${view.total} ta resurs` : '' });
    // Boshqa bo'limda yoki filtrsiz topiladigan bo'lsa — bu "topilmagan" so'rov emas
    if (view.kind === 'none' && !elsewhereCount(api.getState(), api.getState().allData())) logMiss(api, api.getState().cq);
  }, [view, skel, shut, api]);

  const hidden = !skel && !shut && view.kind === 'none';
  let body: React.ReactNode = null;
  if (shut) body = <Gate lang={langOf(prefix)} kind={activeCat === 'favorites' ? 'fav' : 'my'} />;
  else if (skel) body = <SkelGrid id="_skelGrid" />;
  else if (view.kind === 'collections') body = <CollectionsView />;
  else if (view.kind === 'my_apps') body = <MyAppsView />;
  else if (view.kind === 'favEmpty') body = <FavEmpty />;
  else if (view.kind === 'home') body = <><HomeView /><GuideStrip /></>;
  else if (view.kind === 'guidesOnly') body = <GuideStrip />;
  else if (view.kind === 'sections') body = <><GuideStrip /><Sections key={shown} sections={view.sections} /></>;

  return (
    <>
      {/* Main content grid */}
      <div id="appsContainer" className={`space-y-4${hidden ? ' hidden' : ''}`}>{body}</div>

      {/* No results */}
      {hidden ? <NoResults q={cq} /> : <div id="noResults" className="hidden" />}
    </>
  );
}

// "Hech narsa topilmadi": nima qidirilgani, qisman mos resurslar (bir nechta so'zli savolda — har bir so'z alohida),
// maslahat va "Resurs taklif qilish" (savol oldindan yozilgan holda)
function NoResults({ q }: { q: string }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const near = useMemo(() => {
    const toks = SEARCH.norm(q).split(' ').filter(w => w.length >= 3);
    if (toks.length < 2) return [];
    const best = new Map<string, { i: Item; sc: number }>();
    const all = api.getState().allData();
    for (const w of toks) all.forEach(c => c.items.forEach(i => {
      const sc = SEARCH.score(i, c, w);
      if (sc < 2) return;
      const k = i.n.toLowerCase(), o = best.get(k);
      if (!o || o.sc < sc) best.set(k, { i, sc });
    }));
    return [...best.values()].sort((a, b) => b.sc - a.sc).slice(0, 6).map(x => x.i);
  }, [q, data, api]);
  const pick = (name: string) => { const s = api.getState(); s.setQuery(name); s.renderNow(); api.setState({ dropOpen: false }); };
  const other = useMemo(() => elsewhereCount(api.getState(), api.getState().allData()), [q, data, api]);
  const searchAll = () => { const s = api.getState(); s.clearAll(); s.applyGlobalSearch(q.trim()); };
  const shortQ = q.trim().slice(0, 60);
  return (
    <div id="noResults" className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="w-20 h-20 mb-5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-300 dark:text-slate-600">
        <i className="fa-solid fa-magnifying-glass text-4xl" />
      </div>
      <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">{shortQ ? `«${shortQ}» — ${other ? t("bu bo'limda topilmadi") : t('hech narsa topilmadi')}` : t('Hech narsa topilmadi')}</h3>
      <p className="text-sm text-slate-400 mb-5 max-w-sm leading-relaxed">{t("Boshqacha yozib ko'ring: qisqaroq, ruscha yoki inglizcha (masalan, sayt nomi yoki domeni)")}</p>
      {other ? (
        <button onClick={searchAll} className="mb-6 flex items-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold rounded-xl px-5 py-3 text-sm hover:opacity-90 transition-opacity shadow-lg shadow-violet-500/25">
          <i className="fa-solid fa-layer-group text-sm" aria-hidden="true" />{t("Boshqa bo'limlarda topildi:")} {other} · {t("Ko'rish")} <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
        </button>
      ) : null}
      {near.length ? (
        <div className="mb-6 max-w-lg">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">{t('Qisman mos')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {near.map(i => (
              <button key={i.n} onClick={() => pick(i.n)} className="px-3 py-1.5 rounded-xl text-sm font-bold bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20 transition-colors">{i.n}</button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={() => api.getState().openSuggestModal(q.trim())} className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold rounded-xl px-5 py-2.5 text-sm hover:opacity-90 transition-opacity shadow-lg shadow-emerald-500/25">
          <i className="fa-solid fa-lightbulb text-sm" aria-hidden="true" />{t('Resurs taklif qilish')}
        </button>
        <button onClick={() => api.getState().setCat('all')} className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl px-5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
          <i className="fa-solid fa-border-all text-sm" aria-hidden="true" />{t(' Barcha resurslar')}
        </button>
      </div>
      {other ? null : <p className="text-xs text-slate-400 mt-4 max-w-xs">{t("Bu so'rov bizga yuborildi — tez orada katalogga qo'shishga harakat qilamiz")}</p>}
    </div>
  );
}

export { isHomeView };
