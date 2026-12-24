// POST /api/infarkt { id, ism, familiya, yonalish, bosqich, kurs, a } — hikoya-o'yin natijasi. Ball javoblardan serverda hisoblanadi.
import { clientIp, makeLimiter, readBody } from '@/lib/server/http';
import { sameOrigin } from '@/lib/server/planner-user';
import { boardRank, infarktOn, saveInfarkt } from '@/lib/server/infarkt';
import { view } from '@/lib/infarkt/board';
import { cleanAnswers, cleanText, dirOk, evaluate, levelOk, nameOk, PROMISES } from '@/lib/infarkt/story';

export const dynamic = 'force-dynamic';
// Butun universitet bitta Wi-Fi (bitta IP) dan kiradi: IP cheklovi keng, asosiy cheklov har bir o'yin (id) bo'yicha
const boardRate = makeLimiter(120_000, 60 * 60_000), idRate = makeLimiter(60, 60 * 60_000);
const rate = makeLimiter(20_000, 60 * 60_000);
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'private, no-store' } });

/** GET /api/infarkt?id=<o'yin id> — reyting: birinchi o'ntalik, o'z o'rni, yo'nalishlar */
export async function GET(req: Request) {
  if (!infarktOn()) return J({ error: 'off' }, 404);
  if (!boardRate(clientIp(req))) return J({ error: 'rate' }, 429);
  try { return J(view(await boardRank(), new URL(req.url).searchParams.get('id') || '')); }
  catch (e) { console.warn('[infarkt] reyting:', (e as Error).message); return J({ error: 'db' }, 503); }
}

export async function POST(req: Request) {
  if (!infarktOn()) return J({ error: 'off' }, 404);
  if (!sameOrigin(req)) return J({ error: 'forbidden' }, 403);
  if (!rate(clientIp(req))) return J({ error: 'rate' }, 429);
  const b = await readBody(req);
  const ism = cleanText(b.ism, 40), familiya = cleanText(b.familiya, 40), yonalish = cleanText(b.yonalish, 80);
  if (typeof b.id !== 'string' || !/^[0-9a-f]{32}$/.test(b.id) || !nameOk(ism) || !nameOk(familiya) || !levelOk(b.bosqich, b.kurs) || !dirOk(b.bosqich as string, yonalish)) return J({ error: 'bad' }, 400);
  const a = cleanAnswers(b.a), r = evaluate(a);
  if (!idRate(b.id)) return J({ error: 'rate' }, 429);
  const ok = await saveInfarkt({
    id: b.id, ism, familiya, yonalish, bosqich: b.bosqich as string, kurs: b.kurs as number, done: r.done, ball: r.total, foiz: r.pct, pre: r.pre, post: r.post, kun: r.day, sos: r.sos,
    yurak: r.hp, kechikish: r.delay, vada: a.prom.map(i => PROMISES[i]).join('; '), javoblar: a,
  });
  return ok ? J({ ok: true, done: r.done }) : J({ error: 'db' }, 503);
}
