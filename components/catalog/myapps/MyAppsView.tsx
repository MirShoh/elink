'use client';
// Shaxsiy ro'yxat: papkalar bilan (asl render.js → _renderMyApps, _myBanner, _folderTile, _myCard, _bindFolderDrops
// va core.js → _initMyAppsDnD). Asosiy ko'rinish: papkalar (plitkalar) + papkaga kirmagan resurslar.
// Papka ichida faqat o'sha papka resurslari. Resursni sudrab tartibini o'zgartirish yoki papkaga tashlash mumkin.
import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { Item } from '@/lib/types';
import { useCatalog, useCatalogApi, type CatalogState } from '@/lib/catalog/store';
import { getDomain, unEnt } from '@/lib/catalog/util';
import { listsUi, nextN, useLists } from '@/lib/catalog/lists';
import ItemIcon from '../ItemIcon';
import { hl } from '../bits';
import { matchItem, sortItems } from '../Content';
import { getShareHistory } from '../share/lib';
import {
  closeMyFolder, deleteMyFolder, folderById, folderItems, folderOf, itemUrls, moveApp, openItemUrls, openMoveFolder, openMyFolder,
  openNewFolder, renameMyFolder, shareMyFolder, slOpen,
} from './actions';

function Banner() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  useLists(s => s.histVer);
  const histCount = getShareHistory().length;
  return (
    <div>
      <div className="fd-banner">
        <div className="fd-banner-ic" aria-hidden="true"><i className="fa-solid fa-list-check" /></div>
        <div className="fd-banner-tx">
          <p className="fd-banner-t">{t('Ro’yxat tuzish va ulashish')}</p>
          <p className="fd-banner-s"><b>{t('Papka')}</b>{t(' — resurslaringizni o’zingiz uchun saralash. ')}<b>{t('Ro’yxat')}</b>{t(' — tanlangan resurslarni havola orqali boshqalarga yuborish.')}</p>
        </div>
        <div className="fd-banner-btns">
          {histCount > 0 && <button onClick={() => listsUi.setState({ shareHist: nextN() })} className="fd-btn fd-btn-ghost"><i className="fa-solid fa-share-nodes" aria-hidden="true" />{t(' Ulashganlar ')}<span className="fd-pill">{histCount}</span></button>}
          <button onClick={() => api.getState().ext.openListBuilderModal?.()} className="fd-btn fd-btn-main"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />{t(' Ro’yxat tuzish')}</button>
        </div>
      </div>
    </div>
  );
}

// Amallar qatori: resurs qo'shish va yangi papka (ulashish — yuqoridagi bannerda)
function Toolbar() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  return (
    <div className="pl-bar">
      <button onClick={() => api.getState().ext.openCustomModal?.()} className="pl-btn pl-btn-main"><i className="fa-solid fa-plus" aria-hidden="true" />{t("Resurs qo'shish")}</button>
      <button onClick={() => openNewFolder(api)} className="pl-btn"><i className="fa-solid fa-folder-plus" aria-hidden="true" />{t('Yangi papka')}</button>
    </div>
  );
}

type Drop = { key: string | null; set: (k: string | null) => void; enabled: boolean };
// Resursni papkaga sudrab tashlash: papka kartasiga — o'sha papkaga; papka ichida "← Shaxsiy ro'yxat" ga — asosiy ro'yxatga
function dropProps(api: ReturnType<typeof useCatalogApi>, drop: Drop, key: string, fid: string | null) {
  if (!drop.enabled) return {};
  return {
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!document.body.classList.contains('fd-dragging')) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move'; drop.set(key);
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) drop.set(null); },
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault(); drop.set(null); document.body.classList.remove('fd-dragging');
      const name = e.dataTransfer.getData('text/plain');
      if (name && api.getState().customApps.some(a => a.n === name)) moveApp(api, name, fid);
    },
  };
}

