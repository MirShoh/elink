// Kirish sahifasi matnlari (uz / ru / en)
import type { Lang } from '@/lib/i18n/core';

const T = {
  title: ['Elink akkauntiga kirish', 'Вход в аккаунт Elink', 'Sign in to Elink'],
  lead: ['Bitta akkaunt elink.uz va Elink Community uchun. Parol kerak emas.', 'Один аккаунт для elink.uz и Elink Community. Пароль не нужен.', 'One account for elink.uz and Elink Community. No password needed.'],
  google: ['Google bilan kirish', 'Войти через Google', 'Sign in with Google'],
  tgHint: ['Telegram orqali kirish:', 'Вход через Telegram:', 'Sign in with Telegram:'],
  off: ["Kirish hozircha sozlanmagan. Birozdan keyin qayta urinib ko'ring.", 'Вход пока не настроен. Попробуйте позже.', 'Sign-in is not set up yet. Please try again later.'],
  loading: ['Yuklanmoqda...', 'Загрузка...', 'Loading...'],
  hello: ['Siz kirgansiz', 'Вы вошли', 'You are signed in'],
  linked: ['Ulangan:', 'Подключено:', 'Connected:'],
  linkGoogle: ["Google'ni ulash", 'Подключить Google', 'Connect Google'],
  linkTg: ["Telegram'ni ulash:", 'Подключить Telegram:', 'Connect Telegram:'],
  back: ['Davom etish', 'Продолжить', 'Continue'],
  logout: ['Chiqish', 'Выйти', 'Sign out'],
  privacy: ["Biz faqat ismingiz, rasmingiz va (Google'da) emailingizni olamiz. Telefon raqamingiz bizga kelmaydi.", 'Мы получаем только имя, фото и (в Google) email. Номер телефона нам не передаётся.', 'We only receive your name, photo and (with Google) your email. Your phone number is never shared with us.'],
  err: ['Kirish amalga oshmadi', 'Не удалось войти', 'Sign-in failed'],
} as const;

const ERR: Record<string, [string, string, string]> = {
  limit: ["Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring.", 'Слишком много попыток. Попробуйте через 10 минут.', 'Too many attempts. Try again in 10 minutes.'],
  banned: ['Bu akkaunt bloklangan.', 'Этот аккаунт заблокирован.', 'This account is blocked.'],
  provider_taken: ['Akkauntingizga shu turdagi boshqa login allaqachon ulangan.', 'К аккаунту уже подключён другой вход этого типа.', 'Another sign-in of this type is already connected to your account.'],
  google_cancel: ['Google orqali kirish bekor qilindi.', 'Вход через Google отменён.', 'Google sign-in was cancelled.'],
  telegram_bad: ["Telegram ma'lumoti tasdiqlanmadi yoki eskirgan. Qayta urinib ko'ring.", 'Данные Telegram не подтверждены или устарели. Попробуйте снова.', 'Telegram data could not be verified or expired. Please try again.'],
};
const IDX: Record<Lang, number> = { uz: 0, ru: 1, en: 2 };

export const t = (lang: Lang, k: keyof typeof T) => T[k][IDX[lang]];
export const errText = (lang: Lang, code: string) => (ERR[code] || null)?.[IDX[lang]] || `${T.err[IDX[lang]]} (${code})`;
