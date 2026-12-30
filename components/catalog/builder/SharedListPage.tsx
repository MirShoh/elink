'use client';
// Ulashilgan ro'yxat (asl builder.js → detectShareHash, showListPage, importToggleAll, copyImportUrl, closeImportModal,
// doImport). /share-<id> (shareId prop), #l=<kod> va #s=<kodlangan> havolalari. Ro'yxat tarixidan ko'rish ham shu oyna.
import { locked, openAccount } from '@/lib/account/gate';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Item } from '@/lib/types';
import { useCatalog, useCatalogApi, type Folder } from '@/lib/catalog/store';
import { cleanName, copyText, getDomain, unEnt } from '@/lib/catalog/util';
import { listsUi, useLists, type SharedData } from '@/lib/catalog/lists';
import ItemIcon from '../ItemIcon';
import { openMyFolder } from '../myapps/actions';
import { decodeShareList, enrichFromCatalog, fetchSharedList, incrementListViews, isMyShare, showListPage, slCount, slSaved } from '../share/lib';

const safeUrl = (u: unknown) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
const close = () => listsUi.setState({ sl: null });

function ListModal({ data, code, views }: { data: SharedData; code: string | null; views: number }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const catalog = useCatalog(s => s.data);
  const customApps = useCatalog(s => s.customApps);
  const myFolders = useCatalog(s => s.myFolders);
  const [shown, setShown] = useState(false);
  const [gone, setGone] = useState(false);
  const items = (data.items || []).map(i => enrichFromCatalog(catalog, i));
  const [chk, setChk] = useState<boolean[]>(() => items.map(() => true));
  const [copied, setCopied] = useState(false);
  const allRef = useRef<HTMLInputElement>(null);

  const loading = !items.length && data.title === 'Yuklanmoqda...';
  const isFolder = data.k === 'folder';
  const title = String(data.title || (isFolder ? 'Ulashilgan papka' : "Ulashilgan ro'yxat")).slice(0, 80);
  const author = String(data.a || data.author || '').slice(0, 40);
  const ts = data.ts ? new Date(data.ts).toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
  const shareUrl = code ? `https://elink.uz/share-${code}` : location.href;
  const mine = new Set(customApps.map(i => (i.n || '').toLowerCase()));
  const savedFolder = code ? myFolders.find(f => f.src === 'share-' + code) : null;
  const clicks = data._clicks && typeof data._clicks === 'object' ? data._clicks : {};
  const codeA = code && /^[a-z0-9_-]{4,32}$/i.test(code) ? code : '';
  const isOwner = isMyShare(codeA);   // "N marta ochildi" faqat ro'yxat egasiga
  const newCount = items.length;   // hammasi tanlanadi: sizda bor resurslar ham shu papkaga o'tkaziladi
  const [fname, setFname] = useState(savedFolder ? savedFolder.name : unEnt(title).slice(0, 40));
  const n = chk.filter(Boolean).length;

  useEffect(() => {
    document.body.classList.add('sl-open-body');
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, []);
  useEffect(() => { if (allRef.current) allRef.current.indeterminate = n > 0 && n < chk.length; }, [n, chk.length]);
  useEffect(() => { if (!copied) return; const tm = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(tm); }, [copied]);

  const closeModal = () => {
    setShown(false);
    document.body.classList.remove('sl-open-body');
    setTimeout(() => { setGone(true); if (listsUi.getState().sl?.data === data) close(); }, 250);
  };
  const copyUrl = async () => { await copyText(shareUrl); api.getState().showToast('Havola nusxalandi! 🎉', 'fa-link text-violet-400'); setCopied(true); };

  const doImport = () => {
    if (locked()) return openAccount();   // shaxsiy ro'yxat akkauntda turadi
    const s = api.getState();
    const selected = chk.map((c, idx) => (c && items[idx] ? { ...items[idx], _si: idx } : null)).filter(Boolean) as (Item & { _si: number })[];
    const slCode = codeA;
    if (!selected.length) { s.showToast('Hech narsa tanlanmadi!', 'fa-circle-xmark text-amber-500'); return; }
    // Papka: shu ro'yxatdan avval saqlangan bo'lsa — o'sha papka, aks holda yangi (nomi foydalanuvchi yozgani)
    const src = code ? 'share-' + code : null;
    let folders = s.myFolders;
    let folder: Folder | null | undefined = src ? folders.find(f => f.src === src) : null;
    if (!folder) {
      let name = cleanName(fname || '') || cleanName(data.title || '') || "Ulashilgan ro'yxat";
      const base = name; let k = 2;
      while (folders.some(f => f.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 36) + ' (' + (k++) + ')';
      folder = { id: s.newFolderId(), name, ts: Date.now(), ...(src ? { src } : {}) };
      folders = [...folders, folder];
      s.saveFolders(folders);
    }
    const fo = folder;
    const apps = [...s.customApps];
    let added = 0, skipped = 0, moved = 0;
    selected.forEach(item => {
      const nm = unEnt(item.n || '').trim().slice(0, 60);
      if (!nm) return;
      // Sizda bor resurs — nusxa emas (nomi takrorlanmasin), shu papkaga o'tkaziladi: papkada ro'yxatdagi hammasi bo'ladi
      const oi = apps.findIndex(a => a.n.toLowerCase() === nm.toLowerCase());
      if (oi >= 0) {
        const own = { ...apps[oi] };
        if (slCode) { own.sl = slCode; own.si = item._si; }   // shaxsiy ro'yxatdan ochilsa ham shu ro'yxatga sanaladi
        if (own.f === fo.id) skipped++; else { own.f = fo.id; own.fn = fo.name; moved++; }
        apps[oi] = own;
        return;
      }
      const tg = (Array.isArray(item.t) ? item.t : []).filter(x => typeof x === 'string').slice(0, 8);
      const newApp: Item = { n: nm, u: safeUrl(item.u), d: unEnt(item.d || '').slice(0, 200), t: tg, isCustom: true, f: fo.id, fn: fo.name };
      if (slCode) { newApp.sl = slCode; newApp.si = item._si; }
      const logo = safeUrl(item.logoUrl), aUrl = safeUrl(item.androidUrl || item.android), iUrl = safeUrl(item.iosUrl || item.ios);
      if (logo) newApp.logoUrl = logo;
      if (aUrl) newApp.androidUrl = aUrl;
      if (iUrl) newApp.iosUrl = iUrl;
      if (!newApp.u && !aUrl && !iUrl) return;
      apps.push(newApp);
      added++;
    });
    if (!added && !moved) {
      // Yangi papka bo'sh qolmasin
      if (!apps.some(a => a.f === fo.id)) s.saveFolders(folders.filter(f => f.id !== fo.id));
      s.showToast(skipped ? 'Tanlangan resurslar allaqachon shu papkada bor' : "Hech narsa qo'shilmadi", 'fa-circle-info text-blue-500');
      return;
    }
    s.saveCustomApps(apps);
    if (slCode) slSaved(slCode);
    closeModal();
    setTimeout(() => {
      const parts = [added ? `${added} ta qo'shildi` : '', moved ? `${moved} tasi sizda bor edi — papkaga o'tkazildi` : ''].filter(Boolean).join(', ');
      api.getState().showToast(`🎉 "${fo.name}" papkasi: ${added + moved + skipped} ta resurs (${parts})`, 'fa-circle-check text-emerald-400');
      openMyFolder(api, fo.id);
    }, 280);
  };

  // Kartochkani bosish resursni ochadi (↗ tugmasi bilan bir xil); saqlash uchun tanlash — chapdagi belgi katagi
  const listClick = (e: MouseEvent<HTMLDivElement>) => {
    const tg = e.target as HTMLElement;
    if (tg.closest('a, label, input, button')) return;
    const card = tg.closest('.sl-item'); if (!card) return;
    card.querySelector<HTMLAnchorElement>('.sl-open')?.click();
  };

  if (gone) return null;
  return (
    <div id="importListModal" className="fixed inset-0 z-[600] flex items-end sm:items-center justify-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="slTitle"
      onKeyDown={e => { if (e.key === 'Escape') closeModal(); }}>
      <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-md" onClick={closeModal} />
      <div id="importListBox" className={`sl-box relative glass w-full sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform transition-all duration-200 overflow-hidden ${shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>

        <div className="sl-hero">
          <button onClick={closeModal} className="sl-x" aria-label={t('Yopish')}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
          <div className="sl-hero-row">
            <div className="sl-hero-ic" aria-hidden="true"><i className={`fa-solid ${isFolder ? 'fa-folder-open' : 'fa-list-check'}`} /></div>
            <div className="min-w-0">
              <p className="sl-kicker sl-dots"><span>{t(isFolder ? 'Sizga papka ulashildi' : "Sizga ro'yxat ulashildi")}</span>{author ? <span>{unEnt(author)}</span> : null}</p>
              <h2 id="slTitle" className="sl-title">{t(unEnt(title))}</h2>
              <p className="sl-meta sl-dots">{loading ? null : <span>{t(`${items.length} ta resurs`)}</span>}{ts ? <span>{ts}</span> : null}{views ? <span>{t(`${Number(views)} marta ko'rilgan`)}</span> : null}</p>
            </div>
          </div>
        </div>

        {loading ? <div className="sl-loading"><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{t(" Ro'yxat yuklanmoqda...")}</div> : (
          <>
            <ol className="sl-steps">
              <li><span className="sl-n">1</span><span><b>{t('Ochish')}</b>{t(" — resursga o'tish uchun kartochkani bosing")}</span></li>
              <li><span className="sl-n">2</span><span><b>{t('Saqlash')}</b>{t(' — keraklilarini belgilang va o\'zingizga papka qilib oling')}</span></li>
            </ol>

            <div className="sl-lhead">
              <span>{t('Resurslar ')}<span className="sl-cnt">{items.length}</span></span>
              {newCount ? <label className="sl-all"><input ref={allRef} type="checkbox" id="slAll" checked={n === chk.length && n > 0} onChange={e => { const v = e.target.checked; setChk(c => c.map(() => v)); }} />{t(' Hammasini tanlash')}</label> : null}
            </div>

            <div className="sl-list" id="importItemsList" onClick={listClick}>
              {items.map((item, idx) => {
                const has = mine.has((item.n || '').toLowerCase());
                const tg = Array.isArray(item.t) ? item.t : [];
                const openUrl = safeUrl(item.u) || safeUrl(item.androidUrl) || safeUrl(item.iosUrl);
                const domain = openUrl ? getDomain(openUrl) : '';
                const uses = isOwner ? (clicks[idx] as number) | 0 : 0;
                return (
                  <div key={idx} className={`sl-item${has ? ' is-has' : ''}${chk[idx] ? ' is-on' : ''}`} data-idx={idx}>
                    <label className="sl-chk" title={t(has ? "Sizda bor — saqlansa shu papkaga o'tadi" : 'Saqlash uchun belgilash')}>
                      <input type="checkbox" className="import-chk" data-idx={idx} checked={!!chk[idx]} onChange={e => { const v = e.target.checked; setChk(c => c.map((x, i) => (i === idx ? v : x))); }}
                        aria-label={t(`${unEnt(item.n)} — saqlash uchun belgilash`)} />
                      <span className="sl-tick" aria-hidden="true"><i className="fa-solid fa-check" /></span>
                    </label>
                    <div className="sl-logo card-logo-wrap"><ItemIcon item={item} cls="w-full h-full object-contain" /></div>
                    <div className="sl-body">
                      <div className="sl-name">{unEnt(item.n)}{has ? <span className="sl-has"><i className="fa-solid fa-check" aria-hidden="true" />{t(' Sizda bor')}</span> : null}</div>
                      {item.d ? <p className="sl-desc">{unEnt(item.d)}</p> : null}
                      <div className="sl-tags">
                        {domain ? <span className="sl-dom">{domain}</span> : null}
                        {uses > 0 ? <span className="sl-uses" title={t(`Shu ro'yxat orqali ${uses} marta ochilgan`)}><i className="fa-solid fa-arrow-pointer" aria-hidden="true" />{t(` ${uses} marta ochildi`)}</span> : null}
                        {tg.includes('bepul') ? <span className="badge-bepul">{t('✓ Bepul')}</span> : null}
                        {tg.includes('mobil') ? <span className="badge-mob" title={t('Mobil ilova')}><i className="fa-solid fa-mobile-screen-button text-[9px]" aria-hidden="true" /></span> : null}
                      </div>
                    </div>
                    {openUrl ? <a href={openUrl} target="_blank" rel="noopener noreferrer" className="sl-open" onClick={codeA ? () => slCount(codeA, idx) : undefined} aria-label={t(`${unEnt(item.n)} — ochish`)}>{t('Ochish ')}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a> : null}
                  </div>
                );
              })}
            </div>

            <div className="sl-foot">
              {savedFolder ? (
                <p className="sl-saved"><i className="fa-solid fa-folder-open" aria-hidden="true" /> <span>{t("Bu ro'yxat ")}<b>&quot;{savedFolder.name}&quot;</b>{t(' papkangizda saqlangan.')}</span>
                  <button onClick={() => { closeModal(); setTimeout(() => openMyFolder(api, savedFolder.id), 260); }}>{t('Papkani ochish')}</button></p>
              ) : null}
              {newCount ? (
                <div className="sl-save-row">
                  <label className="sl-fname" title={t('Papka nomi')}>
                    <i className="fa-solid fa-folder" aria-hidden="true" />
                    <span className="sr-only">{t('Papka nomi')}</span>
                    <input id="slFolder" maxLength={40} value={fname} onChange={e => setFname(e.target.value)} disabled={!!savedFolder} placeholder={t('Papka nomi')} />
                  </label>
                  <button onClick={doImport} id="doImportBtn" className="fd-btn fd-btn-main sl-save" disabled={!n}>
                    <i className="fa-solid fa-folder-plus" aria-hidden="true" /> <span id="doImportBtnTxt">{t(n ? `${n} ta resursni papka qilib saqlash` : 'Avval resurs belgilang')}</span>
                  </button>
                </div>
              ) : <p className="sl-allhave"><i className="fa-solid fa-circle-check" aria-hidden="true" />{t(" Bu ro'yxatdagi hamma resurslar allaqachon shaxsiy ro'yxatingizda bor.")}</p>}
              <div className="sl-share">
                <span className="sl-share-t">{t('Boshqalarga yuborish:')}</span>
                <button onClick={copyUrl} className={`sl-sbtn sl-copy${copied ? ' bg-emerald-500' : ''}`} aria-label={t('Havolani nusxalash')}>
                  {copied ? <i className="fa-solid fa-check text-xs" /> : <><i className="fa-solid fa-link" aria-hidden="true" /><span>{t('Havolani nusxalash')}</span></>}
                </button>
                <button onClick={() => window.open('https://t.me/share/url?url=' + encodeURIComponent(shareUrl), '_blank', 'noopener')} className="sl-sbtn sl-tg" aria-label={t('Telegramda ulashish')}><i className="fa-brands fa-telegram" aria-hidden="true" /></button>
                <button onClick={() => window.open('https://wa.me/?text=' + encodeURIComponent(shareUrl), '_blank', 'noopener')} className="sl-sbtn sl-wa" aria-label={t('WhatsAppda ulashish')}><i className="fa-brands fa-whatsapp" aria-hidden="true" /></button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Manzildagi ulashilgan ro'yxat (asl detectShareHash) */
async function detectShareHash(shareId: string | null, prefix: string, toast: (m: string, ic?: string) => void) {
  const pathMatch = shareId || (location.pathname.match(/\/share-([a-z0-9]{4,16})\/?$/i) || [])[1] || null;
  const hashL = !pathMatch && location.hash.match(/^#l=([a-z0-9]{4,16})$/);
  const code = pathMatch || (hashL ? hashL[1] : null);
  if (code) {
    if (pathMatch) history.replaceState(history.state, '', prefix + '/');
    else history.replaceState(history.state, '', location.pathname + location.search);
    showListPage({ title: 'Yuklanmoqda...', items: [] }, code, 0);
    try {
      const r = await fetchSharedList(code);
      if (r && Array.isArray(r.data.items) && r.data.items.length) {
        incrementListViews(code);
        r.data._clicks = r.clicks && typeof r.clicks === 'object' ? r.clicks as Record<string, number> : {};
        showListPage(r.data, code, r.views + 1);
        return;
      }
    } catch (e) { console.error('[share] fetch/render:', (e as Error).message); }
    close();
    toast("Ro'yxat topilmadi yoki muddati o'tgan", 'fa-circle-xmark text-red-500');
    return;
  }
  const hash = location.hash;
  if (!hash || hash.length < 3) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  const full = hash.match(/^#s=(.+)/);
  if (!full) return;
  const data = decodeShareList(full[1]);
  if (!data || !Array.isArray(data.items) || !data.items.length) return;
  showListPage(data, null, 0);
}

export default function SharedListPage({ shareId }: { shareId: string | null }) {
  const api = useCatalogApi();
  const hydrated = useCatalog(s => s.hydrated);
  const sl = useLists(s => s.sl);
  const done = useRef(false);
  useEffect(() => {
    // Shaxsiy ma'lumotlar (papkalar, "Sizda bor") o'qilgach bir marta
    if (!hydrated || done.current) return;
    done.current = true;
    const s = api.getState();
    detectShareHash(shareId, s.prefix, s.showToast);
  }, [hydrated, shareId, api]);
  useEffect(() => () => document.body.classList.remove('sl-open-body'), []);
  if (!sl) return null;
  return <ListModal key={sl.n} data={sl.data} code={sl.code} views={sl.views} />;
}
