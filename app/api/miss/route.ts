// POST /api/miss { q, lang } — katalog qidiruvida hech narsa topilmadi (admin panelga yoziladi)
import { clientIp, corsHeaders, makeLimiter, preflight, readBody } from '@/lib/server/http';
import { logMiss } from '@/lib/server/log-miss';

export const dynamic = 'force-dynamic';
const rate = makeLimiter(30, 60 * 60_000);

export const OPTIONS = preflight;
export async function GET(req: Request) {
  return new Response('{}', { status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req) } });
}
export async function POST(req: Request) {
  const b = await readBody(req);
  const q = String(b.q || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const lang = String(b.lang || 'uz');
  if (q.length >= 2 && /[\p{L}\p{N}]/u.test(q) && rate(clientIp(req))) logMiss('Qidiruv', q, lang);
  return new Response(null, { status: 204, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req) } });
}