function FolderTile({ f, drop }: { f: { id: string; name: string; src?: string }; drop: Drop }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const customApps = useCatalog(s => s.customApps);
  const items = customApps.filter(a => a.f === f.id);
  return (
    <div className={`pl-fold${drop.key === f.id ? ' fd-drop-on' : ''}`} role="button" tabIndex={0} onClick={() => openMyFolder(api, f.id)}
      onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) openMyFolder(api, f.id); }}
      aria-label={t(`${f.name} papkasi, ${items.length} ta resurs`)} data-folder={f.id} {...dropProps(api, drop, f.id, f.id)}>
      <span className="pl-fold-ic" aria-hidden="true"><i className="fa-solid fa-folder" /></span>
      <span className="pl-fold-b">
        <b title={f.name}>{f.name}</b>
        <small>{items.length ? <span className="fd-tile-logos" aria-hidden="true">{items.slice(0, 3).map((i, k) => <span key={k} className="fd-logo"><ItemIcon item={i} cls="w-full h-full object-contain" /></span>)}</span> : null}{t(`${items.length} ta resurs`)}{f.src ? <i className="fa-solid fa-link" title={t('Ulashilgan ro’yxatdan olingan')} aria-label={t('Ulashilgan ro’yxatdan olingan')} /> : null}</small>
      </span>
      <button className="mc-more" onClick={e => { e.stopPropagation(); listsUi.setState({ mc: { name: f.name, folder: f.id, anchor: e.currentTarget } }); }}
        title={t('Amallar')} aria-label={t(`${f.name} — amallar`)} aria-haspopup="menu"><i className="fa-solid fa-ellipsis-vertical" aria-hidden="true" /></button>
    </div>
  );
}

