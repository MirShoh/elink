// "Statistika" oynasi uchun: so'nggi 30 kunda har kuni nechta alohida brauzer kirgani (Toshkent sanasi bilan).
// Manba — vidjet ishlatadigan o'sha site_visits jadvali (bir brauzer bir kunda bitta qator), yangi jadval yo'q.
import 'server-only';
import { unstable_cache } from 'next/cache';
import { dbConfigured, dbGet, rpc } from '@/lib/server/db';
import { SITE_TOTAL_BASE } from '@/lib/site-total';

export type DayStat = { d: string; v: number };   // v — shu kuni kirgan alohida brauzerlar

export type VisitStats = {
  days: DayStat[];                    // eng eskisidan bugungacha, ko'pi bilan 30 ta (DATA_FROM dan oldingisi yo'q)
  month: number;                      // shu kunlarda alohida brauzerlar
  total: number | null;               // jami — vidjetdagi bilan bir xil (SITE_TOTAL_BASE qo'shilgan)
  at: string;                         // hisoblangan vaqt (ISO)
  online?: number | null;             // hozir saytda (keshsiz) — vidjet soni hali kelmagan bo'lsa oyna shuni ko'rsatadi
  today?: number | null;              // bugun kirganlar (keshsiz)
  demo?: boolean;
};

const DAYS = 30;
// Baza shu serverga 2026-12-03 da ko'chgan, tashriflar Toshkent sanasi bilan 2026-12-04 dan to'liq yoziladi —
// undan oldingi kunlar chala (0–25 ta yozuv), grafikda "sayt deyarli bo'sh edi" degan noto'g'ri tasavvur beradi.
const DATA_FROM = '2026-12-04';
const tashkentDay = (ms: number) => new Date(ms + 5 * 3600_000).toISOString().slice(0, 10);
const dayList = () => { const t = Date.now(); return Array.from({ length: DAYS }, (_, i) => tashkentDay(t - (DAYS - 1 - i) * 86400_000)).filter(d => d >= DATA_FROM); };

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
    total: s && s.total != null ? Number(s.total) + SITE_TOTAL_BASE : null, at: new Date().toISOString(),
  };
}, ['visit-stats-v5'], { revalidate: 600 });

const demo = (): VisitStats => {   // lokal dev: bazasiz namuna
  const days = dayList().map((d, i) => ({ d, v: 60 + ((i * 37) % 70) + i * 2 }));
  return { days, month: 2900, total: 5900 + SITE_TOTAL_BASE, at: new Date().toISOString(), online: 3, today: days[days.length - 1]?.v ?? 0, demo: true };
};

/** Faqat keshlangan kunlik qism (reklama sahifasi uchun — onlayn/bugun so'rovlarisiz). */
export async function visitDays(): Promise<VisitStats | null> {
  return dbConfigured() ? load().catch(() => null) : demo();
}

export async function visitStats(): Promise<VisitStats | null> {
  if (!dbConfigured()) return demo();
  // Grafik 10 daqiqa keshlanadi; onlayn va bugungi son esa har safar yangi (vidjet ham shu funksiyalarni chaqiradi)
  const [base, online, st] = await Promise.all([
    load().catch(() => null),
    rpc<unknown>('get_online_count'),
    rpc<{ today?: number }>('get_site_stats'),
  ]);
  if (!base) return null;
  const o = Array.isArray(online) ? online[0] : online;
  return { ...base, online: typeof o === 'number' ? o : null, today: st && st.today != null ? Number(st.today) : null };
}
