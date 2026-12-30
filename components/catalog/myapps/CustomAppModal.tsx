'use client';
// Shaxsiy resurs qo'shish/tahrirlash oynasi (asl index.html #caModal + render.js → caToggle, caMultiChange, caAddUrl,
// openCustomModal, openEditModal, closeCustomModal, saveCustomApp, deleteCustomApp) va shaxsiy ro'yxatning umumiy
// oynalari: o'chirishni tasdiqlash, bloklangan havolalar (_multiBlocked), papka oynasi (_fdDialog), "Qaysi papkaga?"
// menyusi (openMoveFolder), kartochka "⋯" menyusi (_mcMenu). Kartalar istalgan bo'limda (saqlanganlar, qidiruv) bo'lgani
// uchun hammasi shu doim o'rnatilgan komponentda.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCatalog, useCatalogApi, type CatalogState } from '@/lib/catalog/store';
import { useAnimOpen } from '@/lib/catalog/hooks';
import { getDomain, safeParse, unEnt } from '@/lib/catalog/util';
import { listsUi, nextN, useLists, USER_COLS_KEY, type Collection } from '@/lib/catalog/lists';
import type { Item } from '@/lib/types';
import { DEFAULT_COLLECTIONS } from '../collections/data';
import { DeleteConfirm } from './dialogs';
import { locked, openAccount } from '@/lib/account/gate';
import { deleteMyFolder, folderById, folderItems, folderOf, moveApp, openItemUrls, openMoveFolder, openMyFolder, openNewFolder, openUrls, renameMyFolder, shareMyFolder } from './actions';

const CA_MAX_URLS = 10;
const TOG_BASE = 'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all ';
const TOG_OFF = 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500';
const TOG_ON = {
  web: 'border-violet-400 bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
  android: 'border-emerald-400 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
  ios: 'border-slate-600 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
};
const INPUT = 'w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all';
const LABEL = 'block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5';

type Plat = 'web' | 'android' | 'ios';
type Ca = {
  n: number; edit: string; name: string; desc: string; url: string; aUrl: string; iUrl: string;
  on: Record<Plat, boolean>; multi: boolean; extras: { id: number; v: string }[]; folder: string; folderShown: boolean;
};
const blank = (): Ca => ({ n: nextN(), edit: '', name: '', desc: '', url: '', aUrl: '', iUrl: '', on: { web: true, android: false, ios: false }, multi: false, extras: [], folder: '', folderShown: false });

