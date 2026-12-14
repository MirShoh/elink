'use server';
// Elink Community: post ulashish. Next Server Actions Origin'ni o'zi tekshiradi (CSRF), sessiya — httpOnly cookie.
// Katalogda bor resurs → post darhol chiqadi; yo'q bo'lsa → moderatsiyaga (pending), katalogga hech narsa yozilmaydi.
import { currentUser, hit } from '@/lib/server/auth';
import { dbGet, dbRequest } from '@/lib/server/db';
import { catalogCategories, catalogHit, type CatalogHit } from '@/lib/server/community';
import { checkOne } from '@/lib/server/site-check';
import { cleanUrl, resourceKey } from '@/lib/community/url';
import { isLang, norm, type Lang } from '@/lib/i18n/core';
import type { CmKey } from '@/lib/community/texts';

export type UrlCheck = {
  ok: boolean; error?: CmKey;
  url?: string; key?: string; catalog?: CatalogHit | null;
  posts?: number; mine?: boolean; siteTitle?: string; siteDesc?: string;
};

const L = (l: unknown): Lang => (isLang(l) ? l : 'uz');
const enc = encodeURIComponent;

async function existing(key: string, userId: number) {
  const rows = await dbGet<{ user_id: number; status: string }[]>(`/rest/v1/cm_posts?select=user_id,status&url_key=eq.${enc(key)}&status=in.(published,pending)&limit=500`);
  const r = rows || [];
  return { posts: r.filter(x => x.status === 'published').length, mine: r.some(x => x.user_id === userId) };
}

/** 1-qadam: havolani tekshirish — katalogda bormi, avval yozilganmi, sayt ochiladimi */
export async function cmCheckUrl(raw: string, lang: string): Promise<UrlCheck> {
  const me = await currentUser();
  if (!me) return { ok: false, error: 'eAuth' };
  if (!(await hit(`cm_check:${me.id}`, 600, 40))) return { ok: false, error: 'eLimit' };
  const url = cleanUrl(raw);
  const key = resourceKey(url);
  if (!url || !key) return { ok: false, error: 'eBadUrl' };
  const [cat, ex] = await Promise.all([catalogHit(key, L(lang)), existing(key, me.id)]);
  if (cat) return { ok: true, url, key, catalog: cat, ...ex };
  const site = await checkOne(url);
  if (!site.ok) return { ok: false, error: 'eBadUrl' };
  return { ok: true, url, key, catalog: null, ...ex, siteTitle: site.title.slice(0, 140), siteDesc: site.desc.slice(0, 300) };
}

export type NewPost = { url: string; title: string; body?: string; category?: string; tags?: string; lang?: string };
export type PostResult = { ok: boolean; error?: CmKey; id?: number; status?: string; key?: string };

function parseTags(s: unknown): string[] {
  const out: string[] = [];
  for (const t of String(s || '').split(/[,\n]/)) {
    const x = t.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-').slice(0, 24);
    if (x && /^[\p{L}\p{N}_-]+$/u.test(x) && !out.includes(x)) out.push(x);
    if (out.length >= 8) break;
  }
  return out;
}

