// Homiylar hisoboti (/sponsor/?k=...) va "Reklama beruvchilar uchun" sahifasi uchun ma'lumot.
// Hisobot havolasi maxfiy: k = base64url(nom) + "." + HMAC izi — kalitni bilmagan odam boshqa resurs hisobotini ocholmaydi.
// Lokal ishlab chiqishda (baza ulanmagan) — sahifa ko'rinishi uchun "namuna" raqamlar (demo: true).
import 'server-only';
import { unstable_cache } from 'next/cache';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { dbConfigured, dbGet, rpc } from './db';
import { getSeo } from './seo-data';
import { tashkentToday } from '@/lib/news';
import type { Item } from '@/lib/types';
import { SITE_TOTAL_BASE } from '@/lib/site-total';

const SPONSOR_DAYS = 30;
const secret = () => createHash('sha256').update('elink-sponsor-report:' + (process.env.SPONSOR_REPORT_SECRET || process.env.CATALOG_API_KEY || process.env.DB_REST_KEY || process.env.SUPABASE_SERVICE_KEY || 'local-dev')).digest();
const sig = (name: string) => createHmac('sha256', secret()).update(name).digest('base64url').slice(0, 22);

export const reportKey = (name: string) => Buffer.from(name, 'utf8').toString('base64url') + '.' + sig(name);

export function nameFromKey(k: string): string | null {
  const m = /^([A-Za-z0-9_-]{1,400})\.([A-Za-z0-9_-]{22})$/.exec(String(k || ''));
  if (!m) return null;
  const name = Buffer.from(m[1], 'base64url').toString('utf8');
  const a = Buffer.from(sig(name)), b = Buffer.from(m[2]);
  return a.length === b.length && timingSafeEqual(a, b) ? name : null;
}

// Hisobot kodi ("parol"): homiyga beriladi, elink.uz/sponsor/ sahifasida kiritiladi. Nomdan HMAC bilan hosil bo'ladi —
// bazada saqlanmaydi; 8 belgi, adashtiradigan belgilarsiz (0/O, 1/I yo'q), ko'rinishi "ABCD-EFGH".
const CODE_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function reportCode(name: string): string {
  const h = createHmac('sha256', secret()).update('code:' + name).digest();
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ABC[h[i] % 32];
  return s.slice(0, 4) + '-' + s.slice(4);
}
export const normCode = (c: string) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
/** Kod → resurs nomi: katalogdagi barcha nomlar bo'yicha tekshiriladi (bir necha ming HMAC — millisekundlar) */
export async function nameFromCode(code: string): Promise<string | null> {
  const want = normCode(code);
  if (want.length !== 8) return null;
  const seo = await getSeo();
  for (const it of seo.catalogByName.values()) {
    const got = reportCode(it.n).replace('-', '');
    if (got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want))) return it.n;
  }
  return null;
}

const addDays = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const days = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
// Namuna raqamlar: nom va sanadan barqaror (har yangilashda o'zgarmasin)
const fake = (seed: string, max: number) => { const h = createHash('md5').update(seed).digest(); return h[0] % max; };

export type SponsorReport = {
  item: Item; slug: string; catId: string; catName: string; home: boolean; active: boolean;
  from: string; until: string | null; daysLeft: number;
  rows: { day: string; views: number; clicks: number }[];
  views: number | null; clicks: number; demo: boolean;
};

/** Hisobot boshlanishi: odatda muddat tugashidan 30 kun oldin. Homiylik uzaytirilgan bo'lsa (until uzoqda) bu sana kelajakka
 *  tushadi — unda birinchi ko'rsatilgan kundan, lekin ko'pi bilan oxirgi 30 kun; ko'rishlar bo'lmasa — oxirgi 30 kun. */
export function reportFrom(until: string | null, today: string, firstView: string | null): string {
  if (!until) return addDays(today, -29);
  const start = addDays(until, -SPONSOR_DAYS);
  if (until < today) return start;
  const min = addDays(today, -SPONSOR_DAYS);
  const from = firstView && firstView < start ? firstView : start;
  return from < min || from > today ? min : from;
}

