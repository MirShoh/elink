// Login route'lari uchun umumiy: redirect, xato bilan kirish sahifasiga qaytish, so'rov ma'lumotlari.
import 'server-only';
import { NextResponse } from 'next/server';
import { authCfg } from './auth';
import { ipFromHeaders } from './http';
import { safeReturn } from '@/lib/auth/core';

/** Qaytish manzili to'liq URL ko'rinishida (nisbiy bo'lsa — AUTH_BASE_URL ga nisbatan) */
export function returnUrl(raw: unknown): string {
  const c = authCfg();
  const r = safeReturn(raw, c.hosts, '/');
  return r.startsWith('/') ? c.base + r : r;
}
export const go = (url: string) => NextResponse.redirect(url, { status: 303, headers: { 'Cache-Control': 'no-store' } });
/** Xato kodi bilan kirish sahifasiga: /kirish/?xato=<kod>&qaytish=... */
export function fail(code: string, back: string) {
  const c = authCfg();
  return go(`${c.base}/kirish/?xato=${encodeURIComponent(code)}&qaytish=${encodeURIComponent(back)}`);
}
export const reqMeta = (req: Request) => ({ ua: String(req.headers.get('user-agent') || '').slice(0, 300), ip: ipFromHeaders(req.headers) });
