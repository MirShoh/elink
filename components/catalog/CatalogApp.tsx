'use client';
// Katalog ilovasi (asl index.html <body> + core.js/render.js → init()). Server birinchi ko'rinishni (bosh sahifa)
// tayyor HTML qilib beradi; shaxsiy ma'lumotlar (saqlanganlar, tarix, shaxsiy ro'yxat, kliklar keshi) va manzildagi
// bo'lim/qidiruv (?url=, ?q=, ?f=) birinchi chizishdan keyin qo'llanadi.
import StaleReload from '@/components/StaleReload';
import { useEffect, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { StoreApi } from 'zustand/vanilla';
import { CatalogProvider, reloadSaved, syncUserData, useCatalog, useCatalogApi, type CatalogInit, type CatalogState } from '@/lib/catalog/store';
import { fetchClicks } from '@/lib/catalog/api';
import { listsUi, USER_COLS_KEY, type Collection } from '@/lib/catalog/lists';
import { safeParse } from '@/lib/catalog/util';
import { onWant } from '@/lib/account/gate';
import { SAVED_EVENT, SAVED_REMOTE } from '@/lib/account/saved';
import { KEYS } from '@/lib/account/saved-core';
import { whenCatalog } from '@/lib/catalog/data-source';
import StatsWidget from '@/components/widgets/StatsWidget';
import CommunityPromo from './CommunityPromo';
import AdvertisePromo from './AdvertisePromo';
import SaleBar from '@/components/shared/SaleBar';
import SalePopup from '@/components/shared/SalePopup';
import Yordam from '@/components/widgets/Yordam';
import { Sidebar } from './Sidebar';
import { MobileHeader, TopBar } from './Header';
import { Recent, ScrollProgress, ScrollTop, StickyCatBar, Trending } from './Strips';
import Content, { SkelGrid, isHomeView } from './Content';
import { GuidesModal, PlatformModal, ReportModal, SuggestModal, Toast } from './Modals';
// Kamdan-kam ochiladigan oynalar (onboarding, ro'yxat tuzish + QR, shaxsiy resurs, ulashish tarixi, ulashilgan ro'yxat)
// alohida fayllarda: bosh sahifa ochilishida yuklanmaydi, sahifa tayyor bo'lgach fonda keladi (birinchi JS ~kichikroq).
// Hammasi baribir faqat brauzerda ishlaydi (store/localStorage) — serverda chizilmasligi hech narsani o'zgartirmaydi.
const Onboard = dynamic(() => import('./Onboard'), { ssr: false });
const CustomAppModal = dynamic(() => import('./myapps/CustomAppModal'), { ssr: false });
const ShareHistoryDrawer = dynamic(() => import('./share/ShareHistoryDrawer'), { ssr: false });
const ListBuilder = dynamic(() => import('./builder/ListBuilder'), { ssr: false });
const SharedListPage = dynamic(() => import('./builder/SharedListPage'), { ssr: false });

const idle = (cb: () => void) => (typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(cb) : setTimeout(cb, 80));

// Global kliklar: keshdagisi darhol, serverdagisi kelgach (kattasi olinadi)
async function initGlobalClicks(api: StoreApi<CatalogState>) {
  try {
    const rows = await fetchClicks();
    if (!rows.length) return;
    const globalClicks = { ...api.getState().globalClicks };
    rows.forEach(r => { if (r.count > 0) globalClicks[r.name] = Math.max(r.count, globalClicks[r.name] || 0); });
    try { localStorage.setItem('lh_clicks_cache', JSON.stringify(globalClicks)); } catch (e) { /* */ }
    api.setState({ globalClicks });
  } catch (e) { console.warn('[E-Link] DB error:', (e as Error).message); }
}

const BOOTED = new WeakSet<object>();

function Boot() {
  const api = useCatalogApi();
  const homeView = useCatalog(s => isHomeView(s));

  useEffect(() => {
    // StrictMode (dev) effektni ikki marta chaqiradi — ishga tushirish bir marta
    if (BOOTED.has(api)) return;
    BOOTED.add(api);
    const s = api.getState();
    s.hydrate();

    // Havoladan kelgan bo'lim / qidiruv: elink.uz/?url=otmlar (eski: ?cat=ai_chat), elink.uz/?q=payme
    try {
      const sp = new URLSearchParams(location.search);
      const c = s.catFromSlug(sp.get('url') || sp.get('bolim') || sp.get('cat'));
      if (c) api.getState().setCat(c);
      const q = (sp.get('q') || '').trim().slice(0, 100);
      if (q) api.setState({ query: q, cq: q });
      // Statik sahifalar menyusidagi "Bepul / Ilova / Veb" tugmalari: elink.uz/?f=bepul
      const f = sp.get('f');
      if (f && ['bepul', 'mobil', 'web'].includes(f)) api.getState().toggleFilter(f);
    } catch (e) { /* */ }
    // Server chizgan bosh sahifa manzildagi bo'lim qo'llanguncha yashirilgan edi (CatalogPage → PENDING_SCRIPT)
    requestAnimationFrame(() => document.documentElement.classList.remove('el-pending'));

    // Foydalanuvchi ma'lumotlari (boshqa qurilmadan) va qoralama qo'llanmalar fonda keladi
    (async () => {
      if (!api.getState().data.length) api.setState({ data: await whenCatalog(api.getState().lang) });
      // Admin o'zgarishlari server katalogida (admin saqlaganda kesh darhol yangilanadi) — brauzer qayta so'ramaydi
      await syncUserData(api).catch(() => false);
      // Tekshiruv rejimi (?qoralama=1): qoralamalar bilan to'liq ro'yxat
      if (api.getState().guideDrafts) {
        try {
          const r = await fetch('/qanday.json?qoralama=1');
          if (r.ok) { const list = await r.json(); if (Array.isArray(list)) api.getState().setGuides(list); }
        } catch (e) { /* */ }
      }
    })();

    idle(() => { initGlobalClicks(api); });
  }, [api]);

  // Akkaunt bilan tenglash: o'zgarish xabar qilinadi, boshqa tab yoki qurilmadan kelgani qabul qilinadi
  useEffect(() => {
    const load = () => {
      reloadSaved(api);
      const v = safeParse<Collection[]>(USER_COLS_KEY, []);
      if (Array.isArray(v) && JSON.stringify(v) !== JSON.stringify(listsUi.getState().userCols)) listsUi.setState({ userCols: v });
    };
    const ready = () => api.getState().hydrated;
    const tell = () => { if (ready()) window.dispatchEvent(new Event(SAVED_EVENT)); };
    const onSt = (e: StorageEvent) => { if (ready() && (!e.key || Object.values(KEYS).includes(e.key))) load(); };
    const onSee = () => { if (!document.hidden && ready()) load(); };
    const off = [api.subscribe((s, p) => { if (p.hydrated && (s.favorites !== p.favorites || s.customApps !== p.customApps || s.myFolders !== p.myFolders)) tell(); }),
      listsUi.subscribe((s, p) => { if (s.userCols !== p.userCols) tell(); })];
    window.addEventListener(SAVED_REMOTE, load); window.addEventListener('storage', onSt); window.addEventListener('pageshow', onSee); document.addEventListener('visibilitychange', onSee);
    return () => { off.forEach(f => f()); window.removeEventListener(SAVED_REMOTE, load); window.removeEventListener('storage', onSt); window.removeEventListener('pageshow', onSee); document.removeEventListener('visibilitychange', onSee); };
  }, [api]);

  // Mehmon bosgan yurakcha: kirgach o'zi saqlanadi
  useEffect(() => onWant('fav', n => { const s = api.getState(); if (!s.favorites.includes(n)) s.toggleFav(n); }), [api]);

  // Server qo'shgan SEO bloki (barcha qo'llanmalar + kategoriyalar ro'yxati) faqat bosh sahifada ko'rinsin
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.seo-cats').forEach(el => { el.style.display = homeView ? '' : 'none'; });
  }, [homeView]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const inp = document.getElementById(window.innerWidth > 768 ? 'deskSrc' : 'mobSrc') as HTMLInputElement | null;
        inp?.focus(); inp?.select();
      }
    };
    // Takliflar ro'yxati — qidiruv maydonidan tashqariga bosilsa yopiladi
    const onClick = (e: MouseEvent) => {
      if (!api.getState().dropOpen) return;
      const tg = e.target as Node;
      if (!document.getElementById('deskSWrap')?.contains(tg) && !document.getElementById('mobSWrap')?.contains(tg)) api.getState().setDropOpen(false);
    };
    // Sahifa kodini ko'rishni qiyinlashtirish: F12, Ctrl+U, Ctrl+Shift+I/J/C (Mac: Cmd+Option+...)
    // va bo'sh joydagi o'ng tugma menyusi. Havola, rasm, matn maydoni va belgilangan matnda menyu ishlayveradi.
    // Bu faqat to'siq — brauzer menyusidan yoki "view-source:" orqali baribir ko'rish mumkin.
    const K: Record<string, 1> = { KeyI: 1, KeyJ: 1, KeyC: 1, KeyU: 1 };
    const onGuardKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'F12' || (mod && !e.shiftKey && !e.altKey && e.code === 'KeyU') ||
        (mod && (e.shiftKey || e.altKey) && K[e.code])) { e.preventDefault(); e.stopPropagation(); }
    };
    const onCtx = (e: MouseEvent) => {
      const tg = e.target as Element | null;
      if (tg && tg.closest && tg.closest('a[href],input,textarea,select,[contenteditable="true"],img')) return;
      if (String(window.getSelection ? window.getSelection() : '')) return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onGuardKey, true);
    document.addEventListener('contextmenu', onCtx);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onGuardKey, true);
      document.removeEventListener('contextmenu', onCtx);
    };
  }, [api]);
  return null;
}

