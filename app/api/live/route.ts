// POST /api/live { u: userId, h: 1 } — tashrif vidjeti: bitta so'rovda tashrifni yozadi (odam bo'lsa) va
// onlayn / bugun / jami sonlarini qaytaradi. Avval bu 3 ta alohida so'rov edi (har 20 soniyada 2 tasi).
import { clientIp, makeLimiter, readBody } from '@/lib/server/http';
import { rpc } from '@/lib/server/supabase';

export const dynamic = 'force-dynamic';

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|phantom|selenium|puppeteer|playwright|facebookexternalhit|^$/i;
const rate = makeLimiter(30, 60_000);

// Hamma uchun bir xil sonlar — instance xotirasida qisqa muddat (Supabase'ga kamroq so'rov)
let online: { v: number | null; at: number } = { v: null, at: 0 };
let stats: { v: { today: number; total: number } | null; at: number } = { v: null, at: 0 };

const parseOnline = (od: unknown): number | null => {
  const o = Array.isArray(od) ? od[0] : od;
  if (typeof o === 'number') return o;
  const r = o as { count?: unknown; online?: unknown } | null;
  return r && r.count != null ? Number(r.count) : r && r.online != null ? Number(r.online) : null;
};

export async function POST(req: Request) {
  const b = await readBody(req);
  const uid = String(b.u || '');
  if (b.h && /^[\w-]{3,64}$/.test(uid) && !BOT_RE.test(req.headers.get('user-agent') || '') && rate(clientIp(req))) {
    await rpc('upsert_visit', { p_user_id: uid });
  }
  const now = Date.now();
  const [o, s] = await Promise.all([
    now - online.at < 10_000 ? online.v : rpc('get_online_count').then(parseOnline),
    now - stats.at < 60_000 ? stats.v : rpc<{ today: number; total: number }>('get_site_stats'),
  ]);
  if (o != null && now - online.at >= 10_000) online = { v: o, at: now };
  if (s && now - stats.at >= 60_000) stats = { v: { today: Number(s.today) || 0, total: Number(s.total) || 0 }, at: now };
  return Response.json({ online: online.v, today: stats.v?.today ?? null, total: stats.v?.total ?? null },
    { headers: { 'Cache-Control': 'no-store' } });
}
