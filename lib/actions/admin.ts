'use server';
// Admin panel Server Actions. Har biri httpOnly cookie sessiyani tekshiradi (lib/server/admin-session.ts).
import { headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { ipFromHeaders, makeLimiter, safeEqual } from '@/lib/server/http';
import { endAdminSession, isAdminSession, requireAdmin, startAdminSession } from '@/lib/server/admin-session';
import { dbGet, dbRequest } from '@/lib/server/db';
import { hashEditKey, newEditKey, writeSharedList } from '@/lib/server/shared-list';
import { CATALOG_TAG, getCatalog } from '@/lib/server/catalog';
import { norm } from '@/lib/i18n/core';
import { trainer, type Guess } from '@/lib/suggest-section';
import { findInCatalog } from '@/lib/catalog-match';
import { tashkentToday } from '@/lib/news';
import { reportCode } from '@/lib/server/sponsor-report';
import { lookup } from 'dns/promises';
import { isIP } from 'net';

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

const privateIp = (ip: string) => /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd]|fe80:|::ffff:(10|127|192\.168|169\.254)\.)/i.test(ip);
async function publicUrl(u: string): Promise<URL | null> {
  let x: URL;
  try { x = new URL(u); } catch { return null; }
  if (!/^https?:$/.test(x.protocol) || !x.hostname.includes('.') || x.username || x.password) return null;
  try {
    const addrs = isIP(x.hostname) ? [{ address: x.hostname }] : await lookup(x.hostname, { all: true });
    if (!addrs.length || addrs.some(a => privateIp(a.address))) return null;
  } catch { return null; }
  return x;
}
const unent = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export type SiteCheck = { ok: boolean; status: number; title: string; desc: string; final: string };
async function checkOne(url: string): Promise<SiteCheck> {
  const bad = { ok: false, status: 0, title: '', desc: '', final: '' };
  let cur = url;
  for (let hop = 0; hop < 4; hop++) {
    const x = await publicUrl(cur);
    if (!x) return bad;
    let r: Response;
    try {
      r = await fetch(x, { redirect: 'manual', signal: AbortSignal.timeout(7000), cache: 'no-store',
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; eLinkBot/1.0; +https://elink.uz)', accept: 'text/html,*/*' } });
    } catch { return bad; }
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, x).toString(); continue; }
    let title = '', desc = '';
    if ((r.headers.get('content-type') || '').includes('html') && r.body) {
      const reader = r.body.getReader(); let html = ''; const dec = new TextDecoder();
      while (html.length < 120_000) { const { done, value } = await reader.read(); if (done) break; html += dec.decode(value, { stream: true }); }
      reader.cancel().catch(() => {});
      title = unent((html.match(/<title[^>]*>([^<]{1,200})/i) || [])[1] || '');
      desc = unent((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})/i) || html.match(/<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i) || [])[1] || '');
    } else r.body?.cancel().catch(() => {});
    return { ok: r.status < 400, status: r.status, title, desc, final: x.toString() };
  }
  return bad;
}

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

// ── Taklifni bir tugma bilan tasdiqlash: "Takliflar" bo'limiga, o'zbekcha tavsif + ruscha/inglizcha tarjima bilan ──

/** Matn tilini Google o'zi aniqlaydi (sl=auto); javob: tarjima va aniqlangan til */
async function googleAuto(text: string, to: string): Promise<{ t: string; src: string } | null> {
  const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        const t = ((j && j[0]) || []).map((p: unknown[]) => (p && p[0]) || '').join('').trim();
        if (t) return { t, src: String((j && j[2]) || '') };
      }
    } catch { /* qayta urinamiz */ }
    await new Promise(r => setTimeout(r, 1500));
  }
  return null;
}

