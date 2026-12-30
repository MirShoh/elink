// Chap menyuning tepa qismi (kategoriyalardan oldingi bandlar) — BITTA ro'yxat.
// Katalog menyusi (components/catalog/Sidebar.tsx) ham, statik sahifalar menyusi (components/seo/Shell.tsx) ham shundan chiziladi:
// band qo'shish, olib tashlash, tartibini yoki "Yangi" belgisini o'zgartirish faqat shu yerda qilinadi.

/** "Kun tartibim" (/planner/): lokalda ko'rinadi, serverda PLANNER=1 sozlamasi bilan ochiladi (test va asosiy saytda yoqilgan).
 *  Yig'ishda emas, ishga tushganda o'qiladi: test saytdagi yig'maning o'zi elink.uz ga chiqadi.
 *  Brauzerda qiymat <html data-planner> dan olinadi (ikkala asosiy layout qo'yadi) */
export const PLANNER_ON = typeof document === 'undefined'
  ? process.env.NODE_ENV !== 'production' || process.env.PLANNER === '1'
  : document.documentElement.dataset.planner === '1';

/** Akkaunt (saqlanganlar hamma qurilmada): ACCOUNT="google,telegram" — qaysi usullar ko'rinadi. Bo'sh bo'lsa hech narsa ko'rinmaydi.
 *  PLANNER kabi ishga tushganda o'qiladi, brauzerda <html data-account> dan olinadi */
export const ACCOUNT_WAYS: string[] = (typeof document === 'undefined' ? process.env.ACCOUNT || '' : document.documentElement.dataset.account || '')
  .split(',').map(s => s.trim()).filter(s => s === 'google' || s === 'telegram');

export type PinId = 'home' | 'planner' | 'my_apps' | 'favorites' | 'collections' | 'guides' | 'suggested';
/** Sanoq qayerdan: shaxsiy ro'yxat, saqlanganlar, tavsiyalar (brauzer xotirasi) yoki kategoriya resurslari soni */
export type PinCount = 'my' | 'fav' | 'picks' | 'cat' | 'guides' | 'plan';

export type Pin = {
  id: PinId;
  icon: string;
  /** O'zbekcha nom (katalog t() bilan tarjima qiladi) */
  label: string;
  /** Statik sahifalarda nom: UI[lang] kaliti; yo'q bo'lsa — kategoriya nomi (catName) */
  ui?: 'home' | 'myList' | 'saved' | 'picks' | 'guides';
  /** Alohida sahifa manzili (til qo'shimchasisiz); nomi — lib/planner/i18n.ts da */
  page?: string;
  /** Katalogda ochiladigan bo'lim (?url=<slug>); guides — alohida sahifa /how-to/ */
  cat?: string;
  count?: PinCount;
  /** Rang: oddiy (violet), rose (saqlanganlar), amber (takliflar) */
  tone?: 'violet' | 'rose' | 'amber';
  /** Faqat kirganlar uchun (lib/account/gate.ts) */
  own?: boolean;
  /** Tepada emas, kategoriyalar qismida turadi: guides — eng boshida karta (components/shared/GuideCard.tsx), qolgani "Barchasi"dan keyin */
  low?: boolean;
  /** "Yangi" belgisi */
  isNew?: boolean;
  /** Kategoriyada resurs bo'lmasa ko'rsatilmaydi */
  hideEmpty?: boolean;
};

export const PINNED: Pin[] = [
  { id: 'home', icon: 'fa-house', label: 'Bosh sahifa', ui: 'home', cat: 'home' },
  { id: 'my_apps', icon: 'fa-folder-open', label: "Shaxsiy ro'yxat", ui: 'myList', cat: 'my_apps', count: 'my', own: true },
  ...(PLANNER_ON ? [{ id: 'planner', icon: 'fa-list-check', label: 'Kun tartibim', page: '/planner/', count: 'plan', own: true } as Pin] : []),
  { id: 'favorites', icon: 'fa-heart', label: 'Saqlanganlar', ui: 'saved', cat: 'favorites', count: 'fav', tone: 'rose', own: true },
  { id: 'guides', icon: 'fa-book-open', label: 'Qanday qilinadi?', ui: 'guides', count: 'guides', low: true },
  { id: 'collections', icon: 'fa-star', label: 'Tavsiyalar', ui: 'picks', cat: 'collections', count: 'picks', low: true },
  { id: 'suggested', icon: 'fa-lightbulb', label: 'Takliflar', cat: 'suggested', count: 'cat', tone: 'amber', hideEmpty: true },
];

/** Tepada turgan kategoriyalar — pastdagi "Kategoriyalar" ro'yxatida takrorlanmaydi */
export const PINNED_CATS = new Set(PINNED.filter(p => p.count === 'cat').map(p => p.cat as string));
