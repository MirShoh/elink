// Resurs taklifi rejalari (0-bosqich: onlayn to'lov hali yo'q — tanlov saqlanadi, admin bog'lanadi).
// Narxni o'zgartirish faqat shu yerda. O'zbekcha — so'mda, ruscha/inglizcha — dollarda.
import type { Lang } from '@/lib/i18n/core';
import { SALE_PRICE, SALE_TEXT, saleAt } from '@/lib/sale';

// Ichki nomlar bazada saqlanadi (suggestions.plan), shuning uchun o'zgarmaydi:
//   fast     = "Bo'lim tepasi" — 30 kun o'z bo'limi tepasida, 24 soatda ko'rib chiqiladi
//   featured = "Bosh sahifa"   — 30 kun bosh sahifada + bo'lim tepasida, 12 soatda ko'rib chiqiladi, homiylik davrida ✓ tasdiqlangan belgisi
export type ListingPlan = 'free' | 'fast' | 'featured';
/** Formada oldindan tanlangan tarif — tavsiya etilgan "Bosh sahifa" (foydalanuvchi xohlasa bepulni tanlaydi) */
export const DEFAULT_PLAN: ListingPlan = 'featured';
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
export const priceLabel = (plan: ListingPlan, lang: Lang) => money(PRICE[plan], lang);
/** Aksiyadagi narx (lib/sale.ts) */
export const salePriceLabel = (plan: ListingPlan, lang: Lang) => money(plan === 'free' ? PRICE.free : SALE_PRICE[plan], lang);
/** So'rov yuborilgan paytdagi narx, dollarda (admin uchun): aksiyada yuborilgan bo'lsa — chegirmali */
export const usdAt = (plan: string, at?: string | null): number => !isPlan(plan) || plan === 'free' ? 0 : (saleAt(at) ? SALE_PRICE[plan] : PRICE[plan]).usd;
/** Xat uchun narx: at — so'rov vaqti; berilmasa — hozirgi taklif (aksiyada muddati bilan yoziladi) */
export const letterPrice = (plan: ListingPlan, lang: Lang, at?: string | null) => at
  ? (saleAt(at) ? salePriceLabel : priceLabel)(plan, lang)
  : saleAt() ? `${salePriceLabel(plan, lang)} (${SALE_TEXT[lang].letter})` : priceLabel(plan, lang);

function money(p: { usd: number; uzs: number }, lang: Lang): string {
  if (!p.usd) return '';
  return lang === 'uz' ? `${p.uzs.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so'm` : `$${p.usd.toFixed(2)}`;
}

/** Ko'rsatish tartibi: eng qimmati birinchi (tavsiya), bepul — eng pastda */
export const PLAN_ORDER: ListingPlan[] = ['featured', 'fast', 'free'];

