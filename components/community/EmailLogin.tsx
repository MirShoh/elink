'use client';
// Pochta bilan kirish: 1) pochta → kod yuboriladi 2) 6 xonali kod → kirdi (yangi bo'lsa ism yozish uchun sozlamalarga)
import { useEffect, useRef, useState } from 'react';
import { ct, type CmKey } from '@/lib/community/texts';
import { PREFIX, type Lang } from '@/lib/i18n/core';

const errKey = (e: string): CmKey => (['email_bad', 'email_off', 'mail', 'limit', 'code_bad', 'code_expired', 'code_locked', 'banned', 'provider_taken'].includes(e) ? `e_${e}` : 'eServer') as CmKey;

export default function EmailLogin({ lang, back, autoFocus }: { lang: Lang; back: string; autoFocus: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  async function post(path: string, body: object) {
    const r = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false, error: 'server' })) as Promise<{ ok: boolean; error?: string; next?: string }>;
  }
  async function send(e?: React.FormEvent) {
    e?.preventDefault(); if (busy || !email.trim()) return;
    setBusy(true); setErr('');
    try {
      const r = await post('/api/auth/email/start', { email, lang });
      if (r.ok) { setSent(email.trim().toLowerCase()); setCode(''); setWait(60); setTimeout(() => codeRef.current?.focus(), 60); }
      else setErr(ct(lang, errKey(r.error || '')));
    } catch { setErr(ct(lang, 'eServer')); }
    setBusy(false);
  }
  async function verify(c: string) {
    if (busy || c.length !== 6) return;
    setBusy(true); setErr('');
    try {
      const r = await post('/api/auth/email/verify', { email: sent, code: c, qaytish: back, prefix: PREFIX[lang] });
      if (r.ok) { location.href = r.next || back; return; }
      setErr(ct(lang, errKey(r.error || ''))); setCode('');
    } catch { setErr(ct(lang, 'eServer')); }
    setBusy(false);
  }

  if (!sent) return (
    <form className="lg-mail" onSubmit={send}>
      <label htmlFor="lg-email">{ct(lang, 'emailWith')}</label>
      <div className="xhero-s lg-mail-row">
        <i className="fa-solid fa-envelope" aria-hidden="true" />
        <input id="lg-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} required maxLength={254}
          placeholder={ct(lang, 'emailPh')} value={email} onChange={e => { setEmail(e.target.value); setErr(''); }} autoFocus={autoFocus} />
        <button type="submit" className="share-go" disabled={busy || !email.trim()} aria-label={ct(lang, 'emailSend')}>
          {busy ? <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> : <><span className="hide-m">{ct(lang, 'emailSend')}</span><i className="fa-solid fa-arrow-right" aria-hidden="true" /></>}
        </button>
      </div>
      {err ? <div className="share-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{err}</div> : null}
    </form>
  );

  return (
    <form className="lg-mail" onSubmit={e => { e.preventDefault(); void verify(code); }}>
      <p className="lg-sent" role="status"><i className="fa-solid fa-paper-plane" aria-hidden="true" />{ct(lang, 'emailSent').replace('{e}', sent)}</p>
      <label htmlFor="lg-code">{ct(lang, 'codeLabel')}</label>
      <div className="xhero-s lg-mail-row">
        <i className="fa-solid fa-key" aria-hidden="true" />
        <input id="lg-code" ref={codeRef} className="lg-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="••••••"
          value={code} onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); setErr(''); if (v.length === 6) void verify(v); }} />
        <button type="submit" className="share-go" disabled={busy || code.length !== 6} aria-label={ct(lang, 'codeGo')}>
          {busy ? <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> : <><span className="hide-m">{ct(lang, 'codeGo')}</span><i className="fa-solid fa-arrow-right" aria-hidden="true" /></>}
        </button>
      </div>
      {err ? <div className="share-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{err}</div> : null}
      <div className="lg-mail-act">
        <button type="button" disabled={wait > 0 || busy} onClick={() => send()}>{wait > 0 ? ct(lang, 'codeResendIn').replace('{s}', String(wait)) : ct(lang, 'codeResend')}</button>
        <button type="button" onClick={() => { setSent(''); setErr(''); }}>{ct(lang, 'emailOther')}</button>
      </div>
    </form>
  );
}
