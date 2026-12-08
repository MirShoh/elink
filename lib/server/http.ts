// Route handler'lar uchun umumiy yordamchilar (asl server.js): mijoz IP, so'rov cheklovchi, CORS, admin token.
import 'server-only';
import crypto from 'crypto';

/** Mijoz IP manzili (eng o'ngdagi proxy yozgan qiymat — mijoz uni soxtalashtira olmaydi) */
export function ipFromHeaders(h: Headers): string {
  // Vercel x-real-ip ni o'zi yozadi (mijoz yuborgani almashtiriladi)
  if (process.env.VERCEL && h.get('x-real-ip')) return String(h.get('x-real-ip')).trim();
  // Cloudflare tunnel orqali: haqiqiy IP shu sarlavhada. Faqat TRUST_CF_IP=1 bo'lgan serverda ishonamiz.
  const cf = h.get('cf-connecting-ip');
  if (process.env.TRUST_CF_IP === '1' && cf) return cf.trim();
  const xff = String(h.get('x-forwarded-for') || '').split(',').map(s => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : (h.get('x-real-ip') || '');
}
export const clientIp = (req: Request) => ipFromHeaders(req.headers);

/** IP bo'yicha oddiy cheklovchi: windowMs ichida max ta so'rov.
 * shortcut: xotirada — Vercel'da har bir instance o'z hisobini yuritadi (to'liq emas, lekin oddiy spamni to'xtatadi);
 * qattiqroq kerak bo'lsa Upstash/Vercel KV ga o'tkazish. */
export function makeLimiter(max: number, windowMs: number) {
  const map = new Map<string, { count: number; reset: number }>();
  const t = setInterval(() => { const now = Date.now(); for (const [k, v] of map) if (now > v.reset) map.delete(k); }, windowMs);
  (t as unknown as { unref?: () => void }).unref?.();
  return (ip: string) => {
    const now = Date.now();
    const e = map.get(ip) || { count: 0, reset: now + windowMs };
    if (now > e.reset) { e.count = 0; e.reset = now + windowMs; }
    e.count++; map.set(ip, e);
    return e.count <= max;
  };
}

const ALLOWED_ORIGINS = new Set(['https://elink.uz', 'https://www.elink.uz', 'http://localhost:3000', 'http://127.0.0.1:3000']);
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://elink.uz',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}
export const preflight = (req: Request) => new Response(null, { status: 204, headers: corsHeaders(req) });

export function json(req: Request, status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', ...corsHeaders(req), ...extra },
  });
}

const MAX_BODY = 512 * 1024;   // 512 KB: ulashilgan ro'yxat uchun yetarli, katta so'rovlarni to'xtatadi
/** JSON body: noto'g'ri bo'lsa {}, juda katta bo'lsa { __tooLarge: true } */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const txt = await req.text();
    if (Buffer.byteLength(txt) > MAX_BODY) return { __tooLarge: true };
    const v = JSON.parse(txt || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}

// ─── Admin sessiyasi: parol to'g'ri bo'lsa 12 soatlik imzolangan token httpOnly cookie'da (lib/server/admin-session.ts) ───
export const ADMIN_TTL_MS = 12 * 60 * 60 * 1000;
function adminSecret() {
  const p = process.env.ADMIN_PASS || '';
  // ADMIN_SECRET berilsa — imzo paroldan mustaqil (parol o'zgarsa ham, secret o'zgarsa ham eski sessiyalar bekor bo'ladi)
  return p ? crypto.createHash('sha256').update('elink-admin-session:' + (process.env.ADMIN_SECRET || '') + ':' + p).digest() : null;
}
export function signAdminToken() {
  const exp = Date.now() + ADMIN_TTL_MS;
  const sig = crypto.createHmac('sha256', adminSecret()!).update(String(exp)).digest('hex');
  return `${exp}.${sig}`;
}
export function verifyAdminToken(tok: string | undefined | null) {
  const secret = adminSecret();
  const m = String(tok || '').match(/^(\d+)\.([a-f0-9]{64})$/);
  if (!secret || !m || Number(m[1]) < Date.now()) return false;
  const want = crypto.createHmac('sha256', secret).update(m[1]).digest();
  return crypto.timingSafeEqual(want, Buffer.from(m[2], 'hex'));
}
export function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