function Widgets() {
  const lang = useCatalog(s => s.lang);
  const hydrated = useCatalog(s => s.hydrated);
  return (
    <>
      {/* StatsWidget window.USER_ID ni o'qiydi — u hydrate() da qo'yiladi */}
      {hydrated && <StatsWidget lang={lang} />}
      <Yordam lang={lang} bottom={84} bottomMobile={14} />
    </>
  );
}

/** Aylanadigan qismdan tashqarida — skrollda ham joyida turadi */
function TopSale() {
  return <SaleBar lang={useCatalog(s => s.lang)} />;
}
function NewYearPopup() {
  return <SalePopup lang={useCatalog(s => s.lang)} needIntro />;
}

function SkipLink() {
  const t = useCatalog(s => s.t);
  return <a href="#mainContent" className="skip-link sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:bg-violet-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-xl focus:font-bold focus:text-sm">{t("Asosiy mazmunga o'tish")}</a>;
}
function Main({ seo }: { seo?: ReactNode }) {
  const t = useCatalog(s => s.t);
  // Shaxsiy ro'yxat, Saqlanganlar va Tavsiyalar — ish oynasi, ularda footer ko'rsatilmaydi (olib tashlanmaydi, faqat yashiriladi)
  const noFooter = useCatalog(s => ['my_apps', 'collections', 'favorites'].includes(s.activeCat));
  return (
    <main className="flex-1 overflow-y-auto scroll-smooth" id="mainContent" tabIndex={-1} aria-label={t('Asosiy kontent')}>
      {/* Sticky trending */}
      <Trending />
      <div className="w-full px-4 md:px-6 py-2 pb-28 md:pb-14 pb-safe">
        {/* Desktop top bar */}
        <TopBar />
        {/* Scroll progress bar */}
        <ScrollProgress />
        {/* Recently visited */}
        <Recent />
        <StickyCatBar />
        {/* Manzil bo'yicha bo'lim ochilguncha (el-pending) — skelet */}
        <SkelGrid footer={false} className="el-skel" />
        <Content />
      </div>
      <div hidden={noFooter}>{seo}</div>
    </main>
  );
}

export default function CatalogApp({ init, seo }: { init: CatalogInit; seo?: ReactNode }) {
  return (
    <CatalogProvider init={init}>
      <Boot />
      <StaleReload />
      {/* Skip navigation link for keyboard users */}
      <SkipLink />
      <div className="bg-app" role="presentation" />
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <MobileHeader />
        <TopSale />
        <Main seo={seo} />
        <ScrollTop />
      </div>
      <Onboard />
      <CommunityPromo />
      <AdvertisePromo />
      <NewYearPopup />
      <PlatformModal />
      <ReportModal />
      <Toast />
      <CustomAppModal />
      <SuggestModal />
      <GuidesModal />
      <ShareHistoryDrawer />
      <ListBuilder />
      <SharedListPage shareId={init.shareId || null} />
      <Widgets />
    </CatalogProvider>
  );
}
