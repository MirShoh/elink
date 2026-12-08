'use server';
// Foydalanuvchi bosgan tugmalar uchun Server Actions (forma, saqlash, ulashish). Brauzer endi Supabase yo'li yoki
// so'rov yubora olmaydi — faqat shu aniq amallar, har biri o'z kirish ma'lumotini tekshiradi.
// Fon so'rovlari (tashrif, kliklar, hisoblagichlar) — Server Action emas, route handler: actions navbat bilan
// bajariladi va fon so'rovi foydalanuvchi amalini kutdirib qo'ymasin (app/api/live, app/api/track).
import { headers } from 'next/headers';
import { ipFromHeaders, makeLimiter } from '@/lib/server/http';
import { insertRow, supabaseConfigured, supabaseGet, supabaseRequest } from '@/lib/server/supabase';
import { reportText, sendTelegram, suggestText } from '@/lib/server/telegram';

const str = (v: unknown, max: number) => (v == null ? '' : String(v)).trim().slice(0, max);
const USER_ID = /^[\w-]{3,64}$/;
const LIST_ID = /^[A-Za-z0-9_-]{4,32}$/;

// IP bo'yicha: forma yuborish 60 soniyada 5 ta; saqlash/o'qish — ko'proq
const formRate = makeLimiter(5, 60_000);
const dataRate = makeLimiter(120, 60_000);
async function allowed(rate: (ip: string) => boolean) { return rate(ipFromHeaders(await headers())); }

export type ActionResult = { ok: boolean; error?: string };

/** "Muammo bildirish" (katalog kartasi) — bazaga va admin Telegram chatiga */
export async function submitReport(input: { name: string; url: string; reason: string }): Promise<ActionResult> {
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  const name = str(input?.name, 200), url = str(input?.url, 500), reason = str(input?.reason, 1000);
  if (!name && !url) return { ok: false, error: 'bad' };
  const ok = await insertRow('reports', { site_name: name, site_url: url, reason, created_at: new Date().toISOString() });
  if (ok) await sendTelegram(reportText({ name, url, reason }));
  return { ok };
}

/** Qo'llanma sahifasidagi fikr-mulohaza (Telegram'siz — asl qanday.js kabi) */
export async function submitGuideFeedback(input: { name: string; url: string; reason: string }): Promise<ActionResult> {
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  const name = str(input?.name, 200);
  const url = str(input?.url, 500);
  if (!name.startsWith('qanday/') || !/^https?:/.test(url)) return { ok: false, error: 'bad' };
  return { ok: await insertRow('reports', { site_name: name, site_url: url, reason: str(input?.reason, 1000) }) };
}

/** "Resurs taklif qilish" — bazaga va admin Telegram chatiga */
export async function submitSuggestion(input: { name: string; url: string; desc?: string; contact?: string }): Promise<ActionResult> {
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  const name = str(input?.name, 200), url = str(input?.url, 500), desc = str(input?.desc, 1000), contact = str(input?.contact, 200);
  if (!name || !url) return { ok: false, error: 'bad' };
  const ok = await insertRow('suggestions', { name, url, description: desc, contact, created_at: new Date().toISOString(), status: 'pending' });
  if (ok) await sendTelegram(suggestText({ name, url, desc, contact }));
  return { ok };
}

// ─── Shaxsiy ro'yxat va saqlanganlar (boshqa qurilmada tiklash uchun) ───
// shortcut: user_id — brauzerda yaratilgan tasodifiy kalit (parol vazifasini bajaradi); kimdir uni bilsa ma'lumotni
// o'qiy oladi. Haqiqiy hisob (login) kerak bo'lsa — Supabase Auth ga o'tish.
const MAX_USER_DATA = 300_000;

export async function loadUserData(userId: string): Promise<{ customApps: unknown[]; favorites: string[] } | null> {
  if (!USER_ID.test(String(userId)) || !(await allowed(dataRate))) return null;
  const rows = await supabaseGet<{ custom_apps?: unknown[]; favorites?: string[] }[]>(
    '/rest/v1/user_data?user_id=eq.' + encodeURIComponent(userId) + '&select=custom_apps,favorites');
  const r = Array.isArray(rows) ? rows[0] : null;
  return r ? { customApps: Array.isArray(r.custom_apps) ? r.custom_apps : [], favorites: Array.isArray(r.favorites) ? r.favorites : [] } : null;
}

export async function saveUserData(userId: string, customApps: unknown[], favorites: string[]): Promise<ActionResult> {
  if (!USER_ID.test(String(userId)) || !Array.isArray(customApps) || !Array.isArray(favorites)) return { ok: false, error: 'bad' };
  if (JSON.stringify([customApps, favorites]).length > MAX_USER_DATA) return { ok: false, error: 'too_large' };
  if (!(await allowed(dataRate))) return { ok: false, error: 'rate' };
  if (!supabaseConfigured()) return { ok: false, error: 'offline' };
  const body = JSON.stringify({ p_user_id: userId, p_custom_apps: customApps, p_favorites: favorites.map(f => str(f, 300)) });
  try { return { ok: (await supabaseRequest('/rest/v1/rpc/upsert_user_data', { method: 'POST', body })).status < 300 }; }
  catch { return { ok: false, error: 'upstream' }; }
}

// ─── Ulashilgan ro'yxatlar ───
export async function createSharedList(id: string, data: string): Promise<ActionResult> {
  if (!LIST_ID.test(String(id)) || typeof data !== 'string' || data.length > 400_000) return { ok: false, error: 'bad' };
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  return { ok: await insertRow('shared_lists', { id, data, views: 0 }) };
}

export type SharedListRow = { id: string; data?: string; views?: number; item_clicks?: Record<string, number> };

/** Bitta ro'yxat (ma'lumoti bilan) */
export async function getSharedList(id: string): Promise<SharedListRow | null> {
  if (!LIST_ID.test(String(id)) || !(await allowed(dataRate))) return null;
  const rows = await supabaseGet<SharedListRow[]>('/rest/v1/shared_lists?id=eq.' + id + '&select=id,data,views,item_clicks');
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

/** Ulashish tarixi: o'z ro'yxatlarining ko'rishlar soni (ma'lumotisiz) */
export async function getShareViews(ids: string[]): Promise<SharedListRow[] | null> {
  const ok = Array.isArray(ids) ? ids.filter(i => LIST_ID.test(String(i))).slice(0, 50) : [];
  if (!ok.length || !(await allowed(dataRate))) return null;
  const rows = await supabaseGet<SharedListRow[]>('/rest/v1/shared_lists?id=in.(' + ok.join(',') + ')&select=id,views,item_clicks');
  return Array.isArray(rows) ? rows : null;
}
