'use client';
// Bildirishnoma (toast), ochish usuli (platforma), muammo bildirish, resurs taklif qilish va qo'llanmalar oynalari
// (asl index.html + render.js → showToast, openPlatformModal, openReportModal/selectReason/submitReport,
// openSuggestModal/submitSuggest, window.openGuides)
import { useEffect, useRef, useState } from 'react';
import { guidesHref, useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { useAnimOpen } from '@/lib/catalog/hooks';
import { getDomain } from '@/lib/catalog/util';
import { postReport, postSuggestion } from '@/lib/catalog/api';
import { DEFAULT_PLAN, PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import { PlanNext, PlanPicker, PlanSteps, PlanSubmit, PlanSummary, SubmitDone, UrlHint } from '@/components/shared/PlanPicker';
import { checkUrl } from '@/lib/url-check';
import { checkContact } from '@/lib/contact-check';
import { findInCatalog } from '@/lib/catalog-match';
import ItemIcon from './ItemIcon';
import { openUrl } from './bits';

const CLOSE_BTN = 'absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center';

export function Toast() {
  const t = useCatalog(s => s.t);
  const toast = useCatalog(s => s.toast);
  const shown = useCatalog(s => s.toastShown);
  return (
    <div id="toast" role="status" aria-live="polite" aria-atomic="true" className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[900] flex items-center gap-2.5 px-4 py-3 rounded-2xl glass border border-slate-200/70 dark:border-slate-700/60 shadow-2xl shadow-black/10 transition-all duration-300 min-w-[220px] max-w-[340px] whitespace-nowrap${shown ? '' : ' opacity-0 pointer-events-none'}`}>
      <i id="toastIco" className={toast ? `fa-solid ${toast.ic}` : 'fa-solid fa-circle-check text-emerald-400 text-base shrink-0'} aria-hidden="true" />
      <span id="toastMsg" className="text-sm font-bold text-slate-800 dark:text-white truncate">{toast ? t(toast.msg) : ''}</span>
    </div>
  );
}

export function PlatformModal() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const plat = useCatalog(s => s.plat);
  const open = useCatalog(s => s.platOpen);
  const [vis, shown] = useAnimOpen(open);
  const close = () => api.getState().closePlatformModal();

  let body: React.ReactNode = null;
  if (plat) {
    const { name, item, hasMobil } = plat;
    const q = encodeURIComponent(name);
    const isStoreUrl = (u?: string) => !!u && (u.includes('play.google.com') || u.includes('apps.apple.com') || u.includes('appgallery.huawei'));
    const webUrl = (item.webUrl as string) || (!isStoreUrl(item.u) ? item.u : null);
    const playUrl = item.androidUrl || (item.u?.includes('play.google.com') ? item.u : `https://play.google.com/store/search?q=${q}&c=apps`);
    const iosUrl = item.iosUrl || (item.u?.includes('apps.apple.com') ? item.u : `https://apps.apple.com/search?term=${q}`);
    const showWeb = !!(webUrl && webUrl.trim());
    const showMob = !!(hasMobil || item.t?.includes('mobil'));
    const domain = showWeb ? getDomain(webUrl) : '';
    const go = (url: string) => () => {
      const s = api.getState();
      s.addClick(name); setTimeout(() => api.getState().rerenderClickFor(name), 50); openUrl(url); s.closePlatformModal();
    };
    body = (
      <>
        <div className="flex flex-col items-center mb-5">
          <div className="w-[72px] h-[72px] rounded-[20px] overflow-hidden border border-slate-100 dark:border-slate-700/60 shadow-xl mb-3 flex items-center justify-center bg-white dark:bg-slate-800">
            <ItemIcon item={item} cls="w-[72px] h-[72px] object-contain" />
          </div>
          <h3 className="text-[17px] font-black text-slate-900 dark:text-white">{name}</h3>
          <p className="text-[11px] text-slate-400 text-center mt-1 max-w-[240px] leading-relaxed">{item.d || ''}</p>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
          <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{t('Ochish usulini tanlang')}</span>
          <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="space-y-2">
          {showWeb && (
            <button onClick={go(webUrl!)} aria-label={t(`${name} — Veb-sayt orqali ochish`)} className="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
              <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/25 shrink-0" aria-hidden="true">
                <i className="fa-solid fa-globe text-[15px]" aria-hidden="true" />
              </div>
              <div className="text-left flex-1 min-w-0">
                <div className="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{t('Veb-sayt orqali kirish')}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{domain}</div>
              </div>
              <i className="fa-solid fa-chevron-right text-slate-300 group-hover:text-violet-400 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          )}
          {showMob && (
            <>
              <button onClick={go(playUrl!)} aria-label={t(`${name} — Google Play Store da ochish`)} className="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
                <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0" aria-hidden="true">
                  <i className="fa-brands fa-google-play text-[15px]" aria-hidden="true" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{t('Android ilovasi')}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Google Play Store</div>
                </div>
                <i className="fa-solid fa-chevron-right text-slate-300 group-hover:text-emerald-400 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
              <button onClick={go(iosUrl!)} aria-label={t(`${name} — App Store da ochish`)} className="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
                <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-slate-600 to-slate-900 flex items-center justify-center text-white shadow-lg shrink-0" aria-hidden="true">
                  <i className="fa-brands fa-apple text-[18px]" aria-hidden="true" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">{t('iPhone / iPad ilovasi')}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">App Store</div>
                </div>
                <i className="fa-solid fa-chevron-right text-slate-300 group-hover:text-slate-500 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </>
    );
  }

  return (
    <div id="platModal" role="dialog" aria-modal="true" aria-label={t('Platform tanlash')} className={`fixed inset-0 z-[500] ${vis ? 'flex' : 'hidden'} items-center justify-center px-4`}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={close} />
      <div className={`relative glass rounded-3xl shadow-2xl w-full max-w-sm p-6 transform transition-all duration-200 border border-slate-200 dark:border-slate-700 ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`} id="platModalContent">
        <button onClick={close} aria-label={t('Modalni yopish')} className={`${CLOSE_BTN} text-slate-500 z-10`}>
          <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
        </button>
        <div id="platModalBody">{body}</div>
      </div>
    </div>
  );
}

const REASONS: [string, string][] = [['🔴 Sayt ochilmayapti', 'Sayt ochilmayapti'], ['🐢 Sekin ishlayapti', 'Sekin ishlayapti'], ['🔗 Xato URL', 'Xato URL'], ['❓ Boshqa muammo', 'Boshqa muammo']];

export function ReportModal() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const report = useCatalog(s => s.report);
  const open = useCatalog(s => s.reportOpen);
  const [vis, shown] = useAnimOpen(open);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState(false);       // izoh maydoni ko'rinadimi (hidden emas)
  const [otherOpen, setOtherOpen] = useState(false); // max-height animatsiyasi
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Har ochilganda — tozalanadi
  useEffect(() => {
    if (!open) return;
    setReason(''); setOther(false); setOtherOpen(false); setExtra('');
  }, [open, report]);

  const selectReason = (r: string) => {
    setReason(r);
    if (r === 'Boshqa muammo') {
      setOther(true);
      requestAnimationFrame(() => setOtherOpen(true));
      setTimeout(() => taRef.current?.focus(), 0);
    } else {
      setOtherOpen(false);
      setTimeout(() => { setOther(false); setExtra(''); }, 280);
    }
  };

  const submit = async () => {
    if (!report) return;
    const s = api.getState();
    const { name, url } = report;
    let rs = reason.trim() || "Sabab ko'rsatilmagan";
    if (rs === 'Boshqa muammo') {
      const ex = (extra || '').trim();
      if (ex) rs = 'Boshqa muammo: ' + ex;
    }
    setBusy(true);
    try {
      if (!(await postReport({ name, url, reason: rs })).ok) throw new Error('report');
      s.closeReportModal();
      s.showToast("Xabar yuborildi, rahmat! Ko'rib chiqamiz.", 'fa-circle-check text-emerald-400');
    } catch (e) {
      s.showToast('Xato yuz berdi, qayta urining', 'fa-circle-xmark text-red-400');
    } finally {
      setBusy(false);
    }
  };
  const close = () => api.getState().closeReportModal();

  return (
    <div id="reportModal" role="dialog" aria-modal="true" aria-labelledby="reportModalTitle" className={`fixed inset-0 z-[500] ${vis ? 'flex' : 'hidden'} items-center justify-center px-4`}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div id="reportModalContent" className={`relative glass rounded-3xl shadow-2xl w-full max-w-sm p-6 transform transition-all duration-200 border border-slate-200 dark:border-slate-700 ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
        <button onClick={close} aria-label={t('Modalni yopish')} className={`${CLOSE_BTN} text-slate-400`}>
          <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-400/30 shrink-0" aria-hidden="true">
            <i className="fa-solid fa-triangle-exclamation text-base" aria-hidden="true" />
          </div>
          <div>
            <h3 id="reportModalTitle" className="text-base font-black text-slate-900 dark:text-white">{t('Muammo bildirish')}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{t('Sayt ishlamayotganini xabar bering')}</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3.5 py-2.5 mb-4 flex items-center gap-2">
          <i className="fa-solid fa-globe text-violet-400 text-xs shrink-0" aria-hidden="true" />
          <span id="reportSiteName" className="font-bold text-sm text-slate-800 dark:text-white truncate">{report?.name || ''}</span>
        </div>
        <div className="space-y-3">
          <div>
            <fieldset>
              <legend className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5" id="reportReasonLabel">{t('Muammo turi')}</legend>
              <div className="grid grid-cols-2 gap-2" id="reportReasonBtns" role="group" aria-labelledby="reportReasonLabel">
                {REASONS.map(([label, r]) => {
                  const on = reason === r;
                  return (
                    <button key={r} type="button" onClick={() => selectReason(r)} aria-pressed="false"
                      className={`reason-btn text-[11px] font-bold py-2 px-3 rounded-xl border ${on ? 'border-amber-400 text-amber-600 bg-amber-50 dark:bg-amber-500/10' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'} hover:border-amber-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-all`}>{t(label)}</button>
                  );
                })}
              </div>
            </fieldset>
          </div>
          <div id="otherReasonWrap" className={`${other ? '' : 'hidden '}overflow-hidden`} style={{ maxHeight: otherOpen ? '200px' : 0, opacity: otherOpen ? 1 : 0, transition: 'max-height .28s cubic-bezier(.4,0,.2,1),opacity .2s', display: other ? 'flex' : undefined }}>
            <label htmlFor="otherReasonText" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('Izoh ')}<span className="text-amber-500" aria-label={t('majburiy')}>*</span></label>
            <textarea ref={taRef} id="otherReasonText" rows={3} value={extra} onChange={e => setExtra(e.target.value)} placeholder={t('Muammoni batafsilroq tushuntiring...')} aria-required="true" className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-700 dark:text-slate-200 placeholder-slate-300 dark:placeholder-slate-600 focus:outline-none focus:border-amber-400 dark:focus:border-amber-500 resize-none transition-all" />
          </div>
        </div>
        <button id="reportSubmitBtn" onClick={submit} disabled={busy} className="w-full mt-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 text-white font-bold rounded-xl py-3.5 md:py-3 transition-all shadow-lg shadow-amber-500/25 active:scale-[0.98] text-sm">
          {busy ? <><i className="fa-solid fa-spinner animate-spin mr-1.5" />{t(' Yuborilmoqda...')}</> : <><i className="fa-solid fa-paper-plane mr-1.5" aria-hidden="true" />{t(' Yuborish')}</>}
        </button>
      </div>
    </div>
  );
}

const INPUT = 'w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-slate-800 dark:text-slate-200 transition-all';
const LABEL = 'block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5';

export function SuggestModal() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const open = useCatalog(s => s.suggestOpen);
  const lang = useCatalog(s => s.lang);
  const [vis, shown] = useAnimOpen(open);
  const [f, setF] = useState({ name: '', url: '', desc: '', contact: '' });
  const [plan, setPlan] = useState<ListingPlan>(DEFAULT_PLAN);
  const paid = plan !== 'free';
  const [step, setStep] = useState<1 | 2>(1);
  // Homiylik rejimi: katalogda bor resurs (karta tugmasidan — direct, yoki 1-qadamda topilgan — found)
  const [sp, setSp] = useState<{ name: string; url: string; found: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  // Yuborilgandan keyin — tasdiqlash oynasi (forma o'rnida)
  const [done, setDone] = useState<{ plan: ListingPlan; sponsor: boolean; name: string; url: string; contact: string } | null>(null);
  // URL maydonidan chiqilganda (yoki "Davom etish"da) noto'g'ri havola xabari ko'rsatiladi
  const [urlTouched, setUrlTouched] = useState(false);
  const [contactBad, setContactBad] = useState<'need' | 'bad' | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const pt = PLAN_TEXT[lang] || PLAN_TEXT.uz;
  const data = useCatalog(s => s.data);
  const prefix = useCatalog(s => s.prefix);
  const uc = checkUrl(f.url);
  const urlBad = urlTouched && f.url.trim() && !uc.ok && 'reason' in uc ? (uc.reason === 'local' ? 'local' as const : 'format' as const) : null;
  // Darhol: nom yoki havola katalogdagi resursga mos kelsa — shu yerning o'zida aytiladi
  const live = step === 1 && !sp && (f.name.trim().length >= 2 || uc.ok) ? findInCatalog(data, f.name, uc.ok ? uc.url : '') : null;
  const liveHref = live ? (() => { const c = data.find(x => x.items.includes(live)); return `${prefix || '/'}?${c ? 'url=' + encodeURIComponent(api.getState().catSlug(c.id)) + '&' : ''}q=${encodeURIComponent(live.n)}`; })() : undefined;
  const promote = (hit: { n: string; u: string }) => {
    setSp({ name: hit.n, url: hit.u, found: true }); setPlan('featured'); setStep(2);
    setTimeout(() => { boxRef.current?.scrollTo({ top: 0 }); boxRef.current?.querySelector<HTMLInputElement>('input[name=plan]:checked')?.focus(); }, 30);
  };
  useEffect(() => {
    if (!open) return;
    // "Topilmadi" sahifasidan: qidirilgan so'z — havola/domen bo'lsa URL maydoniga, aks holda nomga
    const pre = (api.getState().suggestPrefill || '').trim();
    const isUrl = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(pre);
    setF({ name: isUrl ? '' : pre, url: isUrl ? (/^https?:\/\//i.test(pre) ? pre : 'https://' + pre) : '', desc: '', contact: '' });
    setDone(null); setUrlTouched(false); setContactBad(null);
    const direct = api.getState().suggestSponsor;
    if (direct) {
      setF({ name: direct.name, url: direct.url, desc: '', contact: '' });
      setSp({ ...direct, found: false }); setPlan('featured'); setStep(2);
      return;
    }
    setSp(null);
    setPlan(DEFAULT_PLAN);
    setStep(1);
    const tm = setTimeout(() => nameRef.current?.focus(), 150);
    return () => clearTimeout(tm);
  }, [open, api]);
  const close = () => api.getState().closeSuggestModal();
  // 1-qadam → 2-qadam: avval nom va URL tekshiriladi
  const next = () => {
    if (!f.name.trim() || !f.url.trim()) {
      api.getState().showToast('Nomi va URL kiritilishi shart!', 'fa-circle-xmark text-red-400');
      (f.name.trim() ? urlRef : nameRef).current?.focus();
      return;
    }
    if (!uc.ok) { setUrlTouched(true); urlRef.current?.focus(); return; }
    if (uc.url !== f.url.trim()) setF(x => ({ ...x, url: uc.url }));
    // Sayt katalogda bor bo'lsa — qayta taklif o'rniga "homiy qilasizmi?" (faqat pullik tariflar)
    const hit = findInCatalog(api.getState().data, f.name, uc.url);
    if (hit) { setSp({ name: hit.n, url: hit.u, found: true }); setPlan('featured'); }
    else setSp(null);
    setStep(2);
    setTimeout(() => { boxRef.current?.scrollTo({ top: 0 }); boxRef.current?.querySelector<HTMLInputElement>('input[name=plan]:checked')?.focus(); }, 30);
  };
  const back = () => { setSp(null); setPlan(DEFAULT_PLAN); setStep(1); setTimeout(() => nameRef.current?.focus(), 30); };
  const onKey1 = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); next(); } };
  const submit = async () => {
    const s = api.getState();
    const name = f.name.trim();
    let url = f.url.trim();
    const desc = f.desc.trim();
    if (!name || !url) return s.showToast('Nomi va URL kiritilishi shart!', 'fa-circle-xmark text-red-400');
    const cc = checkContact(f.contact);
    if (!cc.ok && (!cc.empty || paid)) { setContactBad(cc.empty ? 'need' : 'bad'); document.getElementById('suggestContact')?.focus(); return; }
    const contact = cc.ok ? cc.value : '';
    setContactBad(null);
    const c = checkUrl(url);
    if (!sp && !c.ok) { setStep(1); setUrlTouched(true); return; }
    if (c.ok) url = c.url;
    setBusy(true);
    try {
      if (!(await postSuggestion(sp ? { name: sp.name, url: sp.url, desc, contact, plan, existing: true } : { name, url, desc, contact, plan })).ok) throw new Error('suggest');
      setDone({ plan, sponsor: !!sp, name: sp ? sp.name : name, url: sp ? sp.url : url, contact });
      boxRef.current?.scrollTo({ top: 0 });
    } catch (e) {
      s.showToast('Xato yuz berdi, qayta urining', 'fa-circle-xmark text-red-400');
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div id="suggestModal" role="dialog" aria-modal="true" aria-labelledby="suggestModalTitle" className={`fixed inset-0 z-[500] ${vis ? 'flex' : 'hidden'} items-center justify-center px-4`}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div id="suggestModalContent" ref={boxRef} className={`relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-sm ${step === 1 || done ? 'md:max-w-[520px]' : 'md:max-w-[700px]'} p-6 transform transition-all duration-200 border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
        <button onClick={close} aria-label={t('Modalni yopish')} className={`${CLOSE_BTN} text-slate-400 shrink-0`}>
          <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
        </button>
        {done ? <SubmitDone lang={lang} plan={done.plan} sponsor={done.sponsor} name={done.name} url={done.url} contact={done.contact} onClose={close}
          onAgain={done.sponsor ? undefined : () => { setDone(null); setSp(null); setPlan(DEFAULT_PLAN); setStep(1); setUrlTouched(false); setF({ name: '', url: '', desc: '', contact: f.contact }); setTimeout(() => nameRef.current?.focus(), 30); }} /> : <>
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${sp ? 'from-amber-400 to-orange-500 shadow-amber-400/30' : 'from-emerald-400 to-teal-500 shadow-emerald-400/30'} flex items-center justify-center text-white shadow-lg shrink-0`} aria-hidden="true">
            <i className={`fa-solid ${sp ? 'fa-rocket' : 'fa-lightbulb'} text-base`} aria-hidden="true" />
          </div>
          <div>
            <h3 id="suggestModalTitle" className="text-base font-black text-slate-900 dark:text-white">{sp ? pt.spTitle : t('Resurs taklif qilish')}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{sp ? pt.spSub : t("Foydali saytni hamjamiyatga qo'shing")}</p>
          </div>
        </div>
        {sp && !sp.found ? null : <div className="mb-4"><PlanSteps lang={lang} step={step} onBack={back} /></div>}
        <div className="space-y-3.5" hidden={step !== 1} onKeyDown={onKey1}>
          <div className="grid gap-3.5 md:grid-cols-2">
          <div>
            <label htmlFor="suggestName" className={LABEL}>{t('Sayt / Ilova nomi ')}<span className="text-red-400" aria-label={t('majburiy')}>*</span></label>
            <input ref={nameRef} type="text" id="suggestName" aria-required="true" value={f.name} onChange={set('name')} className={INPUT} placeholder={t('Masalan: Zoodpay')} />
          </div>
          <div>
            <label htmlFor="suggestUrl" className={LABEL}>{t('URL manzil ')}<span className="text-red-400" aria-label={t('majburiy')}>*</span></label>
            <input ref={urlRef} type="url" id="suggestUrl" aria-required="true" aria-invalid={!!urlBad} value={f.url} onChange={set('url')} onBlur={() => setUrlTouched(true)} className={INPUT} placeholder="https://..." />
          </div>
          </div>
          <UrlHint lang={lang} bad={urlBad} found={live ? { name: live.n } : null} viewHref={liveHref} onPromote={live ? () => promote(live) : undefined} />
          <div>
            <label htmlFor="suggestDesc" className={LABEL}>{t('Qisqacha tavsif')}</label>
            <input type="text" id="suggestDesc" value={f.desc} onChange={set('desc')} className={INPUT} placeholder={t('Bu sayt nima uchun foydali?')} />
          </div>
          <PlanNext lang={lang} onClick={next} />
        </div>
        <div className="space-y-3.5" hidden={step !== 2}>
          <PlanSummary lang={lang} name={sp ? sp.name : f.name.trim()} url={sp ? sp.url : f.url.trim()} onEdit={sp && !sp.found ? undefined : back} found={!!sp} />
          {sp?.found ? <p className="pp-ask">{pt.existsAsk}</p> : null}
          <PlanPicker lang={lang} plan={plan} onChange={setPlan} paidOnly={!!sp} />
          <div>
            <label htmlFor="suggestContact" className={LABEL}>{paid ? <>{pt.contactReq} <span className="text-red-400" aria-label={t('majburiy')}>*</span></> : pt.contactOpt}</label>
            <input type="text" id="suggestContact" inputMode="email" autoComplete="email" aria-invalid={!!contactBad} value={f.contact}
              onChange={e => { setF({ ...f, contact: e.target.value }); if (contactBad && checkContact(e.target.value).ok) setContactBad(null); }}
              onBlur={() => { const c = checkContact(f.contact); setContactBad(!c.ok && !c.empty ? 'bad' : null); }} className={INPUT} placeholder={pt.contactPh} />
            {contactBad ? <p className="pp-url-bad" role="alert"><i className="fa-solid fa-circle-exclamation" aria-hidden="true" /><span>{contactBad === 'need' ? pt.needContact : pt.contactBad}</span></p> : null}
          </div>
          <PlanSubmit lang={lang} plan={plan} busy={busy} sending={t(' Yuborilmoqda...').trim()} onClick={submit} />
          {sp ? (sp.found ? <button type="button" className="pp-back" onClick={close}>{pt.noThanks}</button> : null)
            : <button type="button" className="pp-back" onClick={back}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{PLAN_TEXT[lang].back}</button>}
          {sp ? null : <p className="text-[10px] text-slate-400 text-center leading-relaxed">{t("Taklifingiz ko'rib chiqilgach, ma'qullansa katalogga qo'shiladi")}</p>}
        </div>
        </>}
      </div>
    </div>
  );
}

/** Bir saytga bir nechta qo'llanma bo'lsa — ro'yxat oynasi (asl window.openGuides → #gdModal) */
export function GuidesModal() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const gm = useCatalog(s => s.guidesModal);
  const guideByHost = useCatalog(s => s.guideByHost);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!gm) return;
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') api.getState().closeGuides(); };
    document.addEventListener('keydown', onEsc);
    boxRef.current?.querySelector('a')?.focus();
    return () => document.removeEventListener('keydown', onEsc);
  }, [gm, api]);
  if (!gm) return null;
  const list = guideByHost.get(gm.host) || [];
  const h = (slug?: string) => guidesHref({ prefix, guideDrafts }, slug);
  return (
    <div id="gdModal" className="gd-back" onClick={e => { if (e.target === e.currentTarget) api.getState().closeGuides(); }}>
      <div className="gd-box" role="dialog" aria-modal="true" aria-labelledby="gdTitle" ref={boxRef}>
        <div className="gd-head"><div><b id="gdTitle"><i className="fa-solid fa-book-open" style={{ color: '#8b5cf6', marginRight: 6 }} aria-hidden="true" />{t(`${gm.name} — qo'llanmalar`)}</b><small>{t("Shu sayt orqali bajariladigan ishlar, qadamma-qadam")}</small></div>
          <button className="gd-x" aria-label={t('Yopish')} onClick={() => api.getState().closeGuides()}><i className="fa-solid fa-xmark" /></button></div>
        <ul className="gd-list">{list.map(g => (
          <li key={g.slug}><a href={h(g.slug)}><span>{g.title}{g.duration ? <small><i className="fa-solid fa-clock" aria-hidden="true" /> {t(g.duration)}</small> : null}</span><i className="fa-solid fa-arrow-right ar" aria-hidden="true" /></a></li>
        ))}</ul>
        <a className="gd-all" href={h()}><i className="fa-solid fa-list" aria-hidden="true" />{t(" Barcha qo'llanmalar →")}</a></div>
    </div>
  );
}
