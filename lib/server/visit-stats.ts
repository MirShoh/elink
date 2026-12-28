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
  online?: number | null;             // hozir saytda (keshsiz)
  today?: number | null;              // bugun kirganlar — grafikdagi oxirgi ustun bilan bir xil
  demo?: boolean;
};

const DAYS = 30;
// Baza shu serverga 2026-12-03 da ko'chgan, tashriflar Toshkent sanasi bilan 2026-12-04 dan to'liq yoziladi —
// undan oldingi kunlar chala (0–25 ta yozuv), grafikda "sayt deyarli bo'sh edi" degan noto'g'ri tasavvur beradi.
const DATA_FROM = '2026-12-04';
const tashkentDay = (ms: number) => new Date(ms + 5 * 3600_000).toISOString().slice(0, 10);
const dayList = () => { const t = Date.now(); return Array.from({ length: DAYS }, (_, i) => tashkentDay(t - (DAYS - 1 - i) * 86400_000)).filter(d => d >= DATA_FROM); };

async function compute(): Promise<VisitStats> {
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
}
// Reklama sahifasi uchun (sahifaning o'zi ham keshlanadi)
const load = unstable_cache(compute, ['visit-stats-v5'], { revalidate: 600 });

// "Statistika" oynasi ochilgan paytdagi holat. Next keshi bu yerga yaramaydi: muddati o'tsa ham birinchi so'raganga eski
// (hatto kechagi) nusxani berardi. Faqat 10 soniya ichidagi so'rovlar bitta hisobni bo'lishadi — baza zo'riqmasin.
const FRESH_MS = 10_000;
let last: { at: number; p: Promise<VisitStats> } | null = null;
function fresh(): Promise<VisitStats> {
  if (last && Date.now() - last.at < FRESH_MS) return last.p;
  const p = compute(), me = { at: Date.now(), p };
  last = me;
  p.catch(() => { if (last === me) last = null; });   // xato keshlanib qolmasin
  return p;
}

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
  const [base, online] = await Promise.all([fresh().catch(() => null), rpc<unknown>('get_online_count')]);
  if (!base) return null;
  const o = Array.isArray(online) ? online[0] : online;
  return { ...base, online: typeof o === 'number' ? o : null, today: base.days[base.days.length - 1]?.v ?? null };
}