// Shaxsiy ro'yxat kartasi: nom va izoh, pastda sayt manzili + papka va yurakcha. Butun karta bosiladi (saytni ochadi).
// Tahrirlash va o'chirish — "⋯" menyusida; izoh yo'q bo'lsa o'rnida "Izoh qo'shish"
function MyCard({ item, q2 }: { item: Item; q2: string }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const isFav = useCatalog(s => s.favorites.includes(item.n));
  const url = [item.u, item.androidUrl, item.iosUrl].map(u => String(u || '').trim()).find(u => /^https?:\/\//i.test(u)) || '';
  const name = unEnt(item.n || '');
  const nUrls = itemUrls(item).length;
  const desc = unEnt(item.d || '').trim();
  const click = () => {
    if (!url) { api.getState().ext.openEditModal?.(item.n); return; }
    if (!openItemUrls(api, item.n)) window.open(url, '_blank', 'noopener,noreferrer');
    slOpen(api, item.n);
  };
  return (
    <article className="mc mc-lg" onClick={click} title={url ? t('Ochish') : undefined}>
      <div className="mc-top">
        <span className="mc-logo card-logo-wrap"><ItemIcon item={item} cls="w-full h-full object-contain" /></span>
        <div className="mc-b">
          <b>{url ? <a href={url} target="_blank" rel="noopener noreferrer" onClick={e => { e.preventDefault(); e.stopPropagation(); click(); }}>{hl(name, q2)}</a> : hl(name, q2)}</b>
          {desc
            ? <p className="mc-d" title={desc}>{hl(desc, q2)}</p>
            : <button className="mc-d mc-d-add" onClick={e => { e.stopPropagation(); api.getState().ext.openEditModal?.(item.n); }}>{t("Izoh qo'shish")}</button>}
        </div>
        <button className="mc-more" data-n={name} onClick={e => { e.stopPropagation(); listsUi.setState({ mc: { name: item.n, anchor: e.currentTarget } }); }}
          title={t('Amallar')} aria-label={t(`${name} — amallar`)} aria-haspopup="menu"><i className="fa-solid fa-ellipsis-vertical" aria-hidden="true" /></button>
      </div>
      <div className="mc-foot">
        <span className="mc-url">{url ? <>{nUrls > 1 ? t(`${nUrls} ta havola · ${getDomain(url)}`) : getDomain(url)}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></> : null}</span>
        <button className="mc-ib" onClick={e => { e.stopPropagation(); openMoveFolder(api, item.n, e.currentTarget); }} title={t('Papkaga ko’chirish')} aria-label={t('Papkaga ko’chirish')} aria-haspopup="menu"><i className="fa-solid fa-folder-open" aria-hidden="true" /></button>
        <button className={`mc-ib${isFav ? ' on' : ''}`} onClick={e => { e.stopPropagation(); api.getState().toggleFav(item.n); }} aria-pressed={isFav} title={t(isFav ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo’shish')} aria-label={t(isFav ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo’shish')}><i className="fa-solid fa-heart" aria-hidden="true" /></button>
      </div>
    </article>
  );
}

const IND_STYLE = { position: 'absolute', top: 0, bottom: 0, width: '3px', background: 'linear-gradient(to bottom,#8b5cf6,#d946ef)', borderRadius: '99px', zIndex: 50, pointerEvents: 'none', boxShadow: '0 0 8px #8b5cf666' } as const;

export default function MyAppsView() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const customApps = useCatalog(s => s.customApps);
  const myFolders = useCatalog(s => s.myFolders);
  const myFolderOpen = useCatalog(s => s.myFolderOpen);
  const cq = useCatalog(s => s.cq);
  useCatalog(s => s.filters); useCatalog(s => s.sortMode);
  const s: CatalogState = api.getState();
  const folder = folderById(s, myFolderOpen);
  const q = (cq || '').trim();

  // Drag-and-drop holati
  const dragSrc = useRef<string | null>(null);
  const insBefore = useRef(true);
  const [dragging, setDragging] = useState<string | null>(null);
  const [ind, setInd] = useState<{ name: string; before: boolean } | null>(null);
  const [rel, setRel] = useState<Record<string, true>>({});
  const [pop, setPop] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const drop: Drop = { key: dropKey, set: setDropKey, enabled: !q };

  useEffect(() => { if (myFolderOpen && !folder) api.setState({ myFolderOpen: null }); }, [myFolderOpen, folder, api]);
  useEffect(() => () => document.body.classList.remove('fd-dragging'), []);

  const empty = !folder && customApps.length === 0 && myFolders.length === 0;
  let items: Item[] = [];
  let all: Item[] = [];
  if (!empty) {
    if (folder) { all = folderItems(s, folder.id); items = sortItems(s, all.filter(i => matchItem(s, i, null))); }
    else if (q) items = sortItems(s, customApps.filter(i => matchItem(s, i, null)));   // Qidiruvda — barcha papkalardagi mos resurslar
    else items = sortItems(s, customApps.filter(a => !folderOf(s, a)).filter(i => matchItem(s, i, null)));
  }
  const resultCount = empty ? '' : folder ? `${folder.name} · ${items.length} ta resurs` : `${customApps.length} ta resurs${myFolders.length ? ` · ${myFolders.length} ta papka` : ''}`;
  useEffect(() => { api.setState({ resultCount }); }, [resultCount, api]);

  if (empty) {
    return (
      <div className="animate-fade-up space-y-3">
        <Banner />
        <div>
          <div className="rounded-2xl border-2 border-dashed border-violet-200 dark:border-violet-800/50 p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-4 shadow-sm">
              <i className="fa-solid fa-folder-open text-2xl text-slate-400" aria-hidden="true" />
            </div>
            <h3 className="text-base font-black text-slate-800 dark:text-white mb-1.5">{t("Shaxsiy resurslaringizni qo'shing")}</h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed mb-5">{t('Istalgan sayt, ilova yoki havola — bitta joyda saqlang, papkalarga ajrating va 1 klik bilan kiring')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={() => api.getState().ext.openCustomModal?.()} className="fd-btn fd-btn-main"><i className="fa-solid fa-plus" aria-hidden="true" />{t(" Birinchi resursni qo'shish")}</button>
              <button onClick={() => openNewFolder(api)} className="fd-btn fd-btn-ghost"><i className="fa-solid fa-folder-plus" aria-hidden="true" />{t(' Papka yaratish')}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Tartibni sudrab o'zgartirish (asl _initMyAppsDnD)
  const dnd = (name: string) => q ? {} : {
    draggable: true,
    onDragStart: (e: DragEvent<HTMLDivElement>) => {
      dragSrc.current = name;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', name);
      document.body.classList.add('fd-dragging');
      setTimeout(() => setDragging(name), 0);
    },
    onDragEnd: () => {
      setDragging(null); setInd(null); dragSrc.current = null;
      document.body.classList.remove('fd-dragging'); setDropKey(null);
    },
    onDragOver: (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (!dragSrc.current || dragSrc.current === name) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const before = e.clientX < rect.left + rect.width / 2;
      insBefore.current = before;
      setRel(r => (r[name] ? r : { ...r, [name]: true }));
      setInd(p => (p && p.name === name && p.before === before ? p : { name, before }));
    },
    onDragLeave: () => setInd(null),
    onDrop: (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const src = dragSrc.current;
      if (!src || src === name) return;
      setInd(null);
      // Faqat ekrandagi (shu papkadagi) resurslar o'rni almashadi — boshqa papkadagilar joyida qoladi
      const order = items.map(i => i.n).filter(n => n !== src);
      const at = order.indexOf(name) + (insBefore.current ? 0 : 1);
      order.splice(at, 0, src);
      const vis = new Set(order);
      const st = api.getState();
      const seq = order.map(n => st.customApps.find(a => a.n === n)).filter(Boolean) as Item[];
      let k = 0;
      st.saveCustomApps(st.customApps.map(a => (vis.has(a.n) && k < seq.length ? seq[k++] : a)));
      // Mini animatsiya
      setPop(src);
      setTimeout(() => setPop(p => (p === src ? null : p)), 200);
    },
  };

  return (
    <div className="animate-fade-up space-y-3">
      {!folder && <><Banner /><Toolbar /></>}
      {folder ? (
        <div>
          <div className="pl-bar pl-bar-f">
            <button onClick={() => closeMyFolder(api)} className={`pl-back${dropKey === 'main' ? ' fd-drop-on' : ''}`} data-drop-main="1" aria-label={t("Shaxsiy ro'yxatga qaytish")} title={t('Resursni shu yerga sudrab tashlasangiz, asosiy ro\'yxatga o\'tadi')}
              {...dropProps(api, drop, 'main', null)}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{t("Shaxsiy ro'yxat")}</button>
            <span className="pl-fold-ic" aria-hidden="true"><i className="fa-solid fa-folder-open" /></span>
            <div className="pl-fold-b pl-head-b"><b>{folder.name}</b><small>{t(`${all.length} ta resurs`)}</small></div>
            <button onClick={() => api.getState().ext.openCustomModal?.()} className="pl-btn pl-btn-main"><i className="fa-solid fa-plus" aria-hidden="true" />{t("Resurs qo'shish")}</button>
            {all.length ? <button onClick={() => shareMyFolder(api, folder.id)} className="pl-btn"><i className="fa-solid fa-share-nodes" aria-hidden="true" />{t('Ulashish')}</button> : null}
            <button onClick={() => renameMyFolder(api, folder.id)} className="pl-btn pl-btn-ic" title={t("Nomini o'zgartirish")} aria-label={t("Nomini o'zgartirish")}><i className="fa-solid fa-pen" aria-hidden="true" /></button>
            <button onClick={() => deleteMyFolder(api, folder.id)} className="pl-btn pl-btn-ic pl-btn-del" title={t("Papkani o'chirish")} aria-label={t("Papkani o'chirish")}><i className="fa-solid fa-trash" aria-hidden="true" /></button>
          </div>
        </div>
      ) : !q && myFolders.length ? (
        <>
          <div>
            <div className="fd-sub">{t('Papkalar')}<span className="fd-pill">{myFolders.length}</span></div>
            <div className="pl-folds">{myFolders.map(f => <FolderTile key={f.id} f={f} drop={drop} />)}</div>
          </div>
          <div>
            <div className="fd-sub">{t("Asosiy ro'yxat")}<span className="fd-pill">{customApps.filter(a => !folderOf(s, a)).length}</span>{items.length ? <span className="fd-dnd-hint">{t('Resursni sichqoncha bilan papkaga sudrab tashlash mumkin')}</span> : null}</div>
            {!items.length && <p className="fd-hint">{t('Bu yerda papkaga solinmagan resurslar turadi.')}</p>}
          </div>
        </>
      ) : null}

      <div id="myAppsGrid" className="mc-grid mc-grid-lg">
        {items.map(i => (
          <div key={i.n} data-appname={i.n} {...dnd(i.n)}
            className={[dragging === i.n ? 'opacity-30 scale-95 ring-2 ring-violet-400/50' : '', pop === i.n ? 'scale-105' : ''].filter(Boolean).join(' ') || undefined}
            style={rel[i.n] ? { position: 'relative' } : undefined}>
            {ind && ind.name === i.n && ind.before && <div className="dnd-drop-indicator" style={{ ...IND_STYLE, left: '-6px' }}><div className="dnd-drop-line" /></div>}
            <MyCard item={i} q2={q} />
            {ind && ind.name === i.n && !ind.before && <div className="dnd-drop-indicator" style={{ ...IND_STYLE, right: '-6px' }}><div className="dnd-drop-line" /></div>}
          </div>
        ))}
      </div>

      {folder && !items.length && !q && (
        <p className="fd-hint"><i className="fa-solid fa-lightbulb" aria-hidden="true" />{t(" Papka bo'sh. Yangi resurs qo'shing yoki boshqa resursning ")}<i className="fa-solid fa-folder-open" aria-hidden="true" />{t(" tugmasi orqali shu papkaga ko'chiring.")}</p>
      )}
    </div>
  );
}
