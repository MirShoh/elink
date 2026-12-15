// Login uchun sof funksiyalar (Next'siz, testlanadi: node lib/auth/core.check.mjs).
// Telegram Login Widget imzosi, Google id_token tekshiruvi, xavfsiz qaytish manzili, token xeshi.
import crypto from 'node:crypto';

export const sha256hex = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
/** Sessiya tokeni: 32 bayt tasodif (brauzerga), bazaga faqat sha256hex(token) yoziladi */
export const newToken = () => crypto.randomBytes(32).toString('base64url');
export const isToken = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// ── Telegram ──
const TG_FIELDS = ['id', 'first_name', 'last_name', 'username', 'photo_url', 'auth_date'] as const;
export type TgUser = { id: string; name: string; username: string; photo: string };

/**
 * Telegram Login Widget ma'lumotini tekshiradi (core.telegram.org/widgets/login#checking-authorization):
 * kalit = SHA256(bot token), imzo = HMAC-SHA256(kalit, "key=value\n..." tartiblangan). Faqat Telegram maydonlari olinadi.
 */
export function verifyTelegram(q: Record<string, string | undefined>, botToken: string, nowSec = Math.floor(Date.now() / 1000), maxAgeSec = 3600): TgUser | null {
  if (!botToken || !q.hash || !q.id || !q.auth_date) return null;
  const check = TG_FIELDS.filter(k => q[k] != null && q[k] !== '').sort().map(k => `${k}=${q[k]}`).join('\n');
  const key = crypto.createHash('sha256').update(botToken).digest();
  const sig = crypto.createHmac('sha256', key).update(check).digest('hex');
  if (!safeEq(sig, String(q.hash).toLowerCase())) return null;
  const at = Number(q.auth_date);
  if (!Number.isFinite(at) || nowSec - at > maxAgeSec || at - nowSec > 300) return null;
  if (!/^\d{1,20}$/.test(q.id)) return null;
  const name = [q.first_name, q.last_name].filter(Boolean).join(' ').trim();
  return { id: q.id, name: name || q.username || 'Telegram', username: q.username || '', photo: /^https:\/\//.test(q.photo_url || '') ? q.photo_url! : '' };
}

// ── Google ──
export type GoogleUser = { sub: string; email: string; name: string; picture: string };
export const b64url = (b: Buffer) => b.toString('base64url');
export const pkceChallenge = (verifier: string) => b64url(crypto.createHash('sha256').update(verifier).digest());

/**
 * Google token endpoint'idan TLS orqali to'g'ridan-to'g'ri olingan id_token: imzoni qayta tekshirish shart emas
 * (developers.google.com/identity/openid-connect), lekin iss/aud/exp/email_verified tekshiriladi.
 */
export function readGoogleIdToken(idToken: string, clientId: string, nowSec = Math.floor(Date.now() / 1000)): GoogleUser | null {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) return null;
  let p: Record<string, unknown>;
  try { p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')); } catch { return null; }
  if (p.iss !== 'https://accounts.google.com' && p.iss !== 'accounts.google.com') return null;
  if (p.aud !== clientId || typeof p.exp !== 'number' || p.exp < nowSec) return null;
  if (typeof p.sub !== 'string' || !/^\d{1,40}$/.test(p.sub)) return null;
  if (p.email_verified !== true) return null;
  return {
    sub: p.sub, email: String(p.email || ''), name: String(p.name || p.given_name || '').trim(),
    picture: /^https:\/\//.test(String(p.picture || '')) ? String(p.picture) : '',
  };
}

// ── Pochta bilan kirish ──
/** Yangi pochta akkauntining vaqtinchalik ismi (foydalanuvchi sozlamalarda o'zgartiradi; pochtadan ism olinmaydi) */
export const EMAIL_NEW_NAME = "Elink a'zosi";
/** Pochta manzilini tekshirib kichik harfga keltiradi. Yaroqsiz bo'lsa '' */
export function normEmail(raw: unknown): string {
  const s = String(raw || '').trim().toLowerCase();
  if (s.length < 6 || s.length > 254) return '';
  return /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(s) ? s : '';
}
/** Kodning bazadagi xeshi (server sirini qo'shib — baza o'g'irlansa ham kodni tiklab bo'lmaydi) */
export const emailCodeHash = (email: string, code: string, pepper: string) => sha256hex(`${pepper}\u0000${email}\u0000${code}`);

// ── Qaytish manzili (open redirect yo'q) ──
/** Faqat ruxsat etilgan https host'lar yoki shu saytdagi "/..." yo'l; qolgani → fallback */
export function safeReturn(raw: unknown, allowedHosts: string[], fallback = '/'): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s || s.length > 500) return fallback;
  if (s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\')) return s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password) return fallback;
    return allowedHosts.includes(u.hostname.toLowerCase()) ? u.toString() : fallback;
  } catch { return fallback; }
}

/** POST so'rovi faqat ruxsat etilgan saytdan kelganmi (CSRF himoyasi) */
export function originAllowed(origin: string | null, allowedHosts: string[]): boolean {
  if (!origin) return false;
  try { const u = new URL(origin); return u.protocol === 'https:' && allowedHosts.includes(u.hostname.toLowerCase()); }
  catch { return false; }
}

/**
 * Ismdan username taklifi ("Shohjahon Mirakov" → "shohjahon_mirakov"). Google uchun emaildan olinmaydi:
 * username ochiq ko'rinadi, emailning birinchi qismi esa manzilni oshkor qiladi.
 */
export function nameSlug(name: string): string {
  const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', о: 'o', ў: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ҳ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  const s = String(name || '').toLowerCase().replace(/[а-яёўқғҳ]/g, ch => CYR[ch] ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[ʻʼ'`‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20).replace(/_+$/, '');
  return s.length >= 3 ? s : 'user';
}
