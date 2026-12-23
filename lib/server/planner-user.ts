// "Kun tartibim" uchun: kim kirgan. Login Community saytida (LOGIN_URL), sessiya cookie'si umumiy (.elink.uz), bu yerda faqat o'qiladi.
// Sozlamalar: PLANNER=1, AUTH_COOKIE, LOGIN_URL. Bittasi yo'q bo'lsa kirish tugmasi ko'rinmaydi, ishlar brauzerda qoladi.
import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { dbConfigured, rpc } from './db';

const env = (k: string) => (process.env[k] || '').trim();
export const loginUrl = () => env('LOGIN_URL').replace(/\/+$/, '');
export const accountsOn = () => (env('PLANNER') === '1' || process.env.NODE_ENV !== 'production') && !!env('AUTH_COOKIE') && /^https?:\/\//.test(loginUrl()) && dbConfigured();

/** Boshqa saytdan yuborib bo'lmaydi: Origin shu saytning o'zi bo'lishi shart */
export function sameOrigin(req: Request): boolean {
  const host = String(req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
  try { return !!host && new URL(req.headers.get('origin') || '').host === host; } catch { return false; }
}

export type PlannerUser = { id: number; name: string };
/** null — kirmagan; undefined — baza javob bermadi (kirmagan deb hisoblanmasin) */
export async function plannerUser(): Promise<PlannerUser | null | undefined> {
  if (!accountsOn()) return null;
  const t = (await cookies()).get(env('AUTH_COOKIE'))?.value;
  if (!t || !/^[A-Za-z0-9_-]{43}$/.test(t)) return null;
  const hash = crypto.createHash('sha256').update(t).digest('hex');
  // rpc() xatoda ham, "sessiya yo'q"da ham null beradi: farqlash uchun massivga o'ralgan ikkinchi tekshiruv — cm_hit javobi
  const [u, alive] = await Promise.all([
    rpc<{ id: number; display_name: string } | null>('cm_session_user', { p_token_hash: hash, p_ttl_days: 30 }),
    rpc<boolean>('cm_hit', { p_key: 'pl:' + hash.slice(0, 24), p_window_secs: 60, p_max: 90 }),
  ]);
  if (alive === false) return undefined;            // juda ko'p so'rov
  return u ? { id: u.id, name: u.display_name } : alive === null ? undefined : null;
}
