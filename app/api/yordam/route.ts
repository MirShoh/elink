// GET /api/yordam?q=...&lang=ru|en&qoralama=1 — yordamchi uchun mos qo'llanmalar, kategoriyalar va resurslar (asl server.js → handleYordam)
import { clientIp, corsHeaders, makeLimiter, preflight } from '@/lib/server/http';
import { logMiss } from '@/lib/server/log-miss';
import { yordamSearch } from '@/lib/server/assistant';

export const dynamic = 'force-dynamic';
const rate = makeLimiter(40, 60_000);
const missRate = makeLimiter(10, 60 * 60_000);

const headers = (req: Request) => ({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req) });
// Bir xil savolga bir xil javob — Vercel CDN 10 daqiqa saqlaydi (funksiya qayta chaqirilmaydi). Qoralamalar — keshsiz.
const CDN = 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400';

export const OPTIONS = preflight;
export async function POST(req: Request) { return new Response('{}', { status: 405, headers: headers(req) }); }

export async function GET(req: Request) {
  const ip = clientIp(req);
  if (!rate(ip)) return new Response(JSON.stringify({ error: 'Too many requests' }), { status: 429, headers: headers(req) });
  const params = new URL(req.url).searchParams;
  const q = String(params.get('q') || '').slice(0, 200).trim();
  if (!q) return new Response(JSON.stringify({ guides: [], resources: [], categories: [] }), { headers: headers(req) });
  const l = params.get('lang') || '';
  const lang = l === 'ru' || l === 'en' ? l : null;
  let result;
  try { result = await yordamSearch(q, lang, params.get('qoralama') === '1'); }
  catch (e) {
    console.error('[yordam] indeks yaratilmadi:', (e as Error).message);
    return new Response(JSON.stringify({ guides: [], resources: [], categories: [] }), { headers: headers(req) });
  }
  // Javobi topilmagan savollar admin panelga (shikoyatlar ro'yxatiga) — yangi qo'llanma mavzulari uchun
  if (!result.guides.length && !result.resources.length && !result.categories.length && !(result.answers || []).length && q.length >= 3 && missRate(ip)) {
    logMiss('Yordamchi', q, lang);
  }
  const drafts = params.get('qoralama') === '1';
  return new Response(JSON.stringify(result), { headers: { ...headers(req), ...(drafts ? {} : { 'Cache-Control': CDN }) } });
}
