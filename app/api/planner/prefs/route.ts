// Eslatma sozlamalari (Telegram). Yuborishni Community qiladi (bot kaliti o'sha yerda), bu yer faqat sozlamani saqlaydi.
import { readBody } from '@/lib/server/http';
import { rpc } from '@/lib/server/db';
import { accountsOn, plannerUser, sameOrigin } from '@/lib/server/planner-user';

export const dynamic = 'force-dynamic';
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'private, no-store' } });

async function run(fn: string, args: (id: number) => Record<string, unknown>) {
  const user = await plannerUser();
  if (user === undefined) return J({ error: 'busy' }, 503);
  if (!user) return J({ error: 'login' }, 401);
  const r = await rpc<object>(fn, args(user.id));
  return r ? J(r) : J({ error: 'db' }, 503);
}
export async function GET() {
  return accountsOn() ? run('pl_prefs_get', id => ({ p_user: id })) : J({ error: 'off' }, 404);
}
export async function POST(req: Request) {
  if (!accountsOn()) return J({ error: 'off' }, 404);
  if (!sameOrigin(req)) return J({ error: 'forbidden' }, 403);
  const b = await readBody(req);
  if (typeof b.remind !== 'boolean' || typeof b.digest !== 'boolean' || ![0, 15, 30, 60].includes(b.before as number)) return J({ error: 'bad' }, 400);
  return run('pl_prefs_set', id => ({ p_user: id, p_remind: b.remind, p_before: b.before, p_digest: b.digest, p_tz: String(b.tz || '').slice(0, 60) }));
}
