// Katalog ilovasining holati (asl core.js + render.js dagi global o'zgaruvchilar va funksiyalar).
// Har sahifa uchun alohida zustand store (CatalogProvider) — serverda so'rovlar orasida aralashmaydi.
// Komponentlar: useCatalog(s => s.x), imperativ: useCatalogApi().getState().addClick(...)
import { LEGACY_SLUG, SPECIAL_SLUG } from '@/lib/catalog-meta';
import { createContext, createElement, useContext, useState, type ReactNode } from 'react';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';
import type { Category, GuideListItem, Item } from '@/lib/types';
import type { Lang } from '@/lib/i18n/core';
import { makeTranslator, type SpaDict, type Translator } from '@/lib/i18n/spa';
import { SEARCH } from './search';
import { CAT_TITLES, MAX_HIST, cleanName, findItem, safeParse, unEnt } from './util';
import { hadAccount } from '../account/saved';
import { askFor, locked } from '../account/gate';
import * as api from './api';
import { readCatalog } from './data-source';

/** Ro'yxatlar agenti (collections / myapps / builder / share) ro'yxatdan o'tkazadigan amallar */
export type ExtHandlers = {
  /** "+" — yangi shaxsiy resurs oynasi (asl openCustomModal) */
  openCustomModal: () => void;
  /** Shaxsiy resursni tahrirlash (asl openEditModal) */
  openEditModal: (name: string) => void;
  /** Shaxsiy resursni o'chirish (tasdiq oynasi bilan, asl deleteCustomApp) */
  deleteCustomApp: (name: string) => void;
  /** Papkaga ko'chirish menyusi (asl openMoveFolder(name, btn)) */
  openMoveFolder: (name: string, anchor: HTMLElement) => void;
  /** Bir nechta havolali shaxsiy resurs: hammasini ochadi; true — ochildi (asl openItemUrls) */
  openItemUrls: (name: string) => boolean;
  /** Ro'yxat tuzish oynasi (asl openListBuilderModal) */
  openListBuilderModal: () => void;
};

export type Plat = { name: string; url: string; hasWeb: boolean; hasMobil: boolean; item: Item };
export type Folder = { id: string; name: string; ts: number; src?: string; [k: string]: unknown };

export type CatalogInit = {
  lang: Lang;
  dict: SpaDict | null;
  /** Berilmasa — /catalog-data/<til>.js dan (lib/catalog/data-source.ts) */
  data?: Category[];
  /** Server site_resources / deleted_resources ni qo'shgan (asl window.DATA_MERGED) */
  merged: boolean;
  guides: GuideListItem[];
  /** /share-<id> — ulashilgan ro'yxat kodi */
  shareId?: string | null;
};

