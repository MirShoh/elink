// Saqlanganlar, shaxsiy ro'yxat, papkalar va o'z tavsiyalarini akkaunt bilan tenglash (baza: el_saved_sync, migratsiya 017).
// Egasi doim sessiyadan olinadi, so'rovdagi hech narsaga ishonilmaydi.
import { readBody } from '@/lib/server/http';
import { rpc } from '@/lib/server/db';
import { accountsOn, plannerUser, sameOrigin } from '@/lib/server/planner-user';
import { ACCOUNT_WAYS } from '@/lib/nav-menu';

export const dynamic = 'force-dynamic';
const J = (b: object, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'private, no-store' } });

const PRE: Record<string, string> = { fav: 'v_', app: 'a_', dir: 'd_', col: 'c_' };
type Raw = { id?: unknown; kind?: unknown; data?: unknown; pos?: unknown; at?: unknown; del?: unknown };
function clean(r: Raw) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[a-z]_[a-z0-9]{2,30}$/.test(r.id) || typeof r.kind !== 'string' || !PRE[r.kind] || !r.id.startsWith(PRE[r.kind])) return null;
  if (typeof r.pos !== 'number' || !Number.isFinite(r.pos) || !Number.isSafeInteger(r.at) || (r.at as number) < 0) return null;
  const row = { id: r.id, kind: r.kind, pos: r.pos, at: r.at as number };
  if (r.del === true) return { ...row, data: {}, del: true };
  const x = (r.data as { x?: unknown } | undefined)?.x;
  if (r.kind === 'fav' ? typeof x !== 'string' || !x || x.length > 300 : !x || typeof x !== 'object' || Array.isArray(x)) return null;
  const data = { x };
  if (JSON.stringify(data).length > 20_000) return null;
  // Brauzerda skript ishga tushiradigan havola saqlanmaydi
  if (r.kind === 'app' && ['u', 'androidUrl', 'iosUrl'].some(k => /^\s*(javascript|data|vbscript):/i.test(String((x as Record<string, unknown>)[k] || '')))) return null;
  return { ...row, data, del: false };
}

export async function POST(req: Request) {
  if (!accountsOn() || !ACCOUNT_WAYS.length) return J({ error: 'off' }, 404);
  if (!sameOrigin(req)) return J({ error: 'forbidden' }, 403);
  const user = await plannerUser();
  if (user === undefined) return J({ error: 'busy' }, 503);
  if (!user) return J({ error: 'login' }, 401);
  const b = await readBody(req);
  const items = Array.isArray(b.items) ? b.items as Raw[] : [];
  // Sahifadagi akkaunt bilan cookie'dagi boshqa bo'lsa (boshqa tabda almashgan) — birovning ro'yxati aralashib ketmasin
  if (b.__tooLarge || items.length > 200) return J({ error: 'large' }, 413);
  if (b.user !== user.id) return J({ error: 'user' }, 409);
  const ok = items.map(clean);
  const bad = items.filter((_, i) => !ok[i]).map(x => x?.id).filter(x => typeof x === 'string');
  const r = await rpc<{ rev: number; skipped: string[]; items: unknown[] }>('el_saved_sync', {
    p_user: user.id, p_since: Number.isSafeInteger(b.since) && (b.since as number) > 0 ? b.since : 0, p_items: ok.filter(Boolean),
  });
  return r ? J({ ...r, bad }) : J({ error: 'db' }, 503);
}
