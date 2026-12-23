import type { Lang } from '@/lib/i18n/core';
/** Ish turlari (kalit — saqlanadigan nom, ko'rinishi i18n.ts da); so'zlar — nomidan turini topish uchun (so'z boshidan solishtiriladi) */
export const CATS: Record<string, { icon: string; w: Record<Lang, string[]> }> = {
  Ish: { icon: 'fa-briefcase', w: { uz: ['hisobot', 'mijoz', 'loyiha', 'majlis', "yig'ilish", 'shartnoma', 'hujjat', 'uchrashuv', "qo'ng'iroq", 'taqdimot', 'xodim', 'rahbar'],
    ru: ['отчёт', 'отчет', 'клиент', 'проект', 'совещан', 'договор', 'документ', 'встреч', 'позвон', 'презентац', 'письм', 'партнёр'], en: ['report', 'client', 'project', 'meeting', 'contract', 'document', 'call', 'presentation', 'email', 'invoice'] } },
  Shaxsiy: { icon: 'fa-user', w: { uz: ['oila', 'uy', 'mehmon', "tug'ilgan"], ru: ['семь', 'дом', 'гост', 'рожден'], en: ['family', 'guest', 'birthday'] } },
  "O'qish": { icon: 'fa-book', w: { uz: ['dars', 'kitob', "o'qi", 'imtihon', 'kurs', 'konspekt', 'maktab', "lug'at"], ru: ['урок', 'книг', 'экзамен', 'курс', 'конспект', 'школ', 'учить'], en: ['lesson', 'read', 'exam', 'course', 'study', 'school', 'homework'] } },
  "Sog'liq": { icon: 'fa-heart-pulse', w: { uz: ['shifokor', 'doktor', 'dori', 'sport', 'mashq', 'yugur', 'tish'], ru: ['врач', 'доктор', 'лекарств', 'спорт', 'трениров', 'пробежк', 'стоматолог'], en: ['doctor', 'dentist', 'medicine', 'sport', 'workout', 'run', 'gym'] } },
  Xarid: { icon: 'fa-cart-shopping', w: { uz: ['sotib', 'bozor', "do'kon", 'xarid', 'non', "go'sht", 'kiyim'], ru: ['купить', 'рынок', 'магазин', 'покупк', 'хлеб', 'одежд'], en: ['buy', 'market', 'shop', 'grocer', 'bread', 'clothes'] } },
  Boshqa: { icon: 'fa-shapes', w: { uz: [], ru: [], en: [] } },
};
export const guess = (text: string, lang: Lang = 'uz') => { const ws = text.toLowerCase().replace(/[ʻʼ‘’`]/g, "'").split(/[^\p{L}']+/u); return Object.keys(CATS).find(c => CATS[c].w[lang].some(k => ws.some(w => w.startsWith(k) && (k.length > 3 || w.length <= k.length + 2)))); };
