'use server';
// Admin panel Server Actions. Har biri httpOnly cookie sessiyani tekshiradi (lib/server/admin-session.ts).
import { headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { ipFromHeaders, makeLimiter, safeEqual } from '@/lib/server/http';
import { endAdminSession, isAdminSession, requireAdmin, startAdminSession } from '@/lib/server/admin-session';
import { dbGet, dbRequest } from '@/lib/server/db';
import { CATALOG_TAG, getCatalog } from '@/lib/server/catalog';
import { norm } from '@/lib/i18n/core';
import { checkOne, publicUrl, type SiteCheck } from '@/lib/server/site-check';
import { addSuggestedResource, type SuggApprove } from '@/lib/server/catalog-add';
export type { SiteCheck };

// Parol tanlashni (brute force) sekinlatish: IP bo'yicha 10 daqiqada 10 urinish
const loginRate = makeLimiter(10, 10 * 60_000);

export async function adminLogin(password: string): Promise<{ ok: boolean; error?: string }> {
  if (!loginRate(ipFromHeaders(await headers()))) return { ok: false, error: "Juda ko'p urinish, 10 daqiqadan keyin qayta urining" };
  const pass = process.env.ADMIN_PASS;
  if (!pass || typeof password !== 'string' || !safeEqual(password, pass)) {
    await new Promise(r => setTimeout(r, 400));   // tanlashni yana sekinlatadi
    return { ok: false, error: "Parol noto'g'ri" };
  }
  await startAdminSession();
  return { ok: true };
}

export async function adminLogout() { await endAdminSession(); }

const METHODS = new Set(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
// Faqat ma'lumotlar API (jadval / RPC); /auth/v1 va boshqa yo'llar yopiq
const PATH_RE = /^\/rest\/v1\/(rpc\/)?[a-z_]+(\?[^\r\n]*)?$/;
const CATALOG_TABLES = /^\/rest\/v1\/(site_resources|deleted_resources)(\?|$)/;

/** Admin panel so'rovi. Javob: { status, data }; 401 — sessiya yo'q yoki tugagan, 502 — baza javob bermadi */
export async function adminRequest(path: string, method = 'GET', body: unknown = null, prefer: string | null = null): Promise<{ status: number; data: unknown }> {
  if (!(await isAdminSession())) return { status: 401, data: { error: 'Sessiya tugadi, qayta kiring' } };
  const m = String(method).toUpperCase();
  if (typeof path !== 'string' || !PATH_RE.test(path) || path.includes('..') || !METHODS.has(m)) return { status: 403, data: { error: 'Forbidden path' } };
  let r: { status: number; body: string };
  try {
    r = await dbRequest(path, {
      method: m,
      body: m !== 'GET' && body != null ? JSON.stringify(body) : undefined,
      prefer: prefer || undefined,
    });
  } catch (e) {
    console.error('[admin] db:', (e as Error).message);
    return { status: 502, data: { error: (e as Error).message } };
  }
  // Resurslar o'zgardi — katalog keshi darhol tozalanadi: sayt sahifalari keyingi so'rovda yangi ma'lumot bilan yig'iladi
  if (m !== 'GET' && r.status < 300 && CATALOG_TABLES.test(path)) updateTag(CATALOG_TAG);
  let data: unknown = null;
  if (r.body) { try { data = JSON.parse(r.body); } catch { data = r.body; } }
  return { status: r.status, data };
}

async function googleTr(text: string, to: string) {
  const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=uz&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return ((j && j[0]) || []).map((p: unknown[]) => (p && p[0]) || '').join('').trim() || null;
  } catch { return null; }
}

/** O'zbekcha tavsifni ruscha va inglizchaga: avval tayyor lug'at (i18n/<til>.json), bo'lmasa Google Translate */
export async function adminTranslate(text: string): Promise<{ ru: string | null; en: string | null; src: Record<string, string | null> }> {
  await requireAdmin();
  const t = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (!t || t.length > 1000) throw new Error("Matn 1–1000 belgi bo'lishi kerak");
  const st = await getCatalog();
  const out: Record<string, string | null> = {}, src: Record<string, string | null> = {};
  for (const l of ['ru', 'en'] as const) {
    const d = st.desc[l][norm(t)];
    if (d) { out[l] = d; src[l] = 'dict'; continue; }
    out[l] = await googleTr(t, l); src[l] = out[l] ? 'auto' : null;
  }
  // Ba'zan tarjimalar almashib keladi (ruscha maydonga inglizcha): rus matnida kirill bo'lishi kerak, ingliz matnida — yo'q
  const cyr = (x: string | null) => !!x && /[А-Яа-яЁё]/.test(x);
  if (out.ru && out.en && !cyr(out.ru) && cyr(out.en)) [out.ru, out.en] = [out.en, out.ru];
  if (out.en && cyr(out.en)) { out.en = null; src.en = null; }
  return { ru: out.ru, en: out.en, src };
}

// ── Takliflarni tekshirish: sayt ochiladimi, sarlavhasi va tavsifi (faqat admin; ichki tarmoq manzillari yopiq) ──

/** Bir nechta taklif manzilini birga tekshiradi (ko'pi bilan 80 ta, 6 tadan parallel) */
export async function adminCheckSites(urls: string[]): Promise<Record<string, SiteCheck>> {
  await requireAdmin();
  const list = [...new Set((Array.isArray(urls) ? urls : []).filter(u => typeof u === 'string' && u.length < 600))].slice(0, 80);
  const out: Record<string, SiteCheck> = {};
  for (let i = 0; i < list.length; i += 6) {
    const part = list.slice(i, i + 6);
    const res = await Promise.all(part.map(checkOne));
    part.forEach((u, k) => { out[u] = res[k]; });
  }
  return out;
}

// ── Taklifni bir tugma bilan tasdiqlash (asosiy ish lib/server/catalog-add.ts da) ──
export type { SuggApprove };

export async function adminApproveSuggestion(id: string | number): Promise<SuggApprove> {
  await requireAdmin();
  if (!/^\d+$/.test(String(id))) return { ok: false, error: "Noto'g'ri taklif" };
  const rows = await dbGet<{ id: number; name: string; url: string; description: string | null; status: string | null }[]>(`/rest/v1/suggestions?id=eq.${id}&select=id,name,url,description,status`, 8000);
  const s = Array.isArray(rows) ? rows[0] : null;
  if (!s) return { ok: false, error: 'Taklif topilmadi' };
  if (s.status === 'approved') return { ok: false, error: 'Allaqachon tasdiqlangan' };
  const r = await addSuggestedResource({ name: s.name, url: s.url, description: s.description });
  if (r.ok) await dbRequest(`/rest/v1/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }), prefer: 'return=minimal' });
  return r;
}