function CaModal({ reg }: { reg: (open: (ca: Ca) => void) => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const myFolders = useCatalog(s => s.myFolders);
  const [ca, setCa] = useState<Ca>(blank);
  const [open, setOpen] = useState(false);
  const [vis, shown] = useAnimOpen(open);
  const nameRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const extraBox = useRef<HTMLDivElement>(null);
  const [focusExtra, setFocusExtra] = useState(0);

  useEffect(() => { reg(c => { setCa(c); setOpen(true); }); }, [reg]);
  useEffect(() => { if (open && vis) nameRef.current?.focus(); }, [open, vis, ca.n]);
  useEffect(() => {
    if (!focusExtra) return;
    extraBox.current?.querySelector<HTMLInputElement>(`[data-x="${focusExtra}"]`)?.focus();
  }, [focusExtra]);

  const set = (p: Partial<Ca>) => setCa(c => ({ ...c, ...p }));
  const close = () => setOpen(false);
  const toggle = (k: Plat) => setCa(c => ({ ...c, on: { ...c.on, [k]: !c.on[k] } }));
  const addUrl = () => {
    if (ca.extras.length >= CA_MAX_URLS - 1) return api.getState().showToast(`Ko'pi bilan ${CA_MAX_URLS} ta havola`, 'fa-triangle-exclamation text-amber-500');
    const id = nextN();
    setCa(c => ({ ...c, extras: [...c.extras, { id, v: '' }] }));
    setFocusExtra(id);
  };
  // "Bir nechta havola" belgisi: avval asosiy havola kiritilishi kerak; belgi olinsa qo'shimchalar tozalanadi
  const multiChange = (checked: boolean) => {
    if (checked) {
      if (!ca.url.trim()) {
        urlRef.current?.focus();
        return api.getState().showToast('Avval birinchi havolani kiriting', 'fa-triangle-exclamation text-amber-500');
      }
      if (!ca.extras.length) { const id = nextN(); set({ multi: true, extras: [{ id, v: '' }] }); setFocusExtra(id); }
      else set({ multi: true });
    } else set({ multi: false, extras: [] });
  };

  const save = () => {
    const s = api.getState();
    const n = ca.name.trim();
    let u = ca.url.trim();
    const d = ca.desc.trim();
    let aUrl = ca.aUrl.trim();
    let iUrl = ca.iUrl.trim();
    const editName = ca.edit.trim();
    const extraRaw = ca.multi ? ca.extras.map(x => x.v.trim()).filter(Boolean) : [];

    if (!n) return s.showToast('Nomi kiritilishi shart!', 'fa-circle-xmark text-red-500');
    if (!u && extraRaw.length) u = extraRaw.shift()!;
    if (!u && !aUrl && !iUrl) return s.showToast('Kamida bitta URL kiritilishi shart!', 'fa-circle-xmark text-red-500');

    // URL tozalash va xavfli protokollarni bloklash
    const fixUrl = (x: string) => {
      if (!x) return '';
      x = x.trim();
      // javascript:, data:, vbscript: va boshqa xavfli protokollarni rad etish
      if (/^(javascript|data|vbscript|blob):/i.test(x)) return '';
      if (!x.startsWith('http://') && !x.startsWith('https://')) x = 'https://' + x;
      // Minimal URL tekshiruvi
      try { new URL(x); } catch (e) { return ''; }
      return x;
    };
    u = fixUrl(u); aUrl = fixUrl(aUrl); iUrl = fixUrl(iUrl);
    const extra = extraRaw.map(fixUrl);
    if (extra.some(x => !x)) return s.showToast("Qo'shimcha havolalardan biri noto'g'ri formatda!", 'fa-circle-xmark text-red-500');
    const ul = [...new Set(extra)].filter(x => x !== u).slice(0, CA_MAX_URLS - 1);
    const setUl = (o: Item) => { if (u && ul.length) o.ul = ul; else delete o.ul; };

    // fixUrl dan keyin qayta tekshirish
    if (!u && !aUrl && !iUrl) return s.showToast("URL noto'g'ri formatda!", 'fa-circle-xmark text-red-500');

    const applyFolder = (item: Item) => {
      const f = ca.folderShown && ca.folder ? folderById(s, ca.folder) : null;
      if (f) { item.f = f.id; item.fn = f.name; } else { delete item.f; delete item.fn; }
    };
    const tags = ['shaxsiy'];
    if (u) tags.push('web');
    if (aUrl || iUrl) tags.push('mobil');
    let apps = s.customApps;

    if (editName) {
      const idx = apps.findIndex(a => a.n === editName);
      if (idx === -1) return;
      if (n !== editName && apps.find(a => a.n.toLowerCase() === n.toLowerCase()))
        return s.showToast('Bu nomdagi ilova allaqachon bor!', 'fa-triangle-exclamation text-amber-500');
      const updated: Item = { ...apps[idx], n, u, d, t: tags, isCustom: true };
      applyFolder(updated);
      if (aUrl) updated.androidUrl = aUrl; else delete updated.androidUrl;
      if (iUrl) updated.iosUrl = iUrl; else delete updated.iosUrl;
      setUl(updated);
      apps = apps.map((a, i) => (i === idx ? updated : a));
      if (n !== editName) {
        const favorites = s.favorites.map(f => (f === editName ? n : f));
        try { localStorage.setItem('lh_favs', JSON.stringify(favorites)); } catch (e) { /* */ }
        api.setState({ favorites });
      }
    } else {
      if (apps.find(a => a.n.toLowerCase() === n.toLowerCase()))
        return s.showToast('Bu nomdagi ilova allaqachon bor!', 'fa-triangle-exclamation text-amber-500');
      const newItem: Item = { n, u, d, t: tags, isCustom: true };
      applyFolder(newItem);
      if (aUrl) newItem.androidUrl = aUrl;
      if (iUrl) newItem.iosUrl = iUrl;
      setUl(newItem);
      apps = [newItem, ...apps];
    }
    s.saveCustomApps(apps);
    close();
    s.showToast(editName ? 'Muvaffaqiyatli yangilandi!' : "Ilova muvaffaqiyatli qo'shildi!");
    if (api.getState().activeCat !== 'my_apps') api.getState().setCat('my_apps');
  };

  const edit = !!ca.edit;
  return (
    <div id="caModal" role="dialog" aria-modal="true" aria-labelledby="caModalTitle" className={`fixed inset-0 z-[500] ${vis ? 'flex' : 'hidden'} items-center justify-center px-4`}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div id="caModalContent" className={`relative glass rounded-3xl shadow-2xl w-full max-w-sm p-6 max-h-[92vh] overflow-y-auto transform transition-all duration-200 border border-slate-200 dark:border-slate-700 ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 id="caModalTitle" className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            {edit
              ? <><i className="fa-solid fa-pen text-blue-500" />{t(' Tahrirlash')}</>
              : <><i className="fa-solid fa-circle-plus text-violet-500" aria-hidden="true" />{t(' Yangi resurs')}</>}
          </h3>
          <button onClick={close} aria-label={t('Modalni yopish')} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center shrink-0">
            <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Nomi */}
          <div>
            <label htmlFor="caName" className={LABEL}>{t('Nomi ')}<span className="text-red-400" aria-label={t('majburiy')}>*</span></label>
            <input ref={nameRef} type="text" id="caName" maxLength={50} placeholder={t('Masalan: Mening blogim')} aria-required="true" value={ca.name} onChange={e => set({ name: e.target.value })} className={INPUT} />
          </div>
          {/* Tavsif */}
          <div>
            <label htmlFor="caDesc" className={LABEL}>{t('Qisqacha tavsif')}</label>
            <input type="text" id="caDesc" maxLength={80} placeholder={t('Bu resurs haqida...')} value={ca.desc} onChange={e => set({ desc: e.target.value })} className={INPUT} />
          </div>
          {/* Platform toggles */}
          <div>
            <p id="caPlatformLabel" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t('Platform')}</p>
            <div className="flex gap-2" role="group" aria-labelledby="caPlatformLabel">
              <button id="caToggleWeb" onClick={() => toggle('web')} aria-pressed={ca.on.web} className={TOG_BASE + (ca.on.web ? TOG_ON.web : TOG_OFF)}>
                <i className="fa-solid fa-globe text-[11px]" aria-hidden="true" />{t(' Veb')}
              </button>
              <button id="caToggleAndroid" onClick={() => toggle('android')} aria-pressed={ca.on.android} className={TOG_BASE + (ca.on.android ? TOG_ON.android : TOG_OFF)}>
                <i className="fa-brands fa-android text-[11px]" aria-hidden="true" /> Android
              </button>
              <button id="caToggleIos" onClick={() => toggle('ios')} aria-pressed={ca.on.ios} className={TOG_BASE + (ca.on.ios ? TOG_ON.ios : TOG_OFF)}>
                <i className="fa-brands fa-apple text-[11px]" aria-hidden="true" /> iOS
              </button>
            </div>
          </div>
          {/* URL fields */}
          <div id="caWebField" className={ca.on.web ? undefined : 'hidden'}>
            <label htmlFor="caUrl" className={LABEL}>
              <i className="fa-solid fa-globe text-blue-400 mr-1 text-[10px]" aria-hidden="true" />{t(' Veb-sayt URL ')}<span className="text-red-400" aria-label={t('majburiy')}>*</span>
            </label>
            <input ref={urlRef} type="url" id="caUrl" placeholder="https://sayt.uz" aria-required="true" value={ca.url} onChange={e => set({ url: e.target.value })} className={INPUT} />
            {/* Qo'shimcha havolalar: belgi qo'yilsa ochiladi; kartochka bosilganda hammasi birdan ochiladi */}
            <label htmlFor="caMulti" className="mt-2.5 flex items-center gap-3 cursor-pointer select-none rounded-xl px-3 py-2.5 bg-violet-50/60 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20">
              <input type="checkbox" id="caMulti" checked={ca.multi} onChange={e => multiChange(e.target.checked)} className="peer sr-only" />
              <span aria-hidden="true" className="relative w-9 h-5 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600 transition-colors peer-checked:bg-violet-500 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500/40 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
              <span className="text-[12px] leading-tight text-slate-500 dark:text-slate-400"><b className="text-slate-700 dark:text-slate-200">{t('Bir nechta havola')}</b>{t(' · birdan ochiladi')}</span>
            </label>
            <div id="caMultiBox" className={ca.multi ? undefined : 'hidden'}>
              <div id="caExtraUrls" ref={extraBox} className="space-y-2 mt-2">
                {ca.extras.map(x => (
                  <div key={x.id} className="flex gap-2 items-center">
                    <input type="url" data-x={x.id} className="ca-extra-url w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all" placeholder="https://..." aria-label={t("Qo'shimcha havola")}
                      value={x.v} onChange={e => { const v = e.target.value; setCa(c => ({ ...c, extras: c.extras.map(y => (y.id === x.id ? { ...y, v } : y)) })); }} />
                    <button type="button" onClick={() => setCa(c => ({ ...c, extras: c.extras.filter(y => y.id !== x.id) }))} className="shrink-0 w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center" aria-label={t('Havolani olib tashlash')}><i className="fa-solid fa-xmark text-sm" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
              <button type="button" id="caAddUrlBtn" onClick={addUrl}
                className={`mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 border-dashed border-violet-300 dark:border-violet-500/40 text-violet-500 dark:text-violet-400 text-xs font-bold hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-all${ca.extras.length >= CA_MAX_URLS - 1 ? ' hidden' : ''}`}>
                <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />{t(" Yana havola qo'shish")}
              </button>
            </div>
          </div>
          <div id="caAndroidField" className={ca.on.android ? undefined : 'hidden'}>
            <label htmlFor="caAndroidUrl" className={LABEL}>
              <i className="fa-brands fa-android text-emerald-500 mr-1 text-[10px]" aria-hidden="true" /> Google Play URL
            </label>
            <input type="url" id="caAndroidUrl" placeholder="https://play.google.com/store/apps/details?id=..." value={ca.aUrl} onChange={e => set({ aUrl: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-slate-800 dark:text-slate-200 transition-all" />
          </div>
          <div id="caIosField" className={ca.on.ios ? undefined : 'hidden'}>
            <label htmlFor="caIosUrl" className={LABEL}>
              <i className="fa-brands fa-apple text-slate-600 mr-1 text-[10px]" aria-hidden="true" /> App Store URL
            </label>
            <input type="url" id="caIosUrl" placeholder="https://apps.apple.com/app/..." value={ca.iUrl} onChange={e => set({ iUrl: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500/30 text-slate-800 dark:text-slate-200 transition-all" />
          </div>
          {/* Papka (faqat papkalar bo'lsa ko'rinadi) */}
          <div id="caFolderField" className={ca.folderShown ? undefined : 'hidden'}>
            <label htmlFor="caFolder" className={LABEL}>
              <i className="fa-solid fa-folder text-violet-400 mr-1 text-[10px]" aria-hidden="true" />{t(' Papka')}
            </label>
            <select id="caFolder" value={ca.folder} onChange={e => set({ folder: e.target.value })} className={INPUT}>
              <option value="">{t("Asosiy ro'yxat")}</option>
              {myFolders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        </div>

        <input type="hidden" id="caEditName" value={ca.edit} readOnly />
        <button onClick={save} className="w-full mt-5 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3.5 transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98] text-sm">
          <i className="fa-solid fa-floppy-disk mr-1.5 text-[12px]" aria-hidden="true" /> <span id="caSaveTxt">{t(edit ? 'Yangilash' : 'Saqlash')}</span>
        </button>
      </div>
    </div>
  );
}

/** Brauzer qolgan oynalarni bloklasa: ruxsat berish yo'li + har birini qo'lda ochish (asl _multiBlocked) */
function MultiBlocked() {
  const t = useCatalog(s => s.t);
  const multi = useLists(s => s.multi);
  const [done, setDone] = useState<Record<string, true>>({});
  useEffect(() => { setDone({}); }, [multi]);
  if (!multi) return null;
  const { blocked } = multi;
  const isMob = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  // Har bir gap bitta matn bo'lagi — /ru/ va /en/ da lug'at (i18n/spa.json) butunligicha tarjima qiladi
  const how = isMob
    ? 'Hammasi birdan ochilishi uchun brauzer sozlamalarida elink.uz uchun qalqib chiquvchi oynalarga (pop-up) ruxsat bering.'
    : 'Hammasi birdan ochilishi uchun manzil satridagi bloklangan oyna belgisini bosing va elink.uz uchun doim ruxsat bering. Bu bir marta qilinadi.';
  const close = () => listsUi.setState({ multi: null });
  return (
    <div id="multiOpenModal" className="fixed inset-0 z-[600] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div className="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-sm p-6 border border-slate-200 dark:border-slate-700 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center shrink-0" aria-hidden="true"><i className="fa-solid fa-window-restore text-amber-500 text-lg" /></div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">{t(`${blocked.length} ta havola ochilmadi`)}</h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">{t('Brauzer bir bosishda faqat bitta oyna ochishga ruxsat berdi.')}</p>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">{t(how)}</p>
          </div>
        </div>
        <div className="space-y-2 my-4">
          {blocked.map(u => (
            <button key={u} type="button" title={u}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 text-left hover:border-violet-400 transition-colors${done[u] ? ' opacity-50' : ''}`}
              onClick={() => { const w = window.open(u, '_blank'); if (w) w.opener = null; setDone(d => ({ ...d, [u]: true })); }}>
              <i className={done[u] ? 'fa-solid fa-check text-emerald-500 text-[11px]' : 'fa-solid fa-arrow-up-right-from-square text-violet-500 text-[11px]'} aria-hidden="true" />
              <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200 truncate">{getDomain(u) || u}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2.5">
          <button onClick={close} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">{t('Yopish')}</button>
          <button onClick={() => { close(); const left = openUrls(blocked); if (left.length) listsUi.setState({ multi: { blocked: left, n: nextN() } }); }}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-sm font-bold shadow-lg shadow-violet-500/25 active:scale-[0.97]"><i className="fa-solid fa-layer-group mr-1.5 text-xs" aria-hidden="true" />{t('Qayta ochish')}</button>
        </div>
      </div>
    </div>
  );
}

/** Kichik oyna: nom so'rash (yangi papka / nomini o'zgartirish) yoki papkani o'chirish (asl _fdDialog) */
function FdDialog() {
  const t = useCatalog(s => s.t);
  const fd = useLists(s => s.fd);
  const [val, setVal] = useState('');
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!fd) return;
    setVal(fd.value || '');
    requestAnimationFrame(() => { inp.current?.focus(); inp.current?.select(); });
  }, [fd]);
  if (!fd) return null;
  const close = () => listsUi.setState({ fd: null });
  const go = (v: string) => { const r = fd.cb(v); if (r !== false) close(); };
  const n = fd.choiceN || 0;
  return (
    <div id="fdDialog" className="fixed inset-0 z-[650] flex items-center justify-center px-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div className="fd-dlg">
        <h3 className="fd-dlg-t"><i className={`fa-solid ${fd.icon}`} aria-hidden="true" />{t(' ' + fd.title)}</h3>
        {fd.text ? <p className="fd-dlg-s">{t(fd.text)}</p> : null}
        {fd.input ? <input ref={inp} id="fdDlgIn" type="text" maxLength={40} className="fd-in" value={val} placeholder={t("Masalan: O'qish uchun")}
          onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') go(val.trim()); if (e.key === 'Escape') close(); }} /> : null}
        {n ? (
          <div className="fd-choice">
            <button className="fd-choice-b" onClick={() => go('keep')}><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" /><span><b>{t("Faqat papkani o'chirish")}</b><small>{t(`${n} ta resurs "Asosiy ro'yxat"ga o'tadi`)}</small></span></button>
            <button className="fd-choice-b fd-choice-danger" onClick={() => go('all')}><i className="fa-solid fa-trash-can" aria-hidden="true" /><span><b>{t("Papka va ichidagilarni o'chirish")}</b><small>{t(`${n} ta resurs ham o'chadi`)}</small></span></button>
          </div>
        ) : null}
        <div className="fd-dlg-btns">
          <button className="fd-btn fd-btn-ghost" onClick={close}>{t('Bekor qilish')}</button>
          <button className={`fd-btn ${fd.danger ? 'fd-btn-dangerfill' : 'fd-btn-main'}`} id="fdDlgOk" style={n ? { display: 'none' } : undefined}
            onClick={() => go(fd.input ? val.trim() : 'ok')}>{t(fd.ok)}</button>
        </div>
      </div>
    </div>
  );
}

