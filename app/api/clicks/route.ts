// GET /api/clicks — kliklar soni [{ name, count }] (trend, qo'llanmalar ko'rishlari). Hamma uchun bir xil ma'lumot:
// statik javob, 5 daqiqada bir marta fonda yangilanadi — Vercel CDN'dan beriladi, funksiya deyarli chaqirilmaydi.
import { supabaseGet } from '@/lib/server/supabase';

export const revalidate = 300;

type Row = { name: string; count: number };

export async function GET() {
  let rows = await supabaseGet<Row[]>('/rest/v1/clicks?select=name,count&order=count.desc', 8000, { revalidate: 300 });
  if (!Array.isArray(rows) || !rows.length) {
    const r = await supabaseGet<Row[]>('/rest/v1/rpc/get_top_clicks', 8000, { revalidate: 300 });
    rows = Array.isArray(r) ? r : [];
  }
  return Response.json(rows.map(r => ({ name: r.name, count: r.count })));
}
