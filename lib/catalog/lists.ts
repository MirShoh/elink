// Ro'yxatlar qismi (tavsiyalar, shaxsiy ro'yxat papkalari, ro'yxat tuzish, ulashish) oynalarining holati.
// Asl kodda bular document.body ga qo'shilgan alohida oynalar edi; bu yerda — bitta kichik store, oynalarni doim
// o'rnatilgan komponentlar (CustomAppModal, ListBuilder, ShareHistoryDrawer, SharedListPage) chizadi.
// Faqat brauzerda o'zgaradi (serverda doim boshlang'ich holat — yopiq), shuning uchun modul darajasida.
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import type { Item } from '@/lib/types';

/** Kichik oyna (asl _fdDialog): yangi papka / nomini o'zgartirish / papkani o'chirish */
export type FdSpec = {
  /** sarlavha oldidagi ikonka klassi, masalan "fa-folder-plus text-violet-500" */
  icon: string;
  title: string;
  text?: string;
  input?: boolean;
  value?: string;
  ok: string;
  danger?: boolean;
  /** papkani o'chirish: ichidagi resurslar soni (tanlov tugmalari, OK yashirin) */
  choiceN?: number;
  /** false qaytarsa oyna yopilmaydi */
  cb: (v: string) => boolean | void;
};

export type Collection = {
  id: string;
  title: string;
  emoji?: string;
  desc?: string;
  color: string;
  faIcon?: string;
  group?: string;
  groupIcon?: string;
  items: string[];
};

export type SharedData = {
  v?: number;
  title?: string;
  a?: string;
  author?: string;
  k?: string;
  ts?: number;
  items: Item[];
  _clicks?: Record<string, number>;
  [k: string]: unknown;
};

export type ListsUi = {
  fd: (FdSpec & { n: number }) | null;
  /** "Qaysi papkaga?" menyusi (asl openMoveFolder) */
  move: { name: string; anchor: HTMLElement } | null;
  /** Shaxsiy kartochka "⋯" menyusi (asl _mcMenu) */
  mc: { name: string; anchor: HTMLElement; /** papka menyusi: papka id */ folder?: string } | null;
  /** "O'chirib tashlaysizmi?" (asl deleteCustomApp) */
  delApp: { name: string; n: number } | null;
  /** Brauzer bloklagan havolalar (asl _multiBlocked) */
  multi: { blocked: string[]; n: number } | null;
  /** Foydalanuvchi tavsiyalari (localStorage lh_collections) */
  userCols: Collection[];
  /** Ulashgan ro'yxatlar oynasi; 0 — yopiq, aks holda qayta ochish kaliti */
  shareHist: number;
  /** Ulashish tarixi o'zgardi — "Ulashganlar" tugmasi qayta chiziladi */
  histVer: number;
  /** Ro'yxat tuzish oynasi (asl openListBuilderModal); 0 — yopiq */
  lb: number;
  /** Tanlangan resurslar (asl _builderSelected) */
  sel: Map<string, Item>;
  selVer: number;
  /** "Ro'yxatni ulashish" bosqichi; 0 — yopiq */
  bs: number;
  /** Papkani ulashish (asl window._bsFolder) */
  bsFolder: string | null;
  bsTitle: string | null;
  /** Ulashilgan ro'yxat oynasi (asl showListPage) */
  sl: { data: SharedData; code: string | null; views: number; n: number } | null;
};

export const listsUi = createStore<ListsUi>()(() => ({
  fd: null,
  move: null,
  mc: null,
  delApp: null,
  multi: null,
  userCols: [],
  shareHist: 0,
  histVer: 0,
  lb: 0,
  sel: new Map(),
  selVer: 0,
  bs: 0,
  bsFolder: null,
  bsTitle: null,
  sl: null,
}));

let _n = 0;
export const nextN = () => ++_n;
export const useLists = <U,>(sel: (s: ListsUi) => U) => useStore(listsUi, sel);

export function openFd(spec: FdSpec) { listsUi.setState({ fd: { ...spec, n: nextN() } }); }

export const USER_COLS_KEY = 'lh_collections';
export function saveUserCollections(cols: Collection[]) {
  try { localStorage.setItem(USER_COLS_KEY, JSON.stringify(cols)); } catch (e) { /* */ }
  listsUi.setState({ userCols: cols });
}
