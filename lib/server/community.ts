// Elink Community: bazadan o'qish (PostgREST, service_role) + katalog bilan bog'lash.
// Katalog (data.js + site_resources) yagona manba: resurs kaliti (lib/community/url.ts) bo'yicha topiladi, nusxalanmaydi.
import 'server-only';
import { headers } from 'next/headers';
import { dbGet, dbRequest } from './db';
import { getCatalog, descFor } from './catalog';
import { catName, type Lang } from '@/lib/i18n/core';
import { resourceKey } from '@/lib/community/url';
import type { SessionUser } from './auth';

export type Author = { id: number; username: string; display_name: string; avatar_url: string | null };
export type Post = {
  id: number; user_id: number; url_key: string; url: string; title: string; body: string;
  category_id: string | null; tags: string[]; status: 'pending' | 'published' | 'hidden' | 'removed';
  like_count: number; comment_count: number; created_at: string; published_at: string | null;
  meta: { site_title?: string; site_desc?: string };
  user: Author;
};
export type CatalogHit = { key: string; name: string; url: string; desc: string; catId: string; catName: string; logo: string };
export type Profile = Author & { bio: string; role: string; created_at: string; status: string };

const POST_SEL = 'id,user_id,url_key,url,title,body,category_id,tags,status,like_count,comment_count,created_at,published_at,meta,user:cm_users!cm_posts_user_id_fkey(id,username,display_name,avatar_url)';
const enc = encodeURIComponent;
export const PAGE = 20;

// ── Katalog indeksi: resurs kaliti → resurs (katalog versiyasi o'zgarsa qayta quriladi) ──
type Idx = { version: string; map: Map<string, { n: string; u: string; d?: string; cat: string; catTitle: string; logo: string; v: boolean }>; cats: { id: string; title: string; icon: string; count: number }[] };
let IDX: Idx | null = null;
async function catalogIndex(): Promise<Idx> {
  const st = await getCatalog();
  if (IDX && IDX.version === st.version) return IDX;
  const map: Idx['map'] = new Map();
  const cats: Idx['cats'] = [];
  for (const c of st.data) {
    if (!c || !Array.isArray(c.items)) continue;
    if (!['suggested', 'my_apps', 'favorites'].includes(c.id) && c.items.length) cats.push({ id: c.id, title: c.title, icon: c.icon, count: c.items.length });
    for (const i of c.items) {
      const k = resourceKey(i.u);
      if (!k || map.has(k)) continue;
      map.set(k, { n: String(i.n || ''), u: String(i.u), d: i.d, cat: c.id, catTitle: c.title, logo: String(i.logoUrl || i.logo_url || ''), v: !!i.v });
    }
  }
  IDX = { version: st.version, map, cats };
  return IDX;
}

/** Katalogdagi resurs (kalit bo'yicha), shu tildagi nomi va tavsifi bilan */
export async function catalogHit(key: string, lang: Lang): Promise<CatalogHit | null> {
  const idx = await catalogIndex();
  const r = idx.map.get(key);
  if (!r) return null;
  const st = await getCatalog();
  return { key, name: r.n, url: r.u, desc: descFor(st, r.d, lang) || '', catId: r.cat, catName: catName(r.cat, r.catTitle, lang), logo: /^(https?:\/\/|\/)/.test(r.logo) ? r.logo : '' };
}

export async function catalogCategories(lang: Lang) {
  const idx = await catalogIndex();
  return idx.cats.map(c => ({ ...c, title: catName(c.id, c.title, lang) }));
}

// ── Postlar ──
async function list(q: string): Promise<Post[]> {
  try {
    const r = await dbRequest('/rest/v1/cm_posts?select=' + POST_SEL + '&' + q);
    if (r.status >= 300) { console.warn('[cm] posts', r.status, r.body.slice(0, 200)); return []; }
    return JSON.parse(r.body) as Post[];
  } catch (e) { console.warn('[cm] posts:', (e as Error).message); return []; }
}

/** Eng yangi (ixtiyoriy: bo'lim, kursor = oldingi sahifaning oxirgi published_at) */
export function latestPosts(opts: { before?: string; category?: string; limit?: number } = {}) {
  let q = 'status=eq.published&order=published_at.desc,id.desc&limit=' + (opts.limit || PAGE + 1);
  if (opts.before) q += '&published_at=lt.' + enc(opts.before);
  if (opts.category) q += '&category_id=eq.' + enc(opts.category);
  return list(q);
}

