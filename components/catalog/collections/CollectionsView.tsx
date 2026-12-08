'use client';
// Tavsiyalar (asl render.js → _renderCollections, _renderColGroups, _fillCollectionGrid, openCollectionView,
// openAddToCollection, searchForCollection, toggleInCollection, removeFromCollection, shareCollection,
// openEditCollection/updateUserCollection, openNewCollectionModal/saveNewCollection, deleteUserCollection,
// saveCollectionAsFolder). activeCat === 'collections' da #appsContainer ichida chiziladi.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '@/lib/types';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { getDomain } from '@/lib/catalog/util';
import { listsUi, saveUserCollections, useLists, type Collection } from '@/lib/catalog/lists';
import { DeleteConfirm } from '../myapps/dialogs';
import { openItemUrls, openMyFolder } from '../myapps/actions';
import {
  DEFAULT_COLLECTIONS, GROUP_META, GROUP_ORDER, colAccentColor, colGroupOf, getColItems, isUserCol, saveCollectionAsFolder,
} from './data';

const PAL6 = ['#6366f1,#8b5cf6', '#ec4899,#f97316', '#06b6d4,#6366f1', '#10b981,#06b6d4', '#f59e0b,#ef4444', '#8b5cf6,#ec4899'];
function pal(name: string, list: string[]) {
  let hash = 0; for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return list[Math.abs(hash) % list.length].split(',');
}
const useAllCols = () => {
  const userCols = useLists(s => s.userCols);
  return useMemo(() => [...DEFAULT_COLLECTIONS, ...userCols], [userCols]);
};

/** Kichik logo: favicon, yuklanmasa — harfli gradient (to'plam kartasi va "Resurs qo'shish" ro'yxati) */
function MiniIcon({ it, cls, txt, list, label }: { it: Item; cls: string; txt: string; list: string[]; label?: boolean }) {
  const [fail, setFail] = useState(false);
  const dm = getDomain(it.u || '');
  const [c1, c2] = pal(it.n, list);
  if (dm && dm.includes('.') && !fail) return <img src={`https://www.google.com/s2/favicons?domain=${dm}&sz=32`} alt={label ? it.n : undefined} className={cls} onError={() => setFail(true)} loading="lazy" />;
  return <div style={{ background: `linear-gradient(135deg,${c1},${c2})` }} className={txt} aria-label={fail && label ? it.n : undefined}>{it.n[0]}</div>;
}

function CvLogo({ it }: { it: Item }) {
  const [fail, setFail] = useState(false);
  const dm = getDomain(it.u || '');
  const [c1, c2] = pal(it.n, PAL6);
  if (dm && dm.includes('.') && !fail) {
    return (
      <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-700 border border-slate-100 dark:border-slate-600 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
        <img src={`https://www.google.com/s2/favicons?domain=${dm}&sz=64`} alt={it.n} className="w-full h-full object-contain p-1" onError={() => setFail(true)} loading="lazy" />
      </div>
    );
  }
  return (
    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm" style={{ background: `linear-gradient(135deg,${c1},${c2})` }}>
      <span className="text-white font-black text-lg" aria-hidden="true">{it.n[0]}</span>
    </div>
  );
}

type Act = {
  view: (id: string) => void;
  edit: (id: string) => void;
  del: (id: string) => void;
  add: () => void;
};

