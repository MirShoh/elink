// GET /api/health — sayt va baza ishlayaptimi (tashqi monitoring uchun: MyServer uptime, Cloudflare Worker).
// Javob: {"db":"ok"} (200) yoki {"db":"down"} (503). Hech qanday ma'lumot qaytarmaydi.
// /api/live va /api/clicks xotiradagi oxirgi javobni berib turadi — baza o'chsa ham "ishlayotgandek" ko'rinadi,
// shuning uchun bu yerda bazaga haqiqiy (keshsiz) so'rov yuboriladi; ko'pi bilan 10 soniyada bir marta.
import { supabaseConfigured, supabaseRequest } from '@/lib/server/supabase';

export const dynamic = 'force-dynamic';

const TTL = 10_000;
let last: { ok: boolean; at: number } = { ok: false, at: 0 };
let pending: Promise<boolean> | null = null;

async function probe(): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const ctl = new Promise<null>(res => setTimeout(() => res(null), 5000));
  try {
    const r = await Promise.race([supabaseRequest('/rest/v1/clicks?select=name&limit=1'), ctl]);
    return !!r && r.status < 300;
  } catch { return false; }
}

export async function GET() {
  if (Date.now() - last.at > TTL) {
    pending = pending || probe().finally(() => { pending = null; });
    last = { ok: await pending, at: Date.now() };
  }
  return Response.json({ db: last.ok ? 'ok' : 'down' }, {
    status: last.ok ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}
