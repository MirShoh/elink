// Telegram Login Widget shu manzilga yo'naltiradi (data-auth-url): imzo tekshiriladi → sessiya.
import { authCfg, hit, loginWith } from '@/lib/server/auth';
import { fail, go, reqMeta, returnUrl } from '@/lib/server/auth-route';
import { verifyTelegram } from '@/lib/auth/core';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const back = returnUrl(q.qaytish);
  const cfg = authCfg();
  if (!cfg.tgToken || !cfg.tgBot) return fail('telegram_off', back);
  const meta = reqMeta(req);
  if (!(await hit('login:' + meta.ip, 600, 20))) return fail('limit', back);
  const tg = verifyTelegram(q, cfg.tgToken);
  if (!tg) return fail('telegram_bad', back);
  const r = await loginWith({ provider: 'telegram', subject: tg.id, name: tg.name, avatar: tg.photo, usernameHint: tg.username }, meta);
  if (!r.ok) return fail(r.error, back);
  return go(back);
}
