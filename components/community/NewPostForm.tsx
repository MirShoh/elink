'use client';
// Post ulashish formasi: 1) havolani tekshirish (katalog / dublikat / sayt ochiladimi) 2) sarlavha, matn, bo'lim, teglar
import { useEffect, useRef, useState } from 'react';
import { cmCheckUrl, cmCreatePost, type UrlCheck } from '@/lib/actions/community';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import ResIcon from './ResIcon';

type Cat = { id: string; title: string };
export type Idea = { key: string; name: string; url: string; logo?: string | null; catName: string };

/** Sayt yangi versiyaga o'tgan bo'lsa (eski sahifadagi server action topilmaydi) — sahifa bir marta yangilanadi */
function staleReload(e: unknown) {
  const m = String((e as Error)?.message || e);
  if (/server action|failed to find|unrecognized action/i.test(m) && !sessionStorage.getItem('cm_reloaded')) {
    sessionStorage.setItem('cm_reloaded', '1'); window.location.reload(); return true;
  }
  return false;
}

export default function NewPostForm({ lang, cats, initialUrl, username, ideas }: { lang: Lang; cats: Cat[]; initialUrl: string; username: string; ideas: Idea[] }) {
  const [url, setUrl] = useState(initialUrl);
  const [chk, setChk] = useState<UrlCheck | null>(null);
  const [busy, setBusy] = useState<'' | 'check' | 'post'>('');
  const [err, setErr] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cat, setCat] = useState('');
  const [tags, setTags] = useState('');
  const [canPaste, setCanPaste] = useState(false);
  const P = PREFIX[lang];
  const [ok, setOk] = useState<string | null>(null);
  const step2 = useRef<HTMLFormElement>(null);
  useEffect(() => {
    setOk(new URLSearchParams(window.location.search).get('ok')); sessionStorage.removeItem('cm_reloaded');
    setCanPaste(!!navigator.clipboard?.readText);
    if (initialUrl) void check(undefined, initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function check(e?: React.FormEvent, given?: string) {
    e?.preventDefault();
    const u = (given ?? url).trim();
    if (!u || busy) return;
    if (given !== undefined) setUrl(given);
    setBusy('check'); setErr(''); setChk(null);
    try {
      const r = await cmCheckUrl(u, lang);
      if (!r.ok) setErr(ct(lang, r.error || 'eServer'));
      else {
        setChk(r); setUrl(r.url || u);
        if (r.siteTitle) setTitle(t => t || r.siteTitle!.slice(0, 140));
        else if (r.catalog) setTitle(t => t || r.catalog!.name.slice(0, 140));
        setTimeout(() => step2.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      }
    } catch (e) { if (staleReload(e)) return; setErr(ct(lang, 'eServer')); }
    setBusy('');
  }

  async function paste() {
    try { const t = (await navigator.clipboard.readText()).trim(); if (t) void check(undefined, t.slice(0, 1000)); } catch { /* ruxsat berilmadi */ }
  }

  function reset() { setChk(null); setUrl(''); setTitle(''); setErr(''); setTimeout(() => document.getElementById('cm-url')?.focus(), 50); }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!chk?.url || busy) return;
    setBusy('post'); setErr('');
    try {
      const r = await cmCreatePost({ url: chk.url, title, body, category: cat, tags, lang });
      if (!r.ok) { setErr(ct(lang, r.error || 'eServer')); setBusy(''); return; }
      const msg = r.status === 'published' ? 'ok=1' : 'ok=pending';
      window.location.href = r.status === 'published' ? `${P}/resurs/?k=${encodeURIComponent(r.key || '')}&${msg}` : `${P}/yangi/?${msg}`;
    } catch (e) { if (staleReload(e)) return; setErr(ct(lang, 'eServer')); setBusy(''); }
  }

  const name = chk?.catalog ? chk.catalog.name : chk?.siteTitle || domainOf(chk?.url);
  const cur = chk && !chk.mine ? (busy === 'post' ? 2 : 1) : 0;

  return (
    <div className="feed share">
      {ok === 'pending' && !chk ? <div className="msg msg-ok fade" role="status"><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'okPending')}</div> : null}
      <section className="xhero share-hero fade" aria-labelledby="nt">
        <div className="xhero-art" aria-hidden="true">
          <span className="xo xo1" /><span className="xo xo2" />
          <span className="xhero-badge"><i className="fa-solid fa-paper-plane" /></span>
        </div>
        <h1 id="nt">{ct(lang, 'shareBig')}</h1>
        <p className="xhero-lead">{ct(lang, 'shareLead')}</p>
        <form className="xhero-s share-s" onSubmit={check}>
          <i className="fa-solid fa-link" aria-hidden="true" />
          <label className="sr" htmlFor="cm-url">{ct(lang, 'urlLabel')}</label>
          <input id="cm-url" type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={1000}
            placeholder={ct(lang, 'urlPh')} value={url} autoFocus={!initialUrl} autoComplete="url"
            onChange={e => { setUrl(e.target.value); setChk(null); setErr(''); }}
            onPaste={e => { const t = e.clipboardData.getData('text').trim(); if (t) { e.preventDefault(); void check(undefined, t.slice(0, 1000)); } }} />
          {!url && canPaste ? <button type="button" className="share-paste" onClick={paste}><i className="fa-regular fa-clipboard" aria-hidden="true" />{ct(lang, 'paste')}</button> : null}
          <button type="submit" className="share-go" disabled={!url.trim() || !!busy} aria-label={ct(lang, 'check')}>
            {busy === 'check' ? <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> : <><span className="hide-m">{ct(lang, 'check')}</span><i className="fa-solid fa-arrow-right" aria-hidden="true" /></>}
          </button>
        </form>
        {busy === 'check' ? <p className="share-wait" role="status">{ct(lang, 'checking')}</p> : null}
        {err && !chk ? <div className="share-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{err}</div> : null}
      </section>

      <ol className="mstep" aria-label={ct(lang, 'newTitle')}>
        {(['step1', 'step2', 'step3'] as const).map((k, i) => (
          <li key={k} className={i === cur ? 'on' : i < cur ? 'done' : ''} aria-current={i === cur ? 'step' : undefined}>
            <b>{i < cur ? <i className="fa-solid fa-check" aria-hidden="true" /> : i + 1}</b><span>{ct(lang, k)}</span>
          </li>
        ))}
      </ol>

      {!chk && !busy && ideas.length ? (
        <section aria-labelledby="sh-try">
          <h2 id="sh-try" className="sec">{ct(lang, 'shareTry')}</h2>
          <div className="hscroll">
            {ideas.map(r => (
              <button key={r.key} type="button" className="hcard" onClick={() => check(undefined, r.url)}>
                <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={44} />
                <b>{r.name}</b>
                <span>{r.catName}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {chk ? (
        <div className="card share-found fade">
          <ResIcon name={name || '?'} domain={domainOf(chk.url)} logo={chk.catalog?.logo} size={52} />
          <span className="res-t"><b>{name}</b><span>{domainOf(chk.url)}{chk.catalog ? ' · ' + chk.catalog.catName : ''}</span>
            <span className={'chip ' + (chk.catalog ? 'chip-ok' : 'chip-warn')}><i className={'fa-solid ' + (chk.catalog ? 'fa-circle-check' : 'fa-hourglass-half')} aria-hidden="true" />{chk.catalog ? ct(lang, 'foundInCatalog') : ct(lang, 'notInCatalog')}</span>
          </span>
          <button type="button" className="btn btn-sm" onClick={reset}><i className="fa-solid fa-rotate-left" aria-hidden="true" /><span className="hide-m">{ct(lang, 'change')}</span></button>
        </div>
      ) : null}
      {chk?.mine ? <div className="msg msg-err" role="alert"><i className="fa-solid fa-copy" aria-hidden="true" /><span>{ct(lang, 'youPosted')} <a href={`${P}/u/${username}/`} style={{ textDecoration: 'underline' }}>{ct(lang, 'myPosts')}</a></span></div>
        : chk?.posts ? <div className="msg msg-info"><i className="fa-solid fa-comments" aria-hidden="true" /><span>{ct(lang, 'othersPosted')} <a href={`${P}/resurs/?k=${encodeURIComponent(chk.key || '')}`} style={{ textDecoration: 'underline' }}>{chk.posts} {ct(lang, 'posts')}</a></span></div> : null}

      {chk && !chk.mine ? (
        <form ref={step2} className="card form fade" onSubmit={publish}>
          <h2 className="form-h">{ct(lang, 'shareStep2')}</h2>
          <div className="field">
            <label htmlFor="cm-title">{ct(lang, 'titleLabel')}</label>
            <input id="cm-title" className="inp" required minLength={2} maxLength={140} placeholder={ct(lang, 'titlePh')} value={title} onChange={e => setTitle(e.target.value)} />
            <div className="hint"><span /><span>{title.length}/140</span></div>
          </div>
          <div className="field">
            <label htmlFor="cm-body">{ct(lang, 'bodyLabel')}</label>
            <textarea id="cm-body" className="inp" maxLength={2000} placeholder={ct(lang, 'bodyPh')} value={body} onChange={e => setBody(e.target.value)} />
            <div className="hint"><span /><span>{body.length}/2000</span></div>
          </div>
          {!chk.catalog ? (
            <div className="field">
              <label htmlFor="cm-cat">{ct(lang, 'catLabel')}</label>
              <select id="cm-cat" className="inp" required value={cat} onChange={e => setCat(e.target.value)}>
                <option value="">{ct(lang, 'catPick')}</option>
                {cats.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="cm-tags">{ct(lang, 'tagsLabel')}</label>
            <input id="cm-tags" className="inp" maxLength={200} placeholder="ai, bepul, talaba" value={tags} onChange={e => setTags(e.target.value)} />
          </div>
          {!chk.catalog ? <p style={{ margin: 0, fontSize: 13, color: 'var(--mute)' }}>{ct(lang, 'pendingHint')}</p> : null}
          {err ? <div className="msg msg-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{err}</div> : null}
          <button className="btn btn-acc share-pub" disabled={!!busy || title.trim().length < 2}><i className="fa-solid fa-paper-plane" aria-hidden="true" />{busy === 'post' ? ct(lang, 'publishing') : ct(lang, 'publish')}</button>
        </form>
      ) : null}
    </div>
  );
}