/** 2-qadam: postni saqlash */
export async function cmCreatePost(input: NewPost): Promise<PostResult> {
  const me = await currentUser();
  if (!me) return { ok: false, error: 'eAuth' };
  const lang = L(input.lang);
  const url = cleanUrl(input.url);
  const key = resourceKey(url);
  if (!url || !key) return { ok: false, error: 'eBadUrl' };
  const title = norm(input.title);
  const body = String(input.body || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (title.length < 2 || title.length > 140) return { ok: false, error: 'eTitle' };
  if (body.length > 2000) return { ok: false, error: 'eBody' };
  if (!(await hit(`cm_post:${me.id}`, 3600, 10))) return { ok: false, error: 'eLimit' };

  const cat = await catalogHit(key, lang);
  let category = cat ? cat.catId : String(input.category || '');
  const meta: Record<string, string> = {};
  if (!cat) {
    const cats = await catalogCategories(lang);
    if (!cats.some(c => c.id === category)) return { ok: false, error: 'eCat' };
    const site = await checkOne(url);
    if (!site.ok) return { ok: false, error: 'eBadUrl' };
    if (site.title) meta.site_title = site.title.slice(0, 140);
    if (site.desc) meta.site_desc = site.desc.slice(0, 300);
  }
  if ((await existing(key, me.id)).mine) return { ok: false, error: 'eDup' };

  // Resurs yozuvi (katalog nusxasi emas — faqat barqaror kalit): bor bo'lsa tegilmaydi
  const ref = await dbRequest('/rest/v1/cm_resource_refs?on_conflict=url_key', {
    method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal',
    body: JSON.stringify({ url_key: key, name: (cat ? cat.name : meta.site_title || key).slice(0, 200), category_id: category || null, in_catalog: !!cat }),
  });
  if (ref.status >= 300) { console.warn('[cm] resource_refs', ref.status, ref.body.slice(0, 200)); return { ok: false, error: 'eServer' }; }

  const status = cat ? 'published' : 'pending';
  const r = await dbRequest('/rest/v1/cm_posts?select=id', {
    method: 'POST', prefer: 'return=representation',
    body: JSON.stringify({
      user_id: me.id, url_key: key, url, title, body, category_id: category || null, tags: parseTags(input.tags), meta,
      status, published_at: status === 'published' ? new Date().toISOString() : null,
    }),
  });
  if (r.status >= 300) { console.warn('[cm] post', r.status, r.body.slice(0, 200)); return { ok: false, error: 'eServer' }; }
  const id = (JSON.parse(r.body) as { id: number }[])[0]?.id;
  return { ok: true, id, status, key };
}

// ── 4-bosqich: like, saqlash, obuna, izoh, bildirishnomalar ──

type Toggle = { ok: boolean; error?: CmKey; on?: boolean; count?: number };

async function publishedPost(id: number) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const r = await dbGet<{ id: number; user_id: number; like_count: number; bookmark_count: number }[]>(`/rest/v1/cm_posts?select=id,user_id,like_count,bookmark_count&id=eq.${id}&status=eq.published&limit=1`);
  return r && r[0] ? r[0] : null;
}

/** Bildirishnoma (o'ziga yuborilmaydi; like/obuna takrorlansa eskisi almashtiriladi) */
async function notify(n: { user_id: number; actor_id: number; kind: string; post_id?: number | null; comment_id?: number | null }) {
  if (n.user_id === n.actor_id) return;
  if (n.kind === 'like' || n.kind === 'follow') {
    const f = `user_id=eq.${n.user_id}&actor_id=eq.${n.actor_id}&kind=eq.${n.kind}` + (n.post_id ? `&post_id=eq.${n.post_id}` : '');
    await dbRequest('/rest/v1/cm_notifications?' + f, { method: 'DELETE', prefer: 'return=minimal' });
  }
  await dbRequest('/rest/v1/cm_notifications', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({ ...n, post_id: n.post_id || null, comment_id: n.comment_id || null }) });
}
async function unnotify(user_id: number, actor_id: number, kind: string, post_id?: number) {
  await dbRequest(`/rest/v1/cm_notifications?user_id=eq.${user_id}&actor_id=eq.${actor_id}&kind=eq.${kind}` + (post_id ? `&post_id=eq.${post_id}` : '') + '&read_at=is.null', { method: 'DELETE', prefer: 'return=minimal' });
}

