'use client';
// Izohlar: ro'yxat (bir daraja javoblar bilan), yozish, javob berish, o'z izohini o'chirish.
// Yangi izoh saqlangach sahifa serverdan qayta olinadi (router.refresh) — sonlar va tartib bazadagidek bo'ladi.
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { cmAddComment, cmDeleteComment } from '@/lib/actions/community';
import { ago, ct } from '@/lib/community/texts';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import type { Comment } from '@/lib/server/community';
import Avatar from './Avatar';
import ReportButton from './ReportButton';
import ModButtons from './ModButtons';

type Me = { id: number; name: string; avatar: string | null; mod?: boolean } | null;

function Form({ lang, postId, parentId, me, onDone, autoFocus }: { lang: Lang; postId: number; parentId?: number; me: NonNullable<Me>; onDone?: () => void; autoFocus?: boolean }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const [, start] = useTransition();
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true); setErr('');
    try {
      const r = await cmAddComment(postId, body, parentId || null);
      if (!r.ok) setErr(ct(lang, r.error || 'eServer'));
      else { setBody(''); onDone?.(); start(() => router.refresh()); }
    } catch { setErr(ct(lang, 'eServer')); }
    setBusy(false);
  }
  return (
    <form className="cm-form" onSubmit={send}>
      <Avatar name={me.name} src={me.avatar} size={36} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <label className="sr" htmlFor={`cmf-${parentId || 0}`}>{parentId ? ct(lang, 'replyPh') : ct(lang, 'commentPh')}</label>
        <textarea id={`cmf-${parentId || 0}`} className="inp" maxLength={1000} placeholder={parentId ? ct(lang, 'replyPh') : ct(lang, 'commentPh')}
          value={body} onChange={e => setBody(e.target.value)} autoFocus={autoFocus}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e); }} />
        {err ? <div className="msg msg-err" role="alert" style={{ marginTop: 8 }}>{err}</div> : null}
      </div>
      <button className="btn btn-acc btn-sm" disabled={busy || !body.trim()}><i className="fa-solid fa-paper-plane" aria-hidden="true" /><span className="sr">{ct(lang, 'send')}</span></button>
      {onDone ? <button type="button" className="btn btn-sm" onClick={onDone}>{ct(lang, 'cancel')}</button> : null}
    </form>
  );
}

function Item({ c, lang, me, postId, replies, onReply, replyTo }: { c: Comment; lang: Lang; me: Me; postId: number; replies?: Comment[]; onReply: (id: number | null) => void; replyTo: number | null }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [gone, setGone] = useState(false);
  async function del() {
    if (!confirm(ct(lang, 'delConfirm'))) return;
    const r = await cmDeleteComment(c.id).catch(() => ({ ok: false }));
    if (r.ok) { setGone(true); start(() => router.refresh()); }
  }
  if (gone) return null;
  const P = PREFIX[lang];
  return (
    <div className="cm" id={`c${c.id}`}>
      <a href={`${P}/u/${c.user.username}/`} aria-label={c.user.display_name}><Avatar name={c.user.display_name} src={c.user.avatar_url} size={36} /></a>
      <div className="cm-b">
        <div className="cm-top"><a href={`${P}/u/${c.user.username}/`}><b>{c.user.display_name}</b></a><span>@{c.user.username}</span><span>·</span><time dateTime={c.created_at}>{ago(lang, c.created_at)}</time></div>
        <p className="cm-t">{c.body}</p>
        <div className="cm-acts">
          {me && !c.parent_id ? <button type="button" onClick={() => onReply(replyTo === c.id ? null : c.id)}>{ct(lang, 'reply')}</button> : null}
          {me && me.id === c.user.id ? <button type="button" onClick={del}>{ct(lang, 'del')}</button> : null}
          {me && me.id !== c.user.id ? <ReportButton lang={lang} target={{ comment: c.id }} signedIn loginHref="" variant="text" /> : null}
        </div>
        {me?.mod && me.id !== c.user.id ? <div style={{ marginTop: 6 }}><ModButtons lang={lang} kind="comment" id={c.id} acts={['hide']} /></div> : null}
        {replies?.length || replyTo === c.id ? (
          <div className="cm-replies">
            {replies?.map(r => <Item key={r.id} c={r} lang={lang} me={me} postId={postId} onReply={onReply} replyTo={replyTo} />)}
            {me && replyTo === c.id ? <Form lang={lang} postId={postId} parentId={c.id} me={me} onDone={() => onReply(null)} autoFocus /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function Comments({ lang, postId, comments, me, loginHref }: { lang: Lang; postId: number; comments: Comment[]; me: Me; loginHref: string }) {
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const top = comments.filter(c => !c.parent_id);
  const kids = (id: number) => comments.filter(c => c.parent_id === id);
  return (
    <section className="card cms" id="izohlar" aria-labelledby="cms-t">
      <h2 id="cms-t">{ct(lang, 'commentsTitle')} <small style={{ color: 'var(--mute)', fontSize: 14 }}>{comments.length}</small></h2>
      {me ? <Form lang={lang} postId={postId} me={me} />
        : <a className="btn btn-ink btn-sm" href={loginHref}><i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{ct(lang, 'signInToComment')}</a>}
      <div style={{ marginTop: 10 }}>
        {top.length ? top.map(c => <Item key={c.id} c={c} lang={lang} me={me} postId={postId} replies={kids(c.id)} onReply={setReplyTo} replyTo={replyTo} />)
          : <p style={{ color: 'var(--mute)', margin: '14px 0 0' }}>{ct(lang, 'noComments')}</p>}
      </div>
    </section>
  );
}
