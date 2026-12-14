'use server';
// Elink Community moderatsiyasi. Faqat role = moderator | admin. Har amal cm_moderation_log'ga yoziladi.
// Shikoyat yuborish (cmReport) — har qanday kirgan foydalanuvchi uchun.
import { currentUser, hit, type SessionUser } from '@/lib/server/auth';
import { dbGet, dbRequest } from '@/lib/server/db';
import { catalogHit } from '@/lib/server/community';
import { addSuggestedResource } from '@/lib/server/catalog-add';
import type { CmKey } from '@/lib/community/texts';

export type ModResult = { ok: boolean; error?: CmKey; note?: string };

async function mod(): Promise<SessionUser | null> {
  const me = await currentUser();
  return me && (me.role === 'moderator' || me.role === 'admin') ? me : null;
}
async function log(me: SessionUser, action: string, target_type: string, target_id: number, note = '') {
  await dbRequest('/rest/v1/cm_moderation_log', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({ moderator_id: me.id, action, target_type, target_id, note: note.slice(0, 500) }) });
}
async function patch(path: string, body: Record<string, unknown>) {
  const r = await dbRequest(path, { method: 'PATCH', prefer: 'return=representation', body: JSON.stringify(body) });
  return r.status < 300 ? (JSON.parse(r.body || '[]') as unknown[]).length : -1;
}
const okId = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
const cleanNote = (s: unknown) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 500);

type PostRow = { id: number; user_id: number; status: string; url: string; url_key: string; title: string; body: string; meta: { site_title?: string; site_desc?: string } | null };

/**
 * Post bo'yicha qaror:
 *  approve          — moderatsiyadagi post chiqadi
 *  approve_catalog  — chiqadi va resurs katalogning "Takliflar" bo'limiga qo'shiladi (tavsif + tarjima)
 *  reject           — rad etiladi (muallifga sabab bilan xabar boradi)
 *  hide / restore   — chiqqan postni yashirish / qaytarish
 */
export async function modPost(id: number, action: 'approve' | 'approve_catalog' | 'reject' | 'hide' | 'restore', noteRaw = ''): Promise<ModResult> {
  const me = await mod();
  if (!me) return { ok: false, error: 'mNoAccess' };
  if (!okId(id)) return { ok: false, error: 'mBad' };
  const rows = await dbGet<PostRow[]>(`/rest/v1/cm_posts?select=id,user_id,status,url,url_key,title,body,meta&id=eq.${id}&limit=1`);
  const p = rows && rows[0];
  if (!p) return { ok: false, error: 'mNotFound' };
  const note = cleanNote(noteRaw);
  const now = new Date().toISOString();
  let extra = '';

  if (action === 'approve' || action === 'approve_catalog') {
    if (p.status !== 'pending') return { ok: false, error: 'mState' };
    if (action === 'approve_catalog' && !(await catalogHit(p.url_key, 'uz'))) {
      const ref = await dbGet<{ name: string }[]>(`/rest/v1/cm_resource_refs?select=name&url_key=eq.${encodeURIComponent(p.url_key)}&limit=1`);
      const name = (ref && ref[0]?.name) || p.meta?.site_title || p.title;
      const r = await addSuggestedResource({ name, url: p.url, description: p.meta?.site_desc || p.body || '' });
      if (!r.ok) return { ok: false, error: 'mCatalogFail', note: 'error' in r ? r.error : '' };
      await dbRequest(`/rest/v1/cm_resource_refs?url_key=eq.${encodeURIComponent(p.url_key)}`, { method: 'PATCH', prefer: 'return=minimal', body: JSON.stringify({ in_catalog: true, category_id: 'suggested' }) });
      extra = `katalogga: ${r.name}`;
    }
    if ((await patch(`/rest/v1/cm_posts?id=eq.${id}&status=eq.pending`, { status: 'published', published_at: now, updated_at: now })) !== 1) return { ok: false, error: 'eServer' };
    await dbRequest('/rest/v1/cm_notifications', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({ user_id: p.user_id, actor_id: null, kind: 'post_published', post_id: id }) });
  } else if (action === 'reject') {
    if (p.status !== 'pending') return { ok: false, error: 'mState' };
    if ((await patch(`/rest/v1/cm_posts?id=eq.${id}&status=eq.pending`, { status: 'removed', updated_at: now, meta: { ...(p.meta || {}), reject_note: note } })) !== 1) return { ok: false, error: 'eServer' };
    await dbRequest('/rest/v1/cm_notifications', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({ user_id: p.user_id, actor_id: null, kind: 'post_rejected', post_id: id }) });
  } else if (action === 'hide') {
    if ((await patch(`/rest/v1/cm_posts?id=eq.${id}&status=eq.published`, { status: 'hidden', updated_at: now })) !== 1) return { ok: false, error: 'mState' };
  } else if (action === 'restore') {
    if ((await patch(`/rest/v1/cm_posts?id=eq.${id}&status=eq.hidden`, { status: 'published', updated_at: now })) !== 1) return { ok: false, error: 'mState' };
  } else return { ok: false, error: 'mBad' };

  await log(me, action, 'post', id, [note, extra].filter(Boolean).join(' · '));
  return { ok: true, note: extra || undefined };
}