const cleanSuggUrl = (u: string) => {
  try { const x = new URL(u.trim()); [...x.searchParams.keys()].forEach(k => { if (/^(utm_|ref$|referral|fbclid|gclid)/i.test(k)) x.searchParams.delete(k); }); x.hash = ''; return x.toString(); }
  catch { return u.trim(); }
};
/** Katalog uslubidagi qisqa tavsif: "Education: ..." kabi yorliqsiz, birinchi gap, ko'pi bilan ~170 belgi */
function shortDesc(s: string) {
  const t = String(s || '').replace(/\s+/g, ' ').trim().replace(/^[\p{L} /&-]{2,40}:\s+/u, '');
  // Gaplar 40 belgiga yetguncha qo'shiladi (katalogdagidek qisqa tavsif)
  let out = '';
  for (const g of t.match(/[^.!?。]+[.!?。]*/g) || []) { if (out.length >= 40) break; out = (out + ' ' + g.trim()).trim(); }
  if (out.length > 170) out = out.slice(0, 170).replace(/\s+\S*$/, '') + '…';
  return out;
}
const CYR = /[А-Яа-яЁё]/;

const NOT_TARGET = new Set(['my_apps', 'favorites']);

let GUESS: { v: string; f: ReturnType<typeof trainer> } | null = null;
/** Takliflarga mos bo'limlar (3 tadan, eng mosi birinchi). Katalogdan o'rganadi; faqat maslahat — admin o'zgartira oladi */
export async function adminGuessSections(list: { id: string; name: string; url: string; description: string }[]): Promise<Record<string, Guess[]>> {
  await requireAdmin();
  const st = await getCatalog();
  if (GUESS?.v !== st.version) {
    const docs = st.data.filter(c => !NOT_TARGET.has(c.id)).flatMap(c => (c.items || []).map(i => ({
      id: c.id === 'suggested' ? String(st.siteRes?.find(r => r.name === i.n)?.move_to || '') : c.id,   // Takliflarda turganlar — tanlangan bo'limi bilan
      text: [i.n, i.d, st.desc.ru[norm(i.d || '')], st.desc.en[norm(i.d || '')]].filter(Boolean).join(' '),
    }))).filter(d => d.id);
    GUESS = { v: st.version, f: trainer(docs) };
  }
  const out: Record<string, Guess[]> = {};
  for (const s of (Array.isArray(list) ? list : []).slice(0, 200)) out[String(s.id)] = GUESS.f(`${String(s.name || '').slice(0, 200)}\n${String(s.url || '').slice(0, 300)} ${String(s.description || '').slice(0, 1500)}`);
  return out;
}
export type SuggApprove = { ok: true; name: string; d: string; paid: boolean } | { ok: false; error: string };

