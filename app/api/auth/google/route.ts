// Google bilan kirish boshlanishi: state + PKCE (httpOnly cookie'da, 10 daqiqa) → Google'ning kirish oynasi.
import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { authCfg, hit } from '@/lib/server/auth';
import { fail, go, reqMeta, returnUrl } from '@/lib/server/auth-route';
import { pkceChallenge } from '@/lib/auth/core';

export const dynamic = 'force-dynamic';
const OAUTH_COOKIE = 'elink_oauth';

export async function GET(req: Request) {
  const back = returnUrl(new URL(req.url).searchParams.get('qaytish'));
  const cfg = authCfg();
  if (!cfg.gId || !cfg.gSecret) return fail('google_off', back);
  if (!(await hit('login:' + reqMeta(req).ip, 600, 20))) return fail('limit', back);
  const state = crypto.randomBytes(18).toString('base64url');
  const verifier = crypto.randomBytes(32).toString('base64url');
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ s: state, v: verifier, r: back }), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/google', maxAge: 600,
  });
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: cfg.gId, redirect_uri: cfg.base + '/api/auth/google/callback', response_type: 'code',
    scope: 'openid email profile', state, code_challenge: pkceChallenge(verifier), code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return go(u.toString());
}
