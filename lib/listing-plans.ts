// Resurs taklifi rejalari (0-bosqich: onlayn to'lov hali yo'q — tanlov saqlanadi, admin bog'lanadi).
// Narxni o'zgartirish faqat shu yerda. O'zbekcha — so'mda, ruscha/inglizcha — dollarda.
import type { Lang } from '@/lib/i18n/core';

// Ichki nomlar bazada saqlanadi (suggestions.plan), shuning uchun o'zgarmaydi:
//   fast     = "Bo'lim tepasi" — 30 kun o'z bo'limi tepasida, 24 soatda ko'rib chiqiladi
//   featured = "Bosh sahifa"   — 30 kun bosh sahifada + bo'lim tepasida, 12 soatda ko'rib chiqiladi, homiylik davrida ✓ tasdiqlangan belgisi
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

/** Ko'rsatish tartibi: eng qimmati birinchi (tavsiya), bepul — eng pastda */
export const PLAN_ORDER: ListingPlan[] = ['featured', 'fast', 'free'];

/** Forma matnlari (katalog va statik sahifalardagi ikkala forma uchun) — uch tilda */
export const PLAN_TEXT: Record<Lang, {
  legend: string; badge: string; items: Record<ListingPlan, [string, string]>; perks: Record<ListingPlan, string[]>; free: string;
  cta: string; ctaFree: string; noCharge: string; refund: string; terms: string; contactReq: string; contactHint: string; needContact: string; okPaid: string; perMonth: string;
  steps: [string, string]; next: string; back: string; edit: string;
  spTitle: string; spSub: string; spBtn: string; owner: string; ownerSub: string; exists: string; existsAsk: string; noThanks: string; okSponsor: string;
}> = {
  uz: {
    steps: ['Resurs haqida', 'Joylashtirish'], next: 'Davom etish', back: 'Orqaga', edit: "O'zgartirish",
    spTitle: 'Homiy qilish', spSub: "Resursni ko'proq odam ko'rsin", spBtn: 'Homiy qilish',
    owner: 'Bu sizning saytingizmi?', ownerSub: "Ko'proq odam ko'rsin — bo'lim tepasiga yoki bosh sahifaga chiqaring",
    exists: 'katalogda bor', existsAsk: "Ko'proq odam ko'rishini xohlaysizmi? Uni tepaga chiqarish mumkin.", noThanks: "Yo'q, rahmat",
    okSponsor: "So'rovingiz qabul qilindi! To'lov bo'yicha siz bilan bog'lanamiz.",
    legend: 'Qanday joylashtiramiz?', badge: 'Tavsiya etiladi', free: 'Bepul', terms: 'Shartlar', contactReq: 'Telegram / telefon', perMonth: '30 kun',
    items: { featured: ['Bosh sahifa', "Saytga kirgan har kim ko'radi"], fast: ["Bo'lim tepasi", "O'z bo'limida birinchi turadi"], free: ['Bepul', 'Umumiy navbat bilan'] },
    perks: {
      featured: [`${FEATURED_DAYS} kun bosh sahifada`, "Bo'lim tepasida ham turadi", '"Tasdiqlangan" belgisi', "12 soat ichida ko'rib chiqiladi"],
      fast: [`${FEATURED_DAYS} kun bo'lim tepasida`, "24 soat ichida ko'rib chiqiladi", '"Homiy" belgisi bilan ajralib turadi'],
      free: ["Navbat bo'yicha ko'rib chiqiladi", "Umumiy ro'yxatga qo'shiladi"],
    },
    cta: 'Yuborish', ctaFree: 'Bepul yuborish',
    noCharge: "Hozir pul yechilmaydi — to'lov bo'yicha o'zimiz bog'lanamiz",
    refund: "Moderatsiyadan o'tmasa, to'lov to'liq qaytariladi",
    contactHint: "To'lov bo'yicha shu manzil orqali bog'lanamiz",
    needContact: 'Pullik tanlov uchun Telegram yoki telefon kiriting', okPaid: "Taklifingiz qabul qilindi! To'lov bo'yicha siz bilan bog'lanamiz.",
  },
  ru: {
    steps: ['О ресурсе', 'Размещение'], next: 'Продолжить', back: 'Назад', edit: 'Изменить',
    spTitle: 'Продвинуть', spSub: 'Пусть ресурс увидит больше людей', spBtn: 'Продвинуть',
    owner: 'Это ваш сайт?', ownerSub: 'Пусть его увидит больше людей — поднимите его вверх раздела или на главную',
    exists: 'уже есть в каталоге', existsAsk: 'Хотите, чтобы его видело больше людей? Его можно поднять вверх.', noThanks: 'Нет, спасибо',
    okSponsor: 'Заявка принята! Мы свяжемся с вами по оплате.',
    legend: 'Как разместить?', badge: 'Рекомендуем', free: 'Бесплатно', terms: 'Условия', contactReq: 'Telegram / телефон', perMonth: '30 дней',
    items: { featured: ['Главная страница', 'Видит каждый посетитель'], fast: ['Вверху раздела', 'Первым в своём разделе'], free: ['Бесплатно', 'В общей очереди'] },
    perks: {
      featured: [`${FEATURED_DAYS} дней на главной странице`, 'Также вверху своего раздела', 'Значок «Проверено»', 'Проверка в течение 12 часов'],
      fast: [`${FEATURED_DAYS} дней вверху раздела`, 'Проверка в течение 24 часов', 'Выделен пометкой «Спонсор»'],
      free: ['Проверка в порядке очереди', 'Попадает в общий список'],
    },
    cta: 'Отправить', ctaFree: 'Отправить бесплатно',
    noCharge: 'Сейчас деньги не списываются — мы сами свяжемся по оплате',
    refund: 'Если ресурс не пройдёт модерацию, оплата возвращается полностью',
    contactHint: 'По этому контакту мы свяжемся с вами по оплате',
    needContact: 'Для платного варианта укажите Telegram или телефон', okPaid: 'Предложение принято! Мы свяжемся с вами по оплате.',
  },
  en: {
    steps: ['About the resource', 'Listing'], next: 'Continue', back: 'Back', edit: 'Edit',
    spTitle: 'Promote', spSub: 'Get your resource seen by more people', spBtn: 'Promote',
    owner: 'Is this your website?', ownerSub: 'Get it seen by more people — move it to the top of its category or onto the homepage',
    exists: 'is already in the catalog', existsAsk: 'Want more people to see it? You can move it to the top.', noThanks: 'No, thanks',
    okSponsor: 'Request received! We will contact you about payment.',
    legend: 'How should we list it?', badge: 'Recommended', free: 'Free', terms: 'Terms', contactReq: 'Telegram / phone', perMonth: '30 days',
    items: { featured: ['Homepage', 'Seen by every visitor'], fast: ['Top of category', 'First in its category'], free: ['Free', 'Regular queue'] },
    perks: {
      featured: [`${FEATURED_DAYS} days on the homepage`, 'Also at the top of its category', '"Verified" badge', 'Reviewed within 12 hours'],
      fast: [`${FEATURED_DAYS} days at the top of its category`, 'Reviewed within 24 hours', 'Stands out with a "Sponsored" label'],
      free: ['Reviewed in queue order', 'Added to the main list'],
    },
    cta: 'Submit', ctaFree: 'Submit for free',
    noCharge: "You won't be charged now — we'll contact you about payment",
    refund: 'If it is not approved, you get a full refund',
    contactHint: "We'll use this to contact you about payment",
    needContact: 'For a paid option, enter your Telegram or phone', okPaid: 'Submitted! We will contact you about payment.',
  },
};