/** moveTo — 14 kunlik "Yangi" muddati tugagach resurs ko'chadigan bo'lim ('suggested' = Takliflarda qoladi) */
export async function adminApproveSuggestion(id: string | number, moveTo: string): Promise<SuggApprove> {
  await requireAdmin();
  if (!/^\d+$/.test(String(id))) return { ok: false, error: "Noto'g'ri taklif" };
  const rows = await dbGet<{ id: number; name: string; url: string; description: string | null; status: string | null; plan?: string | null }[]>(`/rest/v1/suggestions?id=eq.${id}&select=*`, 8000);
  const s = Array.isArray(rows) ? rows[0] : null;
  if (!s) return { ok: false, error: 'Taklif topilmadi' };
  if (s.status === 'approved') return { ok: false, error: 'Allaqachon tasdiqlangan' };

  const name = String(s.name || '').replace(/\s+/g, ' ').trim();
  const url = cleanSuggUrl(String(s.url || ''));
  if (name.length < 2) return { ok: false, error: "Nomi yo'q" };
  if (!(await publicUrl(url))) return { ok: false, error: "Havola noto'g'ri yoki ochilmaydi" };

  const st = await getCatalog();
  if (moveTo !== 'suggested' && (NOT_TARGET.has(moveTo) || !st.data.some(c => c.id === moveTo))) return { ok: false, error: "Avval bo'limni tanlang" };
  // Bir xil nom katalogdagi boshqa resursni almashtirib yuborardi — shuning uchun to'xtatiladi
  const low = name.toLowerCase();
  const same = st.data.some(c => (c.items || []).some(i => String(i.n || '').toLowerCase() === low || cleanSuggUrl(i.u || '') === url));
  if (same) return { ok: false, error: 'Shu nom yoki havola katalogda bor' };

  // Tavsif: taklifdagisi, bo'lmasa saytning o'z tavsifi yoki sarlavhasi
  let src = shortDesc(s.description || '');
  if (src.length < 8) { const c = await checkOne(url); src = shortDesc(c.desc || c.title); }
  if (src.length < 8) return { ok: false, error: "Tavsif yo'q — \"Katalogga qo'shish\" orqali qo'lda yozing" };

  const [uz, ru, en] = await Promise.all(['uz', 'ru', 'en'].map(l => googleAuto(src, l)));
  const fix = (x: { t: string; src: string } | null, l: string) => x && (x.src === l ? src : x.t);
  const d = fix(uz, 'uz'), dRu = fix(ru, 'ru'), dEn = fix(en, 'en');
  if (!d || !dRu || !dEn || CYR.test(d) || !CYR.test(dRu) || CYR.test(dEn))
    return { ok: false, error: "Tarjima bo'lmadi (Google javob bermadi), birozdan keyin qayta bosing" };

  const now = new Date();
  const until = new Date(now.getTime() + 14 * 86400_000).toISOString().slice(0, 10);
  const android = /^https:\/\/play\.google\.com\//.test(url) ? url : null;
  const ios = /^https:\/\/apps\.apple\.com\//.test(url) ? url : null;
  const row = {
    name, url, description: d, description_ru: dRu, description_en: dEn, category_id: 'suggested',
    tags: android ? ['android'] : ios ? ['ios'] : ['web'], android, ios, verified: false, is_active: true,
    news: "Katalogga yangi qo'shildi", news_ru: 'Новое в каталоге', news_en: 'New in the catalog',
    news_until: until, news_at: now.toISOString(), created_at: now.toISOString(), updated_at: now.toISOString(),
    move_to: moveTo === 'suggested' ? null : moveTo,
  };
  const ins = await dbRequest('/rest/v1/site_resources', { method: 'POST', body: JSON.stringify(row), prefer: 'return=minimal' });
  if (ins.status >= 300) return { ok: false, error: 'Baza xatosi: ' + ins.body.slice(0, 160) };
  await dbRequest(`/rest/v1/deleted_resources?name=ilike.${encodeURIComponent(name.replace(/[*%_]/g, ''))}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => null);
  // Pullik so'rov "kutmoqda" bo'lib qoladi — to'lovdan keyin "Homiylar" bo'limida saytga chiqariladi
  const paid = s.plan === 'fast' || s.plan === 'featured';
  if (!paid) await dbRequest(`/rest/v1/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }), prefer: 'return=minimal' });
  updateTag(CATALOG_TAG);
  return { ok: true, name, d, paid };
}

