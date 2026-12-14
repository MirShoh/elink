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