export async function sponsorReport(name: string): Promise<SponsorReport | null> {
  const seo = await getSeo();
  const item = seo.catalogByName.get(name.toLowerCase());
  if (!item) return null;
  const cat = seo.cats.find(c => c.items.includes(item));
  const today = tashkentToday();
  const demo = !dbConfigured();
  const until = item.sp && /^\d{4}-\d{2}-\d{2}$/.test(item.sp) ? item.sp : (demo ? addDays(today, 12) : null);
  const home = demo ? true : !!item.spH;
  const end = until && until < today ? until : today;
  const min = addDays(end, -SPONSOR_DAYS);
  let from = reportFrom(until, today, null);
  let clicksBy = new Map<string, number>(), viewsBy: Map<string, number> | null = new Map();
  if (demo) {
    days(from, end).forEach(d => { const v = 40 + fake(name + d, 90); viewsBy!.set(d, v); clicksBy.set(d, Math.round(v * (0.04 + fake(d + name, 6) / 100))); });
  } else {
    const q = `name=eq.${encodeURIComponent(item.n)}&day=gte.${min}&day=lte.${end}&select=day,count`;
    const [c, v] = await Promise.all([
      dbGet<{ day: string; count: number }[]>('/rest/v1/clicks_daily?' + q, 8000),
      dbGet<{ day: string; count: number }[]>('/rest/v1/sponsor_views?' + q, 8000),
    ]);
    clicksBy = new Map((c || []).map(r => [String(r.day).slice(0, 10), Number(r.count) || 0]));
    viewsBy = Array.isArray(v) ? new Map(v.map(r => [String(r.day).slice(0, 10), Number(r.count) || 0])) : null;  // jadval yo'q (33.6 hali qo'llanmagan)
    from = reportFrom(until, today, viewsBy?.size ? [...viewsBy.keys()].sort()[0] : null);
  }
  const rows = days(from, end).map(day => ({ day, views: viewsBy?.get(day) || 0, clicks: clicksBy.get(day) || 0 }));
  const sum = (k: 'views' | 'clicks') => rows.reduce((n, r) => n + r[k], 0);
  const active = !!until && until >= today;
  const daysLeft = active ? Math.round((Date.parse(until! + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400_000) + 1 : 0;
  return { item, slug: seo.slugOf.get(item) || '', catId: cat?.id || '', catName: cat?.name || '', home, active, from, until, daysLeft, rows, views: viewsBy ? sum('views') : null, clicks: sum('clicks'), demo };
}

export type AdStats = { visitors: number | null; visitorsTotal: number | null; clicks: number | null; clicksTotal: number | null; resources: number; cats: number; topCats: { id: string; name: string; slug: string; icon: string; clicks: number }[]; demo: boolean };

type AdRow = { visitors: number; visitors_total?: number | null; clicks: number; clicks_total?: number | null; top: [string, number][] };
// Soatlik kesh: /advertise/ statik (revalidate) sahifa, keshsiz so'rov esa uni ish vaqtida 500 xatoga tushiradi.
// Baza javob bermasa throw — bo'sh natija keshlanib qolmasin.
const adRow = unstable_cache(async () => {
  const r = await rpc<AdRow>('get_ad_stats');
  if (!r || typeof r !== 'object') throw new Error('get_ad_stats: javob yo\'q');
  return r;
}, ['ad-stats'], { revalidate: 3600 });

/** Oxirgi 30 kun: tashrifchilar, bosishlar va eng ko'p bosilgan bo'limlar (33.6 get_ad_stats; bo'lmasa — faqat katalog soni) */
export async function adStats(): Promise<AdStats> {
  const seo = await getSeo();
  const base = { resources: seo.total, cats: seo.cats.length };
  const demo = !dbConfigured();
  const r: AdRow | null = demo
    ? { visitors: 3080, visitors_total: 5667, clicks: 940, clicks_total: 2731, top: seo.cats.flatMap(c => c.items.slice(0, 4).map(i => [i.n, 5 + fake(i.n, 60)] as [string, number])) }
    : await adRow().catch(() => null);
  if (!r || typeof r !== 'object') return { ...base, visitors: null, visitorsTotal: null, clicks: null, clicksTotal: null, topCats: [], demo };
  const byCat = new Map<string, number>();
  const catOf = new Map<string, string>();
  seo.cats.forEach(c => c.items.forEach(i => { const k = i.n.toLowerCase(); if (!catOf.has(k)) catOf.set(k, c.id); }));
  for (const [n, c] of Array.isArray(r.top) ? r.top : []) { const id = catOf.get(String(n).toLowerCase()); if (id) byCat.set(id, (byCat.get(id) || 0) + (Number(c) || 0)); }
  const topCats = seo.cats.filter(c => byCat.get(c.id)).sort((a, b) => byCat.get(b.id)! - byCat.get(a.id)!).slice(0, 6)
    .map(c => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon, clicks: byCat.get(c.id)! }));
  // Jami tashrifchilar — saytdagi vidjet bilan bir xil (+SITE_TOTAL_BASE)
  const vt = r.visitors_total == null ? null : Number(r.visitors_total) + SITE_TOTAL_BASE;
  return { ...base, visitors: Number(r.visitors) || 0, visitorsTotal: vt, clicks: Number(r.clicks) || 0, clicksTotal: r.clicks_total == null ? null : Number(r.clicks_total), topCats, demo };
}
