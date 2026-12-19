'use server';
// Foydalanuvchi bosgan tugmalar uchun Server Actions (forma, saqlash, ulashish). Brauzer endi baza yo'li yoki
// so'rov yubora olmaydi — faqat shu aniq amallar, har biri o'z kirish ma'lumotini tekshiradi.
// Fon so'rovlari (tashrif, kliklar, hisoblagichlar) — Server Action emas, route handler: actions navbat bilan
// bajariladi va fon so'rovi foydalanuvchi amalini kutdirib qo'ymasin (app/api/live, app/api/track).
import { headers } from 'next/headers';
import { ipFromHeaders, makeLimiter } from '@/lib/server/http';
import { insertRow, dbConfigured, dbGet, dbRequest } from '@/lib/server/db';
import { reportText, sendTelegram, suggestText } from '@/lib/server/telegram';
import { hashEditKey, newEditKey, sameHash, writeSharedList } from '@/lib/server/shared-list';
import { isPlan, type ListingPlan } from '@/lib/listing-plans';
import { getCatalog } from '@/lib/server/catalog';
import { findInCatalog } from '@/lib/catalog-match';
import { checkUrl } from '@/lib/url-check';
import { checkContact } from '@/lib/contact-check';
import { getSeo } from '@/lib/server/seo-data';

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

/** "Resurs taklif qilish" — bazaga va admin Telegram chatiga. plan: free | fast | featured (pullik tanlovda kontakt majburiy,
 *  chunki onlayn to'lov hali yo'q — admin o'zi bog'lanadi). Bazada `plan` ustuni bo'lmasa (eski baza) — taklif rejasiz saqlanadi,
 *  reja Telegram xabarida baribir ko'rinadi. */
export async function submitSuggestion(input: { name: string; url: string; desc?: string; contact?: string; plan?: string; existing?: boolean }): Promise<ActionResult> {
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  let name = str(input?.name, 200), url = str(input?.url, 500);
  const uc = checkUrl(url);
  if (!uc.ok && !input?.existing) return { ok: false, error: 'url' };
  if (uc.ok) url = uc.url;
  const desc = str(input?.desc, 1000);
  // Kontakt: email / Telegram / telefon — tekshirilib, bir xil ko'rinishga keltiriladi (+998..., @username, kichik harfli email)
  const cc = checkContact(str(input?.contact, 200));
  if (!cc.ok && !cc.empty) return { ok: false, error: 'contact' };
  const contact = cc.ok ? cc.value : '';
  const plan: ListingPlan = isPlan(input?.plan) ? input.plan : 'free';
  if (!name || !url) return { ok: false, error: 'bad' };
  if (plan !== 'free' && !contact) return { ok: false, error: 'contact' };
  // Katalogda bor resursni homiy qilish: nom va manzil katalogdagidek yoziladi (admin bir bosishda homiy qiladi)
  let existing = false;
  if (input?.existing) {
    if (plan === 'free') return { ok: false, error: 'bad' };
    const hit = findInCatalog((await getCatalog()).data, name, url);
    if (!hit) return { ok: false, error: 'missing' };
    name = hit.n; url = hit.u; existing = true;
  }
  const row = { name, url, description: desc, contact, created_at: new Date().toISOString(), status: 'pending' };
  // Lokal ishlab chiqishda baza yo'q — tasdiqlash oynasini ko'rish uchun "yuborildi" deb javob beradi (hech narsa yozilmaydi)
  if (process.env.NODE_ENV === 'development' && !dbConfigured()) return { ok: true };
  let ok = await insertRow('suggestions', plan === 'free' ? row : { ...row, plan });
  if (!ok && plan !== 'free') ok = await insertRow('suggestions', row);
  // Admin panel havolasi shu sayt manzili bilan (test.elink.uz dan kelsa — [TEST] belgisi)
  const host = String((await headers()).get('x-forwarded-host') || (await headers()).get('host') || 'elink.uz').split(',')[0].trim().toLowerCase();
  const safeHost = /^[a-z0-9.-]+(:\d+)?$/.test(host) ? host : 'elink.uz';
  const admin = `${safeHost.startsWith('localhost') ? 'http' : 'https'}://${safeHost}/pentester#${plan === 'free' ? 'suggestions' : 'sponsors'}`;
  if (ok) await sendTelegram((safeHost.startsWith('test.') ? '🧪 [TEST] ' : '') + suggestText({ name, url, desc, contact, plan, existing, admin }));
  return { ok };
}

/** Taklif formasi (statik sahifalar): sayt katalogda bormi — bor bo'lsa "homiy qilasizmi?" taklif qilinadi */
export async function checkInCatalog(input: { name: string; url: string }): Promise<{ name: string; url: string; slug?: string } | null> {
  if (!(await allowed(dataRate))) return null;
  const uc = checkUrl(str(input?.url, 500));
  const hit = findInCatalog((await getCatalog()).data, str(input?.name, 200), uc.ok ? uc.url : '');
  if (!hit) return null;
  const seo = await getSeo();
  const si = seo.catalogByName.get(hit.n.toLowerCase());
  return { name: hit.n, url: hit.u, slug: si ? seo.slugOf.get(si) : undefined };
}

