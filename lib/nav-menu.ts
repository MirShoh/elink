// Chap menyuning tepa qismi (kategoriyalardan oldingi bandlar) — BITTA ro'yxat.
// Katalog menyusi (components/catalog/Sidebar.tsx) ham, statik sahifalar menyusi (components/seo/Shell.tsx) ham shundan chiziladi:
// band qo'shish, olib tashlash, tartibini yoki "Yangi" belgisini o'zgartirish faqat shu yerda qilinadi.

export type PinId = 'home' | 'my_apps' | 'favorites' | 'collections' | 'guides' | 'suggested';
/** Sanoq qayerdan: shaxsiy ro'yxat, saqlanganlar, tavsiyalar (brauzer xotirasi) yoki kategoriya resurslari soni */
export type PinCount = 'my' | 'fav' | 'picks' | 'cat' | 'guides';

export type Pin = {
  id: PinId;
  icon: string;
  /** O'zbekcha nom (katalog t() bilan tarjima qiladi) */
  label: string;
  /** Statik sahifalarda nom: UI[lang] kaliti; yo'q bo'lsa — kategoriya nomi (catName) */
  ui?: 'home' | 'myList' | 'saved' | 'picks' | 'guides';
  /** Katalogda ochiladigan bo'lim (?url=<slug>); guides — alohida sahifa /qanday/ */
  cat?: string;
  count?: PinCount;
  /** Rang: oddiy (violet), rose (saqlanganlar), amber (takliflar) */
  tone?: 'violet' | 'rose' | 'amber';
  /** "Yangi" belgisi */
  isNew?: boolean;
  /** Kategoriyada resurs bo'lmasa ko'rsatilmaydi */
  hideEmpty?: boolean;
};

export const PINNED: Pin[] = [
  { id: 'home', icon: 'fa-house', label: 'Bosh sahifa', ui: 'home', cat: 'home' },
  { id: 'my_apps', icon: 'fa-folder-open', label: "Shaxsiy ro'yxat", ui: 'myList', cat: 'my_apps', count: 'my' },
  { id: 'favorites', icon: 'fa-heart', label: 'Saqlanganlar', ui: 'saved', cat: 'favorites', count: 'fav', tone: 'rose' },
  { id: 'collections', icon: 'fa-star', label: 'Tavsiyalar', ui: 'picks', cat: 'collections', count: 'picks' },
  { id: 'guides', icon: 'fa-book-open', label: 'Qanday qilinadi?', ui: 'guides', count: 'guides' },
  { id: 'suggested', icon: 'fa-lightbulb', label: 'Takliflar', cat: 'suggested', count: 'cat', tone: 'amber', isNew: true, hideEmpty: true },
];

/** Tepada turgan kategoriyalar — pastdagi "Kategoriyalar" ro'yxatida takrorlanmaydi */
export const PINNED_CATS = new Set(PINNED.filter(p => p.count === 'cat').map(p => p.cat as string));
