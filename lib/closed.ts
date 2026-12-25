// Yopilgan yoki yaqinda yopiladigan xizmatlar belgisi (ro'yxat: lib/closed.json, katalogga lib/server/catalog.ts qo'shadi).
// d — yopilgan (yoki yopiladigan) kun/oy; kelajakdagi kun bo'lsa "yaqinda yopiladi", kun yetgach o'zi "yopilgan" ga o'tadi.
import { tashkentToday } from './news';
import type { Lang } from './i18n/core';

export type Closed = { d?: string; /** nimaga qo'shilgan / o'rniga nima chiqqan */ to?: string; /** o'rnini bosadigan resurslar nomi */ a: string[]; /** /r/<slug>/ */ s?: string };

export const isClosed = (c: Closed | undefined, today = tashkentToday()) => !!c && (!c.d || c.d <= today);
export const isClosing = (c: Closed | undefined, today = tashkentToday()) => !!c && !!c.d && c.d > today;

const MON = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  ruIn: ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
/** "2026-yil martda" / "в марте 2026 года" / "in March 2026"; kuni bo'lsa — kuni bilan */
function when(d: string, lang: Lang) {
  const [y, m, day] = d.split('-'), k = +m - 1;
  if (lang === 'ru') return day ? `${+day} ${MON.ru[k]} ${y} года` : `в ${MON.ruIn[k]} ${y} года`;
  if (lang === 'en') return day ? `on ${MON.en[k]} ${+day}, ${y}` : `in ${MON.en[k]} ${y}`;
  return day ? `${y}-yil ${+day}-${MON.uz[k]}da` : `${y}-yil ${MON.uz[k]}da`;
}

export const CLOSED_BADGE: Record<Lang, [string, string]> = {
  uz: ['Yopilgan', 'Yaqinda yopiladi'], ru: ['Закрыт', 'Скоро закроется'], en: ['Closed', 'Closing soon'],
};
export const INSTEAD: Record<Lang, string> = { uz: "O'rniga", ru: 'Вместо него', en: 'Use instead' };

export const INSTEAD_BTN: Record<Lang, string> = { uz: "O'rniga nima bor", ru: 'Чем заменить', en: 'See alternatives' };

/** Bir gapli izoh: "Sora 2026-yil martda yopildi." */
export function closedText(n: string, c: Closed, lang: Lang, today = tashkentToday()) {
  const w = c.d ? ' ' + when(c.d, lang) : '';
  if (isClosing(c, today)) return lang === 'ru' ? `${n} закроется${w}. Сохраните свои данные заранее.` : lang === 'en' ? `${n} is closing${w}. Save your data before then.` : `${n}${w} yopiladi. Ma'lumotlaringizni oldindan saqlab oling.`;
  const to = c.to ? (lang === 'ru' ? ` Теперь вместо него ${c.to}.` : lang === 'en' ? ` ${c.to} has taken its place.` : ` Endi uning o'rnida ${c.to}.`) : '';
  return (lang === 'ru' ? `Сервис ${n} закрылся${w}.` : lang === 'en' ? `${n} closed${w}.` : `${n}${w} yopildi.`) + to;
}

/** Google sarlavhasi (65 belgigacha) */
export function closedTitle(n: string, c: Closed, lang: Lang, today = tashkentToday()) {
  const soon = isClosing(c, today);
  const v = lang === 'ru' ? [`${n} ${soon ? 'закрывается' : 'закрылся'}: чем заменить | eLink`]
    : lang === 'en' ? [`${n} ${soon ? 'is closing' : 'has shut down'}: alternatives | eLink`]
      : [`${n} ${soon ? 'yopilmoqda' : 'yopildi'}: o'rniga nima ishlatsa bo'ladi | eLink`];
  return v[0].length <= 65 ? v[0] : v[0].replace(' | eLink', '');
}
/** Google tavsifi */
export function closedDesc(n: string, c: Closed, lang: Lang, what: string, today = tashkentToday()) {
  const alts = c.a.length ? ` ${INSTEAD[lang]}: ${c.a.join(', ')}.` : '';
  return `${closedText(n, c, lang, today)}${alts} ${n}: ${what.replace(/[.!…]+$/, '')}.`;
}
