// POST /api/do { do: 'submitSuggestion', args: [...] } — foydalanuvchi amallari (lib/server/public-actions.ts).
// Faqat shu saytning o'zidan (Origin tekshiriladi) va faqat ro'yxatdagi nomlar; cheklov va tekshiruv — amalning o'zida.
import { readBody } from '@/lib/server/http';
import * as A from '@/lib/server/public-actions';

export const dynamic = 'force-dynamic';
const DO: Record<string, (...a: never[]) => Promise<unknown>> = { ...A };
const out = (status: number, body: unknown) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function sameSite(req: Request) {
  const o = req.headers.get('origin');
  if (!o) return true;
  const host = String(req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
  try { return new URL(o).host === host; } catch { return false; }
}

export async function POST(req: Request) {
  if (!sameSite(req) || !/^application\/json/.test(req.headers.get('content-type') || '')) return out(403, { error: 'origin' });
  const b = await readBody(req);
  if (b.__tooLarge) return out(413, { error: 'too_large' });
  const name = String(b.do || '');
  if (!Object.hasOwn(DO, name) || !Array.isArray(b.args)) return out(400, { error: 'bad' });
  try { return out(200, { r: await DO[name](...(b.args as never[])) }); }
  catch (e) { console.error('[do]', name, (e as Error).message); return out(500, { error: 'server' }); }
}
