'use client';
// Moderator tugmalari (navbat, shikoyatlar, yashirilganlar, post/profil sahifalari).
// Bajarilgach sahifa serverdan qayta olinadi — ro'yxat bazadagi holatni ko'rsatadi.
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { modComment, modPost, modReport, modUser, type ModResult } from '@/lib/actions/moderation';
import { ct, type CmKey } from '@/lib/community/texts';
import type { Lang } from '@/lib/i18n/core';

type Kind = 'post' | 'comment' | 'user' | 'report';
type Act = 'approve' | 'approve_catalog' | 'reject' | 'hide' | 'restore' | 'ban' | 'unban' | 'resolve' | 'dismiss';

const LOOK: Record<Act, { k: CmKey; icon: string; cls: string }> = {
  approve: { k: 'approve', icon: 'fa-check', cls: 'btn-lime' },
  approve_catalog: { k: 'approveCat', icon: 'fa-folder-plus', cls: 'btn-acc' },
  reject: { k: 'reject', icon: 'fa-xmark', cls: 'btn-danger' },
  hide: { k: 'hide', icon: 'fa-eye-slash', cls: 'btn-danger' },
  restore: { k: 'restore', icon: 'fa-rotate-left', cls: '' },
  ban: { k: 'ban', icon: 'fa-ban', cls: 'btn-danger' },
  unban: { k: 'unban', icon: 'fa-unlock', cls: '' },
  resolve: { k: 'resolve', icon: 'fa-check-double', cls: 'btn-lime' },
  dismiss: { k: 'dismiss', icon: 'fa-circle-minus', cls: '' },
};

export default function ModButtons({ lang, kind, id, acts }: { lang: Lang; kind: Kind; id: number; acts: Act[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [busy, setBusy] = useState<Act | ''>('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');

  async function run(a: Act) {
    if (busy) return;
    if (a === 'reject' && !rejecting) { setRejecting(true); return; }
    if (a === 'ban' && !confirm(ct(lang, 'banConfirm'))) return;
    setBusy(a); setMsg(null);
    let r: ModResult;
    try {
      if (kind === 'post') r = await modPost(id, a as 'approve', note);
      else if (kind === 'comment') r = await modComment(id, a as 'hide', note);
      else if (kind === 'user') r = await modUser(id, a as 'ban', note);
      else r = await modReport(id, a as 'resolve', note);
    } catch { r = { ok: false, error: 'eServer' }; }
    setBusy('');
    if (r.ok) { setMsg({ ok: true, t: ct(lang, 'done') + (r.note ? ` · ${r.note}` : '') }); setRejecting(false); start(() => router.refresh()); }
    else setMsg({ ok: false, t: ct(lang, r.error || 'eServer') + (r.note ? ' ' + r.note : '') });
  }

  return (
    <div className="mod-acts">
      {rejecting ? (
        <input className="inp" style={{ height: 36, flex: '1 1 220px' }} maxLength={500} value={note} onChange={e => setNote(e.target.value)}
          placeholder={ct(lang, 'rejectPh')} aria-label={ct(lang, 'rejectPh')} autoFocus />
      ) : null}
      {acts.map(a => (
        <button key={a} type="button" className={'btn btn-sm ' + LOOK[a].cls} onClick={() => run(a)} disabled={!!busy}>
          <i className={'fa-solid ' + (busy === a ? 'fa-spinner fa-spin' : LOOK[a].icon)} aria-hidden="true" />{ct(lang, LOOK[a].k)}
        </button>
      ))}
      {rejecting ? <button type="button" className="btn btn-sm" onClick={() => setRejecting(false)}>{ct(lang, 'cancel')}</button> : null}
      {msg ? <span className={'msg ' + (msg.ok ? 'msg-ok' : 'msg-err')} role="status" style={{ padding: '6px 10px', margin: 0 }}>{msg.t}</span> : null}
    </div>
  );
}
