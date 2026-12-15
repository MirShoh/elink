'use client';
// Sozlamalar: profil formasi (ism, foydalanuvchi nomi, bio)
import { useState } from 'react';
import { cmUpdateProfile } from '@/lib/actions/account';
import { ct } from '@/lib/community/texts';
import type { Lang } from '@/lib/i18n/core';

export default function ProfileForm({ lang, init, welcome }: { lang: Lang; init: { name: string; username: string; bio: string }; welcome: boolean }) {
  const [v, setV] = useState(init);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setV({ ...v, [k]: e.target.value }); setMsg(null); };
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await cmUpdateProfile(v);
      setMsg(r.ok ? { ok: true, t: ct(lang, 'savedOk') } : { ok: false, t: ct(lang, r.error || 'eServer') });
      if (r.ok && welcome) setTimeout(() => { location.href = location.pathname; }, 600);
    } catch { setMsg({ ok: false, t: ct(lang, 'eServer') }); }
    setBusy(false);
  }
  return (
    <form className="card form" onSubmit={save} aria-labelledby="st-p">
      <h2 id="st-p" className="form-h"><i className="fa-solid fa-user-pen" aria-hidden="true" /> {ct(lang, 'setProfile')}</h2>
      {welcome ? <div className="msg msg-info" role="status"><i className="fa-solid fa-hand" aria-hidden="true" />{ct(lang, 'welcomeName')}</div> : null}
      <div className="field">
        <label htmlFor="st-name">{ct(lang, 'setName')}</label>
        <input id="st-name" className="inp" required maxLength={60} value={v.name} onChange={set('name')} autoFocus={welcome} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="st-user">{ct(lang, 'setUsername')}</label>
        <div className="inp-at"><span aria-hidden="true">@</span><input id="st-user" className="inp" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]{3,24}" value={v.username} onChange={set('username')} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></div>
        <div className="hint"><span>{ct(lang, 'setUsernameHint')}</span></div>
      </div>
      <div className="field">
        <label htmlFor="st-bio">{ct(lang, 'setBio')}</label>
        <textarea id="st-bio" className="inp" maxLength={300} placeholder={ct(lang, 'setBioPh')} value={v.bio} onChange={set('bio')} style={{ minHeight: 90 }} />
        <div className="hint"><span /><span>{v.bio.length}/300</span></div>
      </div>
      {msg ? <div className={'msg ' + (msg.ok ? 'msg-ok' : 'msg-err')} role={msg.ok ? 'status' : 'alert'}><i className={'fa-solid ' + (msg.ok ? 'fa-circle-check' : 'fa-triangle-exclamation')} aria-hidden="true" />{msg.t}</div> : null}
      <div><button className="btn btn-acc" disabled={busy}><i className="fa-solid fa-check" aria-hidden="true" />{busy ? ct(lang, 'saving') : ct(lang, 'saveBtn')}</button></div>
    </form>
  );
}