/** Menyuni tugma yoniga joylash (o'lchami bilib bo'lingach) */
function usePlace(anchor: HTMLElement | null, calc: (r: DOMRect, mw: number, mh: number) => { top: number; left: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    if (!anchor || !ref.current) { setPos(null); return; }
    setPos(calc(anchor.getBoundingClientRect(), ref.current.offsetWidth, ref.current.offsetHeight));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor]);
  return [ref, pos] as const;
}

/** "Qaysi papkaga?" (asl openMoveFolder) */
function MoveMenu() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const move = useLists(s => s.move);
  const myFolders = useCatalog(s => s.myFolders);
  const cur = useCatalog(s => (move ? folderOf(s, s.customApps.find(x => x.n === move.name)) : null));
  const [ref, pos] = usePlace(move ? move.anchor : null, (r, mw, mh) => ({
    left: Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)),
    top: r.bottom + mh + 8 < window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - mh - 6),
  }));
  useEffect(() => {
    if (!move) return;
    let off: (e: MouseEvent) => void = () => {};
    const tm = setTimeout(() => {
      off = e => { if (!ref.current?.contains(e.target as Node)) { listsUi.setState({ move: null }); document.removeEventListener('click', off, true); } };
      document.addEventListener('click', off, true);
    }, 0);
    return () => { clearTimeout(tm); document.removeEventListener('click', off, true); };
  }, [move, ref]);
  if (!move) return null;
  const name = move.name;
  const pick = (fid: string | null) => { listsUi.setState({ move: null }); moveApp(api, name, fid); };
  const opt = (fid: string | null, label: string, ic: string) => (
    <button key={fid || ''} role="menuitem" className={`fd-menu-i ${fid === cur ? 'on' : ''}`} data-fid={fid || ''} onClick={e => { e.stopPropagation(); pick(fid); }}>
      <i className={`fa-solid ${ic}`} aria-hidden="true" /><span>{label}</span>{fid === cur ? <i className="fa-solid fa-check fd-menu-ok" aria-hidden="true" /> : null}
    </button>
  );
  return (
    <div ref={ref} id="fdMoveMenu" data-for={name} className="fd-menu" role="menu" style={pos || undefined}>
      <p className="fd-menu-h">{t('Qaysi papkaga?')}</p>
      {opt(null, t("Asosiy ro'yxat"), 'fa-bars-staggered')}
      {myFolders.map(f => opt(f.id, f.name, 'fa-folder'))}
      <button role="menuitem" className="fd-menu-i fd-menu-new" data-new="1" onClick={e => { e.stopPropagation(); listsUi.setState({ move: null }); openNewFolder(api, fid => moveApp(api, name, fid)); }}>
        <i className="fa-solid fa-folder-plus" aria-hidden="true" /><span>{t('Yangi papka...')}</span>
      </button>
    </div>
  );
}