export type CatalogState = {
  lang: Lang;
  t: Translator;
  /** Til prefiksi: '' | '/ru' | '/en' */
  prefix: string;
  data: Category[];
  merged: boolean;
  guides: GuideListItem[];
  guideByHost: Map<string, GuideListItem[]>;
  /** ?qoralama=1 — qo'llanmalar qoralamalari bilan */
  guideDrafts: boolean;

  activeCat: string;
  /** Qidiruv maydonidagi matn (jonli) */
  query: string;
  /** Natijalar chizilgan qidiruv (asl renderContent() paytidagi query) */
  cq: string;
  filters: string[];
  sortMode: string;
  /** Saralash menyusidan tanlangan (yorliq/ikonka shundan keyin yangilanadi) */
  sortTouched: boolean;

  favorites: string[];
  srchHist: string[];
  recentlyVisited: Item[];
  globalClicks: Record<string, number>;
  customApps: Item[];
  myFolders: Folder[];
  /** Ochiq papka id; null — asosiy ro'yxat */
  myFolderOpen: string | null;
  userId: string;

  /** Yuqoridagi sarlavha (home/all da qidiruvga qarab o'zi almashadi) */
  pageTitle: string;
  /** Qidiruv maydonlari placeholder'i; null — boshlang'ich ("Qidirish... (Ctrl+K)" / "Qidirish...") */
  searchPh: string | null;
  /** "123 ta resurs" (asl #resultCount) */
  resultCount: string;
  dropOpen: boolean;

  toast: { msg: string; ic: string; n: number } | null;
  toastShown: boolean;
  plat: Plat | null;
  platOpen: boolean;
  report: { name: string; url: string } | null;
  reportOpen: boolean;
  suggestOpen: boolean;
  suggestPrefill: string;
  /** Katalogda bor resursni homiy qilish (karta tugmasi) — oyna darrov tarif tanlovidan ochiladi */
  suggestSponsor: { name: string; url: string } | null;
  guidesModal: { name: string; host: string } | null;
  /** O'z klikidan keyin ko'rishlar soni "sakraydi" (do-pop) */
  pop: { name: string; n: number } | null;

  shareId: string | null;
  /** Menyudagi "Tavsiyalar" soni; null — DEFAULT_COLLECTIONS_COUNT (ro'yxatlar agenti yangilaydi) */
  collectionsCount: number | null;
  /** localStorage o'qildi (birinchi chizishdan keyin) */
  hydrated: boolean;
  ext: Partial<ExtHandlers>;

  // ── amallar ──
  setCat: (id: string) => void;
  setQuery: (q: string, opts?: { fromCat?: boolean }) => void;
  /** Hozirgi query bo'yicha darhol chizish (asl renderContent()) */
  renderNow: () => void;
  applySearch: (q: string) => void;
  applyGlobalSearch: (q: string) => void;
  clearSearch: () => void;
  setDropOpen: (v: boolean) => void;
  toggleFilter: (id: string) => void;
  clearAll: () => void;
  setSortMode: (v: string) => void;
  toggleFav: (name: string, silent?: boolean) => void;
  addClick: (name: string) => void;
  rerenderClickFor: (name: string) => void;
  getClicks: (name: string) => number;
  commitHist: (q: string) => void;
  removeHist: (q: string) => void;
  showToast: (msg: string, ic?: string) => void;
  openPlatformModal: (name: string, url: string, hasWeb: boolean, hasMobil: boolean) => void;
  closePlatformModal: () => void;
  openReportModal: (name: string, url: string) => void;
  closeReportModal: () => void;
  openSuggestModal: (prefill?: string) => void;
  openSponsorModal: (name: string, url: string) => void;
  closeSuggestModal: () => void;
  openGuides: (name: string, host: string) => void;
  closeGuides: () => void;
  /** Bo'lim manzili so'zi (?url=...) */
  catSlug: (id: string) => string;
  catFromSlug: (s: string | null) => string | null;
  /** Barcha bo'limlar + shaxsiy ro'yxat (my_apps.items = customApps), asl DATA */
  allData: () => Category[];
  /** customApps ni yozish: localStorage + bazaga (asl _saveCustomApps) */
  saveCustomApps: (apps?: Item[]) => void;
  /** Papkalarni yozish (asl _saveFolders) */
  saveFolders: (folders?: Folder[]) => void;
  /** Bazaga sinxron (asl saveUserDataRemote) */
  saveUserData: () => void;
  syncFoldersFromItems: () => void;
  newFolderId: () => string;
  setExt: (h: Partial<ExtHandlers>) => void;
  setGuides: (list: GuideListItem[]) => void;
  /** Birinchi chizishdan keyin: localStorage dan shaxsiy ma'lumotlar */
  hydrate: () => void;
};

const CLICK_THROTTLE_MS = 2 * 60 * 60 * 1000;
// Maxsus bo'limlar manzili (?url=...) — lib/catalog-meta.ts bilan bir xil; eski o'zbekcha so'zlar LEGACY_SLUG orqali
const CAT_SPECIAL_SLUG = SPECIAL_SLUG;
const ckKey = (name: string) => 'lh_ct_' + name.replace(/[^a-zA-Z0-9]/g, '_');