export async function modComment(id: number, action: 'hide' | 'restore', noteRaw = ''): Promise<ModResult> {
  const me = await mod();
  if (!me) return { ok: false, error: 'mNoAccess' };
  if (!okId(id)) return { ok: false, error: 'mBad' };
  const [from, to] = action === 'hide' ? ['published', 'hidden'] : ['hidden', 'published'];
  if ((await patch(`/rest/v1/cm_comments?id=eq.${id}&status=eq.${from}`, { status: to, updated_at: new Date().toISOString() })) !== 1) return { ok: false, error: 'mState' };
  await log(me, action, 'comment', id, cleanNote(noteRaw));
  return { ok: true };
}

/** Ban: kira olmaydi (sessiyalari o'chadi), profili yopiladi. Moderator faqat oddiy foydalanuvchini ban qila oladi. */
export async function modUser(id: number, action: 'ban' | 'unban', noteRaw = ''): Promise<ModResult> {
  const me = await mod();
  if (!me) return { ok: false, error: 'mNoAccess' };
  if (!okId(id) || id === me.id) return { ok: false, error: 'mBad' };
  const u = await dbGet<{ id: number; role: string; status: string }[]>(`/rest/v1/cm_users?select=id,role,status&id=eq.${id}&limit=1`);
  const t = u && u[0];
  if (!t) return { ok: false, error: 'mNotFound' };
  if (t.role !== 'user' && me.role !== 'admin') return { ok: false, error: 'mCannotBan' };
  if (t.role === 'admin') return { ok: false, error: 'mCannotBan' };
  const to = action === 'ban' ? 'banned' : 'active';
  if ((await patch(`/rest/v1/cm_users?id=eq.${id}`, { status: to, updated_at: new Date().toISOString() })) !== 1) return { ok: false, error: 'eServer' };
  if (action === 'ban') await dbRequest(`/rest/v1/cm_sessions?user_id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
  await log(me, action, 'user', id, cleanNote(noteRaw));
  return { ok: true };
}

/** Shikoyatni yopish: resolve = chora ko'rildi (nishonni yashirish alohida tugma), dismiss = asossiz */
export async function modReport(id: number, action: 'resolve' | 'dismiss', noteRaw = ''): Promise<ModResult> {
  const me = await mod();
  if (!me) return { ok: false, error: 'mNoAccess' };
  if (!okId(id)) return { ok: false, error: 'mBad' };
  const n = await patch(`/rest/v1/cm_reports?id=eq.${id}&status=eq.open`, { status: action === 'resolve' ? 'resolved' : 'dismissed', resolved_by: me.id, resolved_at: new Date().toISOString() });
  if (n !== 1) return { ok: false, error: 'mState' };
  await log(me, action, 'report', id, cleanNote(noteRaw));
  return { ok: true };
}

// ── Shikoyat yuborish (har kim) ──

export async function cmReport(target: { post?: number; comment?: number; user?: number }, reasonRaw: string): Promise<{ ok: boolean; error?: CmKey }> {
  const me = await currentUser();
  if (!me) return { ok: false, error: 'eAuth' };
  const reason = cleanNote(reasonRaw);
  if (reason.length < 3) return { ok: false, error: 'eReason' };
  const keys = (['post', 'comment', 'user'] as const).filter(k => okId(target[k]));
  if (keys.length !== 1) return { ok: false, error: 'eServer' };
  const k = keys[0]; const tid = target[k] as number;
  if (k === 'user' && tid === me.id) return { ok: false, error: 'eServer' };
  if (!(await hit(`cm_report:${me.id}`, 3600, 10))) return { ok: false, error: 'eLimit' };
  const col = k === 'user' ? 'target_user_id' : `${k}_id`;
  const dup = await dbGet<unknown[]>(`/rest/v1/cm_reports?select=id&reporter_id=eq.${me.id}&${col}=eq.${tid}&status=eq.open&limit=1`);
  if (dup && dup.length) return { ok: true };            // bir xil shikoyat ikki marta yozilmaydi
  const r = await dbRequest('/rest/v1/cm_reports', { method: 'POST', prefer: 'return=minimal', body: JSON.stringify({ reporter_id: me.id, [col]: tid, reason }) });
  if (r.status >= 300) { console.warn('[cm] report', r.status, r.body.slice(0, 200)); return { ok: false, error: 'eServer' }; }
  return { ok: true };
}
