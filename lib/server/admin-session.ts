// Admin sessiyasi — httpOnly cookie (JavaScript o'qiy olmaydi, XSS bilan o'g'irlab bo'lmaydi).
// Server Actions faqat shu sayt sahifasidan chaqiriladi (Next Origin/Host ni tekshiradi) + SameSite=Strict — CSRF yo'q.
import 'server-only';
import { cookies } from 'next/headers';
import { ADMIN_TTL_MS, signAdminToken, verifyAdminToken } from './http';

const COOKIE = 'elink_admin';

export async function isAdminSession() {
  return verifyAdminToken((await cookies()).get(COOKIE)?.value);
}

export async function requireAdmin() {
  if (!(await isAdminSession())) throw new Error('Sessiya tugadi, qayta kiring');
}

export async function startAdminSession() {
  (await cookies()).set(COOKIE, signAdminToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_TTL_MS / 1000,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}
