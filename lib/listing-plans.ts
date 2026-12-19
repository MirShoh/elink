// Resurs taklifi rejalari (0-bosqich: onlayn to'lov hali yo'q — tanlov saqlanadi, admin bog'lanadi).
// Narxni o'zgartirish faqat shu yerda. O'zbekcha — so'mda, ruscha/inglizcha — dollarda.
import type { Lang } from '@/lib/i18n/core';

export type ListingPlan = 'free' | 'fast' | 'featured';
export const PLANS: ListingPlan[] = ['free', 'fast', 'featured'];
export const PAID: ListingPlan[] = ['fast', 'featured'];
export const PRICE: Record<ListingPlan, { usd: number; uzs: number }> = {
  free: { usd: 0, uzs: 0 },
  fast: { usd: 3.99, uzs: 49_000 },
  featured: { usd: 9.99, uzs: 125_000 },
};
export const FEATURED_DAYS = 30;

export const isPlan = (v: unknown): v is ListingPlan => typeof v === 'string' && (PLANS as string[]).includes(v);

/** "49 000 so'm" / "$3.99" */
export function priceLabel(plan: ListingPlan, lang: Lang): string {
  const p = PRICE[plan];
  if (!p.usd) return '';
  return lang === 'uz' ? `${p.uzs.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so'm` : `$${p.usd.toFixed(2)}`;
}

/** Statik (SEO) sahifalardagi forma uchun matnlar — uch tilda */
export const PLAN_TEXT: Record<Lang, {
  legend: string; items: Record<ListingPlan, [string, string]>; free: string; note: string; terms: string; contactReq: string; needContact: string; okPaid: string;
}> = {
  uz: {
    legend: 'Joylashuv', free: 'Bepul', terms: 'Shartlar', contactReq: 'Telegram / telefon',
    items: { free: ['Bepul', "Umumiy navbat, katalogning umumiy ro'yxatiga"], fast: ["Tez ko'rib chiqish", '24 soat ichida javob'], featured: ['Featured', `Bo'lim tepasida ${FEATURED_DAYS} kun, "Homiy" belgisi bilan`] },
    note: "Onlayn to'lov tez orada qo'shiladi. Hozircha tanlovingiz saqlanadi va to'lov bo'yicha siz bilan bog'lanamiz. Taklif moderatsiyadan o'tmasa, to'lov olinmaydi yoki qaytariladi.",
    needContact: 'Pullik tanlov uchun Telegram yoki telefon kiriting', okPaid: "Taklifingiz qabul qilindi! To'lov bo'yicha siz bilan bog'lanamiz.",
  },
  ru: {
    legend: 'Размещение', free: 'Бесплатно', terms: 'Условия', contactReq: 'Telegram / телефон',
    items: { free: ['Бесплатно', 'Общая очередь, в общий список каталога'], fast: ['Быстрая проверка', 'Ответ в течение 24 часов'], featured: ['Featured', `${FEATURED_DAYS} дней вверху раздела, с пометкой «Спонсор»`] },
    note: 'Онлайн-оплата скоро появится. Пока ваш выбор сохраняется, и мы свяжемся с вами по оплате. Если ресурс не пройдёт модерацию, оплата не взимается или возвращается.',
    needContact: 'Для платного варианта укажите Telegram или телефон', okPaid: 'Предложение принято! Мы свяжемся с вами по оплате.',
  },
  en: {
    legend: 'Placement', free: 'Free', terms: 'Terms', contactReq: 'Telegram / phone',
    items: { free: ['Free', "Regular queue, added to the catalog's main list"], fast: ['Fast review', 'Decision within 24 hours'], featured: ['Featured', `${FEATURED_DAYS} days at the top of its category, marked "Sponsored"`] },
    note: 'Online payment is coming soon. For now your choice is saved and we will contact you about payment. If the resource is not approved, you are not charged or you get a refund.',
    needContact: 'For a paid option, enter your Telegram or phone', okPaid: 'Submitted! We will contact you about payment.',
  },
};