function byHost(list: GuideListItem[]) {
  const m = new Map<string, GuideListItem[]>();
  list.forEach(g => (g.hosts || []).forEach(h => {
    if (!m.has(h)) m.set(h, []);
    m.get(h)!.push(g);
  }));
  return m;
}

function getOrCreateUserId() {
  let uid = localStorage.getItem('lh_uid');
  if (!uid) {
    // Shaxsiy ma'lumot shu kalit bilan o'qiladi — taxmin qilib bo'lmasligi uchun kriptografik tasodifiy qism
    const rnd = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 20) : Math.random().toString(36).slice(2, 9);
    uid = 'u_' + Date.now().toString(36) + '_' + rnd;
    localStorage.setItem('lh_uid', uid);
  }
  return uid;
}

export function createCatalogStore(init: CatalogInit): StoreApi<CatalogState> {
  let sTimer: ReturnType<typeof setTimeout> | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  let popN = 0, toastN = 0;
  let allCache: { data: Category[]; apps: Item[]; out: Category[] } | null = null;

  return createStore<CatalogState>()((set, get) => {
    const t = makeTranslator(init.dict);
    const persist = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* to'lgan */ } };
    const saveUserData = () => api.saveUserDataRemote(() => get());

    // Tarixga faqat "yakunlangan" qidiruv yoziladi: Enter, natijani ochish, qidiruv maydonidan chiqish yoki
    // bosh sahifadagi qidiruv — va faqat katalogda kamida bitta natija topilsa (xato yozilgani saqlanmaydi)
    const qHasResults = (q: string) => {
      const { data, customApps } = get();
      return data.some(c => c.id !== 'my_apps' && (c.items || []).some(i => SEARCH.strict(i, c, q)))
        || (Array.isArray(customApps) && customApps.some(i => SEARCH.strict(i, null, q)));
    };
    const saveHist = (q: string) => {
      q = q.replace(/\s+/g, ' ').trim(); if (q.length < 2) return;
      const lq = q.toLowerCase();
      // "sol" -> "soliq": yozish jarayonidagi bo'laklar (yangisining boshi bo'lganlar) tarixdan olib tashlanadi
      const srchHist = [q, ...get().srchHist.filter(x => { const lx = x.toLowerCase(); return lx !== lq && !lq.startsWith(lx); })].slice(0, MAX_HIST);
      persist('lh_hist', srchHist);
      set({ srchHist });
    };

    return {
      lang: init.lang,
      t,
      prefix: t.prefix,
      data: init.data || readCatalog(init.lang),
      merged: init.merged,
      guides: init.guides || [],
      guideByHost: byHost(init.guides || []),
      guideDrafts: false,

      activeCat: 'home',   // bosh sahifa: qisqa kirish ko'rinishi ("Barchasi" — menyuda)
      query: '',
      cq: '',
      filters: [],
      sortMode: 'def',
      sortTouched: false,

      favorites: [],
      srchHist: [],
      recentlyVisited: [],
      globalClicks: {},
      customApps: [],
      myFolders: [],
      myFolderOpen: null,
      userId: '',

      pageTitle: 'Bosh sahifa',
      searchPh: null,
      resultCount: '',
      dropOpen: false,

      toast: null,
      toastShown: false,
      plat: null,
      platOpen: false,
      report: null,
      reportOpen: false,
      suggestOpen: false,
      suggestPrefill: '',
      suggestSponsor: null,
      guidesModal: null,
      pop: null,

      shareId: init.shareId || null,
      collectionsCount: null,
      hydrated: false,
      ext: {},

      catSlug: id => CAT_SPECIAL_SLUG[id] || ((get().data.find(c => c.id === id) || {} as Category).sl) || id,
      catFromSlug: s => {
        if (!s) return null;
        s = LEGACY_SLUG[s] || s;   // eski havola: ?url=ai-chatbotlar → ai-chatbots (manzil satri keyin yangisiga almashadi)
        const sp = Object.keys(CAT_SPECIAL_SLUG).find(k => CAT_SPECIAL_SLUG[k] === s);
        if (sp) return sp;
        const c = get().data.find(x => x.sl === s || x.id === s);
        return c ? c.id : (['all', 'home', 'my_apps', 'favorites', 'collections'].includes(s) ? s : null);
      },
      allData: () => {
        const { data, customApps } = get();
        if (allCache && allCache.data === data && allCache.apps === customApps) return allCache.out;
        const out = data.map(c => c.id === 'my_apps' ? { ...c, items: customApps } : c);
        allCache = { data, apps: customApps, out };
        return out;
      },

      setCat: id => {
        if (sTimer) clearTimeout(sTimer);
        // Manzil satrida joriy bo'lim (?url=...): til almashtirilsa yoki sahifa yangilansa — o'sha bo'lim ochiladi, bosh sahifa emas
        try {
          const sp = new URLSearchParams(location.search);
          sp.delete('q');
          sp.delete('cat');
          sp.delete('bolim');
          if (id === 'home') sp.delete('url'); else sp.set('url', get().catSlug(id));
          const s = sp.toString();
          history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
        } catch (e) { /* */ }
        const catTitle = CAT_TITLES[id] || get().data.find(c => c.id === id)?.title || '';
        set({
          activeCat: id, query: '', cq: '', myFolderOpen: null, dropOpen: false,
          pageTitle: catTitle,
          // Barcha qidiruv inputlari placeholder ni yangilash
          searchPh: catTitle && id !== 'home' ? `${catTitle} ichida qidirish...` : 'Qidirish...',
        });
        document.getElementById('mainContent')?.scrollTo({ top: 0, behavior: 'smooth' });
      },

      setQuery: (q, opts) => {
        const patch: Partial<CatalogState> = { query: q };
        if (!opts?.fromCat) {
          /* Yuqori qidiruv DOIM global — my_apps yoki favorites da bo'lsa 'all' ga o'tkazamiz */
          const ac = get().activeCat;
          if (q.trim() && (ac === 'my_apps' || ac === 'favorites')) {
            patch.activeCat = 'all';
            patch.pageTitle = 'Barcha resurslar';
          }
          patch.dropOpen = true;
        }
        set(patch);
        if (sTimer) clearTimeout(sTimer);
        sTimer = setTimeout(() => set({ cq: get().query }), 160);
      },
      renderNow: () => { if (sTimer) clearTimeout(sTimer); set({ cq: get().query }); },
      applySearch: q => {
        if (sTimer) clearTimeout(sTimer);
        set({ query: q, cq: q, dropOpen: false });
      },
      applyGlobalSearch: q => {
        if (sTimer) clearTimeout(sTimer);
        set({ activeCat: 'all', pageTitle: 'Barcha resurslar', query: q, cq: q, dropOpen: false });
      },
      clearSearch: () => {
        if (sTimer) clearTimeout(sTimer);
        set({ query: '', cq: '', dropOpen: false });
      },
      setDropOpen: v => set({ dropOpen: v }),

      toggleFilter: id => {
        const { filters } = get();
        set({ filters: filters.includes(id) ? filters.filter(x => x !== id) : [...filters, id], cq: get().query });
      },
      clearAll: () => set({ filters: [], sortMode: 'def', cq: get().query }),
      setSortMode: v => set({ sortMode: v, sortTouched: true, cq: get().query }),

      toggleFav: (name, silent) => {
        if (!name) return;
        if (locked()) { askFor('fav', name); return; }   // kirgach o'zi saqlanadi (CatalogApp)
        const { favorites } = get();
        const wasIn = favorites.includes(name);
        const next = wasIn ? favorites.filter(n => n !== name) : favorites.concat([name]);
        persist('lh_favs', next);
        set({ favorites: next });
        saveUserData();
        if (!silent && !wasIn) get().showToast("Saqlanganlarga qo'shildi!", 'fa-heart text-rose-400');
      },

      getClicks: name => get().globalClicks[name] || 0,
      addClick: name => {
        const s = get();
        // Qidiruv natijasidan resurs ochildi — demak qidiruv yakunlangan, tarixga yoziladi
        if (s.query.trim()) s.commitHist(s.query);
        const last = parseInt(localStorage.getItem(ckKey(name)) || '0', 10);
        if (Date.now() - last > CLICK_THROTTLE_MS) {
          localStorage.setItem(ckKey(name), String(Date.now()));
          const globalClicks = { ...get().globalClicks, [name]: (get().globalClicks[name] || 0) + 1 };
          persist('lh_clicks_cache', globalClicks);
          set({ globalClicks });
          api.supaIncrement(name).then(serverVal => {
            if (serverVal !== null && serverVal !== get().globalClicks[name]) {
              const gc = { ...get().globalClicks, [name]: serverVal };
              persist('lh_clicks_cache', gc);
              set({ globalClicks: gc });
            }
          });
        }
        const foundItem = findItem(get().allData(), name);
        if (foundItem) {
          const recentlyVisited = [foundItem, ...get().recentlyVisited.filter(i => i.n !== name)].slice(0, 8);
          persist('lh_recent', recentlyVisited);
          set({ recentlyVisited });
        }
      },
      rerenderClickFor: name => set({ pop: { name, n: ++popN } }),

      commitHist: q => {
        q = String(q || '').replace(/\s+/g, ' ').trim();
        if (q.length < 2 || q.length > 80) return;
        try { if (!qHasResults(q)) return; } catch (e) { return; }
        saveHist(q);
      },
      removeHist: q => {
        const srchHist = get().srchHist.filter(x => x !== q);
        persist('lh_hist', srchHist);
        set({ srchHist });
      },

      showToast: (msg, ic = 'fa-circle-check text-emerald-400') => {
        // icon klassi faqat harf, raqam, '-' va bo'sh joy bo'lishi kerak
        const safeIc = String(ic).replace(/[^a-zA-Z0-9\-_ ]/g, '');
        set({ toast: { msg, ic: safeIc, n: ++toastN }, toastShown: true });
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => set({ toastShown: false }), 2500);
      },

      openPlatformModal: (name, url, hasWeb, hasMobil) => {
        const item = findItem(get().allData(), name);
        if (!item) { get().addClick(name); window.open(url, '_blank', 'noopener,noreferrer'); return; }
        set({ plat: { name, url, hasWeb, hasMobil, item }, platOpen: true });
      },
      closePlatformModal: () => set({ platOpen: false }),
      openReportModal: (name, url) => set({ report: { name, url }, reportOpen: true }),
      closeReportModal: () => set({ reportOpen: false }),
      openSuggestModal: (prefill) => set({ suggestOpen: true, suggestSponsor: null, suggestPrefill: typeof prefill === 'string' ? prefill.slice(0, 120) : '' }),
      openSponsorModal: (name, url) => set({ suggestOpen: true, suggestSponsor: { name, url }, suggestPrefill: '' }),
      closeSuggestModal: () => set({ suggestOpen: false }),
      // Kartadagi belgi bosilganda: 1 ta qo'llanma bo'lsa — to'g'ri unga, bir nechta bo'lsa — ro'yxat oynasi
      openGuides: (name, host) => {
        const list = get().guideByHost.get(host) || [];
        if (!list.length) return;
        if (list.length === 1) { location.href = guidesHref(get(), list[0].slug); return; }
        set({ guidesModal: { name, host } });
      },
      closeGuides: () => set({ guidesModal: null }),

      saveCustomApps: apps => {
        const customApps = apps || get().customApps;
        persist('lh_custom_apps', customApps);
        set({ customApps });
        saveUserData();
      },
      saveFolders: folders => {
        const myFolders = folders || get().myFolders;
        persist('lh_folders', myFolders);
        set({ myFolders });
      },
      saveUserData,
      syncFoldersFromItems: () => {
        const { customApps } = get();
        const myFolders = [...get().myFolders];
        let ch = false;
        customApps.forEach(a => {
          if (a && a.f && !myFolders.some(f => f.id === a.f)) { myFolders.push({ id: a.f, name: cleanName(a.fn || '') || 'Papka', ts: Date.now() }); ch = true; }
        });
        if (ch) get().saveFolders(myFolders);
      },
      newFolderId: () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      setExt: h => set({ ext: { ...get().ext, ...h } }),
      setGuides: list => set({ guides: list, guideByHost: byHost(list) }),

      hydrate: () => {
        let customApps = safeParse<Item[]>('lh_custom_apps', []);
        if (!Array.isArray(customApps)) customApps = [];
        customApps.forEach(a => { if (a && a.d) a.d = unEnt(a.d); });
        // Shaxsiy ro'yxat papkalari. Papka: {id, name, ts, src?}. Papkadagi resursda: item.f = papka id, item.fn = papka nomi
        // (fn — boshqa qurilmadan sinxronlanganda papka nomini tiklash uchun; bazaga custom_apps bilan birga ketadi).
        let myFolders = safeParse<Folder[]>('lh_folders', []);
        if (!Array.isArray(myFolders)) myFolders = [];
        // avval saqlangan nomlarni ham bir marta tozalaymiz (papka va undagi resurslarning "fn" maydoni)
        {
          let ch = false;
          myFolders.forEach(f => { if (f && typeof f.name === 'string') { const c = cleanName(f.name) || 'Papka'; if (c !== f.name) { f.name = c; ch = true; } } });
          customApps.forEach(a => { if (a && typeof a.fn === 'string') { const c = cleanName(a.fn) || 'Papka'; if (c !== a.fn) { a.fn = c; ch = true; } } });
          if (ch) { persist('lh_folders', myFolders); persist('lh_custom_apps', customApps); }
        }
        let srchHist = safeParse<string[]>('lh_hist', []);
        // Avvalgi versiya yozib qo'ygan bo'laklarni bir marta tozalash ("sol", "soli" ... "soliq" bor bo'lsa)
        try {
          const low = srchHist.map(x => String(x).toLowerCase());
          const clean = srchHist.filter((x, i) => !low.some((y, j) => j !== i && y !== low[i] && y.startsWith(low[i])));
          if (clean.length !== srchHist.length) { srchHist = clean; persist('lh_hist', srchHist); }
        } catch (e) { /* */ }
        // Tekshiruv rejimi: ?qoralama=1 bilan bir marta ochilsa, shu brauzer oynasida boshqa sahifalarga o'tganda ham saqlanadi
        let guideDrafts = false;
        try {
          if (/[?&]qoralama=1/.test(location.search)) sessionStorage.setItem('elink_qoralama', '1');
          if (/[?&]qoralama=0/.test(location.search)) sessionStorage.removeItem('elink_qoralama');
          guideDrafts = sessionStorage.getItem('elink_qoralama') === '1';
        } catch (e) { guideDrafts = /[?&]qoralama=1/.test(location.search); }
        const userId = getOrCreateUserId();
        // Asl core.js global USER_ID — StatsWidget shu id bilan tashriflarni sanaydi
        (window as unknown as { USER_ID: string }).USER_ID = userId;
        set({
          userId,
          customApps, myFolders, srchHist, guideDrafts,
          favorites: safeParse<string[]>('lh_favs', []),
          recentlyVisited: safeParse<Item[]>('lh_recent', []),
          globalClicks: safeParse<Record<string, number>>('lh_clicks_cache', {}),
          hydrated: true,
        });
        get().syncFoldersFromItems();
      },
    };
  });
}

