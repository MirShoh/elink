// Google qaytaradi: state solishtiriladi, kod serverda tokenga almashtiriladi (client secret + PKCE), id_token tekshiriladi.
import { cookies } from 'next/headers';
import { authCfg, loginWith } from '@/lib/server/auth';
import { fail, go, reqMeta, returnUrl } from '@/lib/server/auth-route';
import { nameSlug, readGoogleIdToken } from '@/lib/auth/core';

export const dynamic = 'force-dynamic';
const OAUTH_COOKIE = 'elink_oauth';

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const jar = await cookies();
  let saved: { s?: string; v?: string; r?: string } = {};
  try { saved = JSON.parse(jar.get(OAUTH_COOKIE)?.value || '{}'); } catch { /* bo'sh */ }
  jar.set(OAUTH_COOKIE, '', { path: '/api/auth/google', maxAge: 0 });
  const back = returnUrl(saved.r);
  if (sp.get('error')) return fail('google_cancel', back);
  const code = sp.get('code'), state = sp.get('state');
  if (!code || !state || !saved.s || state !== saved.s || !saved.v) return fail('google_state', back);
  const cfg = authCfg();
  if (!cfg.gId || !cfg.gSecret) return fail('google_off', back);

  let idToken = '';
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code, client_id: cfg.gId, client_secret: cfg.gSecret, redirect_uri: cfg.base + '/api/auth/google/callback',
        grant_type: 'authorization_code', code_verifier: saved.v,
      }),
    });
    const j = await r.json().catch(() => ({}));
    idToken = String(j.id_token || '');
    if (!r.ok || !idToken) { console.warn('[auth] google token:', r.status, String(j.error || '')); return fail('google_bad', back); }
  } catch (e) { console.warn('[auth] google token:', (e as Error).message); return fail('google_bad', back); }

  const g = readGoogleIdToken(idToken, cfg.gId);
  if (!g) return fail('google_bad', back);
  const res = await loginWith({ provider: 'google', subject: g.sub, email: g.email, name: g.name, avatar: g.picture, usernameHint: nameSlug(g.name) }, reqMeta(req));
  if (!res.ok) return fail(res.error, back);
  return go(back);
}