function CollectionCard({ col, act }: { col: Collection; act: Act }) {
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const isUser = isUserCol(col);
  const acc = colAccentColor(col.color);
  const previewItems = getColItems(data, col);
  const found = previewItems.length;
  const cTitle = col.title || '', cDesc = col.desc || '';
  return (
    <div onClick={() => act.view(col.id)} className="col-card group cursor-pointer rounded-2xl overflow-hidden border border-slate-200/70 dark:border-slate-700/60 bg-white dark:bg-slate-800/90 hover:shadow-xl hover:shadow-black/8 dark:hover:shadow-black/30 hover:-translate-y-0.5 transition-all duration-200">
      <div className={`bg-gradient-to-br ${col.color} relative overflow-hidden px-4 pt-4 pb-3`}>
        <div className="absolute inset-0 opacity-20" style={{ background: 'radial-gradient(circle at 85% 15%,rgba(255,255,255,0.6),transparent 55%)' }} />
        <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="w-10 h-10 rounded-xl bg-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-sm">
            <i className={`fa-solid ${col.faIcon || 'fa-layer-group'} text-white text-[16px]`} />
          </div>
          <div className="flex gap-1 shrink-0">
            {isUser ? (
              <>
                <button onClick={e => { e.stopPropagation(); act.edit(col.id); }} aria-label={t(`${cTitle} to'plamini tahrirlash`)}
                  className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                  <i className="fa-solid fa-pen text-[9px]" aria-hidden="true" />
                </button>
                <button onClick={e => { e.stopPropagation(); act.del(col.id); }} aria-label={t(`${cTitle} to'plamini o'chirish`)}
                  className="w-7 h-7 rounded-full bg-white/20 hover:bg-red-400/80 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                  <i className="fa-solid fa-trash text-[9px]" aria-hidden="true" />
                </button>
              </>
            ) : <span className="text-[9px] font-bold bg-white/25 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">{t('✦ Tavsiya')}</span>}
          </div>
        </div>
        <div className="relative z-10 mt-2.5">
          <h4 className="text-[13px] font-black text-white leading-snug">{t(cTitle)}</h4>
          <p className="text-[10px] text-white/80 leading-snug mt-0.5 line-clamp-2" title={t(cDesc)}>{t(cDesc)}</p>
        </div>
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center -space-x-1.5 mb-3">
          {previewItems.slice(0, 5).map(it => (
            <MiniIcon key={it.n} it={it} label list={PAL6}
              cls="w-7 h-7 rounded-lg object-contain bg-white dark:bg-slate-700 border-2 border-white dark:border-slate-800 shadow-sm"
              txt="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[9px] font-bold border-2 border-white dark:border-slate-800" />
          ))}
          {found > 5 ? <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-500 dark:text-slate-400 border-2 border-white dark:border-slate-800">+{found - 5}</div> : null}
        </div>
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-bold ${acc.text} flex items-center gap-1.5 ${acc.bg} px-2.5 py-1 rounded-full border ${acc.border}`}>
            <i className="fa-solid fa-layer-group text-[8px]" />{t(` ${found} ta resurs`)}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-violet-500 dark:group-hover:text-violet-400 transition-colors font-semibold">
            {t('Ochish ')}<i className="fa-solid fa-arrow-right text-[9px] transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** To'plamlar ro'yxati: qidiruv, guruh tugmalari (Barchasi / Ta'lim / IT ...) va guruhlangan kartalar */
function CollectionsGrid({ act }: { act: Act }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const all = useAllCols();
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => { api.setState({ resultCount: all.length + " ta tavsiya to'plami" }); }, [all.length, api]);

  const cnt: Record<string, number> = {};
  all.forEach(c => { const g = colGroupOf(c); cnt[g] = (cnt[g] || 0) + 1; });
  const keys = GROUP_ORDER.filter(k => cnt[k]);
  const q = query.trim().toLowerCase();
  let list = all;
  if (group !== 'all') list = list.filter(c => colGroupOf(c) === group);
  if (q) list = list.filter(c => String(c.title || '').toLowerCase().includes(q) || String(c.desc || '').toLowerCase().includes(q) ||
    (c.items || []).some(n => String(n).toLowerCase().includes(q)));

  const chip = (key: string, label: string, icon: string, n: number) => {
    const on = group === key;
    return (
      <button key={key} type="button" data-g={key} aria-pressed={on} onClick={() => setGroup(key)}
        className={`shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition-all whitespace-nowrap ${on ? 'bg-violet-500 border-violet-500 text-white' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-violet-400'}`}>
        <i className={`fa-solid ${icon} text-[10px]`} aria-hidden="true" />{t(label)}<span className={`text-[10px] ${on ? 'text-white/80' : 'text-slate-400'}`}>{n}</span></button>
    );
  };

  // Guruhlash: tayyorlarida .group, foydalanuvchinikida — 'my'
  const grouped: Record<string, Collection[]> = {};
  list.forEach(col => { const g = colGroupOf(col); (grouped[g] = grouped[g] || []).push(col); });

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        <div className="relative flex-1 w-full">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px]" />
          <input id="colSearch" placeholder={t("Tavsiya to'plamini qidirish...")} value={query} onChange={e => setQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-violet-400 placeholder-slate-400" />
        </div>
        <button onClick={act.add}
          className="shrink-0 flex items-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl px-4 py-2.5 text-[12px] transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98] whitespace-nowrap">
          <i className="fa-solid fa-plus text-[10px]" />{t(' Yangi tavsiya')}
        </button>
      </div>
      <div id="colGroups" className="flex items-center gap-2 overflow-x-auto pb-1 mb-5" role="group" aria-label={t("Guruh bo'yicha saralash")}>
        {chip('all', 'Barchasi', 'fa-border-all', all.length)}
        {keys.map(k => { const m = GROUP_META[k]; return chip(k, m.label, m.icon, cnt[k]); })}
      </div>
      <div id="collectionsGrid">
        {list.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
              <i className="fa-solid fa-folder-open text-3xl text-slate-300 dark:text-slate-600" />
            </div>
            <p className="text-sm font-bold text-slate-400">{t('Hech narsa topilmadi')}</p>
          </div>
        ) : GROUP_ORDER.concat(Object.keys(grouped).filter(k => !GROUP_ORDER.includes(k))).map(gKey => {
          const cols = grouped[gKey];
          if (!cols || !cols.length) return null;
          const meta = GROUP_META[gKey] || { label: gKey, icon: 'fa-layer-group', color: 'text-slate-500', bg: 'bg-slate-50 dark:bg-slate-800', border: 'border-slate-200' };
          return (
            <div key={gKey} className="mb-4">
              <div className="flex items-center gap-2.5 mb-3">
                <div className={`flex items-center gap-2 ${meta.bg} border ${meta.border} rounded-xl px-3 py-1.5`}>
                  <i className={`fa-solid ${meta.icon} ${meta.color} text-[11px]`} />
                  <span className={`text-[12px] font-black ${meta.color} tracking-tight`}>{t(meta.label)}</span>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 ml-0.5">{cols.length}</span>
                </div>
                <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 col-group-grid">
                {cols.map(col => <CollectionCard key={col.id} col={col} act={act} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CvItem({ item, isUser, onRemove }: { item: Item; isUser: boolean; onRemove: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const isFav = useCatalog(s => s.favorites.includes(item.n));
  const clicks = useCatalog(s => s.globalClicks[item.n] || 0);
  // Badges — asosiy card() dagi kabi
  const cvIsBepul = item.t?.includes('bepul');
  const cvIsPullik = item.t?.includes('pullik');
  const cvIsMob = item.t?.includes('mobil');
  const cvHasWeb = item.t?.includes('web') || (item.u && !item.u.includes('play.google.com') && !item.u.includes('apps.apple.com'));
  const open = () => {
    api.getState().addClick(item.n);
    if (item.isCustom && openItemUrls(api, item.n)) return;
    if (item.u) window.open(item.u, '_blank', 'noopener,noreferrer');
  };
  return (
    <div onClick={open} className="cv-item-card relative group/cvitem bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 flex items-start gap-3 cursor-pointer hover:shadow-lg hover:border-violet-300 dark:hover:border-violet-600/50 hover:-translate-y-0.5 transition-all duration-150">
      <CvLogo it={item} />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-1 mb-1">
          <h4 className="cv-item-title text-[13px] font-black text-slate-800 dark:text-white leading-snug line-clamp-1 group-hover/cvitem:text-violet-600 dark:group-hover/cvitem:text-violet-400 transition-colors">{item.n}</h4>
          <button onClick={e => { e.stopPropagation(); api.getState().toggleFav(item.n); }} data-favname={item.n}
            aria-label={t(isFav ? `${item.n}ni sevimlilardan olib tashlash` : `${item.n}ni sevimlilarga qo'shish`)} aria-pressed={isFav}
            className={`cv-fav-btn fav-btn shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-[11px] transition-colors ${isFav ? 'bg-rose-100 text-rose-500 dark:bg-rose-500/20' : 'text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'}`}>
            <i className={`fa-${isFav ? 'solid' : 'regular'} fa-heart`} aria-hidden="true" />
          </button>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mb-2">{item.d || ''}</p>
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {cvIsBepul && <span className="badge-bepul">{t('✓ Bepul')}</span>}
            {cvIsPullik && <span className="badge-pullik">{t('💎 Pullik')}</span>}
            {cvHasWeb && cvIsMob && <span className="badge-web" title={t('Veb-sayt')}><i className="fa-solid fa-globe text-[9px]" /></span>}
            {cvIsMob && <span className="badge-mob" title={t('Mobil ilova')}><i className="fa-solid fa-mobile-screen-button text-[9px]" /></span>}
          </div>
          <span id={'cvcb-' + item.n.replace(/[^a-zA-Z0-9]/g, '_')} aria-label={t(`${item.n} ko'rishlar soni: ${clicks || 0}`)}
            className={`flex items-center gap-1 text-[10px] font-bold rounded-full px-1.5 py-0.5 transition-all ${clicks ? 'text-violet-500 dark:text-violet-400' : 'text-slate-300 dark:text-slate-600 opacity-0'}`}>
            <i className="fa-regular fa-eye text-[9px]" aria-hidden="true" />
            <span>{clicks || 0}</span>
          </span>
        </div>
      </div>
      {item.u ? (
        <a data-href={item.u} aria-label={t(`${item.n} saytini ochish`)} onClick={e => { e.stopPropagation(); window.open(item.u, '_blank', 'noopener,noreferrer'); }}
          className="cv-open-btn shrink-0 w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 hover:bg-violet-500 hover:text-white transition-all mt-0.5">
          <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" aria-hidden="true" />
        </a>
      ) : null}
      {isUser && (
        <button className="absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full bg-red-500 text-white text-[9px] items-center justify-center shadow-md z-30 hidden group-hover/cvitem:flex transition-all hover:bg-red-600 hover:scale-110 active:scale-95"
          title={t('Olib tashlash')} onClick={e => { e.stopPropagation(); onRemove(); }}><i className="fa-solid fa-minus" /></button>
      )}
    </div>
  );
}

/** To'plam oynasi (asl openCollectionView) */
function CollectionView({ col, onClose, onAdd }: { col: Collection; onClose: () => void; onAdd: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const items = getColItems(data, col);
  const isUser = isUserCol(col);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const saveAsFolder = () => {
    const r = saveCollectionAsFolder(api, col);
    if (!r) return;
    onClose();
    setTimeout(() => {
      api.getState().showToast(`🎉 ${r.fresh} ta resurs "${r.folder.name}" papkasiga saqlandi` + (r.skipped ? ` (${r.skipped} tasi oldindan bor edi)` : ''), 'fa-circle-check text-emerald-400');
      openMyFolder(api, r.folder.id);
    }, 280);
  };
  const share = () => {
    const text = `📚 ${col.emoji} *${col.title}*\n\n${items.slice(0, 10).map((it, i) => `${i + 1}. ${it.n} — ${it.u}`).join('\n')}\n\n🔗 eLink UZ — https://elink.uz`;
    if (navigator.share) { navigator.share({ title: col.title, text }).catch(() => {}); }
    else { navigator.clipboard?.writeText(text).then(() => api.getState().showToast('Nusxalandi!', 'fa-circle-check text-emerald-400')); }
  };
  const remove = (name: string) => {
    const cols = listsUi.getState().userCols;
    if (!cols.some(c => c.id === col.id)) return;
    saveUserCollections(cols.map(c => c.id === col.id ? { ...c, items: c.items.filter(n => n !== name) } : c));
  };

  return (
    <div id="collectionViewModal" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-slate-50 dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full sm:max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div id="cvGrad" className={`bg-gradient-to-br ${col.color} px-6 py-6 relative overflow-hidden shrink-0`}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 80% 0%,rgba(255,255,255,0.18),transparent 60%)' }} />
          <div className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full bg-white/8 pointer-events-none" />
          <div className="absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/6 pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-lg">
                <i className={`fa-solid ${col.faIcon || 'fa-layer-group'} text-white text-2xl`} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-[20px] font-black text-white leading-tight">{t(col.title || '')}</h3>
                  {!isUser && <span className="text-[9px] font-bold bg-white/25 text-white px-2 py-0.5 rounded-full">{t('✦ Tavsiya')}</span>}
                </div>
                <p className="text-[12px] text-white/75 leading-snug max-w-md">{t(col.desc || '')}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-white/90 bg-white/20 px-2.5 py-1 rounded-full">
                    <i className="fa-solid fa-layer-group text-[9px]" />{t(` ${items.length} ta resurs`)}
                  </span>
                  {items.length ? (
                    <button onClick={saveAsFolder} aria-label={t("To'plamni Shaxsiy ro'yxatga papka qilib saqlash")} className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 bg-white hover:opacity-90 px-2.5 py-1 rounded-full transition-all shadow-sm">
                      <i className="fa-solid fa-folder-plus text-[9px]" aria-hidden="true" />{t(' Papka qilib saqlash')}
                    </button>
                  ) : null}
                  {isUser && (
                    <button onClick={onAdd} aria-label={t("To'plamga resurs qo'shish")} className="flex items-center gap-1.5 text-[11px] font-bold text-white bg-white/20 hover:bg-white/35 px-2.5 py-1 rounded-full transition-all">
                      <i className="fa-solid fa-plus text-[9px]" aria-hidden="true" />{t(" Resurs qo'shish")}
                    </button>
                  )}
                  <button onClick={share} aria-label={t("To'plamni ulashish")} className="flex items-center gap-1.5 text-[11px] font-bold text-white/80 hover:text-white hover:bg-white/20 px-2.5 py-1 rounded-full transition-all">
                    <i className="fa-solid fa-share-nodes text-[9px]" aria-hidden="true" />{t(' Ulashish')}
                  </button>
                </div>
              </div>
            </div>
            <button onClick={onClose} aria-label={t("To'plamni yopish")} className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition-all shrink-0 mt-0.5">
              <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div id="cvBody" className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                <i className="fa-solid fa-inbox text-3xl text-slate-300 dark:text-slate-600" />
              </div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">{t("Hali resurslar yo'q")}</p>
              <p className="text-xs text-slate-400">{t(isUser ? 'Yuqoridagi "+ Resurs qo\'shish" tugmasini bosing' : 'Resurslar topilmadi')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map(item => <CvItem key={item.n} item={item} isUser={isUser} onRemove={() => remove(item.n)} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** To'plamga resurs qo'shish (asl openAddToCollection / searchForCollection / toggleInCollection) */
function AddToCollection({ col, onClose }: { col: Collection; onClose: () => void }) {
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const [q, setQ] = useState('');
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { const tm = setTimeout(() => inp.current?.focus(), 100); return () => clearTimeout(tm); }, []);
  const allItems: Item[] = [];
  data.forEach(cat => { if (cat.id === 'my_apps') return; cat.items.forEach(i => allItems.push(i)); });
  const lq = q.toLowerCase();
  const filtered = q.trim() ? allItems.filter(i => i.n.toLowerCase().includes(lq) || (i.d || '').toLowerCase().includes(lq)) : allItems.slice(0, 40);
  const toggle = (name: string) => {
    const cols = listsUi.getState().userCols;
    const c = cols.find(x => x.id === col.id);
    if (!c) return;
    const items = c.items.includes(name) ? c.items.filter(n => n !== name) : [...c.items, name];
    saveUserCollections(cols.map(x => x.id === col.id ? { ...x, items } : x));
  };
  return (
    <div id="addToColModal" className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 pt-5 pb-3 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
              <i className="fa-solid fa-plus text-white text-sm" />
            </div>
            <div className="flex-1">
              <h3 className="text-[13px] font-black text-slate-800 dark:text-white" id="atcTitle">{t(`"${col.title}" ga qo'shish`)}</h3>
              <p className="text-[10px] text-slate-400">{t("Tavsiyaga resurs qo'shing")}</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-colors">
              <i className="fa-solid fa-xmark text-sm" />
            </button>
          </div>
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px]" />
            <input ref={inp} id="atcSearch" placeholder={t('Resurs nomi...')} value={q} onChange={e => setQ(e.target.value)}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-violet-400" />
          </div>
        </div>
        <div id="atcList" className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
          {filtered.slice(0, 50).map((item, k) => {
            const inCol = col.items.includes(item.n);
            return (
              <div key={k} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors cursor-pointer group/atc" onClick={() => toggle(item.n)}>
                <div className="shrink-0">
                  <MiniIcon it={item} list={PAL6.slice(0, 4)} cls="w-8 h-8 rounded-xl object-contain" txt="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold text-slate-800 dark:text-white truncate">{item.n}</p>
                  {item.d ? <p className="text-[10px] text-slate-400 truncate">{item.d.slice(0, 50)}</p> : null}
                </div>
                <div className={`shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${inCol ? 'bg-violet-500 border-violet-500' : 'border-slate-300 dark:border-slate-600 group-hover/atc:border-violet-400'}`} data-checked={inCol ? '1' : '0'}>
                  {inCol ? <i className="fa-solid fa-check text-white text-[9px]" /> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const COLORS: [string, string][] = [
  ['from-violet-500 to-fuchsia-500', 'bg-gradient-to-br from-violet-500 to-fuchsia-500'],
  ['from-sky-500 to-blue-600', 'bg-gradient-to-br from-sky-500 to-blue-600'],
  ['from-emerald-500 to-teal-600', 'bg-gradient-to-br from-emerald-500 to-teal-600'],
  ['from-orange-500 to-amber-500', 'bg-gradient-to-br from-orange-500 to-amber-500'],
  ['from-pink-500 to-rose-500', 'bg-gradient-to-br from-pink-500 to-rose-500'],
  ['from-indigo-500 to-violet-600', 'bg-gradient-to-br from-indigo-500 to-violet-600'],
  ['from-red-500 to-orange-500', 'bg-gradient-to-br from-red-500 to-orange-500'],
  ['from-cyan-500 to-sky-600', 'bg-gradient-to-br from-cyan-500 to-sky-600'],
  ['from-slate-600 to-slate-800', 'bg-gradient-to-br from-slate-600 to-slate-800'],
  ['from-lime-500 to-green-600', 'bg-gradient-to-br from-lime-500 to-green-600'],
];
const NC_IN = 'rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-violet-400';

/** Yangi tavsiya / tahrirlash (asl openNewCollectionModal, saveNewCollection, openEditCollection, updateUserCollection) */
function NewCollection({ edit, onClose, onDone }: { edit: Collection | null; onClose: () => void; onDone: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const [emoji, setEmoji] = useState(edit ? edit.emoji || '' : '📁');
  const [title, setTitle] = useState(edit ? edit.title : '');
  const [desc, setDesc] = useState(edit ? edit.desc || '' : '');
  // tahrirlashda belgi ring-offset-1 bilan (asl kabi), bosilganda ring-offset-2
  const [color, setColor] = useState<{ v: string | null; off: string }>(edit ? { v: COLORS.some(c => c[0] === edit.color) ? edit.color : null, off: 'ring-offset-1' } : { v: COLORS[0][0], off: 'ring-offset-2' });
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { const tm = setTimeout(() => inp.current?.focus(), 100); return () => clearTimeout(tm); }, []);

  const save = () => {
    const s = api.getState();
    const cols = listsUi.getState().userCols;
    if (edit) {
      if (!cols.some(c => c.id === edit.id)) return;
      saveUserCollections(cols.map(c => c.id !== edit.id ? c : {
        ...c, title: title.trim() || c.title, emoji: emoji.trim() || c.emoji, desc: desc.trim() || '',
        color: color.v || c.color, faIcon: c.faIcon || 'fa-layer-group',
      }));
      onDone();
      s.showToast('Tavsiya yangilandi!', 'fa-circle-check text-emerald-400');
      return;
    }
    const tt = title.trim();
    if (!tt) { s.showToast('Nomi kiritilishi shart!', 'fa-circle-xmark text-red-400'); return; }
    saveUserCollections([...cols, { id: 'uc_' + Date.now(), title: tt, emoji: emoji.trim() || '📁', desc: desc.trim() || '', color: color.v || 'from-violet-500 to-fuchsia-500', faIcon: 'fa-layer-group', items: [] }]);
    onDone();
    s.showToast(`"${tt}" yaratildi! Endi resurs qo'shing.`, 'fa-circle-check text-emerald-400');
  };

  return (
    <div id="newCollectionModal" className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-slate-200/60 dark:border-slate-700/60 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
            <i className="fa-solid fa-folder-plus text-white text-sm" />
          </div>
          <h3 className="text-[13px] font-black text-slate-800 dark:text-white flex-1">{t(edit ? 'Tavsiyani tahrirlash' : 'Yangi tavsiya')}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-colors">
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">{t('Emoji va nomi *')}</label>
            <div className="flex gap-2">
              <input id="ncEmoji" maxLength={2} value={emoji} onChange={e => setEmoji(e.target.value)} className={`w-12 text-center text-xl ${NC_IN} py-2.5`} />
              <input ref={inp} id="ncTitle" placeholder={t("Masalan: Mening AI to'plamim")} value={title} onChange={e => setTitle(e.target.value)} className={`flex-1 ${NC_IN} px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200`} />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">{t('Qisqacha tavsif')}</label>
            <input id="ncDesc" placeholder={t("Bu to'plam nima uchun?")} value={desc} onChange={e => setDesc(e.target.value)} className={`w-full ${NC_IN} px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200`} />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2 block">{t('Rang tanlang')}</label>
            <div className="grid grid-cols-5 gap-2">
              {COLORS.map(([val, cls]) => (
                <button key={val} data-color={val} onClick={() => setColor({ v: val, off: 'ring-offset-2' })}
                  className={`nc-color w-full aspect-square rounded-xl ${cls} transition-all hover:scale-105 active:scale-95 ${color.v === val ? `ring-2 ${color.off} ring-violet-500` : ''}`} />
              ))}
            </div>
          </div>
        </div>
        <div className="px-5 pb-5">
          <button onClick={save} className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
            {edit
              ? <><i className="fa-solid fa-check mr-2" />{t(' Yangilash')}</>
              : <><i className="fa-solid fa-check mr-2 text-[11px]" />{t(' Yaratish')}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CollectionsView() {
  const api = useCatalogApi();
  const all = useAllCols();
  const userCols = useLists(s => s.userCols);
  const [ver, setVer] = useState(0);   // asl renderContent(): ro'yxat qayta chiziladi (qidiruv/guruh tozalanadi)
  const [cvId, setCvId] = useState<string | null>(null);
  const [atcId, setAtcId] = useState<string | null>(null);
  const [nc, setNc] = useState<{ edit: Collection | null; n: number } | null>(null);
  const [del, setDel] = useState<{ col: Collection; n: number } | null>(null);
  const closeCv = useMemo(() => () => setCvId(null), []);

  const act: Act = useMemo(() => ({
    view: id => setCvId(id),
    edit: id => { const c = listsUi.getState().userCols.find(x => x.id === id); if (c) setNc({ edit: c, n: Date.now() }); },
    del: id => { const c = [...DEFAULT_COLLECTIONS, ...listsUi.getState().userCols].find(x => x.id === id); if (c) setDel({ col: c, n: Date.now() }); },
    add: () => setNc({ edit: null, n: Date.now() }),
  }), []);

  const cv = cvId ? all.find(c => c.id === cvId) || null : null;
  const atc = atcId ? userCols.find(c => c.id === atcId) || null : null;
  return (
    <>
      <CollectionsGrid key={ver} act={act} />
      {cv && <CollectionView col={cv} onClose={closeCv} onAdd={() => setAtcId(cv.id)} />}
      {atc && <AddToCollection col={atc} onClose={() => setAtcId(null)} />}
      {nc && <NewCollection key={nc.n} edit={nc.edit} onClose={() => setNc(null)} onDone={() => { setNc(null); setVer(v => v + 1); }} />}
      {del && (
        <DeleteConfirm key={del.n} title="Tavsiyani o'chirish" name={del.col.title} suffix=" tavsiyasi o'chiriladi"
          onGone={() => setDel(d => (d && d.n === del.n ? null : d))}
          onConfirm={() => {
            saveUserCollections(listsUi.getState().userCols.filter(c => c.id !== del.col.id));
            setVer(v => v + 1);
            api.getState().showToast("Tavsiya o'chirildi", 'fa-circle-check text-emerald-400');
          }} />
      )}
    </>
  );
}
