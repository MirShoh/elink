'use client';
// Resurs taklifi: joylashuv tanlovi (Featured / Tez / Bepul) + tanlovga qarab o'zgaradigan yuborish tugmasi.
// Katalog oynasi (components/catalog/Modals.tsx) va statik sahifalar oynasi (components/seo/SuggestDialog.tsx) ikkalasi ishlatadi.
import '@/styles/plan-picker.css';
import { DONE_TEXT, PLAN_ORDER, PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import Price from './Price';
import type { Lang } from '@/lib/i18n/core';

const ICON: Record<ListingPlan, string> = { featured: 'fa-house', fast: 'fa-arrow-up', free: 'fa-list' };

/** paidOnly — katalogda bor resursni homiy qilish: "Bepul" tanlovi ko'rsatilmaydi */
export function PlanPicker({ lang, plan, onChange, paidOnly = false }: { lang: Lang; plan: ListingPlan; onChange: (p: ListingPlan) => void; paidOnly?: boolean }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  return (
    <fieldset className={`pp${paidOnly ? ' pp-paid' : ''}`}>
      <legend className="pp-legend">{pt.legend}</legend>
      {PLAN_ORDER.filter(id => !paidOnly || id !== 'free').map(id => {
        const on = plan === id;
        const perks = pt.perks[id];
        return (
          <label key={id} className={`pp-opt pp-${id}${on ? ' on' : ''}`}>
            <input type="radio" name="plan" value={id} checked={on} onChange={() => onChange(id)} />
            {id === 'featured' ? <span className="pp-badge">{pt.badge}</span> : null}
            <span className="pp-row">
              <span className="pp-radio" aria-hidden="true" />
              <i className={`fa-solid ${ICON[id]} pp-ic`} aria-hidden="true" />
              <span className="pp-t"><b>{pt.items[id][0]}</b><small>{pt.items[id][1]}</small></span>
              <span className="pp-price">
                {id === 'free' ? <b>{pt.free}</b> : <><b><Price plan={id} lang={lang} /></b><small>{pt.perMonth}</small></>}
              </span>
            </span>
            {perks.length ? (
              <ul className={`pp-perks${on || id === 'featured' ? '' : ' pp-perks-hide'}`}>{perks.map(p => <li key={p}><i className="fa-solid fa-check" aria-hidden="true" />{p}</li>)}</ul>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}

/** Yuborish tugmasi matni va uning ostidagi ishonch qatorlari */
export function PlanSubmit({ lang, plan, busy, sending, onClick }: { lang: Lang; plan: ListingPlan; busy: boolean; sending: string; onClick?: () => void }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  const paid = plan !== 'free';
  return (
    <div className="pp-submit">
      <button type={onClick ? 'button' : 'submit'} onClick={onClick} className={`pp-send${paid ? ' paid' : ''}`} disabled={busy}>
        {/* Pullik: tarifga mos nom va ikonka (toj — bosh sahifa, yuqoriga strelka — bo'lim tepasi) */}
        <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : plan === 'featured' ? 'fa-crown' : plan === 'fast' ? 'fa-arrow-trend-up' : 'fa-paper-plane'}`} aria-hidden="true" />
        <span>{busy ? sending : paid ? <>{pt.ctaPlan[plan as 'fast' | 'featured'] || pt.cta} <span className="pp-dot">·</span> <span style={{ whiteSpace: 'nowrap' }}><Price plan={plan} lang={lang} old={false} /></span></> : pt.ctaFree}</span>
      </button>
      {paid ? (
        <ul className="pp-trust">
          <li><i className="fa-solid fa-circle-check" aria-hidden="true" />{pt.noCharge}</li>
          <li><i className="fa-solid fa-shield-halved" aria-hidden="true" />{pt.refund}. <a href={(lang === 'uz' ? '' : '/' + lang) + '/terms/'} target="_blank" rel="noopener">{pt.terms}</a></li>
        </ul>
      ) : null}
    </div>
  );
}

/** Ikki qadamli forma: tepadagi qadam ko'rsatkichi (1 Resurs haqida — 2 Joylashtirish) */
export function PlanSteps({ lang, step, onBack }: { lang: Lang; step: 1 | 2; onBack?: () => void }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  return (
    <ol className="pp-steps" aria-label={`${step}/2`}>
      {pt.steps.map((s, i) => {
        const n = (i + 1) as 1 | 2;
        const st = n < step ? 'done' : n === step ? 'cur' : '';
        const inner = <><span className="pp-sn" aria-hidden="true">{n < step ? <i className="fa-solid fa-check" /> : n}</span><span>{s}</span></>;
        return (
          <li key={s} className={st} aria-current={n === step ? 'step' : undefined}>
            {n < step && onBack ? <button type="button" onClick={onBack}>{inner}</button> : inner}
          </li>
        );
      })}
    </ol>
  );
}

/** 2-qadam tepasida: kiritilgan resurs (nom · domen) + "O'zgartirish" */
export function PlanSummary({ lang, name, url, onEdit, found }: { lang: Lang; name: string; url: string; onEdit?: () => void; found?: boolean }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  const host = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
  return (
    <div className="pp-sum">
      <i className="fa-solid fa-globe" aria-hidden="true" />
      <span className="pp-sum-t"><b>{name}</b>{host ? <small>{host}</small> : null}{found ? <span className="pp-found"><i className="fa-solid fa-circle-check" aria-hidden="true" />{pt.exists}</span> : null}</span>
      {onEdit ? <button type="button" onClick={onEdit}><i className="fa-solid fa-pen" aria-hidden="true" />{pt.edit}</button> : null}
    </div>
  );
}

/** 1-qadam tugmasi: "Davom etish →" */
export function PlanNext({ lang, onClick, busy = false }: { lang: Lang; onClick?: () => void; busy?: boolean }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  return (
    <button type={onClick ? 'button' : 'submit'} onClick={onClick} className="pp-next" disabled={busy}>
      <span>{pt.next}</span><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-arrow-right'}`} aria-hidden="true" />
    </button>
  );
}

/** Resurs sahifasidagi qator: "Bu sizning saytingizmi? … [Homiy qilish]" */
export function OwnerCta({ lang, onClick }: { lang: Lang; onClick: () => void }) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  return (
    <div className="pp-owner">
      <i className="fa-solid fa-rocket pp-owner-ic" aria-hidden="true" />
      <span className="pp-owner-t"><b>{pt.owner}</b><small>{pt.ownerSub}</small></span>
      <button type="button" onClick={onClick}>{pt.spBtn}<i className="fa-solid fa-arrow-up" aria-hidden="true" /></button>
    </div>
  );
}

/** Yuborilgandan keyingi tasdiqlash: katta belgi, nima yuborilgani va "keyin nima bo'ladi" qadamlari */
export function SubmitDone({ lang, plan, sponsor = false, name, url, contact, onClose, onAgain }: {
  lang: Lang; plan: ListingPlan; sponsor?: boolean; name: string; url: string; contact: string; onClose: () => void; onAgain?: () => void;
}) {
  const d = DONE_TEXT[lang] || DONE_TEXT.uz;
  const kind = sponsor ? 'sponsor' : plan === 'free' ? 'free' : 'paid';
  const host = (() => { try { return new URL(/^https?:/i.test(url) ? url : 'https://' + url).hostname.replace(/^www\./, ''); } catch { return url; } })();
  const c = contact.trim() || 'Telegram';
  return (
    <div className={`pp-done pp-done-${kind}`} role="status" aria-live="polite">
      <div className="pp-done-ic" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg></div>
      <h3 className="pp-done-t">{d.title[kind]}</h3>
      <p className="pp-done-s">{d.sub[kind]}</p>
      <div className="pp-done-sum">
        <span className="pp-done-n"><b>{name}</b>{host ? <small>{host}</small> : null}</span>
        <span className={`pp-done-tier pp-done-tier-${plan}`}><i className={`fa-solid ${ICON[plan]}`} aria-hidden="true" />{d.tier[plan]}</span>
      </div>
      <p className="pp-done-h">{d.next}</p>
      <ol className="pp-done-steps">
        {d.steps(kind, plan).map(([ic, t, p], i) => (
          <li key={i} className={i === 0 ? 'ok' : ''}><span className="pp-done-dot"><i className={`fa-solid ${ic}`} aria-hidden="true" /></span>
            <span><b>{t}</b><small>{p.replace('{c}', c)}</small></span></li>
        ))}
      </ol>
      <button type="button" className="pp-done-btn" onClick={onClose}>{d.close}</button>
      {onAgain ? <button type="button" className="pp-back" onClick={onAgain}>{d.again}</button> : null}
    </div>
  );
}

/** URL maydoni ostidagi darhol javob: noto'g'ri havola (qizil) yoki "katalogda bor" (sariq, ko'rish / tepaga chiqarish) */
export function UrlHint({ lang, bad, found, checking, viewHref, onPromote }: {
  lang: Lang; bad?: 'format' | 'local' | null; found?: { name: string } | null; checking?: boolean; viewHref?: string; onPromote?: () => void;
}) {
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  if (bad) return <p className="pp-url-bad" role="alert"><i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
    <span>{bad === 'local' ? pt.urlLocal : pt.urlBad} <small>{pt.urlEx}</small></span></p>;
  if (checking) return <p className="pp-url-chk"><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{pt.checking}</p>;
  if (!found) return null;
  return (
    <div className="pp-url-found" role="status">
      <p><i className="fa-solid fa-circle-check" aria-hidden="true" /><b>{pt.foundT(found.name)}</b></p>
      <small>{pt.foundP}</small>
      <span className="pp-url-acts">
        {viewHref ? <a href={viewHref} target="_blank" rel="noopener">{pt.foundView}</a> : null}
        {onPromote ? <button type="button" className="pp-url-up" onClick={onPromote}><i className="fa-solid fa-rocket" aria-hidden="true" />{pt.foundPromote}</button> : null}
      </span>
    </div>
  );
}