export async function followingIds(userId: number): Promise<number[]> {
  const r = await dbGet<{ followee_id: number }[]>(`/rest/v1/cm_follows?select=followee_id&follower_id=eq.${userId}&limit=1000`);
  return (r || []).map(x => x.followee_id);
}

export async function followingPosts(userId: number, before?: string) {
  const ids = await followingIds(userId);
  if (!ids.length) return [];
  let q = `status=eq.published&user_id=in.(${ids.join(',')})&order=published_at.desc,id.desc&limit=${PAGE + 1}`;
  if (before) q += '&published_at=lt.' + enc(before);
  return list(q);
}

/**
 * "Siz uchun": oddiy, tushunarli formula (ML yo'q). Oxirgi 30 kundagi postlar baholanadi:
 *   (1 + 2·like + 3·izoh) / (soat + 2)^1.3  × 1.6 obuna bo'lgan muallif  × 1.3 o'zingiz qiziqqan bo'lim.
 */
export async function forYouPosts(me: SessionUser | null) {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [posts, follow, mine] = await Promise.all([
    list(`status=eq.published&published_at=gte.${enc(since)}&order=published_at.desc&limit=200`),
    me ? followingIds(me.id) : Promise.resolve([] as number[]),
    me ? dbGet<{ category_id: string | null }[]>(`/rest/v1/cm_posts?select=category_id&user_id=eq.${me.id}&limit=100`) : Promise.resolve(null),
  ]);
  const fset = new Set(follow);
  const cset = new Set((mine || []).map(x => x.category_id).filter(Boolean));
  const now = Date.now();
  const score = (p: Post) => {
    const h = Math.max(0, (now - Date.parse(p.published_at || p.created_at)) / 3600_000);
    let s = (1 + 2 * p.like_count + 3 * p.comment_count) / Math.pow(h + 2, 1.3);
    if (fset.has(p.user_id)) s *= 1.6;
    if (p.category_id && cset.has(p.category_id)) s *= 1.3;
    return s;
  };
  const out = posts.filter(p => !me || p.user_id !== me.id || posts.length < 10);
  return out.map(p => [score(p), p] as const).sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1]);
}

export function resourcePosts(key: string) {
  return list(`status=eq.published&url_key=eq.${enc(key)}&order=published_at.desc&limit=50`);
}

/** Profil postlari; o'z profilida moderatsiyadagilari ham ko'rinadi */
export function userPosts(userId: number, own: boolean) {
  const st = own ? 'status=in.(published,pending)' : 'status=eq.published';
  return list(`${st}&user_id=eq.${userId}&order=created_at.desc&limit=50`);
}

export async function userByName(username: string): Promise<Profile | null> {
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return null;
  const r = await dbGet<Profile[]>(`/rest/v1/cm_users?select=id,username,display_name,avatar_url,bio,role,created_at,status&username=eq.${username}&limit=1`);
  return r && r[0] ? r[0] : null;
}

export async function followCounts(userId: number) {
  const [a, b] = await Promise.all([
    dbGet<{ follower_id: number }[]>(`/rest/v1/cm_follows?select=follower_id&followee_id=eq.${userId}&limit=10000`),
    dbGet<{ followee_id: number }[]>(`/rest/v1/cm_follows?select=followee_id&follower_id=eq.${userId}&limit=10000`),
  ]);
  return { followers: (a || []).length, following: (b || []).length };
}

export async function newMembers(limit = 8) {
  return (await dbGet<Author[]>(`/rest/v1/cm_users?select=id,username,display_name,avatar_url&status=eq.active&order=created_at.desc&limit=${limit}`)) || [];
}

/** Ko'p muhokama qilinayotgan resurslar: oxirgi 30 kundagi postlar soni + like/izoh bo'yicha */
export async function hotResources(lang: Lang, limit = 8) {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const rows = await dbGet<{ url_key: string; like_count: number; comment_count: number }[]>(
    `/rest/v1/cm_posts?select=url_key,like_count,comment_count&status=eq.published&published_at=gte.${enc(since)}&limit=1000`);
  const agg = new Map<string, { posts: number; score: number }>();
  for (const r of rows || []) {
    const a = agg.get(r.url_key) || { posts: 0, score: 0 };
    a.posts++; a.score += 3 + r.like_count + 2 * r.comment_count;
    agg.set(r.url_key, a);
  }
  const top = [...agg.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, limit);
  const out: (CatalogHit & { posts: number })[] = [];
  for (const [key, a] of top) {
    const hit = await catalogHit(key, lang);
    if (hit) out.push({ ...hit, posts: a.posts });
  }
  return out;
}

