'use client';
// Ro'yxat tuzish va ulashish (asl builder.js → openListBuilderModal, builderCardClick, filterBuilderItems, builderSelectAll,
// toggleBuilderAddForm/addBuilderCustomItem/removeBuilderCustomItem, openBuilderShareStep, generateBuilderLink,
// copyBuilderLink, nativeBuilderShare, shareVia, toggleBuilderQr). Doim o'rnatilgan; ext.openListBuilderModal ni beradi.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '@/lib/types';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { SEARCH } from '@/lib/catalog/search';
import { copyText, getDomain } from '@/lib/catalog/util';
import { logMiss } from '@/lib/catalog/miss';
import { listsUi, nextN, useLists } from '@/lib/catalog/lists';
import ItemIcon from '../ItemIcon';
import { addShareToHistory, editableShares, encodeShareList, enrichFromCatalog, fetchSharedList, genShortCode, getAllCatalogItems, insertSharedList, updateSharedListLink, type ShareHist } from '../share/lib';

const MAX = 60;
const setSel = (sel: Map<string, Item>) => listsUi.setState(s => ({ sel, selVer: s.selVer + 1 }));

// Ro'yxat tuzish oynasidagi bitta resurs kartasi (bo'limlarda ham, qidiruv natijalarida ham shu)
const BItem = memo(function BItem({ item, on, onToggle }: { item: Item; on: boolean; onToggle: (n: string) => void }) {
  const t = useCatalog(s => s.t);
  const hasMob = item.t?.includes('mobil');
  const hasWeb = item.t?.includes('web');
  const isBepul = item.t?.includes('bepul');
  return (
    <div className={`builder-item flex items-start gap-3 p-3 rounded-2xl border ${on ? 'border-violet-400 bg-violet-50 dark:bg-violet-500/15 dark:border-violet-500/60' : 'border-transparent'} hover:border-violet-200 dark:hover:border-violet-600/40 hover:bg-violet-50/60 dark:hover:bg-violet-500/10 cursor-pointer transition-all group`}
      data-name={(item.n || '').toLowerCase()} onClick={() => onToggle(item.n)}>
      <input type="checkbox" className="builder-chk sr-only" data-key={item.n} checked={on} readOnly tabIndex={-1} />
      <div className={`chk-box w-4 h-4 rounded border-2 ${on ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 dark:border-slate-500 bg-white dark:bg-slate-800'} flex items-center justify-center shrink-0 mt-0.5 transition-all pointer-events-none`}>
        <i className={`fa-solid fa-check text-white text-[9px] ${on ? '' : 'hidden'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <div className="card-logo-wrap w-8 h-8 rounded-xl shrink-0 overflow-hidden">
            <ItemIcon item={item} cls="w-8 h-8 rounded-xl object-contain" />
          </div>
          <p className="text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate leading-tight group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{item.n}</p>
        </div>
        {item.d ? <p className="text-[11px] text-slate-400 truncate leading-snug mt-0.5">{item.d}</p> : null}
        <div className="flex gap-1 mt-1 flex-wrap">
          {isBepul && <span className="text-[9px] font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">{t('Bepul')}</span>}
          {hasWeb && <span className="text-[9px] font-bold bg-blue-100 dark:bg-blue-500/15 text-blue-500 dark:text-blue-400 px-2 py-0.5 rounded-full"><i className="fa-solid fa-globe text-[8px] mr-0.5" />Web</span>}
          {hasMob && <span className="text-[9px] font-bold bg-sky-100 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-full"><i className="fa-solid fa-mobile-screen-button text-[8px] mr-0.5" />{t('Ilova')}</span>}
        </div>
      </div>
    </div>
  );
});

const BC_IN = 'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all';

function BuilderModal({ onGone }: { onGone: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const sel = useLists(s => s.sel);
  const [shown, setShown] = useState(false);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [mobOpen, setMobOpen] = useState(false);
  const [bc, setBc] = useState({ name: '', desc: '', url: '', android: '', ios: '' });
  const [removing, setRemoving] = useState<Record<string, Item>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const bcName = useRef<HTMLInputElement>(null);
  const bcUrl = useRef<HTMLInputElement>(null);
  const bcAndroid = useRef<HTMLInputElement>(null);

  const all = useMemo(() => getAllCatalogItems(data), [data]);
  const byName = useMemo(() => { const m = new Map<string, Item>(); all.forEach(i => { if (!m.has(i.n)) m.set(i.n, i); }); return m; }, [all]);
  const cats = useMemo(() => {
    const c: Record<string, { title: string; items: Item[] }> = {};
    all.forEach(i => { if (!c[i._catId]) c[i._catId] = { title: i._catTitle, items: [] }; c[i._catId].items.push(i); });
    return Object.entries(c);
  }, [all]);
  // Kategoriyalarni lazy render — tezlik uchun: dastlab birinchi 3 tasi, qolganlari ko'rinishga yaqinlashganda
  const [rendered, setRendered] = useState<Record<string, true>>(() => Object.fromEntries(cats.slice(0, 3).map(([id]) => [id, true])));

  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, []);
  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = (e.target as HTMLElement).dataset.cat;
        if (id) setRendered(r => (r[id] ? r : { ...r, [id]: true }));
        obs.unobserve(e.target);
      });
    }, { root, rootMargin: '200px' });
    root.querySelectorAll<HTMLElement>('.builder-cat-group').forEach(g => { if (!rendered[g.dataset.cat || '']) obs.observe(g); });
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cats]);
  // Qidiruv: 120 ms kechiktirib
  useEffect(() => { const tm = setTimeout(() => setTerm(q.replace(/\s+/g, ' ').trim()), 120); return () => clearTimeout(tm); }, [q]);

  // Saytning asosiy qidiruvi (SEARCH) — imlo xatolari, sinonimlar ham topiladi; eng mosi birinchi
  const results = useMemo(() => {
    if (!term) return null;
    const seen = new Set<string>(), out: [number, Item][] = [];
    const s = api.getState();
    data.forEach(c => {
      if (c.id === 'my_apps') return;
      (c.items || []).forEach(i => {
        if (seen.has(i.n)) return;
        const sc = SEARCH.score(i, c, term);
        if (sc > 0) { seen.add(i.n); out.push([sc, i]); }
      });
    });
    out.sort((a, b) => b[0] - a[0] || s.getClicks(b[1].n) - s.getClicks(a[1].n));
    return out;
  }, [term, data, api]);
  useEffect(() => { if (results && !results.length) logMiss(api, term); }, [results, term, api]);

  const toggle = useCallback((key: string) => {
    const m = new Map(listsUi.getState().sel);
    if (m.has(key)) m.delete(key);
    else { const it = byName.get(key); if (it) m.set(key, it); }
    setSel(m);
  }, [byName]);

  const close = () => { setShown(false); setTimeout(onGone, 200); };
  const selectAll = (val: boolean) => {
    setRendered(Object.fromEntries(cats.map(([id]) => [id, true])));
    const m = new Map(listsUi.getState().sel);
    const targets = results ? results.slice(0, MAX).map(r => r[1]) : all;
    targets.forEach(i => { if (val) { const it = byName.get(i.n); if (it) m.set(i.n, it); } else m.delete(i.n); });
    setSel(m);
  };
  const clearSearch = () => { setQ(''); searchRef.current?.focus(); };

  const addCustom = () => {
    const s = api.getState();
    const name = bc.name.trim(), url = bc.url.trim(), desc = bc.desc.trim(), android = bc.android.trim(), ios = bc.ios.trim();
    if (!name) { s.showToast('Nomi kiritilishi shart!', 'fa-circle-xmark text-red-500'); bcName.current?.focus(); return; }
    if (!url && !android && !ios) { s.showToast('Kamida bitta URL kiritilishi shart!', 'fa-circle-xmark text-red-500'); bcUrl.current?.focus(); return; }
    const key = '__c__' + name;
    if (sel.has(key)) { s.showToast("Bu resurs allaqachon qo'shilgan!", 'fa-triangle-exclamation text-amber-500'); return; }
    const tags: string[] = [];
    if (url) tags.push('web');
    if (android || ios) tags.push('mobil');
    const m = new Map(sel);
    m.set(key, { n: name, u: url, d: desc, t: tags, isCustom: true, ...(android ? { android } : {}), ...(ios ? { ios } : {}) });
    setSel(m);
    setBc({ name: '', desc: '', url: '', android: '', ios: '' });
    s.showToast(`"${name}" qo'shildi ✨`, 'fa-circle-check text-violet-400');
  };
  const removeCustom = (key: string) => {
    const m = new Map(listsUi.getState().sel); const it = m.get(key); m.delete(key); setSel(m);
    if (it) setRemoving(r => ({ ...r, [key]: it }));
    setTimeout(() => setRemoving(r => { const c = { ...r }; delete c[key]; return c; }), 200);
  };
  const customs = [...sel.entries()].filter(([k]) => k.startsWith('__c__'));
  // o'chirilayotgani 150 ms so'nib turadi
  const customRows = [...customs.map(([k, v]) => [k, v, false] as const), ...Object.entries(removing).filter(([k]) => !sel.has(k)).map(([k, v]) => [k, v, true] as const)];
  const lt = term.toLowerCase();

  return (
    <div id="listBuilderModal" className="fixed inset-0 z-[550] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div id="listBuilderBox" className={`relative glass w-full max-w-3xl sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform transition-all duration-200 ${shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`} style={{ maxHeight: '92dvh' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/60 dark:border-slate-700/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow shadow-violet-500/30 shrink-0">
              <i className="fa-solid fa-list-check text-sm" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">{t("Ro'yxat tuzish va ulashish")}</h3>
              <p className="text-[10px] text-slate-400">{t("Resurslarni tanlang yoki o'zinikini qo'shing")}</p>
            </div>
          </div>
          <button onClick={close} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700/80 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center">
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>

        {/* Search + count/select bar + "O'z resursimni qo'shish" */}
        <div className="px-4 pt-3 pb-2 shrink-0 space-y-2">
          <div className="relative flex items-center">
            <i className="fa-solid fa-magnifying-glass absolute left-3 text-slate-300 text-xs pointer-events-none" />
            <input ref={searchRef} id="builderSearch" type="text" placeholder={t('Resurs qidirish...')} value={q} onChange={e => setQ(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all" />
            <button id="builderSearchX" onClick={clearSearch} title={t('Tozalash')}
              className={`absolute right-2.5 ${q.trim() ? 'flex' : 'hidden'} w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-300 hover:bg-red-100 hover:text-red-500 transition-all items-center justify-center`}>
              <i className="fa-solid fa-xmark text-[10px]" />
            </button>
          </div>
          <div className="flex items-center justify-between px-0.5">
            <div className="flex gap-3">
              <button onClick={() => selectAll(true)} className="text-[11px] font-bold text-violet-500 hover:text-violet-700 transition-colors">{t('Barchasi')}</button>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <button onClick={() => selectAll(false)} className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">{t('Tozalash')}</button>
            </div>
            <span id="builderCount" className="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">{t(`${sel.size} tanlandi`)}</span>
          </div>
          {/* Shaxsiy resurs qo'shish paneli */}
          <div id="builderAddWrap" className="rounded-2xl border border-dashed border-violet-300/60 dark:border-violet-600/40 overflow-hidden">
            <button onClick={() => { setAddOpen(o => !o); if (!addOpen) setTimeout(() => bcName.current?.focus(), 80); }} id="builderAddToggleBtn"
              className="w-full flex items-center gap-2 px-3.5 py-2 text-[11px] font-bold text-violet-500 hover:bg-violet-50/80 dark:hover:bg-violet-500/10 transition-all">
              <div className="w-5 h-5 rounded-md bg-violet-100 dark:bg-violet-500/20 flex items-center justify-center shrink-0">
                <i className="fa-solid fa-plus text-[9px]" />
              </div>
              {t("O'z resursimni qo'shish")}
              <i id="builderAddChevron" className="fa-solid fa-chevron-down text-[9px] ml-auto text-slate-400 transition-transform duration-200" style={addOpen ? { transform: 'rotate(180deg)' } : undefined} />
            </button>
            <div id="builderAddForm" className={`${addOpen ? '' : 'hidden '}px-3 pb-3 space-y-2`}>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t('Nomi ')}<span className="text-red-400">*</span></label>
                  <input ref={bcName} id="bcName" type="text" placeholder={t('Mening blogim')} maxLength={40} value={bc.name} onChange={e => setBc({ ...bc, name: e.target.value })} className={BC_IN} />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t('Tavsif')}</label>
                  <input id="bcDesc" type="text" placeholder={t('Qisqacha...')} maxLength={60} value={bc.desc} onChange={e => setBc({ ...bc, desc: e.target.value })} className={BC_IN} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5 block">
                  <i className="fa-solid fa-globe text-blue-400 text-[9px]" />{t(' Veb-sayt URL')}
                </label>
                <input ref={bcUrl} id="bcUrl" type="url" placeholder="https://sayt.uz" value={bc.url} onChange={e => setBc({ ...bc, url: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-slate-800 dark:text-slate-200 transition-all" />
              </div>
              <div>
                <button type="button" onClick={() => { setMobOpen(o => !o); if (!mobOpen) setTimeout(() => bcAndroid.current?.focus(), 80); }} id="bcMobileToggleBtn"
                  className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-violet-500 transition-colors">
                  <i id="bcMobileChevron" className="fa-solid fa-chevron-right text-[8px] transition-transform duration-200" style={mobOpen ? { transform: 'rotate(90deg)' } : undefined} />
                  <i className="fa-solid fa-mobile-screen-button text-[9px]" />
                  {t('Mobil ilova (ixtiyoriy)')}
                </button>
                <div id="bcMobileFields" className={`${mobOpen ? '' : 'hidden '}mt-2 space-y-1.5`}>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center shrink-0">
                      <i className="fa-brands fa-android text-emerald-600 dark:text-emerald-400 text-[11px]" />
                    </div>
                    <input ref={bcAndroid} id="bcAndroid" type="url" placeholder="https://play.google.com/store/apps/details?id=..." value={bc.android} onChange={e => setBc({ ...bc, android: e.target.value })}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-slate-800 dark:text-slate-200 transition-all" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      <i className="fa-brands fa-apple text-slate-700 dark:text-slate-300 text-[11px]" />
                    </div>
                    <input id="bcIos" type="url" placeholder="https://apps.apple.com/app/..." value={bc.ios} onChange={e => setBc({ ...bc, ios: e.target.value })}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-slate-500/30 text-slate-800 dark:text-slate-200 transition-all" />
                  </div>
                </div>
              </div>
              <button onClick={addCustom}
                className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold rounded-xl py-2.5 text-xs transition-all hover:opacity-90 active:scale-[0.98] shadow-sm shadow-violet-500/25">
                <i className="fa-solid fa-plus-circle" />{t(" Ro'yxatga qo'shish")}
              </button>
            </div>
          </div>
        </div>

        {/* Items list — 2 col grid */}
        <div id="builderList" ref={listRef} className="flex-1 overflow-y-auto px-3 pb-2 space-y-3">
          {/* Qidiruv natijalari: mosligi bo'yicha tartiblangan, bitta ro'yxat */}
          <div id="builderResults" className={results ? undefined : 'hidden'}>
            <p id="builderResHead" className="b-res-h">{results ? t(results.length
              ? (results.length > MAX ? `${results.length} ta mos resurs · eng mos ${MAX} tasi` : `${results.length} ta mos resurs`)
              : `"${term}" bo'yicha hech narsa topilmadi`) : ''}</p>
            <div id="builderResItems" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {results && results.slice(0, MAX).map(([, i]) => <BItem key={i.n} item={i} on={sel.has(i.n)} onToggle={toggle} />)}
            </div>
          </div>
          {/* Shaxsiy qo'shilgan resurslar */}
          <div id="builderCustomGroup" className={customRows.length ? undefined : 'hidden'}>
            <p className="text-[10px] font-black text-violet-400 uppercase tracking-wider px-1 py-1.5 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10"><i className="fa-solid fa-star mr-1" />{t("O'zim qo'shganlarim")}</p>
            <div id="builderCustomItems" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {customRows.map(([key, item, gone]) => {
                const url = item.u || '', android = (item.android as string) || '', ios = (item.ios as string) || '';
                const domain = getDomain(url || android || '');
                const hide = lt && !(item.n.toLowerCase().includes(lt) || (item.d || '').toLowerCase().includes(lt));
                return (
                  <div key={key} data-custom-key={key} className="builder-item flex items-start gap-2 p-2.5 rounded-2xl border border-violet-300 dark:border-violet-500/50 bg-violet-50 dark:bg-violet-500/15 animate-fade-up relative"
                    style={{ ...(hide ? { display: 'none' } : {}), ...(gone ? { transition: 'all .15s', opacity: 0, transform: 'scale(.95)' } : {}) }}>
                    <i className="fa-solid fa-check-circle text-violet-500 text-xs mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <div className="w-6 h-6 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-violet-200/60 dark:border-violet-600/30 flex items-center justify-center shrink-0">
                          {domain ? <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`} className="w-5 h-5 object-contain" alt="" onError={e => { e.currentTarget.style.display = 'none'; }} /> : <i className="fa-solid fa-star text-violet-400 text-[9px]" />}
                        </div>
                        <p className="text-xs font-bold text-violet-700 dark:text-violet-300 truncate leading-tight">{item.n}</p>
                      </div>
                      {item.d ? <p className="text-[9px] text-slate-400 truncate">{item.d}</p> : null}
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {url ? <span className="text-[8px] font-black bg-blue-100 dark:bg-blue-500/15 text-blue-500 px-1.5 py-0.5 rounded-full"><i className="fa-solid fa-globe text-[7px] mr-0.5" />Web</span> : null}
                        {android ? <span className="text-[8px] font-black bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 px-1.5 py-0.5 rounded-full"><i className="fa-brands fa-android text-[8px] mr-0.5" />Android</span> : null}
                        {ios ? <span className="text-[8px] font-black bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded-full"><i className="fa-brands fa-apple text-[8px] mr-0.5" />iOS</span> : null}
                      </div>
                    </div>
                    <button onClick={() => removeCustom(key)} className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all">
                      <i className="fa-solid fa-xmark text-[9px]" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          {cats.map(([catId, cat]) => (
            <div key={catId} className="builder-cat-group" data-cat={catId} style={results ? { display: 'none' } : undefined}>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1 py-2 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10 border-b border-slate-100 dark:border-slate-800/80 mb-1">{cat.title}</p>
              <div className="builder-cat-items grid grid-cols-2 sm:grid-cols-3 gap-2" data-cat-id={catId}>
                {rendered[catId]
                  ? cat.items.map((i, k) => <BItem key={k} item={i} on={sel.has(i.n)} onToggle={toggle} />)
                  : <div className="col-span-2 sm:col-span-3 py-4 flex justify-center"><i className="fa-solid fa-spinner fa-spin text-slate-300" /></div>}
              </div>
            </div>
          ))}
        </div>
        {/* Footer — faqat "Davom etish" tugmasi */}
        <div className="shrink-0 border-t border-slate-200/60 dark:border-slate-700/60 px-4 py-3 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm sm:rounded-b-3xl rounded-b-none">
          <button onClick={() => { if (sel.size) listsUi.setState({ bs: nextN() }); }} id="builderNextBtn" disabled={sel.size === 0}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed">
            <i className="fa-solid fa-share-nodes text-sm" />{t(' Davom etish va ulashish')}
          </button>
        </div>
      </div>
    </div>
  );
}

function PrevFav({ item }: { item: Item }) {
  const [fail, setFail] = useState(false);
  const domain = item.u ? (item.u.match(/^(?:https?:\/\/)?(?:www\.)?([^/?#]+)/)?.[1] || '') : '';
  const imgSrc = item.logoUrl || (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : '');
  const ch = (item.n || '?').slice(0, 1).toUpperCase();
  return (
    <div className="w-8 h-8 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 shadow-sm">
      {imgSrc ? (
        <>
          <img src={imgSrc} className="w-full h-full object-contain" alt="" loading="eager" onError={() => setFail(true)} style={fail ? { display: 'none' } : undefined} />
          <span className="hidden w-full h-full items-center justify-center text-slate-400 text-[10px] font-black" style={fail ? { display: 'flex' } : undefined}>{ch}</span>
        </>
      ) : <span className="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-black bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-500/20 dark:to-fuchsia-500/20">{ch}</span>}
    </div>
  );
}

/** "Ro'yxatni ulashish" bosqichi (asl openBuilderShareStep / generateBuilderLink) */
function ShareStep({ onGone }: { onGone: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const sel = useLists(s => s.sel);
  const bsFolder = useLists(s => s.bsFolder);
  const bsTitle = useLists(s => s.bsTitle);
  const [shown, setShown] = useState(false);
  const [title, setTitle] = useState(bsFolder && bsTitle ? bsTitle : 'Mening tavsiyalarim');
  const [author, setAuthor] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ url: string; title: string; short: boolean } | null>(null);
  const linkRef = useRef<{ url: string; title: string } | null>(null);
  // Avval ulashilgan havolani o'sha manzilda yangilash (2026-12-17): faqat shu brauzerda tahrir kaliti bor havolalar.
  // Odatiy tanlov: shu papkadan ulashilgani, bo'lmasa nomi bir xili, bo'lmasa — yangi havola.
  const [editable] = useState<ShareHist[]>(() => editableShares());
  const [target, setTarget] = useState<string>(() => {
    const e = editableShares();
    const hit = (bsFolder && e.find(h => h.folder === bsFolder)) || (bsTitle && e.find(h => (h.title || '').trim() === bsTitle.trim()));
    return hit && hit.code ? hit.code : '';
  });
  const [updated, setUpdated] = useState(false);
  useEffect(() => {
    if (!target) return;
    let live = true;
    fetchSharedList(target).then(r => {
      if (!live || !r) return;
      const d = r.data as { title?: string; a?: string };
      if (d.title) setTitle(String(d.title).slice(0, 40));
      setAuthor(d.a ? String(d.a).slice(0, 30) : '');
    }).catch(() => {});
    return () => { live = false; };
  }, [target]);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(false);
  const mob = typeof navigator !== 'undefined' && !!navigator.share;
  const nativeOk = mob && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const nativeOk2 = mob && /Mobi|Android|iPhone/i.test(navigator.userAgent);

  useEffect(() => { const tm = setTimeout(() => setShown(true), 10); return () => clearTimeout(tm); }, []);
  useEffect(() => { if (!copied) return; const tm = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(tm); }, [copied]);
  const close = () => { setShown(false); setTimeout(onGone, 200); };
  const vals = [...sel.values()];

  const generate = async () => {
    const s = api.getState();
    const tt = title.trim() || 'Mening tavsiyalarim';
    const a = author.trim() || '';
    setBusy(true);
    const items = vals.map(i => {
      const e = enrichFromCatalog(data, i);
      return {
        n: e.n, u: e.u || '',
        ...(e.d ? { d: e.d } : {}),
        ...(e.t && e.t.length ? { t: e.t } : {}),
        ...(e.isCustom ? { c: 1 } : {}),
        ...(e.logoUrl ? { logoUrl: e.logoUrl } : {}),
        ...(e.androidUrl ? { androidUrl: e.androidUrl } : {}),
        ...(e.iosUrl ? { iosUrl: e.iosUrl } : {}),
      };
    });
    const payload = { v: 3, title: tt, ...(a ? { a } : {}), ...(bsFolder ? { k: 'folder' } : {}), items, ts: Date.now() };
    const ex = target ? editable.find(h => h.code === target) : null;
    if (ex && ex.code && ex.key) {
      let res: { ok: boolean; error?: string } = { ok: false };
      try { res = await updateSharedListLink(ex.code, ex.key, payload); } catch (e) { console.warn('[share]', (e as Error).message); }
      if (!res.ok) {
        s.showToast(t(res.error === 'denied' ? "Bu havolani tahrirlash huquqi yo'q" : 'Havola yangilanmadi, qayta urining'), 'fa-circle-xmark text-red-500');
        setBusy(false); return;
      }
      linkRef.current = { url: ex.url, title: tt };
      addShareToHistory({ url: ex.url, title: tt, code: ex.code, ts: Date.now(), count: items.length, ...(bsFolder ? { folder: bsFolder } : {}) });
      setLink({ url: ex.url, title: tt, short: true });
      setUpdated(true);
      s.showToast(t("Havola yangilandi — manzili o'zgarmadi"), 'fa-check text-emerald-500');
      setBusy(false); return;
    }
    let shortCode: string | null = null;
    let editKey: string | undefined;
    try {
      const code = genShortCode(8);
      const res = await insertSharedList(code, payload);
      if (res.ok) { shortCode = code; editKey = res.key; }
    } catch (e) { console.warn('[share]', (e as Error).message); }
    let url: string;
    if (shortCode) url = 'https://elink.uz/share-' + shortCode;
    else {
      const enc = encodeShareList(payload);
      if (!enc) { s.showToast('Xato yuz berdi', 'fa-circle-xmark text-red-500'); setBusy(false); return; }
      url = 'https://elink.uz/#s=' + enc;
    }
    linkRef.current = { url, title: tt };
    // Tarixga saqlash
    addShareToHistory({ url, title: tt, code: shortCode || null, ts: Date.now(), count: items.length, ...(editKey ? { key: editKey } : {}), ...(bsFolder ? { folder: bsFolder } : {}) });
    setLink({ url, title: tt, short: !!shortCode });
    setBusy(false);
  };
  const copy = async () => {
    const url = linkRef.current?.url;
    if (!url) return;
    await copyText(url);
    setCopied(true);
    api.getState().showToast('Havola nusxalandi! 🎉', 'fa-link text-violet-400');
  };
  const nativeShare = async () => {
    if (!linkRef.current) generate();
    const url = linkRef.current?.url;
    const tt = linkRef.current?.title || 'Mening tavsiyalarim';
    try { await navigator.share({ title: tt + ' — E-Link UZ', text: `${sel.size} ta foydali resursni ko'ring!`, url }); } catch (e) { /* */ }
  };
  const shareVia = (via: 'tg' | 'wa' | 'qr') => {
    const url = link?.url;
    const tt = link?.title || "E-Link ro'yxati";
    if (!url) { api.getState().showToast('Avval havola yarating!', 'fa-circle-xmark text-amber-500'); return; }
    if (via === 'tg') window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(tt + ' — E-Link UZ'), '_blank');
    else if (via === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(tt + ' — E-Link UZ\n' + url), '_blank');
    else setQr(v => !v);
  };
  // QR: o'zimizning /qr.svg (500 belgigacha); uzun hash havolalar uchun — asl tashqi xizmat
  const qrSrc = link ? (link.url.length <= 500 ? '/qr.svg?u=' + encodeURIComponent(link.url)
    : 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(link.url) + '&color=6D28D9&bgcolor=FFFFFF&qzone=1&margin=8') : '';

  return (
    <div id="builderShareModal" className="fixed inset-0 z-[560] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div id="builderShareBox" className={`relative glass rounded-3xl shadow-2xl w-full max-w-sm p-6 transform transition-all duration-200 border border-slate-200 dark:border-slate-700 ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
        <button onClick={close} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center">
          <i className="fa-solid fa-xmark text-sm" />
        </button>

        {/* Back */}
        <button onClick={close} className="flex items-center gap-1.5 text-[11px] font-bold text-violet-500 hover:text-violet-700 mb-4 transition-colors">
          <i className="fa-solid fa-chevron-left text-[10px]" />{t(' Orqaga')}
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/30 shrink-0">
            <i className="fa-solid fa-share-nodes text-base" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">{t(bsFolder ? 'Papkani ulashish' : "Ro'yxatni ulashish")}</h3>
            <p className="text-[11px] text-slate-400">{t(`${sel.size} ta resurs tanlandi`)}</p>
          </div>
        </div>

        {/* Preview favicons */}
        <div className="flex items-center gap-1 mb-4 flex-wrap">
          {vals.slice(0, 7).map((i, k) => <PrevFav key={k} item={enrichFromCatalog(data, i)} />)}
          {sel.size > 7 ? <span className="text-[11px] font-bold text-slate-400 ml-1">+{sel.size - 7}</span> : null}
        </div>

        {/* Avval ulashilgan havolani yangilash */}
        {editable.length && !link ? (
          <div className="mb-3">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('Havola')}</label>
            <select id="bsTarget" value={target} onChange={e => setTarget(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200">
              <option value="">{t('Yangi havola yaratish')}</option>
              {editable.map(h => <option key={h.code!} value={h.code!}>{'↻ ' + (h.title || h.code) + ' · share-' + h.code}</option>)}
            </select>
            {target ? <p className="mt-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              <i className="fa-solid fa-link mr-1" />{t("Havola manzili o'zgarmaydi — uni ochganlar yangi ro'yxatni ko'radi")}
            </p> : null}
          </div>
        ) : null}

        {/* Form */}
        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t("Ro'yxat nomi")}</label>
            <input id="bsTitle" type="text" maxLength={40} placeholder={t('Masalan: Dev vositalarim 🚀')} value={title} onChange={e => setTitle(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('Muallif ')}<span className="font-normal normal-case">{t('(ixtiyoriy)')}</span></label>
            <input id="bsAuthor" type="text" maxLength={30} placeholder={t('@telegram yoki ismingiz')} value={author} onChange={e => setAuthor(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all" />
          </div>
        </div>

        {/* Link output */}
        <div id="bsLinkWrap" className={link ? 'mb-4' : 'hidden mb-4'}>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{t('Tayyor havola')}</label>
            <span id="bsLinkBadge" className="text-[10px] font-bold text-emerald-500">{link ? (updated ? t('✓ yangilandi') : link.short ? t(`✓ ${link.url.length} belgi`) : '(offline)') : ''}</span>
          </div>
          <div className="flex gap-2 mb-2.5">
            <div className="flex-1 bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30 rounded-xl px-3 py-2.5 text-[11px] font-mono text-violet-700 dark:text-violet-300 truncate cursor-default select-text" id="bsLinkText">{link?.url}</div>
            <button onClick={copy} id="bsCopyBtn" className={`shrink-0 w-10 flex items-center justify-center bg-violet-600 hover:bg-violet-700 text-white rounded-xl transition-all active:scale-95${copied ? ' bg-emerald-500' : ''}`}>
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'} text-xs`} />
            </button>
          </div>
          {/* Ulashish tugmalari */}
          <div className="grid grid-cols-3 gap-1.5">
            <button onClick={() => shareVia('tg')} className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#2AABEE]/10 hover:bg-[#2AABEE]/20 text-[#2AABEE] text-[11px] font-bold transition-all border border-[#2AABEE]/20 active:scale-95">
              <i className="fa-brands fa-telegram text-sm" /> Telegram
            </button>
            <button onClick={() => shareVia('wa')} className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] text-[11px] font-bold transition-all border border-[#25D366]/20 active:scale-95">
              <i className="fa-brands fa-whatsapp text-sm" /> WhatsApp
            </button>
            <button onClick={() => shareVia('qr')} id="bsQrBtn" className={`flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 text-[11px] font-bold transition-all border border-slate-200 dark:border-slate-700 active:scale-95${qr ? ' bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400' : ''}`}>
              <i className="fa-solid fa-qrcode text-sm" />{t(' QR kod')}
            </button>
          </div>
          {/* QR panel */}
          <div id="bsQrWrap" className="mt-2 items-center justify-center py-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700" style={{ display: qr ? 'flex' : 'none' }}>
            {qr && <img id="bsQrImg" src={qrSrc} className="rounded-lg" alt={t('QR kod')} width={150} height={150} />}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2" id="bsBtnRow">
          {link ? (
            <>
              <button onClick={copy} id="bsCopyMainBtn" className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
                <i className="fa-solid fa-copy" />{t(' Havolani nusxalash')}
              </button>
              <button id="bsNativeBtn2" onClick={nativeShare} className={`${nativeOk2 ? 'flex' : 'hidden'} shrink-0 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-500/20 hover:text-violet-600 transition-all items-center justify-center`}>
                <i className="fa-solid fa-share-nodes text-sm" />
              </button>
            </>
          ) : (
            <>
              <button onClick={generate} id="bsGenBtn" disabled={busy}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
                {busy ? <><i className="fa-solid fa-spinner fa-spin mr-1" />{t(' Saqlanmoqda...')}</> : target
                  ? <><i className="fa-solid fa-rotate" />{t(' Havolani yangilash')}</>
                  : <><i className="fa-solid fa-wand-magic-sparkles" />{t(' Havola yaratish')}</>}
              </button>
              <button id="bsNativeBtn" onClick={nativeShare} className={`${nativeOk ? 'flex' : 'hidden'} shrink-0 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-500/20 hover:text-violet-600 transition-all items-center justify-center`}>
                <i className="fa-solid fa-share-nodes text-sm" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ListBuilder() {
  const api = useCatalogApi();
  const lb = useLists(s => s.lb);
  const bs = useLists(s => s.bs);
  useEffect(() => {
    api.getState().setExt({
      openListBuilderModal: () => listsUi.setState(s => ({ bsFolder: null, bsTitle: null, sel: new Map(), selVer: s.selVer + 1, lb: nextN() })),
    });
  }, [api]);
  return (
    <>
      {lb ? <BuilderModal key={lb} onGone={() => { if (listsUi.getState().lb === lb) listsUi.setState({ lb: 0 }); }} /> : null}
      {bs ? <ShareStep key={bs} onGone={() => { if (listsUi.getState().bs === bs) listsUi.setState({ bs: 0 }); }} /> : null}
    </>
  );
}
