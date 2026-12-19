'use client';
// "Resurs taklif qilish" — katalogdagi forma bilan bir xil: bazaga (suggestions) va Telegram'ga
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useShell } from './shell-store';
import { checkInCatalog, submitSuggestion } from '@/lib/actions/public';
import { PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import { PlanNext, PlanPicker, PlanSteps, PlanSubmit, PlanSummary } from '@/components/shared/PlanPicker';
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
  const [step, setStep] = useState<1 | 2>(1);
  const [sum, setSum] = useState({ name: '', url: '' });
  // Homiylik rejimi: katalogda bor resurs (resurs sahifasidan — direct, yoki 1-qadamda topilgan — found)
  const [sp, setSp] = useState<{ found: boolean } | null>(null);

  const close = () => {
    useShell.getState().setSg(false);
    const l = last.current as HTMLElement | null;
    if (l && l.focus) l.focus();
  };

  useEffect(() => {
    if (!open) return;
    last.current = document.activeElement;
    setErr(null);
    const direct = useShell.getState().sgSponsor;
    if (direct) { setSum(direct); setSp({ found: false }); setPlan('featured'); setStep(2); }
    else { setSp(null); setPlan('free'); setStep(1); }
    const t = setTimeout(() => (direct ? formRef.current?.querySelector<HTMLInputElement>('input[name=plan]:checked') : formRef.current?.elements.namedItem('name') as HTMLInputElement | null)?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const field = (k: string) => formRef.current?.elements.namedItem(k) as HTMLInputElement;
  const back = () => { setErr(null); setSp(null); setPlan('free'); setStep(1); setTimeout(() => field('name')?.focus(), 30); };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = field;
    const desc = f('desc').value.trim(), contact = f('contact').value.trim();
    let name = sp ? sum.name : f('name').value.trim();
    let url = sp ? sum.url : f('url').value.trim();
    if (!name || !url) { setErr(u.sgNeed); setStep(1); setTimeout(() => (name ? f('url') : f('name')).focus(), 30); return; }
    // 1-qadam: tekshirib, joylashuv tanloviga o'tadi; sayt katalogda bor bo'lsa — "homiy qilasizmi?"
    if (step === 1) {
      setErr(null); setBusy(true);
      checkInCatalog({ name, url }).catch(() => null).then(hit => {
        setBusy(false);
        if (hit) { setSum(hit); setSp({ found: true }); setPlan('featured'); } else { setSum({ name, url }); setSp(null); }
        setStep(2);
        setTimeout(() => { form.scrollTo({ top: 0 }); (form.querySelector('input[name=plan]:checked') as HTMLInputElement | null)?.focus(); }, 30);
      });
      return;
    }
    if (paid && contact.length < 3) { setErr(pt.needContact); f('contact').focus(); return; }
    if (!/^https?:/i.test(url)) url = 'https://' + url;
    setBusy(true);
    submitSuggestion(sp ? { name, url, desc, contact, plan, existing: true } : { name, url, desc, contact, plan })
      .then(r => {
        if (!r.ok) throw new Error(r.error || 'fail');
        form.reset(); setStep(1); close(); useShell.getState().showToast(sp ? pt.okSponsor : paid ? pt.okPaid : u.sgOk, 3500);
      })
      .catch(() => setErr(u.sgFail))
      .then(() => setBusy(false));
  };

  return (
    <div className="sg-back" id="sg" hidden={!open} onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest('[data-sg-close]')) close(); }}>
      <form className={`sg-box sg-step${step}`} id="sgForm" role="dialog" aria-modal="true" aria-labelledby="sgTitle" noValidate ref={formRef} onSubmit={submit}>
        <div className="sg-head"><span className={`sg-ic${sp ? ' sg-ic-sp' : ''}`} aria-hidden="true"><i className={`fa-solid ${sp ? 'fa-rocket' : 'fa-lightbulb'}`} /></span>
          <div><b id="sgTitle">{sp ? pt.spTitle : u.suggest}</b><small>{sp ? pt.spSub : u.sgSub}</small></div>
          <button className="sg-x" type="button" data-sg-close aria-label={u.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></div>
        {sp && !sp.found ? null : <PlanSteps lang={lang} step={step} onBack={back} />}
        <div className="sg-st" hidden={step !== 1}>
        <div className="sg-two"><label><span>{u.sgName} <span className="req" aria-hidden="true">*</span></span><input name="name" required maxLength={200} placeholder={u.sgNamePh} autoComplete="off" /></label>
        <label><span>{u.sgUrl} <span className="req" aria-hidden="true">*</span></span><input name="url" required maxLength={500} placeholder="https://..." inputMode="url" autoComplete="off" /></label></div>
        <label><span>{u.sgDesc}</span><input name="desc" maxLength={1000} placeholder={u.sgDescPh} autoComplete="off" /></label>
        {step === 1 && err ? <p className="sg-err" role="alert">{err}</p> : null}
        <PlanNext lang={lang} busy={busy} />
        </div>
        <div className="sg-st" hidden={step !== 2}>
        <PlanSummary lang={lang} name={sum.name} url={sum.url} onEdit={sp && !sp.found ? undefined : back} found={!!sp} />
        {sp?.found ? <p className="pp-ask">{pt.existsAsk}</p> : null}
        <PlanPicker lang={lang} plan={plan} onChange={setPlan} paidOnly={!!sp} />
        <label><span>{paid ? pt.contactReq : u.sgContact} {paid ? <span className="req" aria-hidden="true">*</span> : <span className="opt">{u.optional}</span>}</span><input name="contact" maxLength={200} placeholder={u.sgContactPh} autoComplete="off" /></label>
        <p className="sg-err" id="sgErr" role="alert" hidden={!err || step !== 2}>{err}</p>
        <PlanSubmit lang={lang} plan={plan} busy={busy} sending={u.sending} />
        {sp ? (sp.found ? <button type="button" className="pp-back" onClick={close}>{pt.noThanks}</button> : null)
          : <button type="button" className="pp-back" onClick={back}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{pt.back}</button>}
        </div>
      </form>
    </div>
  );
}
