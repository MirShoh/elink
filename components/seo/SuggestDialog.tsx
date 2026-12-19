'use client';
// "Resurs taklif qilish" — katalogdagi forma bilan bir xil: bazaga (suggestions) va Telegram'ga
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useShell } from './shell-store';
import { submitSuggestion } from '@/lib/actions/public';
import { PLANS, PLAN_TEXT, priceLabel, type ListingPlan } from '@/lib/listing-plans';
import type { Lang } from '@/lib/i18n/core';

export type SuggestText = {
  suggest: string; sgSub: string; close: string; sgName: string; sgNamePh: string; sgUrl: string; sgDesc: string; sgDescPh: string;
  sgContact: string; optional: string; sgContactPh: string; send: string; sending: string; sgNeed: string; sgOk: string; sgFail: string;
};


export default function SuggestDialog({ u, lang }: { u: SuggestText; lang: Lang }) {
  const open = useShell(s => s.sgOpen);
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  const [plan, setPlan] = useState<ListingPlan>('free');
  const paid = plan !== 'free';
  const formRef = useRef<HTMLFormElement>(null);
  const last = useRef<Element | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    useShell.getState().setSg(false);
    const l = last.current as HTMLElement | null;
    if (l && l.focus) l.focus();
  };

  useEffect(() => {
    if (!open) return;
    last.current = document.activeElement;
    setErr(null);
    setPlan('free');
    const t = setTimeout(() => (formRef.current?.elements.namedItem('name') as HTMLInputElement | null)?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = (k: string) => form.elements.namedItem(k) as HTMLInputElement;
    const name = f('name').value.trim(), desc = f('desc').value.trim(), contact = f('contact').value.trim();
    let url = f('url').value.trim();
    if (!name || !url) { setErr(u.sgNeed); (name ? f('url') : f('name')).focus(); return; }
    if (paid && contact.length < 3) { setErr(pt.needContact); f('contact').focus(); return; }
    if (!/^https?:/i.test(url)) url = 'https://' + url;
    setBusy(true);
    submitSuggestion({ name, url, desc, contact, plan })
      .then(r => {
        if (!r.ok) throw new Error(r.error || 'fail');
        form.reset(); close(); useShell.getState().showToast(paid ? pt.okPaid : u.sgOk, 3500);
      })
      .catch(() => setErr(u.sgFail))
      .then(() => setBusy(false));
  };

  return (
    <div className="sg-back" id="sg" hidden={!open} onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest('[data-sg-close]')) close(); }}>
      <form className="sg-box" id="sgForm" role="dialog" aria-modal="true" aria-labelledby="sgTitle" noValidate ref={formRef} onSubmit={submit}>
        <div className="sg-head"><span className="sg-ic" aria-hidden="true"><i className="fa-solid fa-lightbulb" /></span>
          <div><b id="sgTitle">{u.suggest}</b><small>{u.sgSub}</small></div>
          <button className="sg-x" type="button" data-sg-close aria-label={u.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></div>
        <label><span>{u.sgName} <span className="req" aria-hidden="true">*</span></span><input name="name" required maxLength={200} placeholder={u.sgNamePh} autoComplete="off" /></label>
        <label><span>{u.sgUrl} <span className="req" aria-hidden="true">*</span></span><input name="url" required maxLength={500} placeholder="https://..." inputMode="url" autoComplete="off" /></label>
        <label><span>{u.sgDesc}</span><input name="desc" maxLength={1000} placeholder={u.sgDescPh} autoComplete="off" /></label>
        <fieldset className="sg-plans"><legend>{pt.legend}</legend>
          {PLANS.map(id => (
            <label key={id} className={'sg-plan' + (plan === id ? ' on' : '')} data-plan={id}>
              <input type="radio" name="plan" value={id} checked={plan === id} onChange={() => setPlan(id)} />
              <span className="sg-plan-t"><b>{pt.items[id][0]}</b><small>{pt.items[id][1]}</small></span>
              <b className="sg-plan-p">{id === 'free' ? pt.free : priceLabel(id, lang)}</b>
            </label>
          ))}
          {paid ? <p className="sg-plan-note">{pt.note} <a href={(lang === 'uz' ? '' : '/' + lang) + '/shartlar/'} target="_blank" rel="noopener">{pt.terms}</a></p> : null}
        </fieldset>
        <label><span>{paid ? pt.contactReq : u.sgContact} {paid ? <span className="req" aria-hidden="true">*</span> : <span className="opt">{u.optional}</span>}</span><input name="contact" maxLength={200} placeholder={u.sgContactPh} autoComplete="off" /></label>
        <p className="sg-err" id="sgErr" role="alert" hidden={!err}>{err}</p>
        <button className="sg-send" type="submit" disabled={busy}><i className="fa-solid fa-paper-plane" aria-hidden="true" /><span>{busy ? u.sending : u.send}</span></button>
      </form>
    </div>
  );
}