// ─── Homiylik (2026-12-19): pullik taklif bo'yicha katalogdagi resursni 30 kunga homiy qilish ───
// fast = bo'lim tepasi, featured = bosh sahifa + bo'lim tepasi. Muddat site_resources.sponsored_until da, tugagach o'zi o'chadi.
// data.js dagi resurs uchun site_resources da qator bo'lmasa — katalogdagi ma'lumoti bilan yangi qator yoziladi.
const SPONSOR_DAYS = 30;
// Homiylik hali tugamagan bo'lsa ("Uzaytirish" so'rovi) — 30 kun qolgan kunlar ustiga qo'shiladi, bosh sahifa joyi ham saqlanadi.
export async function adminSponsorSuggestion(id: string | number): Promise<{ ok: true; name: string; until: string; home: boolean } | { ok: false; error: string }> {
  await requireAdmin();
  if (!/^\d+$/.test(String(id))) return { ok: false, error: "Noto'g'ri taklif" };
  const rows = await dbGet<{ id: number; name: string; url: string; plan?: string | null; status: string | null }[]>(`/rest/v1/suggestions?id=eq.${id}&select=*`, 8000);
  const s = Array.isArray(rows) ? rows[0] : null;
  if (!s) return { ok: false, error: 'Taklif topilmadi' };
  if (s.plan !== 'fast' && s.plan !== 'featured') return { ok: false, error: 'Bu taklif pullik emas' };
  const st = await getCatalog();
  const hit = findInCatalog(st.data, s.name, s.url);
  if (!hit) return { ok: false, error: 'Resurs katalogda topilmadi — avval katalogga qo\'shing' };
  const cat = st.data.find(c => (c.items || []).includes(hit));
  const today = tashkentToday();
  const have = await dbGet<{ name: string; sponsored_until?: string | null; sponsored_home?: boolean | null }[]>(`/rest/v1/site_resources?name=eq.${encodeURIComponent(hit.n)}&select=*`, 8000);
  if (!Array.isArray(have)) return { ok: false, error: 'Baza javob bermadi, qayta urinib ko\'ring' };
  const cur = have[0] && String(have[0].sponsored_until || '').slice(0, 10) >= today ? have[0] : null;
  // Bir so'rov ikki marta hisoblanmasin (kunlar ustma-ust qo'shiladi)
  if (cur && s.status === 'approved') return { ok: false, error: 'Bu so\'rov allaqachon bajarilgan — uzaytirish uchun "Homiylar" bo\'limidagi "30 kun uzaytirish"ni bosing' };
  const home = s.plan === 'featured' || !!cur?.sponsored_home;
  const d = new Date((cur ? String(cur.sponsored_until).slice(0, 10) : today) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + SPONSOR_DAYS);
  const until = d.toISOString().slice(0, 10);
  const now = new Date().toISOString();
  const sp = { sponsored_until: until, sponsored_home: home, updated_at: now };
  const r = have.length
    ? await dbRequest(`/rest/v1/site_resources?name=eq.${encodeURIComponent(hit.n)}`, { method: 'PATCH', body: JSON.stringify(sp), prefer: 'return=minimal' })
    : await dbRequest('/rest/v1/site_resources', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({
        name: hit.n, url: hit.u, description: hit.d || '', tags: hit.t && hit.t.length ? hit.t : ['web'], verified: hit.v != null ? hit.v : true,
        logo_url: hit.logoUrl || null, android: hit.androidUrl || null, ios: hit.iosUrl || null, category_id: cat?.id || null,
        is_active: true, created_at: now, ...sp }) });
  if (r.status >= 300) {
    const missing = /sponsored_(until|home)/.test(r.body);
    return { ok: false, error: missing ? "Bazada homiylik ustunlari hali yo'q (33.5 skripti)" : 'Baza xatosi: ' + r.body.slice(0, 160) };
  }
  await dbRequest(`/rest/v1/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }), prefer: 'return=minimal' });
  updateTag(CATALOG_TAG);
  return { ok: true, name: hit.n, until, home };
}

/** Admin: faol homiylikni uzaytirish (+kun, hozirgi muddat tugamagan bo'lsa — uning ustiga) yoki to'xtatish (days = 0) */
export async function adminSponsorSet(name: string, days: number): Promise<{ ok: boolean; until?: string | null; error?: string }> {
  await requireAdmin();
  const hit = findInCatalog((await getCatalog()).data, String(name || ''), '');
  if (!hit) return { ok: false, error: 'Resurs katalogda topilmadi' };
  const rows = await dbGet<{ sponsored_until: string | null }[]>(`/rest/v1/site_resources?name=eq.${encodeURIComponent(hit.n)}&select=sponsored_until`, 8000);
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return { ok: false, error: "Bu resurs homiy emas (bazada qator yo'q)" };
  const today = tashkentToday();
  let until: string | null = null;
  if (days > 0) {
    const base = row.sponsored_until && row.sponsored_until >= today ? row.sponsored_until : today;
    const d = new Date(String(base).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.min(365, Math.round(days)));
    until = d.toISOString().slice(0, 10);
  }
  const body = days > 0 ? { sponsored_until: until, updated_at: new Date().toISOString() } : { sponsored_until: null, sponsored_home: false, updated_at: new Date().toISOString() };
  const r = await dbRequest(`/rest/v1/site_resources?name=eq.${encodeURIComponent(hit.n)}`, { method: 'PATCH', body: JSON.stringify(body), prefer: 'return=minimal' });
  if (r.status >= 300) return { ok: false, error: 'Baza xatosi: ' + r.body.slice(0, 160) };
  updateTag(CATALOG_TAG);
  return { ok: true, until };
}

/** Admin: homiy uchun hisobot havolasi (maxfiy kalit bilan; homiyga Telegram orqali yuboriladi) */
/** Admin: bir nechta homiyning hisobot kodlari (panelda ko'rsatish uchun) + hisobot sahifasi manzili */
export async function adminSponsorCodes(names: string[]): Promise<{ page: string; codes: Record<string, string> }> {
  await requireAdmin();
  const h = await headers();
  const host = String(h.get('x-forwarded-host') || h.get('host') || 'elink.uz').split(',')[0].trim().toLowerCase();
  const page = (/^[a-z0-9.-]+(:\d+)?$/.test(host) ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : 'https://elink.uz') + '/sponsor/';
  const codes: Record<string, string> = {};
  for (const n of (Array.isArray(names) ? names : []).slice(0, 200)) if (typeof n === 'string' && n) codes[n] = reportCode(n);
  return { page, codes };
}

export async function adminSponsorReportLink(name: string): Promise<{ ok: boolean; url?: string; code?: string; page?: string; error?: string }> {
  await requireAdmin();
  const hit = findInCatalog((await getCatalog()).data, String(name || ''), '');
  if (!hit) return { ok: false, error: 'Resurs katalogda topilmadi' };
  // Havola shu sayt manzili bilan (test saytda — test.elink.uz), chunki hisobot sahifasi o'sha saytda bor
  const h = await headers();
  const host = String(h.get('x-forwarded-host') || h.get('host') || 'elink.uz').split(',')[0].trim().toLowerCase();
  const origin = /^[a-z0-9.-]+(:\d+)?$/.test(host) ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : 'https://elink.uz';
  const code = reportCode(hit.n);
  return { ok: true, code, page: origin + '/sponsor/', url: origin + '/sponsor/?c=' + code };
}

// ─── Ulashilgan ro'yxatni tahrirlash (2026-12-17) ───
const LIST_ID = /^[A-Za-z0-9_-]{4,32}$/;

/** Admin: ro'yxat tarkibini o'sha havolada yangilash (statistika resurs bo'yicha ko'chadi) */
export async function adminUpdateSharedList(id: string, data: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!LIST_ID.test(String(id))) return { ok: false, error: 'bad' };
  const rows = await dbGet<{ data: string }[]>('/rest/v1/shared_lists?id=eq.' + id + '&select=data');
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return { ok: false, error: 'missing' };
  return writeSharedList(id, row.data, data);
}

/** Admin: shu brauzerga tahrir kaliti (yangi kalit eskisini bekor qiladi). Kalit faqat javobda qaytadi */
export async function adminGrantSharedEdit(id: string): Promise<{ ok: boolean; key?: string; error?: string }> {
  await requireAdmin();
  if (!LIST_ID.test(String(id))) return { ok: false, error: 'bad' };
  const key = newEditKey();
  try {
    const r = await dbRequest('/rest/v1/shared_lists?id=eq.' + id, {
      method: 'PATCH', body: JSON.stringify({ edit_hash: hashEditKey(key) }), prefer: 'return=representation',
    });
    if (r.status >= 300) return { ok: false, error: 'upstream' };
    const out = JSON.parse(r.body || '[]');
    return Array.isArray(out) && out.length ? { ok: true, key } : { ok: false, error: 'missing' };
  } catch { return { ok: false, error: 'upstream' }; }
}