/** Bo'limlar bo'yicha post sonlari (Kashf qilish sahifasi) */
export async function postsPerCategory(): Promise<Record<string, number>> {
  const rows = await dbGet<{ category_id: string | null }[]>('/rest/v1/cm_posts?select=category_id&status=eq.published&limit=5000');
  const out: Record<string, number> = {};
  for (const r of rows || []) if (r.category_id) out[r.category_id] = (out[r.category_id] || 0) + 1;
  return out;
}

/** Katalogda yo'q, lekin community'da bor resurs (moderatsiyadan o'tgan post orqali) */
export async function refOf(key: string) {
  const r = await dbGet<{ url_key: string; name: string; category_id: string | null; in_catalog: boolean }[]>(`/rest/v1/cm_resource_refs?select=url_key,name,category_id,in_catalog&url_key=eq.${enc(key)}&limit=1`);
  return r && r[0] ? r[0] : null;
}

/** Joriy community sayti: test (test-community.elink.uz) yoki asosiy; mos katalog manzili */
export async function siteInfo() {
  const h = await headers();
  const host = String(h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim().split(':')[0].toLowerCase();
  const test = !host.startsWith('community.');
  return { host, test, catalog: test ? 'https://test.elink.uz' : 'https://elink.uz' };
}

/** Postlar ro'yxati uchun katalog ma'lumotlari (kalit → resurs) */
export async function hitsFor(posts: Post[], lang: Lang): Promise<Record<string, CatalogHit | null>> {
  const out: Record<string, CatalogHit | null> = {};
  for (const p of posts) if (!(p.url_key in out)) out[p.url_key] = await catalogHit(p.url_key, lang);
  return out;
}

/** Bo'sh lenta uchun g'oyalar: katalogdagi tekshirilgan resurslardan har kuni boshqacha, har bo'limdan bittadan */
export async function shareIdeas(lang: Lang, n = 6): Promise<CatalogHit[]> {
  const idx = await catalogIndex();
  const day = Math.floor(Date.now() / 86400_000);
  const byCat = new Map<string, string[]>();
  for (const [k, r] of idx.map) if (r.v && r.cat !== 'suggested' && r.cat !== 'my_apps') (byCat.get(r.cat) || byCat.set(r.cat, []).get(r.cat)!).push(k);
  const cats = [...byCat.keys()].sort();
  const out: CatalogHit[] = [];
  for (let i = 0; i < cats.length && out.length < n; i++) {
    const c = cats[(day * 7 + i * 5) % cats.length];
    const keys = byCat.get(c)!;
    const hit = await catalogHit(keys[(day * 13 + i) % keys.length], lang);
    if (hit && !out.some(o => o.catId === hit.catId)) out.push(hit);
  }
  return out;
}

/** Umumiy sonlar: a'zolar, chiqqan postlar, katalog resurslari */
export async function communityStats() {
  const [u, p, idx] = await Promise.all([
    dbGet<{ id: number }[]>('/rest/v1/cm_users?select=id&status=eq.active&limit=100000'),
    dbGet<{ id: number }[]>('/rest/v1/cm_posts?select=id&status=eq.published&limit=100000'),
    catalogIndex(),
  ]);
  return { members: (u || []).length, posts: (p || []).length, resources: idx.map.size };
}

/** Katalogdagi resurslar soni (takrorlanmas manzillar) */
export async function catalogSize() { return (await catalogIndex()).map.size; }

/** Bo'limdagi resurslar (katalog tartibida, tekshirilganlari oldin) */
export async function categoryResources(catId: string, lang: Lang, n = 8): Promise<CatalogHit[]> {
  const idx = await catalogIndex();
  const keys: string[] = [];
  for (const [k, r] of idx.map) if (r.cat === catId) keys.push(k);
  keys.sort((a, b) => Number(idx.map.get(b)!.v) - Number(idx.map.get(a)!.v));
  const out: CatalogHit[] = [];
  for (const k of keys.slice(0, n)) { const h = await catalogHit(k, lang); if (h) out.push(h); }
  return out;
}