// ─── Shaxsiy ro'yxat va saqlanganlar (boshqa qurilmada tiklash uchun) ───
// shortcut: user_id — brauzerda yaratilgan tasodifiy kalit (parol vazifasini bajaradi); kimdir uni bilsa ma'lumotni
// o'qiy oladi. Haqiqiy hisob (login) kerak bo'lsa — alohida login tizimi kerak bo'ladi.
const MAX_USER_DATA = 300_000;

export async function loadUserData(userId: string): Promise<{ customApps: unknown[]; favorites: string[] } | null> {
  if (!USER_ID.test(String(userId)) || !(await allowed(dataRate))) return null;
  const rows = await dbGet<{ custom_apps?: unknown[]; favorites?: string[] }[]>(
    '/rest/v1/user_data?user_id=eq.' + encodeURIComponent(userId) + '&select=custom_apps,favorites');
  const r = Array.isArray(rows) ? rows[0] : null;
  return r ? { customApps: Array.isArray(r.custom_apps) ? r.custom_apps : [], favorites: Array.isArray(r.favorites) ? r.favorites : [] } : null;
}

export async function saveUserData(userId: string, customApps: unknown[], favorites: string[]): Promise<ActionResult> {
  if (!USER_ID.test(String(userId)) || !Array.isArray(customApps) || !Array.isArray(favorites)) return { ok: false, error: 'bad' };
  if (JSON.stringify([customApps, favorites]).length > MAX_USER_DATA) return { ok: false, error: 'too_large' };
  if (!(await allowed(dataRate))) return { ok: false, error: 'rate' };
  if (!dbConfigured()) return { ok: false, error: 'offline' };
  const body = JSON.stringify({ p_user_id: userId, p_custom_apps: customApps, p_favorites: favorites.map(f => str(f, 300)) });
  try { return { ok: (await dbRequest('/rest/v1/rpc/upsert_user_data', { method: 'POST', body })).status < 300 }; }
  catch { return { ok: false, error: 'upstream' }; }
}

// ─── Ulashilgan ro'yxatlar ───
// Tahrir kaliti (2026-12-17): ro'yxat yaratilganda server tasodifiy kalit beradi, bazada faqat uning sha256 izi turadi.
// Kalit faqat yaratgan brauzerda (lh_my_shares_v2) saqlanadi — havola kodi ochiq bo'lgani uchun u tahrirga yetmaydi.
export async function createSharedList(id: string, data: string): Promise<ActionResult & { key?: string }> {
  if (!LIST_ID.test(String(id)) || typeof data !== 'string' || data.length > 400_000) return { ok: false, error: 'bad' };
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  const key = newEditKey();
  if (await insertRow('shared_lists', { id, data, views: 0, edit_hash: hashEditKey(key) })) return { ok: true, key };
  // Baza hali edit_hash ustunisiz bo'lsa (migratsiyadan oldin) — havola baribir yaratiladi, faqat tahrirlab bo'lmaydi
  return { ok: await insertRow('shared_lists', { id, data, views: 0 }) };
}

/** Ulashilgan ro'yxatni o'sha havolada yangilash: faqat tahrir kaliti bor brauzerdan */
export async function updateSharedList(id: string, key: string, data: string): Promise<ActionResult> {
  if (!LIST_ID.test(String(id)) || typeof key !== 'string' || key.length < 20 || key.length > 100) return { ok: false, error: 'bad' };
  if (!(await allowed(formRate))) return { ok: false, error: 'rate' };
  const rows = await dbGet<{ data: string; edit_hash: string | null }[]>('/rest/v1/shared_lists?id=eq.' + id + '&select=data,edit_hash');
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return { ok: false, error: 'missing' };
  if (!row.edit_hash || !sameHash(row.edit_hash, hashEditKey(key))) return { ok: false, error: 'denied' };
  return writeSharedList(id, row.data, data);
}

export type SharedListRow = { id: string; data?: string; views?: number; item_clicks?: Record<string, number> };

/** Bitta ro'yxat (ma'lumoti bilan) */
export async function getSharedList(id: string): Promise<SharedListRow | null> {
  if (!LIST_ID.test(String(id)) || !(await allowed(dataRate))) return null;
  const rows = await dbGet<SharedListRow[]>('/rest/v1/shared_lists?id=eq.' + id + '&select=id,data,views,item_clicks');
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

/** Ulashish tarixi: o'z ro'yxatlarining ko'rishlar soni (ma'lumotisiz) */
export async function getShareViews(ids: string[]): Promise<SharedListRow[] | null> {
  const ok = Array.isArray(ids) ? ids.filter(i => LIST_ID.test(String(i))).slice(0, 50) : [];
  if (!ok.length || !(await allowed(dataRate))) return null;
  const rows = await dbGet<SharedListRow[]>('/rest/v1/shared_lists?id=in.(' + ok.join(',') + ')&select=id,views,item_clicks');
  return Array.isArray(rows) ? rows : null;
}
