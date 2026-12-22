'use client';
// "Resurs taklif qilish" — katalogdagi forma bilan bir xil: bazaga (suggestions) va Telegram'ga
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useShell } from './shell-store';
import { checkInCatalog, submitSuggestion } from '@/lib/actions/public';
import { DEFAULT_PLAN, PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import { PlanNext, PlanPicker, PlanSteps, PlanSubmit, PlanSummary, SubmitDone, UrlHint } from '@/components/shared/PlanPicker';
import { checkUrl } from '@/lib/url-check';
import { checkContact } from '@/lib/contact-check';
import { P, type Lang } from '@/lib/i18n/core';

export type SuggestText = {
  suggest: string; sgSub: string; close: string; sgName: string; sgNamePh: string; sgUrl: string; sgDesc: string; sgDescPh: string;
  sgContact: string; optional: string; sgContactPh: string; send: string; sending: string; sgNeed: string; sgOk: string; sgFail: string;
};


export default function SuggestDialog({ u, lang }: { u: SuggestText; lang: Lang }) {
  const open = useShell(s => s.sgOpen);
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  const [plan, setPlan] = useState<ListingPlan>(DEFAULT_PLAN);
  const paid = plan !== 'free';
  const formRef = useRef<HTMLFormElement>(null);
  const last = useRef<Element | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [sum, setSum] = useState({ name: '', url: '' });
  // Homiylik rejimi: katalogda bor resurs (resurs sahifasidan — direct, yoki 1-qadamda topilgan — found)
  const [sp, setSp] = useState<{ found: boolean } | null>(null);
  // Yuborilgandan keyin — tasdiqlash oynasi; URL maydoni ostida darhol javob (noto'g'ri havola / katalogda bor)
  const [done, setDone] = useState<{ plan: ListingPlan; sponsor: boolean; name: string; url: string; contact: string } | null>(null);
  const [urlBad, setUrlBad] = useState<'format' | 'local' | null>(null);
  const [live, setLive] = useState<{ name: string; url: string; slug?: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const liveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveSeq = useRef(0);
  // Tarif kartasidan ochilgan bo'lsa — o'sha tarif (orqaga/qayta yuborishda ham saqlanadi)
  const pref = useRef<ListingPlan | null>(null);

  const close = () => {
    useShell.getState().setSg(false);
    const l = last.current as HTMLElement | null;
    if (l && l.focus) l.focus();
  };

  useEffect(() => {
    if (!open) return;
    last.current = document.activeElement;
    setErr(null); setDone(null); setUrlBad(null); setLive(null);
    const { sgSponsor: direct, sgPlan } = useShell.getState();
    pref.current = sgPlan;
    if (direct) { setSum(direct); setSp({ found: false }); setPlan(sgPlan || 'featured'); setStep(2); }
    else { setSp(null); setPlan(sgPlan || DEFAULT_PLAN); setStep(1); }
    const t = setTimeout(() => (direct ? formRef.current?.querySelector<HTMLInputElement>('input[name=plan]:checked') : formRef.current?.elements.namedItem('name') as HTMLInputElement | null)?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const field = (k: string) => formRef.current?.elements.namedItem(k) as HTMLInputElement;
  // Nom yoki havola yozilganda (0,6 s to'xtagach) — katalogda bormi, serverdan so'raladi
  const liveCheck = () => {
    if (liveTimer.current) clearTimeout(liveTimer.current);
    const name = field('name')?.value.trim() || '', raw = field('url')?.value.trim() || '';
    const c = checkUrl(raw);
    if (urlBad && (c.ok || !raw)) setUrlBad(null);
    if (name.length < 2 && !c.ok) { setLive(null); setChecking(false); return; }
    const seq = ++liveSeq.current;
    liveTimer.current = setTimeout(() => {
      setChecking(true);
      checkInCatalog({ name, url: c.ok ? c.url : '' }).catch(() => null).then(hit => { if (seq === liveSeq.current) { setLive(hit); setChecking(false); } });
    }, 600);
  };
  const urlBlur = () => { const raw = field('url')?.value.trim() || ''; const c = checkUrl(raw); setUrlBad(raw && !c.ok && 'reason' in c ? (c.reason === 'local' ? 'local' : 'format') : null); };
  const promote = (hit: { name: string; url: string }) => {
    setSum({ name: hit.name, url: hit.url }); setSp({ found: true }); setPlan(pref.current && pref.current !== 'free' ? pref.current : 'featured'); setStep(2); setErr(null);
    setTimeout(() => { formRef.current?.scrollTo({ top: 0 }); formRef.current?.querySelector<HTMLInputElement>('input[name=plan]:checked')?.focus(); }, 30);
  };
  const again = () => { formRef.current?.reset(); setDone(null); setSp(null); setPlan(pref.current || DEFAULT_PLAN); setStep(1); setLive(null); setUrlBad(null); setTimeout(() => field('name')?.focus(), 30); };
  const back = () => { setErr(null); setSp(null); setPlan(pref.current || DEFAULT_PLAN); setStep(1); setTimeout(() => field('name')?.focus(), 30); };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = field;
    const desc = f('desc').value.trim();
    const cc = checkContact(f('contact').value);
    let name = sp ? sum.name : f('name').value.trim();
    let url = sp ? sum.url : f('url').value.trim();
    if (!name || !url) { setErr(u.sgNeed); setStep(1); setTimeout(() => (name ? f('url') : f('name')).focus(), 30); return; }
    // 1-qadam: tekshirib, joylashuv tanloviga o'tadi; sayt katalogda bor bo'lsa — "homiy qilasizmi?"
    if (step === 1) {
      const c = checkUrl(url);
      if (!c.ok) { setUrlBad('reason' in c && c.reason === 'local' ? 'local' : 'format'); f('url').focus(); return; }
      url = c.url; f('url').value = c.url;
      setErr(null); setBusy(true);
      checkInCatalog({ name, url }).catch(() => null).then(hit => {
        setBusy(false);
        if (hit) { setSum(hit); setSp({ found: true }); setPlan('featured'); } else { setSum({ name, url }); setSp(null); }
        setStep(2);
        setTimeout(() => { form.scrollTo({ top: 0 }); (form.querySelector('input[name=plan]:checked') as HTMLInputElement | null)?.focus(); }, 30);
      });
      return;
    }
    if (!cc.ok && (!cc.empty || paid)) { setErr(cc.empty ? pt.needContact : pt.contactBad); f('contact').focus(); return; }
    const contact = cc.ok ? cc.value : '';
    if (!sp) { const c = checkUrl(url); if (!c.ok) { setStep(1); setUrlBad('format'); return; } url = c.url; }
    setBusy(true);
    submitSuggestion(sp ? { name, url, desc, contact, plan, existing: true } : { name, url, desc, contact, plan })
      .then(r => {
        if (!r.ok) throw new Error(r.error || 'fail');
        setDone({ plan, sponsor: !!sp, name, url, contact }); form.scrollTo({ top: 0 });
      })
      .catch(e => { if (String(e?.message) === 'url') { setStep(1); setUrlBad('format'); } else setErr(u.sgFail); })
      .then(() => setBusy(false));
  };

  // Yopiq oyna DOMda turmaydi: aks holda reklama narxlari (49 000 / 125 000 so'm) qo'llanma matni yonida
  // sahifa matniga va qidiruv tizimlariga tushib, davlat to'lovi deb o'qilishi mumkin edi.
  if (!open) return null;
  return (
    <div className="sg-back" id="sg" onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest('[data-sg-close]')) close(); }}>
      <form className={`sg-box sg-step${done ? 1 : step}`} id="sgForm" role="dialog" aria-modal="true" aria-labelledby="sgTitle" noValidate ref={formRef} onSubmit={submit}>
        {done ? <><button className="sg-x sg-x-done" type="button" data-sg-close aria-label={u.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
          <SubmitDone lang={lang} plan={done.plan} sponsor={done.sponsor} name={done.name} url={done.url} contact={done.contact} onClose={close} onAgain={done.sponsor ? undefined : again} /></> : null}
        <div hidden={!!done} className="sg-st">
        <div className="sg-head"><span className={`sg-ic${sp ? ' sg-ic-sp' : ''}`} aria-hidden="true"><i className={`fa-solid ${sp ? 'fa-rocket' : 'fa-lightbulb'}`} /></span>
          <div><b id="sgTitle">{sp ? pt.spTitle : u.suggest}</b><small>{sp ? pt.spSub : u.sgSub}</small></div>
          <button className="sg-x" type="button" data-sg-close aria-label={u.close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></div>
        {sp && !sp.found ? null : <PlanSteps lang={lang} step={step} onBack={back} />}
        <div className="sg-st" hidden={step !== 1}>
        <div className="sg-two"><label><span>{u.sgName} <span className="req" aria-hidden="true">*</span></span><input name="name" required maxLength={200} placeholder={u.sgNamePh} autoComplete="off" onInput={liveCheck} /></label>
        <label><span>{u.sgUrl} <span className="req" aria-hidden="true">*</span></span><input name="url" required maxLength={500} placeholder="https://..." inputMode="url" autoComplete="off" onInput={liveCheck} onBlur={urlBlur} aria-invalid={!!urlBad} /></label></div>
        <UrlHint lang={lang} bad={urlBad} checking={checking && !live} found={!sp && live ? { name: live.name } : null} viewHref={live?.slug ? P(lang, `/r/${live.slug}/`) : undefined} onPromote={live ? () => promote(live) : undefined} />
        <label><span>{u.sgDesc}</span><input name="desc" maxLength={1000} placeholder={u.sgDescPh} autoComplete="off" /></label>
        {step === 1 && err ? <p className="sg-err" role="alert">{err}</p> : null}
        <PlanNext lang={lang} busy={busy} />
        </div>
        <div className="sg-st" hidden={step !== 2}>
        <PlanSummary lang={lang} name={sum.name} url={sum.url} onEdit={sp && !sp.found ? undefined : back} found={!!sp} />
        {sp?.found ? <p className="pp-ask">{pt.existsAsk}</p> : null}
        <PlanPicker lang={lang} plan={plan} onChange={setPlan} paidOnly={!!sp} />
        <label><span>{pt.contactReq} {paid ? <span className="req" aria-hidden="true">*</span> : <span className="opt">{u.optional}</span>}</span><input name="contact" maxLength={200} placeholder={pt.contactPh} autoComplete="email" inputMode="email"
          onBlur={e => { const c = checkContact(e.currentTarget.value); setErr(!c.ok && !c.empty ? pt.contactBad : null); }} /></label>
        <p className="sg-err" id="sgErr" role="alert" hidden={!err || step !== 2}>{err}</p>
        <PlanSubmit lang={lang} plan={plan} busy={busy} sending={u.sending} />
        {sp ? (sp.found ? <button type="button" className="pp-back" onClick={close}>{pt.noThanks}</button> : null)
          : <button type="button" className="pp-back" onClick={back}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{pt.back}</button>}
        </div>
        </div>
      </form>
    </div>
  );
}