/** Bor bo'lsa o'chiradi, yo'q bo'lsa qo'shadi. true = endi bor */
async function toggleRow(table: string, row: Record<string, number>): Promise<boolean | null> {
  const f = Object.entries(row).map(([k, v]) => `${k}=eq.${v}`).join('&');
  const del = await dbRequest(`/rest/v1/${table}?${f}`, { method: 'DELETE', prefer: 'return=representation' });
  if (del.status >= 300) return null;
  if (JSON.parse(del.body || '[]').length) return false;
  const ins = await dbRequest(`/rest/v1/${table}?on_conflict=${Object.keys(row).join(',')}`, { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', body: JSON.stringify(row) });
  return ins.status < 300 ? true : null;
}

async function actor(kind: string) {
  const me = await currentUser();
  if (!me) return { me: null, error: 'eAuth' as CmKey };
  if (!(await hit(`cm_${kind}:${me.id}`, 600, 150))) return { me: null, error: 'eLimit' as CmKey };
  return { me, error: undefined };
}

export async function cmToggleLike(postId: number): Promise<Toggle> {
  const { me, error } = await actor('act');
  if (!me) return { ok: false, error };
  const p = await publishedPost(postId);
  if (!p) return { ok: false, error: 'eServer' };
  const on = await toggleRow('cm_likes', { user_id: me.id, post_id: p.id });
  if (on === null) return { ok: false, error: 'eServer' };
  if (on) await notify({ user_id: p.user_id, actor_id: me.id, kind: 'like', post_id: p.id });
  else await unnotify(p.user_id, me.id, 'like', p.id);
  const after = await publishedPost(p.id);
  return { ok: true, on, count: after ? after.like_count : undefined };
}

export async function cmToggleSave(postId: number): Promise<Toggle> {
  const { me, error } = await actor('act');
  if (!me) return { ok: false, error };
  const p = await publishedPost(postId);
  if (!p) return { ok: false, error: 'eServer' };
  const on = await toggleRow('cm_bookmarks', { user_id: me.id, post_id: p.id });
  if (on === null) return { ok: false, error: 'eServer' };
  return { ok: true, on };
}

export async function cmToggleFollow(userId: number): Promise<Toggle> {
  const { me, error } = await actor('act');
  if (!me) return { ok: false, error };
  if (!Number.isInteger(userId) || userId === me.id) return { ok: false, error: 'eServer' };
  const u = await dbGet<{ id: number }[]>(`/rest/v1/cm_users?select=id&id=eq.${userId}&status=eq.active&limit=1`);
  if (!u || !u.length) return { ok: false, error: 'eServer' };
  const on = await toggleRow('cm_follows', { follower_id: me.id, followee_id: userId });
  if (on === null) return { ok: false, error: 'eServer' };
  if (on) await notify({ user_id: userId, actor_id: me.id, kind: 'follow' });
  else await unnotify(userId, me.id, 'follow');
  const f = await dbGet<unknown[]>(`/rest/v1/cm_follows?select=follower_id&followee_id=eq.${userId}&limit=10000`);
  return { ok: true, on, count: (f || []).length };
}

export type CommentResult = { ok: boolean; error?: CmKey; id?: number };

export async function cmAddComment(postId: number, bodyRaw: string, parentId?: number | null): Promise<CommentResult> {
  const me = await currentUser();
  if (!me) return { ok: false, error: 'eAuth' };
  const body = String(bodyRaw || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (body.length < 1 || body.length > 1000) return { ok: false, error: 'eComment' };
  if (!(await hit(`cm_comment:${me.id}`, 600, 20))) return { ok: false, error: 'eLimit' };
  const p = await publishedPost(postId);
  if (!p) return { ok: false, error: 'eServer' };
  let parent: { id: number; user_id: number } | null = null;
  if (parentId) {
    const r = await dbGet<{ id: number; user_id: number; parent_id: number | null }[]>(`/rest/v1/cm_comments?select=id,user_id,parent_id&id=eq.${Number(parentId)}&post_id=eq.${p.id}&status=eq.published&limit=1`);
    const c = r && r[0];
    if (!c) return { ok: false, error: 'eServer' };
    parent = c.parent_id ? { id: c.parent_id, user_id: c.user_id } : { id: c.id, user_id: c.user_id };   // bir daraja: javobga javob ham ota-izohga
  }
  const r = await dbRequest('/rest/v1/cm_comments?select=id', { method: 'POST', prefer: 'return=representation', body: JSON.stringify({ post_id: p.id, user_id: me.id, parent_id: parent ? parent.id : null, body }) });
  if (r.status >= 300) { console.warn('[cm] comment', r.status, r.body.slice(0, 200)); return { ok: false, error: 'eServer' }; }
  const id = (JSON.parse(r.body) as { id: number }[])[0]?.id;
  await notify({ user_id: p.user_id, actor_id: me.id, kind: 'comment', post_id: p.id, comment_id: id });
  if (parent && parent.user_id !== p.user_id) await notify({ user_id: parent.user_id, actor_id: me.id, kind: 'reply', post_id: p.id, comment_id: id });
  return { ok: true, id };
}

/** O'z izohini o'chirish (yashiriladi, hisoblagich kamayadi) */
export async function cmDeleteComment(id: number): Promise<{ ok: boolean; error?: CmKey }> {
  const me = await currentUser();
  if (!me) return { ok: false, error: 'eAuth' };
  if (!Number.isInteger(id)) return { ok: false, error: 'eServer' };
  const r = await dbRequest(`/rest/v1/cm_comments?id=eq.${id}&user_id=eq.${me.id}&status=eq.published`, { method: 'PATCH', prefer: 'return=representation', body: JSON.stringify({ status: 'removed', updated_at: new Date().toISOString() }) });
  return { ok: r.status < 300 && JSON.parse(r.body || '[]').length > 0 };
}

export async function cmMarkRead(): Promise<{ ok: boolean }> {
  const me = await currentUser();
  if (!me) return { ok: false };
  const r = await dbRequest(`/rest/v1/cm_notifications?user_id=eq.${me.id}&read_at=is.null`, { method: 'PATCH', prefer: 'return=minimal', body: JSON.stringify({ read_at: new Date().toISOString() }) });
  return { ok: r.status < 300 };
}
