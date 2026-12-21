// "Statistika" oynasi uchun: so'nggi 30 kunda har kuni nechta alohida brauzer kirgani (Toshkent sanasi bilan).
// Manba — vidjet ishlatadigan o'sha site_visits jadvali (bir brauzer bir kunda bitta qator), yangi jadval yo'q.
import 'server-only';
import { unstable_cache } from 'next/cache';
import { dbConfigured, dbGet, rpc } from '@/lib/server/db';
import { SITE_TOTAL_BASE } from '@/lib/site-total';

export type VisitStats = {
  days: { d: string; v: number }[];   // eng eskisidan bugungacha, 30 ta
  month: number;                      // 30 kunda alohida brauzerlar
  total: number | null;               // shu hisoblagich bo'yicha jami (BASE qo'shilmagan)
  base: number;                       // oldingi hisoblagichdan o'tkazilgan son
  at: string;                         // hisoblangan vaqt (ISO)
  demo?: boolean;
};

const DAYS = 30;
const tashkentDay = (ms: number) => new Date(ms + 5 * 3600_000).toISOString().slice(0, 10);
const dayList = () => { const t = Date.now(); return Array.from({ length: DAYS }, (_, i) => tashkentDay(t - (DAYS - 1 - i) * 86400_000)); };

const load = unstable_cache(async (): Promise<VisitStats> => {
  const days = dayList();
  const [rows, s] = await Promise.all([
    dbGet<{ date: string; user_id: string }[]>(`/rest/v1/site_visits?select=date,user_id&date=gte.${days[0]}`, 10_000),
    rpc<{ total?: number }>('get_site_stats'),
  ]);
  if (!Array.isArray(rows)) throw new Error('site_visits: javob yo\'q');   // bo'sh natija keshlanib qolmasin
  const by = new Map<string, number>();
  const users = new Set<string>();
  for (const r of rows) { by.set(r.date, (by.get(r.date) || 0) + 1); users.add(r.user_id); }
  return {
    days: days.map(d => ({ d, v: by.get(d) || 0 })), month: users.size,
    total: s && s.total != null ? Number(s.total) : null, base: SITE_TOTAL_BASE, at: new Date().toISOString(),
  };
}, ['visit-stats-v1'], { revalidate: 600 });

export async function visitStats(): Promise<VisitStats | null> {
  if (!dbConfigured()) {   // lokal dev: bazasiz namuna
    const days = dayList().map((d, i) => ({ d, v: 60 + ((i * 37) % 70) + i * 2 }));
    return { days, month: 2900, total: 5900, base: SITE_TOTAL_BASE, at: new Date().toISOString(), demo: true };
  }
  return load().catch(() => null);
}
