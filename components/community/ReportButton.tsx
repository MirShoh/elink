'use client';
// Shikoyat tugmasi + kichik oyna (native <dialog>): tayyor sabablar yoki o'z so'zingiz bilan.
import { useRef, useState } from 'react';
import { cmReport } from '@/lib/actions/moderation';
import { ct } from '@/lib/community/texts';
import type { Lang } from '@/lib/i18n/core';

type Target = { post?: number; comment?: number; user?: number };

export default function ReportButton({ lang, target, signedIn, loginHref, variant = 'icon' }: { lang: Lang; target: Target; signedIn: boolean; loginHref: string; variant?: 'icon' | 'text' | 'btn' }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  function open() {
    if (!signedIn) { window.location.href = loginHref; return; }
    setMsg(null); setReason('');
    dlg.current?.showModal();
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const r = await cmReport(target, reason);
      setMsg(r.ok ? { ok: true, t: ct(lang, 'reportSent') } : { ok: false, t: ct(lang, r.error || 'eServer') });
      if (r.ok) setTimeout(() => dlg.current?.close(), 1400);
    } catch { setMsg({ ok: false, t: ct(lang, 'eServer') }); }
    setBusy(false);
  }
  const quick = [ct(lang, 'rSpam'), ct(lang, 'rLink'), ct(lang, 'rAbuse')];
  return (
    <>
      {variant === 'icon' ? (
        <button type="button" className="act" onClick={open} aria-label={ct(lang, 'report')} title={ct(lang, 'report')}><i className="fa-regular fa-flag" aria-hidden="true" /></button>
      ) : variant === 'btn' ? (
        <button type="button" className="btn btn-sm" onClick={open}><i className="fa-regular fa-flag" aria-hidden="true" />{ct(lang, 'report')}</button>
      ) : (
        <button type="button" onClick={open}>{ct(lang, 'report')}</button>
      )}
      <dialog ref={dlg} className="dlg" aria-labelledby="rep-t" onClick={e => { if (e.target === dlg.current) dlg.current?.close(); }}>
        <form onSubmit={send} className="dlg-in">
          <h2 id="rep-t">{ct(lang, 'reportTitle')}</h2>
          <div className="dlg-quick">
            {quick.map(q => <button key={q} type="button" className={'chip' + (reason === q ? ' chip-acc' : '')} onClick={() => setReason(q)}>{q}</button>)}
          </div>
          <label className="sr" htmlFor="rep-r">{ct(lang, 'reportTitle')}</label>
          <textarea id="rep-r" className="inp" rows={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder={ct(lang, 'reportPh')} />
          {msg ? <div className={'msg ' + (msg.ok ? 'msg-ok' : 'msg-err')} role="status">{msg.t}</div> : null}
          <div className="dlg-acts">
            <button type="button" className="btn btn-sm" onClick={() => dlg.current?.close()}>{ct(lang, 'cancel')}</button>
            <button className="btn btn-acc btn-sm" disabled={busy || reason.trim().length < 3}><i className="fa-regular fa-flag" aria-hidden="true" />{ct(lang, 'send')}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
