'use client';
// Post ulashish formasi: 1) havolani tekshirish (katalog / dublikat / sayt ochiladimi) 2) sarlavha, matn, bo'lim, teglar
import { useEffect, useState } from 'react';
import { cmCheckUrl, cmCreatePost, type UrlCheck } from '@/lib/actions/community';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import ResIcon from './ResIcon';

type Cat = { id: string; title: string };

/** Sayt yangi versiyaga o'tgan bo'lsa (eski sahifadagi server action topilmaydi) — sahifa bir marta yangilanadi */
function staleReload(e: unknown) {
  const m = String((e as Error)?.message || e);
  if (/server action|failed to find|unrecognized action/i.test(m) && !sessionStorage.getItem('cm_reloaded')) {
    sessionStorage.setItem('cm_reloaded', '1'); window.location.reload(); return true;
  }
  return false;
}

export default function NewPostForm({ lang, cats, initialUrl, username }: { lang: Lang; cats: Cat[]; initialUrl: string; username: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [chk, setChk] = useState<UrlCheck | null>(null);
  const [busy, setBusy] = useState<'' | 'check' | 'post'>('');
  const [err, setErr] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cat, setCat] = useState('');
  const [tags, setTags] = useState('');
  const P = PREFIX[lang];
  const [ok, setOk] = useState<string | null>(null);
  useEffect(() => { setOk(new URLSearchParams(window.location.search).get('ok')); sessionStorage.removeItem('cm_reloaded'); }, []);

  async function check(e?: React.FormEvent) {
    e?.preventDefault();
    if (!url.trim() || busy) return;
    setBusy('check'); setErr(''); setChk(null);
    try {
      const r = await cmCheckUrl(url, lang);
      if (!r.ok) setErr(ct(lang, r.error || 'eServer'));
      else {
        setChk(r); setUrl(r.url || url);
        if (!title && r.siteTitle) setTitle(r.siteTitle.slice(0, 140));
      }
    } catch (e) { if (staleReload(e)) return; setErr(ct(lang, 'eServer')); }
    setBusy('');
  }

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

  return (
    <div className="feed">
      <ol className="steps" aria-label={ct(lang, 'newTitle')} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {(['step1', 'step2', 'step3'] as const).map((k, i) => {
          const cur = chk && !chk.mine ? (busy === 'post' ? 2 : 1) : 0;
          return <li key={k} className={'step' + (i === cur ? ' on' : i < cur ? ' done' : '')} aria-current={i === cur ? 'step' : undefined}><b>{i < cur ? <i className="fa-solid fa-check" aria-hidden="true" /> : i + 1}</b>{ct(lang, k)}</li>;
        })}
      </ol>
      {ok === 'pending' && !chk ? <div className="msg msg-ok fade" role="status"><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'okPending')}</div> : null}
      <form className="card form" onSubmit={check}>
        <div className="field">
          <label htmlFor="cm-url">{ct(lang, 'urlLabel')}</label>
          <div className="row">
            <input id="cm-url" className="inp" type="url" inputMode="url" required maxLength={1000} placeholder={ct(lang, 'urlPh')}
              value={url} onChange={e => { setUrl(e.target.value); setChk(null); }} autoComplete="url" />
            <button className="btn btn-ink" disabled={!url.trim() || !!busy}>{busy === 'check' ? ct(lang, 'checking') : ct(lang, 'check')}</button>
          </div>
        </div>
        {err && !chk ? <div className="msg msg-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{err}</div> : null}
        {chk ? (
          <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="res">
              <ResIcon name={name || '?'} domain={domainOf(chk.url)} logo={chk.catalog?.logo} />
              <span className="res-t"><b>{name}</b><span>{domainOf(chk.url)}{chk.catalog ? ' · ' + chk.catalog.catName : ''}</span></span>
            </div>
            <div className={'msg ' + (chk.catalog ? 'msg-ok' : 'msg-info')} role="status">
              <i className={'fa-solid ' + (chk.catalog ? 'fa-circle-check' : 'fa-hourglass-half')} aria-hidden="true" />
              {chk.catalog ? ct(lang, 'foundInCatalog') : ct(lang, 'notInCatalog')}
            </div>
            {chk.mine ? <div className="msg msg-err" role="alert"><i className="fa-solid fa-copy" aria-hidden="true" /><span>{ct(lang, 'youPosted')} <a href={`${P}/u/${username}/`} style={{ textDecoration: 'underline' }}>{ct(lang, 'myPosts')}</a></span></div>
              : chk.posts ? <div className="msg msg-info"><i className="fa-solid fa-comments" aria-hidden="true" /><span>{ct(lang, 'othersPosted')} <a href={`${P}/resurs/?k=${encodeURIComponent(chk.key || '')}`} style={{ textDecoration: 'underline' }}>{chk.posts} {ct(lang, 'posts')}</a></span></div> : null}
          </div>
        ) : null}
      </form>

      {chk && !chk.mine ? (
        <form className="card form fade" onSubmit={publish}>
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
          <div><button className="btn btn-acc" disabled={!!busy || title.trim().length < 2}><i className="fa-solid fa-paper-plane" aria-hidden="true" />{busy === 'post' ? ct(lang, 'publishing') : ct(lang, 'publish')}</button></div>
        </form>
      ) : null}
    </div>
  );
}
