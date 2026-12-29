// Yangi yil aksiyasi: pullik tariflarga 50% chegirma. Muddat Toshkent vaqti bilan, tugagach hammasi o'zi eski holiga qaytadi.
// Sahifalar keshlanadi, shuning uchun HTML'da ikkala narx ham bor: qaysi biri ko'rinishini <head> skripti
// qo'yadigan <html class="sale"> hal qiladi (components/shared/Price.tsx, styles/sale.css).
import type { Lang } from '@/lib/i18n/core';

export const SALE = { from: '2026-12-30T00:00:00+05:00', until: '2027-01-06T00:00:00+05:00', newYear: '2027-01-01T00:00:00+05:00', off: 50 };
export const SALE_PRICE = { fast: { usd: 1.99, uzs: 24_500 }, featured: { usd: 4.99, uzs: 62_500 } };
export const SALE_KEY = 'el_sale_ny27';
export const SALE_POP_KEY = 'el_sale_ny27_pop';

/** Shu vaqtda aksiya bormi (so'rov yuborilgan vaqt yoki hozir) */
export function saleAt(at: string | number | null | undefined = Date.now()): boolean {
  const t = typeof at === 'number' ? at : Date.parse(at || '');
  return t >= Date.parse(SALE.from) && t < Date.parse(SALE.until);
}

/** <head> uchun: sale — narxlar, sale-bar — tepadagi tabrik chizig'i, sale-ny — 1-yanvar kelgan.
 *  Asosiy saytdan boshqa manzilda (test, lokal) boshlanish kuni kutilmaydi — oldindan ko'rish uchun */
export const SALE_HEAD = `(function(){try{var n=Date.now(),d=document.documentElement,h=location.hostname;
if(n>=${Date.parse(SALE.until)}||(n<${Date.parse(SALE.from)}&&/^(www\\.)?elink\\.uz$/.test(h)))return;
d.classList.add('sale');if(n>=${Date.parse(SALE.newYear)})d.classList.add('sale-ny');
if(localStorage.getItem('${SALE_KEY}')!=='1')d.classList.add('sale-bar');}catch(e){}})();`;

export const SALE_TEXT: Record<Lang, { wish: string; later: string; soon: string; now: string; offer: string; short: string; go: string; close: string; until: string; rule: string; letter: string; terms: string }> = {
  uz: {
    wish: "2027-yil sizga sog'lik, omad va yangi g'oyalar olib kelsin. eLink bilan birga bo'lganingiz uchun rahmat!", later: 'Keyinroq',
    soon: 'Kirib kelayotgan yangi yilingiz muborak!', now: 'Yangi yilingiz muborak!',
    offer: "Saytingizni 5-yanvargacha 50% chegirma bilan tepaga chiqaring", short: 'Reklamaga 50% chegirma, 5-yanvargacha', go: 'Batafsil', close: 'Yopish',
    until: 'Yangi yil aksiyasi: 5-yanvargacha 50% chegirma', rule: "5-yanvar oxirigacha yuborilgan so'rovlarga, birinchi 30 kun uchun amal qiladi.",
    letter: '5-yanvargacha 50% chegirma bilan',
    terms: "Aksiya vaqtida reklama sahifasida ko'rsatilgan chegirmali narx amal qiladi. U aksiya tugagunicha yuborilgan so'rovlarga va birinchi 30 kunga tegishli.",
  },
  ru: {
    wish: 'Пусть 2027 год принесёт вам здоровье, удачу и новые идеи. Спасибо, что вы с eLink!', later: 'Позже',
    soon: 'С наступающим Новым годом!', now: 'С Новым годом!',
    offer: 'Поднимите свой сайт наверх со скидкой 50% до 5 января', short: 'Скидка 50% на рекламу до 5 января', go: 'Подробнее', close: 'Закрыть',
    until: 'Новогодняя акция: скидка 50% до 5 января', rule: 'Действует для заявок, отправленных до конца 5 января, на первые 30 дней.',
    letter: 'со скидкой 50% до 5 января',
    terms: 'Во время акции действует цена со скидкой, указанная на странице рекламы. Она относится к заявкам, отправленным до конца акции, и к первым 30 дням.',
  },
  en: {
    wish: 'May 2027 bring you health, luck and new ideas. Thank you for being with eLink!', later: 'Later',
    soon: 'Happy upcoming New Year!', now: 'Happy New Year!',
    offer: 'Put your site on top at 50% off until January 5', short: '50% off advertising until January 5', go: 'See details', close: 'Close',
    until: 'New Year offer: 50% off until January 5', rule: 'Applies to requests sent by the end of January 5 (Tashkent time), for the first 30 days.',
    letter: '50% off until January 5',
    terms: 'During a promotion, the discounted price shown on the advertising page applies. It covers requests sent before the promotion ends and the first 30 days.',
  },
};