/** Forma matnlari (katalog va statik sahifalardagi ikkala forma uchun) — uch tilda */
export const PLAN_TEXT: Record<Lang, {
  legend: string; badge: string; items: Record<ListingPlan, [string, string]>; perks: Record<ListingPlan, string[]>; free: string;
  cta: string; ctaPlan: { fast: string; featured: string }; ctaFree: string; noCharge: string; refund: string; terms: string; contactReq: string; contactOpt: string; contactPh: string; contactBad: string; contactHint: string; needContact: string; okPaid: string; perMonth: string;
  steps: [string, string]; next: string; back: string; edit: string;
  spTitle: string; spSub: string; spBtn: string; owner: string; ownerSub: string; exists: string; existsAsk: string; noThanks: string; okSponsor: string;
  urlBad: string; urlLocal: string; urlEx: string; foundT: (n: string) => string; foundP: string; foundView: string; foundPromote: string; checking: string;
}> = {
  uz: {
    steps: ['Resurs haqida', 'Joylashtirish'], next: 'Davom etish', back: 'Orqaga', edit: "O'zgartirish",
    spTitle: 'Homiy qilish', spSub: "Resursni ko'proq odam ko'rsin", spBtn: 'Homiy qilish',
    owner: 'Bu sizning saytingizmi?', ownerSub: "Ko'proq odam ko'rsin — bo'lim tepasiga yoki bosh sahifaga chiqaring",
    exists: 'katalogda bor', existsAsk: "Ko'proq odam ko'rishini xohlaysizmi? Uni tepaga chiqarish mumkin.", noThanks: "Yo'q, rahmat",
    okSponsor: "So'rovingiz qabul qilindi! To'lov bo'yicha siz bilan bog'lanamiz.",
    urlBad: "Havola noto'g'ri ko'rinadi. Saytning to'liq manzilini yozing.", urlLocal: "Bu ichki yoki IP manzil — ochiq sayt manzilini yozing.", urlEx: 'Masalan: https://example.uz',
    foundT: n => `«${n}» katalogda allaqachon bor`, foundP: "Uni qayta taklif qilish shart emas. Xohlasangiz, ko'proq odam ko'rishi uchun tepaga chiqarishingiz mumkin.", foundView: "Katalogda ko'rish", foundPromote: 'Tepaga chiqarish', checking: 'Tekshirilmoqda…',
    legend: 'Qanday joylashtiramiz?', badge: 'Tavsiya etiladi', free: 'Bepul', terms: 'Shartlar', contactReq: 'Email, Telegram yoki telefon', contactOpt: 'Email, Telegram yoki telefon (ixtiyoriy)', contactPh: 'ism@mail.uz, @username yoki +998...', contactBad: "Kontakt noto'g'ri. Email (ism@mail.uz), Telegram (@username) yoki telefon (+998 90 123 45 67) yozing.", perMonth: '30 kun',
    items: { featured: ['Bosh sahifa', "Saytga kirgan har kim ko'radi"], fast: ["Bo'lim tepasi", "O'z bo'limida birinchi turadi"], free: ['Bepul', 'Umumiy navbat bilan'] },
    perks: {
      featured: [`${FEATURED_DAYS} kun bosh sahifada`, "Bo'lim tepasida ham turadi", '"Tasdiqlangan" belgisi', "12 soat ichida ko'rib chiqiladi"],
      fast: [`${FEATURED_DAYS} kun bo'lim tepasida`, "24 soat ichida ko'rib chiqiladi", '"Homiy" belgisi bilan ajralib turadi'],
      free: ["Navbat bo'yicha ko'rib chiqiladi", "Umumiy ro'yxatga qo'shiladi"],
    },
    cta: 'Yuborish', ctaPlan: { featured: 'Bosh sahifaga chiqarish', fast: 'Tepaga chiqarish' }, ctaFree: 'Bepul yuborish',
    noCharge: "Hozir pul yechilmaydi — to'lov bo'yicha o'zimiz bog'lanamiz",
    refund: "Moderatsiyadan o'tmasa, to'lov to'liq qaytariladi",
    contactHint: "To'lov bo'yicha shu manzil orqali bog'lanamiz",
    needContact: 'Pullik tanlov uchun email, Telegram yoki telefon kiriting — shu orqali bog\'lanamiz', okPaid: "Taklifingiz qabul qilindi! To'lov bo'yicha siz bilan bog'lanamiz.",
  },
  ru: {
    steps: ['О ресурсе', 'Размещение'], next: 'Продолжить', back: 'Назад', edit: 'Изменить',
    spTitle: 'Продвинуть', spSub: 'Пусть ресурс увидит больше людей', spBtn: 'Продвинуть',
    owner: 'Это ваш сайт?', ownerSub: 'Пусть его увидит больше людей — поднимите его вверх раздела или на главную',
    exists: 'уже есть в каталоге', existsAsk: 'Хотите, чтобы его видело больше людей? Его можно поднять вверх.', noThanks: 'Нет, спасибо',
    okSponsor: 'Заявка принята! Мы свяжемся с вами по оплате.',
    urlBad: 'Ссылка выглядит неверной. Укажите полный адрес сайта.', urlLocal: 'Это внутренний или IP-адрес — укажите адрес открытого сайта.', urlEx: 'Например: https://example.uz',
    foundT: n => `«${n}» уже есть в каталоге`, foundP: 'Предлагать его снова не нужно. Если хотите, его можно поднять наверх, чтобы его видело больше людей.', foundView: 'Открыть в каталоге', foundPromote: 'Поднять наверх', checking: 'Проверяем…',
    legend: 'Как разместить?', badge: 'Рекомендуем', free: 'Бесплатно', terms: 'Условия', contactReq: 'Email, Telegram или телефон', contactOpt: 'Email, Telegram или телефон (необязательно)', contactPh: 'name@mail.uz, @username или +998...', contactBad: 'Контакт указан неверно. Укажите email (name@mail.uz), Telegram (@username) или телефон (+998 90 123 45 67).', perMonth: '30 дней',
    items: { featured: ['Главная страница', 'Видит каждый посетитель'], fast: ['Вверху раздела', 'Первым в своём разделе'], free: ['Бесплатно', 'В общей очереди'] },
    perks: {
      featured: [`${FEATURED_DAYS} дней на главной странице`, 'Также вверху своего раздела', 'Значок «Проверено»', 'Проверка в течение 12 часов'],
      fast: [`${FEATURED_DAYS} дней вверху раздела`, 'Проверка в течение 24 часов', 'Выделен пометкой «Спонсор»'],
      free: ['Проверка в порядке очереди', 'Попадает в общий список'],
    },
    cta: 'Отправить', ctaPlan: { featured: 'Разместить на главной', fast: 'Поднять наверх' }, ctaFree: 'Отправить бесплатно',
    noCharge: 'Сейчас деньги не списываются — мы сами свяжемся по оплате',
    refund: 'Если ресурс не пройдёт модерацию, оплата возвращается полностью',
    contactHint: 'По этому контакту мы свяжемся с вами по оплате',
    needContact: 'Для платного варианта укажите email, Telegram или телефон — так мы с вами свяжемся', okPaid: 'Предложение принято! Мы свяжемся с вами по оплате.',
  },
  en: {
    steps: ['About the resource', 'Listing'], next: 'Continue', back: 'Back', edit: 'Edit',
    spTitle: 'Promote', spSub: 'Get your resource seen by more people', spBtn: 'Promote',
    owner: 'Is this your website?', ownerSub: 'Get it seen by more people — move it to the top of its category or onto the homepage',
    exists: 'is already in the catalog', existsAsk: 'Want more people to see it? You can move it to the top.', noThanks: 'No, thanks',
    okSponsor: 'Request received! We will contact you about payment.',
    urlBad: "That link doesn't look right. Enter the site's full address.", urlLocal: "That's an internal or IP address — enter a public website address.", urlEx: 'For example: https://example.com',
    foundT: n => `"${n}" is already in the catalog`, foundP: "No need to suggest it again. If you like, you can move it to the top so more people see it.", foundView: 'View in catalog', foundPromote: 'Move to the top', checking: 'Checking…',
    legend: 'How should we list it?', badge: 'Recommended', free: 'Free', terms: 'Terms', contactReq: 'Email, Telegram or phone', contactOpt: 'Email, Telegram or phone (optional)', contactPh: 'name@mail.com, @username or +998...', contactBad: 'That contact looks wrong. Enter an email (name@mail.com), Telegram (@username) or phone (+998 90 123 45 67).', perMonth: '30 days',
    items: { featured: ['Homepage', 'Seen by every visitor'], fast: ['Top of category', 'First in its category'], free: ['Free', 'Regular queue'] },
    perks: {
      featured: [`${FEATURED_DAYS} days on the homepage`, 'Also at the top of its category', '"Verified" badge', 'Reviewed within 12 hours'],
      fast: [`${FEATURED_DAYS} days at the top of its category`, 'Reviewed within 24 hours', 'Stands out with a "Sponsored" label'],
      free: ['Reviewed in queue order', 'Added to the main list'],
    },
    cta: 'Submit', ctaPlan: { featured: 'Feature on homepage', fast: 'Boost to top' }, ctaFree: 'Submit for free',
    noCharge: "You won't be charged now — we'll contact you about payment",
    refund: 'If it is not approved, you get a full refund',
    contactHint: "We'll use this to contact you about payment",
    needContact: "For a paid option, enter your email, Telegram or phone — that's how we'll reach you", okPaid: 'Submitted! We will contact you about payment.',
  },
};

