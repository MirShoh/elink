// GET /api/clicks — kliklar soni [{ name, count }] (trend, qo'llanmalar ko'rishlari). Hamma uchun bir xil ma'lumot.
// Javob server xotirasida 5 daqiqa saqlanadi (baza 5 daqiqada ko'pi bilan bir marta so'raladi), brauzer ham 5 daqiqa.
// Statik (build paytida) tayyorlanmaydi: Docker build'da baza yo'q — deploydan keyin 5 daqiqa bo'sh ro'yxat chiqardi.
import { supabaseGet } from '@/lib/server/supabase';

export const dynamic = 'force-dynamic';

type Row = { name: string; count: number };
const TTL = 300_000;
let memo: { rows: Row[]; at: number } | null = null;
let pending: Promise<Row[]> | null = null;

async function load(): Promise<Row[]> {
  let rows = await supabaseGet<Row[]>('/rest/v1/clicks?select=name,count&order=count.desc', 8000);
  if (!Array.isArray(rows) || !rows.length) {
    const r = await supabaseGet<Row[]>('/rest/v1/rpc/get_top_clicks', 8000);
    rows = Array.isArray(r) ? r : [];
  }
  return rows.map(r => ({ name: r.name, count: r.count }));
}

export async function GET() {
  if (!memo || Date.now() - memo.at > TTL) {
    // bir vaqtda kelgan so'rovlar bitta baza so'rovini kutadi
    pending = pending || load().finally(() => { pending = null; });
    const rows = await pending;
    if (rows.length || !memo) memo = { rows, at: rows.length ? Date.now() : 0 };   // xato bo'lsa — eski ro'yxat qoladi
  }
  return Response.json(memo.rows, {
    headers: { 'Cache-Control': memo.rows.length ? 'public, max-age=300' : 'no-store' },
  });
}