/** Kartochka amallari: bitta "⋯" tugma ichida (asl _mcMenu) */
function McMenu() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const mc = useLists(s => s.mc);
  const isFav = useCatalog(s => !!mc && s.favorites.includes(mc.name));
  const [ref, pos] = usePlace(mc ? mc.anchor : null, (r, mw, mh) => {
    let top = r.bottom + 4; if (top + mh > innerHeight - 8) top = r.top - mh - 4;
    return { top: Math.max(8, top), left: Math.max(8, Math.min(r.right - mw, innerWidth - mw - 8)) };
  });
  useEffect(() => {
    if (!mc) return;
    ref.current?.querySelector<HTMLElement>('.mc-mi')?.focus();
    const done = () => listsUi.setState({ mc: null });
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) done(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { done(); mc.anchor.focus(); } };
    const tm = setTimeout(() => {
      document.addEventListener('click', close, true); document.addEventListener('keydown', esc); addEventListener('scroll', close, true);
    }, 0);
    return () => { clearTimeout(tm); document.removeEventListener('click', close, true); document.removeEventListener('keydown', esc); removeEventListener('scroll', close, true); };
  }, [mc, ref]);
  if (!mc) return null;
  const n = mc.name, btn = mc.anchor;
  const fid = mc.folder;
  const items: [string, string, () => void, string?][] = fid ? [
    ['fa-solid fa-folder-open', 'Papkani ochish', () => openMyFolder(api, fid)],
    ...(folderItems(api.getState(), fid).length ? [['fa-solid fa-share-nodes', 'Papkani ulashish', () => shareMyFolder(api, fid)] as [string, string, () => void]] : []),
    ['fa-solid fa-pen', "Nomini o'zgartirish", () => renameMyFolder(api, fid)],
    ['fa-solid fa-trash', "Papkani o'chirish", () => deleteMyFolder(api, fid), 'mc-mi-del'],
  ] : [
    ['fa-' + (isFav ? 'solid' : 'regular') + ' fa-heart', isFav ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo’shish', () => api.getState().toggleFav(n)],
    ['fa-solid fa-folder-open', 'Papkaga ko’chirish', () => openMoveFolder(api, n, btn)],
    ['fa-solid fa-pen', 'Tahrirlash', () => api.getState().ext.openEditModal?.(n)],
    ['fa-solid fa-trash', 'O’chirish', () => api.getState().ext.deleteCustomApp?.(n), 'mc-mi-del'],
  ];
  return (
    <div ref={ref} className="mc-menu" role="menu" style={pos || undefined}>
      {items.map(([ic, label, fn, cls]) => (
        <button key={label} type="button" role="menuitem" className={'mc-mi' + (cls ? ' ' + cls : '')} onClick={e => { e.stopPropagation(); listsUi.setState({ mc: null }); fn(); }}>
          <i className={ic} aria-hidden="true" /><span>{t(label)}</span>
        </button>
      ))}
    </div>
  );
}