/** Yuborilgandan keyingi tasdiqlash oynasi (SubmitDone): sarlavha va "keyin nima bo'ladi" qadamlari — uch holat, uch til.
 *  [ikonka, sarlavha, izoh]; izohda {c} — foydalanuvchi yozgan kontakt (Telegram/telefon) */
type DoneKind = 'free' | 'paid' | 'sponsor';
type DoneStep = [string, string, string];
export const DONE_TEXT: Record<Lang, { title: Record<DoneKind, string>; sub: Record<DoneKind, string>; next: string; close: string; again: string; tier: Record<ListingPlan, string>; steps: (k: DoneKind, plan: ListingPlan) => DoneStep[] }> = {
  uz: {
    title: { free: 'Taklifingiz qabul qilindi!', paid: "So'rovingiz qabul qilindi!", sponsor: "Homiylik so'rovi qabul qilindi!" },
    sub: { free: "Rahmat — foydali sayt bilan katalogni boyitganingiz uchun.", paid: "Rahmat! To'lov bo'yicha tez orada siz bilan bog'lanamiz.", sponsor: "Rahmat! To'lov bo'yicha tez orada siz bilan bog'lanamiz." },
    next: "Keyin nima bo'ladi?", close: 'Tushunarli', again: 'Yana resurs taklif qilish',
    tier: { featured: 'Bosh sahifa · 30 kun', fast: "Bo'lim tepasi · 30 kun", free: 'Bepul joylashtirish' },
    steps: (k, plan) => k === 'free' ? [
      ['fa-check', 'Qabul qilindi', "Taklifingiz moderatorga yetib bordi."],
      ['fa-magnifying-glass', "Ko'rib chiqiladi", "Navbat bilan tekshiramiz: havola ishlaydimi, foydalimi."],
      ['fa-globe', 'Katalogga qo\'shiladi', "Ma'qullansa, 14 kun \"Yangi\" belgisi bilan chiqadi."],
    ] : [
      ['fa-check', 'Qabul qilindi', "So'rovingiz bizga yetib bordi."],
      ['fa-comments', "Siz bilan bog'lanamiz", "{c} orqali to'lov yo'lini aytamiz. Hozir pul yechilmaydi."],
      k === 'sponsor' ? ['fa-rocket', "To'lovdan keyin tepada", plan === 'featured' ? "Resurs 30 kun bosh sahifada va bo'lim tepasida turadi." : "Resurs 30 kun o'z bo'limining tepasida turadi."]
        : ['fa-magnifying-glass', plan === 'featured' ? '12 soat ichida tekshiramiz' : '24 soat ichida tekshiramiz', "Ma'qullansa — 30 kun tepada. O'tmasa, pul to'liq qaytariladi."],
      ['fa-chart-column', 'Hisobot', "Necha kishi ko'rgani va bosganini shaxsiy havola orqali kuzatasiz."],
    ],
  },
  ru: {
    title: { free: 'Предложение принято!', paid: 'Заявка принята!', sponsor: 'Заявка на продвижение принята!' },
    sub: { free: 'Спасибо, что пополняете каталог полезным сайтом.', paid: 'Спасибо! Скоро свяжемся с вами по оплате.', sponsor: 'Спасибо! Скоро свяжемся с вами по оплате.' },
    next: 'Что дальше?', close: 'Понятно', again: 'Предложить ещё ресурс',
    tier: { featured: 'Главная · 30 дней', fast: 'Верх раздела · 30 дней', free: 'Бесплатное размещение' },
    steps: (k, plan) => k === 'free' ? [
      ['fa-check', 'Принято', 'Предложение передано модератору.'],
      ['fa-magnifying-glass', 'Проверка', 'Проверим по очереди: работает ли ссылка и полезен ли сайт.'],
      ['fa-globe', 'Добавим в каталог', 'После одобрения 14 дней будет с пометкой «Новое».'],
    ] : [
      ['fa-check', 'Принято', 'Заявка у нас.'],
      ['fa-comments', 'Свяжемся с вами', 'Напишем на {c} и подскажем способ оплаты. Сейчас деньги не списываются.'],
      k === 'sponsor' ? ['fa-rocket', 'После оплаты — наверху', plan === 'featured' ? 'Ресурс 30 дней на главной и вверху раздела.' : 'Ресурс 30 дней вверху своего раздела.']
        : ['fa-magnifying-glass', plan === 'featured' ? 'Проверим за 12 часов' : 'Проверим за 24 часа', 'После одобрения — 30 дней наверху. Если нет — полный возврат.'],
      ['fa-chart-column', 'Отчёт', 'Показы и переходы — по личной ссылке.'],
    ],
  },
  en: {
    title: { free: 'Suggestion received!', paid: 'Request received!', sponsor: 'Promotion request received!' },
    sub: { free: 'Thanks for adding a useful site to the catalog.', paid: "Thanks! We'll contact you about payment soon.", sponsor: "Thanks! We'll contact you about payment soon." },
    next: 'What happens next?', close: 'Got it', again: 'Suggest another resource',
    tier: { featured: 'Homepage · 30 days', fast: 'Top of category · 30 days', free: 'Free listing' },
    steps: (k, plan) => k === 'free' ? [
      ['fa-check', 'Received', 'Your suggestion has reached a moderator.'],
      ['fa-magnifying-glass', 'Review', 'We check it in order: does the link work, is it useful.'],
      ['fa-globe', 'Added to the catalog', 'Once approved, it shows with a "New" label for 14 days.'],
    ] : [
      ['fa-check', 'Received', 'We have your request.'],
      ['fa-comments', "We'll contact you", "We'll message {c} with the payment options. Nothing is charged now."],
      k === 'sponsor' ? ['fa-rocket', 'On top after payment', plan === 'featured' ? 'Your resource stays on the homepage and top of its category for 30 days.' : 'Your resource stays at the top of its category for 30 days.']
        : ['fa-magnifying-glass', plan === 'featured' ? 'Reviewed within 12 hours' : 'Reviewed within 24 hours', 'Once approved — 30 days on top. If not, a full refund.'],
      ['fa-chart-column', 'Report', 'Track impressions and clicks with a private link.'],
    ],
  },
};