/** "Qanday qilinadi?" manzili: /ru/, /en/ katalogida qo'llanmalar ham shu tilda */
export function guidesHref(s: Pick<CatalogState, 'prefix' | 'guideDrafts'>, slug?: string) {
  return s.prefix + '/how-to/' + (slug ? slug + '/' : (s.guideDrafts ? '?qoralama=1' : ''));
}

/** Saqlanganlar boshqa tabda yoki akkauntda o'zgardi: xotiradagi holat brauzer xotirasidan yangilanadi (aks holda eski ro'yxat ustidan yozilardi) */
export function reloadSaved(store: StoreApi<CatalogState>) {
  const s = store.getState(), next: Partial<CatalogState> = {};
  const get = <X,>(k: string, cur: X[]) => { const v = safeParse<X[]>(k, cur); return Array.isArray(v) && JSON.stringify(v) !== JSON.stringify(cur) ? v : null; };
  const favorites = get('lh_favs', s.favorites), customApps = get('lh_custom_apps', s.customApps), myFolders = get('lh_folders', s.myFolders);
  if (favorites) next.favorites = favorites;
  if (customApps) next.customApps = customApps;
  if (myFolders) next.myFolders = myFolders;
  if (Object.keys(next).length) store.setState(next);
}

// ── Shaxsiy ma'lumotlarni bazadan sinxronlash (asl _syncUserData). true — nimadir o'zgardi
export async function syncUserData(store: StoreApi<CatalogState>): Promise<boolean> {
  const s = store.getState();
  if (hadAccount()) return false;   // akkaunt bor: ro'yxatlar o'sha yerdan keladi (lib/account/saved.ts), eski nusxa o'chirilganini qaytarmasin
  // Brauzer oynasi (sessiya) uchun bir marta: boshqa qurilmadagi o'zgarishlar keyingi tashrifda keladi,
  // bu qurilmadagilar esa har o'zgarishda darhol saqlanadi (Vercel so'rovlari tejaladi)
  try { if (sessionStorage.getItem('lh_synced') === s.userId) return false; } catch (e) { /* */ }
  const remote = await api.loadUserDataRemote(s.userId);
  try { sessionStorage.setItem('lh_synced', s.userId); } catch (e) { /* */ }
  if (!remote) return false;
  let changed = false;

  // Uzunlik emas, yangilash vaqti bo'yicha merge qilish.
  // Agar remote'da updated_at bo'lsa, undan foydalanamiz,
  // aks holda uzunlik bo'yicha (xavfsiz tomonga o'tish).
  const remoteTs = remote.updated_at ? new Date(remote.updated_at).getTime() : 0;
  const localTs = parseInt(localStorage.getItem('lh_sync_ts') || '0', 10);
  const remoteIsNewer = remoteTs > 0 ? remoteTs > localTs : false;

  // customApps: remote yangroq yoki remote ko'proq ma'lumot tutsa qabul qilamiz
  if (remoteIsNewer || remote.customApps.length > store.getState().customApps.length) {
    const customApps = remote.customApps;
    customApps.forEach(a => { if (a && a.d) a.d = unEnt(a.d); });
    store.setState({ customApps });
    store.getState().syncFoldersFromItems();
    try { localStorage.setItem('lh_custom_apps', JSON.stringify(customApps)); } catch (e) { /* */ }
    changed = true;
  }

  // favorites: union (ikkalasini birlashtirish — hech birini yo'qotmaymiz)
  const favorites = store.getState().favorites;
  const mergedFavs = [...new Set([...favorites, ...remote.favorites])];
  if (mergedFavs.length !== favorites.length) {
    store.setState({ favorites: mergedFavs });
    try { localStorage.setItem('lh_favs', JSON.stringify(mergedFavs)); } catch (e) { /* */ }
    changed = true;
  }

  if (remoteTs > 0) localStorage.setItem('lh_sync_ts', String(remoteTs));
  return changed;
}

// ── React bog'lamalari
const Ctx = createContext<StoreApi<CatalogState> | null>(null);

export function CatalogProvider({ init, children }: { init: CatalogInit; children: ReactNode }) {
  const [store] = useState(() => createCatalogStore(init));
  return createElement(Ctx.Provider, { value: store }, children);
}
export function useCatalogApi(): StoreApi<CatalogState> {
  const s = useContext(Ctx);
  if (!s) throw new Error('CatalogProvider topilmadi');
  return s;
}
export function useCatalog<U>(selector: (s: CatalogState) => U): U {
  return useStore(useCatalogApi(), selector);
}
/** Tarjimon: t("o'zbekcha matn") → joriy tildagi matn */
export const useT = () => useCatalog(s => s.t);