function DelApp() {
  const api = useCatalogApi();
  const del = useLists(s => s.delApp);
  if (!del) return null;
  const name = del.name;
  return (
    <DeleteConfirm key={del.n} title="O'chirib tashlaysizmi?" name={name} suffix=" shaxsiy ro'yxatingizdan o'chiriladi"
      onGone={() => { if (listsUi.getState().delApp === del) listsUi.setState({ delApp: null }); }}
      onConfirm={() => {
        const s = api.getState();
        const favorites = s.favorites.filter(n => n !== name);
        try { localStorage.setItem('lh_favs', JSON.stringify(favorites)); } catch (e) { /* */ }
        api.setState({ favorites });
        s.saveCustomApps(s.customApps.filter(a => a.n !== name));
        s.showToast("Ilova o'chirildi", 'fa-trash text-red-500');
      }} />
  );
}

/** Foydalanuvchi tavsiyalari (lh_collections) — menyudagi "Tavsiyalar" soni uchun ham kerak */
function useUserCollections(api: ReturnType<typeof useCatalogApi>, hydrated: boolean) {
  useEffect(() => {
    if (!hydrated) return;
    let cols = safeParse<Collection[]>(USER_COLS_KEY, []);
    if (!Array.isArray(cols)) cols = [];
    listsUi.setState({ userCols: cols });
    return listsUi.subscribe((s, p) => {
      if (s.userCols !== p.userCols) api.setState({ collectionsCount: DEFAULT_COLLECTIONS.length + s.userCols.length });
    });
  }, [api, hydrated]);
  useEffect(() => {
    if (hydrated) api.setState({ collectionsCount: DEFAULT_COLLECTIONS.length + listsUi.getState().userCols.length });
  }, [api, hydrated]);
}

