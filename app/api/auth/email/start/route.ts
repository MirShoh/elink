// Pochta bilan kirish, 1-qadam: 6 xonali kod yaratiladi (bazada xeshi), pochtaga yuboriladi.
// Faqat POST, faqat *.elink.uz sahifasidan; pochta va IP bo'yicha cheklov.
import crypto from 'node:crypto';
import { authCfg, hit, providersOn } from '@/lib/server/auth';
import { dbRequest } from '@/lib/server/db';
import { reqMeta } from '@/lib/server/auth-route';
import { codeMail, sendMail } from '@/lib/server/mail';
import { emailCodeHash, normEmail, originAllowed } from '@/lib/auth/core';
import { isLang } from '@/lib/i18n/core';

export const dynamic = 'force-dynamic';
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!originAllowed(req.headers.get('origin'), authCfg().hosts)) return J({ ok: false, error: 'forbidden' }, 403);
  if (!providersOn().email) return J({ ok: false, error: 'email_off' });
  const b = await req.json().catch(() => ({})) as { email?: string; lang?: string };
  const email = normEmail(b.email);
  if (!email) return J({ ok: false, error: 'email_bad' });
  const { ip } = reqMeta(req);
  if (!(await hit(`cm_mail_ip:${ip}`, 3600, 20)) || !(await hit(`cm_mail:${email}`, 600, 3))) return J({ ok: false, error: 'limit' });
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const saved = await dbRequest('/rest/v1/rpc/cm_email_code_set', { method: 'POST', prefer: 'return=minimal',
    body: JSON.stringify({ p_email: email, p_hash: emailCodeHash(email, code, authCfg().mailKey), p_ttl_secs: 600 }) }).catch(() => ({ status: 0 }));
  if (saved.status < 200 || saved.status >= 300) return J({ ok: false, error: 'db' });
  const m = codeMail(code, isLang(b.lang) ? b.lang : 'uz');
  if (!(await sendMail(email, m.subject, m.html, m.text))) return J({ ok: false, error: 'mail' });
  return J({ ok: true });
}
