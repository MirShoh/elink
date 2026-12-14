'use client';
// Post tugmalari: like, izohlar, saqlash, havolani nusxalash. Darhol o'zgaradi, server rad etsa — qaytadi.
import { useState } from 'react';
import { cmToggleLike, cmToggleSave } from '@/lib/actions/community';
import { ct } from '@/lib/community/texts';
import type { Lang } from '@/lib/i18n/core';
import ReportButton from './ReportButton';

type Props = { lang: Lang; postId: number; likes: number; comments: number; liked: boolean; saved: boolean; signedIn: boolean; loginHref: string; postHref: string; own?: boolean };

export default function PostActions(p: Props) {
  const [liked, setLiked] = useState(p.liked);
  const [likes, setLikes] = useState(p.likes);
  const [saved, setSaved] = useState(p.saved);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2200); };

  async function like() {
    if (!p.signedIn) { window.location.href = p.loginHref; return; }
    if (busy) return;
    const prev = [liked, likes] as const;
    setBusy('like'); setLiked(!liked); setLikes(likes + (liked ? -1 : 1));
    try {
      const r = await cmToggleLike(p.postId);
      if (!r.ok) { setLiked(prev[0]); setLikes(prev[1]); flash(ct(p.lang, r.error || 'eServer')); }
      else { setLiked(!!r.on); if (typeof r.count === 'number') setLikes(r.count); }
    } catch { setLiked(prev[0]); setLikes(prev[1]); flash(ct(p.lang, 'eServer')); }
    setBusy('');
  }
  async function save() {
    if (!p.signedIn) { window.location.href = p.loginHref; return; }
    if (busy) return;
    const prev = saved;
    setBusy('save'); setSaved(!saved);
    try {
      const r = await cmToggleSave(p.postId);
      if (!r.ok) { setSaved(prev); flash(ct(p.lang, r.error || 'eServer')); } else { setSaved(!!r.on); flash(ct(p.lang, r.on ? 'saved' : 'save')); }
    } catch { setSaved(prev); flash(ct(p.lang, 'eServer')); }
    setBusy('');
  }
  async function share() {
    const url = new URL(p.postHref, window.location.origin).toString();
    try { await navigator.clipboard.writeText(url); flash(ct(p.lang, 'copied')); } catch { window.prompt(ct(p.lang, 'share'), url); }
  }

  return (
    <div className="acts">
      <button type="button" className={'act' + (liked ? ' act-on act-like' : '')} onClick={like} aria-pressed={liked} aria-label={`${ct(p.lang, 'like')} (${likes})`} title={p.signedIn ? ct(p.lang, 'like') : ct(p.lang, 'signInToAct')}>
        <i className={(liked ? 'fa-solid' : 'fa-regular') + ' fa-heart'} aria-hidden="true" /><span>{likes}</span>
      </button>
      <a className="act" href={p.postHref + '#izohlar'} aria-label={`${ct(p.lang, 'commentsTitle')} (${p.comments})`}>
        <i className="fa-regular fa-comment" aria-hidden="true" /><span>{p.comments}</span>
      </a>
      <span className="acts-sp" />
      <button type="button" className={'act' + (saved ? ' act-on act-save' : '')} onClick={save} aria-pressed={saved} aria-label={saved ? ct(p.lang, 'saved') : ct(p.lang, 'save')} title={saved ? ct(p.lang, 'saved') : ct(p.lang, 'save')}>
        <i className={(saved ? 'fa-solid' : 'fa-regular') + ' fa-bookmark'} aria-hidden="true" />
      </button>
      <button type="button" className="act" onClick={share} aria-label={ct(p.lang, 'share')} title={ct(p.lang, 'share')}>
        <i className="fa-solid fa-link" aria-hidden="true" />
      </button>
      {!p.own ? <ReportButton lang={p.lang} target={{ post: p.postId }} signedIn={p.signedIn} loginHref={p.loginHref} /> : null}
      {msg ? <span className="acts-msg" role="status">{msg}</span> : null}
    </div>
  );
}
