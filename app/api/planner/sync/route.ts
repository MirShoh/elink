// Ishlarni akkaunt bilan tenglash: brauzerdagi o'zgarishlarni qabul qiladi, boshqa qurilmadagilarini qaytaradi (baza: pl_sync).
// Egasi doim sessiyadan olinadi, so'rovdagi hech narsaga ishonilmaydi.
import { readBody } from '@/lib/server/http';
import { rpc } from '@/lib/server/db';
import { accountsOn, plannerUser } from '@/lib/server/planner-user';

export const dynamic = 'force-dynamic';
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'private, no-store' } });

type Raw = { id?: unknown; kind?: unknown; data?: unknown; pos?: unknown; at?: unknown; del?: unknown };
function clean(x: Raw) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[A-Za-z0-9_-]{4,40}$/.test(x.id) || (x.kind !== 'task' && x.kind !== 'habit')) return null;
  if (typeof x.pos !== 'number' || !Number.isFinite(x.pos) || !Number.isSafeInteger(x.at) || (x.at as number) < 0) return null;
  const del = x.del === true, data = del ? {} : x.data as Record<string, unknown>;
  if (!data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 7000) return null;
  const link = data.link as { u?: unknown } | undefined;
  if (link && !(typeof link.u === 'string' && /^https?:\/\//i.test(link.u))) return null;
  return { id: x.id, kind: x.kind, data, pos: x.pos, at: x.at as number, del };
}

export async function POST(req: Request) {
  if (!accountsOn()) return J({ error: 'off' }, 404);
  // Boshqa saytdan yuborib bo'lmaydi: Origin shu saytning o'zi bo'lishi shart
  const host = String(req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
  let from = ''; try { from = new URL(req.headers.get('origin') || '').host; } catch { /* yo'q */ }
  if (!from || from !== host) return J({ error: 'forbidden' }, 403);
  const user = await plannerUser();
  if (user === undefined) return J({ error: 'busy' }, 503);
  if (!user) return J({ error: 'login' }, 401);
  const b = await readBody(req);
  const items = Array.isArray(b.items) ? b.items as Raw[] : [];
  // Sahifadagi akkaunt bilan cookie'dagi boshqa bo'lsa (boshqa tabda almashgan) — birovning ishi aralashib ketmasin
  if (b.user !== user.id) return J({ error: 'user' }, 409);
  if (b.__tooLarge || items.length > 500) return J({ error: 'large' }, 413);
  const ok = items.map(clean);
  const bad = items.filter((_, i) => !ok[i]).map(x => x?.id).filter(x => typeof x === 'string');
  const r = await rpc<{ rev: number; skipped: string[]; items: unknown[] }>('pl_sync', {
    p_user: user.id, p_since: Number.isSafeInteger(b.since) && (b.since as number) > 0 ? b.since : 0, p_items: ok.filter(Boolean),
  });
  return r ? J({ ...r, bad }) : J({ error: 'db' }, 503);
}
