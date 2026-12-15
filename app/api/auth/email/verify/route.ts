// Pochta bilan kirish, 2-qadam: kod tekshiriladi → akkaunt (yangi bo'lsa yaratiladi) + sessiya cookie'si.
// Yangi akkauntda ism hali yo'q (pochtadan olinmaydi) → sozlamalar sahifasiga, ism yozish uchun.
import crypto from 'node:crypto';
import { authCfg, hit, loginWith, providersOn } from '@/lib/server/auth';
import { dbGet, rpc } from '@/lib/server/db';
import { reqMeta, returnUrl } from '@/lib/server/auth-route';
import { EMAIL_NEW_NAME, emailCodeHash, normEmail, originAllowed } from '@/lib/auth/core';

export const dynamic = 'force-dynamic';
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!originAllowed(req.headers.get('origin'), authCfg().hosts)) return J({ ok: false, error: 'forbidden' }, 403);
  if (!providersOn().email) return J({ ok: false, error: 'email_off' });
  const b = await req.json().catch(() => ({})) as { email?: string; code?: string; qaytish?: string; prefix?: string };
  const email = normEmail(b.email);
  const code = String(b.code || '').replace(/\D/g, '');
  if (!email || code.length !== 6) return J({ ok: false, error: 'code_bad' });
  const meta = reqMeta(req);
  if (!(await hit(`cm_mailv_ip:${meta.ip}`, 600, 30))) return J({ ok: false, error: 'limit' });
  const st = await rpc<string>('cm_email_code_check', { p_email: email, p_hash: emailCodeHash(email, code, authCfg().mailKey), p_max: 5 });
  if (st !== 'ok') return J({ ok: false, error: st === 'locked' ? 'code_locked' : st === 'expired' ? 'code_expired' : st === 'bad' ? 'code_bad' : 'db' });
  const res = await loginWith({ provider: 'email', subject: email, email, name: EMAIL_NEW_NAME, usernameHint: 'azo' + crypto.randomInt(1000, 10000) }, meta);
  if (!res.ok) return J({ ok: false, error: res.error || 'db' });
  let next = returnUrl(b.qaytish);
  if (res.userId) {
    const u = await dbGet<{ display_name: string }[]>(`/rest/v1/cm_users?select=display_name&id=eq.${res.userId}`);
    const prefix = /^\/(ru|en)$/.test(String(b.prefix || '')) ? b.prefix : '';
    if (u?.[0]?.display_name === EMAIL_NEW_NAME) next = `${prefix}/sozlamalar/?yangi=1`;
  }
  return J({ ok: true, next });
}
