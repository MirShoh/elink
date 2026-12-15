// Yagona Elink akkaunti: serverdagi sessiya (cm_sessions) + httpOnly cookie, elink.uz va community.elink.uz uchun umumiy.
// Token faqat cookie'da (JavaScript o'qiy olmaydi, localStorage yo'q); bazada uning SHA-256 xeshi.
// Sozlamalar (.env): AUTH_BASE_URL, AUTH_COOKIE, AUTH_COOKIE_DOMAIN, AUTH_RETURN_HOSTS,
//   TG_LOGIN_BOT_NAME + TG_LOGIN_BOT_TOKEN, GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET.
import 'server-only';
import { cookies } from 'next/headers';
import { rpc } from './db';
import { isToken, newToken, sha256hex } from '@/lib/auth/core';

export const SESSION_DAYS = 30;
const env = (k: string) => (process.env[k] || '').trim();

export const authCfg = () => {
  const base = (env('AUTH_BASE_URL') || `https://${env('CANONICAL_HOST') || 'elink.uz'}`).replace(/\/+$/, '');
  const baseHost = new URL(base).hostname;
  const hosts = env('AUTH_RETURN_HOSTS').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return {
    base,
    cookie: env('AUTH_COOKIE') || 'elink_sid',
    domain: env('AUTH_COOKIE_DOMAIN') || undefined,
    hosts: [...new Set([baseHost, ...hosts])],
    tgBot: env('TG_LOGIN_BOT_NAME').replace(/^@/, ''),
    tgToken: env('TG_LOGIN_BOT_TOKEN'),
    gId: env('GOOGLE_CLIENT_ID'),
    gSecret: env('GOOGLE_CLIENT_SECRET'),
    mailKey: env('RESEND_API_KEY'),
    mailFrom: env('MAIL_FROM'),
  };
};
export const providersOn = () => { const c = authCfg(); return { telegram: !!(c.tgBot && c.tgToken), google: !!(c.gId && c.gSecret), email: !!(c.mailKey && c.mailFrom) }; };

export type SessionUser = {
  id: number; username: string; display_name: string; avatar_url: string | null;
  role: 'user' | 'moderator' | 'admin'; lang: string; providers: string[];
};

/** Joriy foydalanuvchi (cookie → sessiya). Yo'q bo'lsa null. Har chaqiruvda bazadan (kesh yo'q). */
export async function currentUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(authCfg().cookie)?.value;
  if (!isToken(t)) return null;
  return rpc<SessionUser | null>('cm_session_user', { p_token_hash: sha256hex(t), p_ttl_days: SESSION_DAYS });
}

export type LoginInfo = { provider: 'telegram' | 'google' | 'email'; subject: string; email?: string; name: string; avatar?: string; usernameHint?: string };

/**
 * Tekshirilgan login → akkaunt (yangi bo'lsa yaratiladi) + yangi sessiya cookie'si.
 * Allaqachon kirgan odam boshqa usul bilan kirsa — o'sha usul shu akkauntga ulanadi.
 */
export async function loginWith(info: LoginInfo, meta: { ua: string; ip: string }): Promise<{ ok: boolean; linked?: boolean; error?: string; userId?: number }> {
  const cfg = authCfg();
  const jar = await cookies();
  const cur = await currentUser();
  const token = newToken();
  const r = await rpc<{ user_id?: number; linked?: boolean; error?: string }>('cm_login', {
    p_provider: info.provider, p_subject: info.subject, p_email: info.email || null, p_name: info.name,
    p_avatar: info.avatar || null, p_username_hint: info.usernameHint || '', p_token_hash: sha256hex(token),
    p_ttl_days: SESSION_DAYS, p_user_agent: meta.ua, p_ip: meta.ip, p_link_user_id: cur ? cur.id : null,
  });
  if (!r) return { ok: false, error: 'db' };
  if (r.error) return { ok: false, error: r.error };
  await dropSession();   // eski sessiya (bo'lsa) o'chadi, yangisi o'rnatiladi
  jar.set(cfg.cookie, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/',
    domain: cfg.domain, maxAge: SESSION_DAYS * 86400,
  });
  return { ok: true, linked: !!r.linked, userId: r.user_id };
}

/** Chiqish: bazadagi sessiya o'chadi (barcha *.elink.uz saytlarida birdan), cookie tozalanadi */
export async function dropSession() {
  const cfg = authCfg();
  const jar = await cookies();
  const t = jar.get(cfg.cookie)?.value;
  if (isToken(t)) await rpc('cm_logout', { p_token_hash: sha256hex(t) });
  jar.set(cfg.cookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', domain: cfg.domain, maxAge: 0 });
}

/** Bazadagi so'rov cheklovi (bir nechta konteynerda ham to'g'ri): true = ruxsat */
export async function hit(key: string, windowSecs: number, max: number): Promise<boolean> {
  const r = await rpc<boolean>('cm_hit', { p_key: key, p_window_secs: windowSecs, p_max: max });
  return r !== false;   // baza javob bermasa — bloklamaymiz (login baribir bazasiz ishlamaydi)
}
