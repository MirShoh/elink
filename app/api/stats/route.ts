// GET /api/stats — vidjet bosilganda ochiladigan "Statistika" oynasi uchun kunlik tashriflar (grafik 10 daqiqa keshlanadi, onlayn/bugun yangi).
import { visitStats } from '@/lib/server/visit-stats';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = await visitStats();
  if (!s) return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(s, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