export default function CustomAppModal() {
  const api = useCatalogApi();
  const hydrated = useCatalog(s => s.hydrated);
  const openRef = useRef<(ca: Ca) => void>(() => {});
  useUserCollections(api, hydrated);

  useEffect(() => {
    const st = () => api.getState();
    const folderSel = (s: CatalogState, id: string | null) => (id && folderById(s, id) ? id : '');
    api.getState().setExt({
      openCustomModal: () => {
        if (locked()) return openAccount();
        const s = st();
        openRef.current({ ...blank(), folderShown: s.myFolders.length > 0, folder: folderSel(s, s.activeCat === 'my_apps' ? s.myFolderOpen : null) });
      },
      openEditModal: name => {
        const s = st();
        const app = s.customApps.find(a => a.n === name);
        if (!app) return;
        const hasWeb = app.t?.includes('web') || app.u;
        const ul = hasWeb && Array.isArray(app.ul) && app.ul.length ? (app.ul as unknown[]).map(x => ({ id: nextN(), v: String(x || '') })) : [];
        openRef.current({
          ...blank(), edit: app.n, name: app.n, desc: unEnt(app.d || ''),
          folderShown: s.myFolders.length > 0, folder: folderSel(s, folderOf(s, app)),
          url: hasWeb ? app.u || '' : '', multi: ul.length > 0, extras: ul,
          // asl openEditModal: veb maydoni doim ochiq qoladi
          on: { web: true, android: !!app.androidUrl, ios: !!app.iosUrl },
          aUrl: app.androidUrl || '', iUrl: app.iosUrl || '',
        });
      },
      deleteCustomApp: name => listsUi.setState({ delApp: { name, n: nextN() } }),
      openMoveFolder: (name, anchor) => openMoveFolder(api, name, anchor),
      openItemUrls: name => openItemUrls(api, name),
    });
  }, [api]);

  return (
    <>
      <CaModal reg={o => { openRef.current = o; }} />
      <DelApp />
      <MultiBlocked />
      <FdDialog />
      <MoveMenu />
      <McMenu />
    </>
  );
}
