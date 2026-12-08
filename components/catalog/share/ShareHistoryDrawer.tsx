'use client';
// Ulashgan ro'yxatlarim (asl render.js → openShareHistoryDrawer, _loadShareViews, copyShareHistUrl, deleteShareHistory,
// clearShareHistory, openSharedListPreview). Tarix: localStorage lh_my_shares_v2. Ochish: listsUi.shareHist.
import { useEffect, useState } from 'react';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { copyText } from '@/lib/catalog/util';
import { listsUi, nextN, useLists } from '@/lib/catalog/lists';
import { SHARE_HIST_KEY, decodeShareList, fetchShareViews, fetchSharedList, getShareHistory, saveShareHistory, showListPage, type ShareHist } from './lib';

type Views = Record<number, { v: number; opens: number }>;

/** Ro'yxatni ko'rish: qisqa havola — bazadan, hash havola — o'zidan (asl openSharedListPreview) */
async function openSharedListPreview(showToast: (m: string, ic?: string) => void, url: string) {
  const m = url.match(/\/share-([a-z0-9]{4,16})\/?$/i);
  if (m) {
    const code = m[1];
    showToast('Yuklanmoqda...', 'fa-spinner fa-spin text-violet-400');
    try {
      const r = await fetchSharedList(code);
      if (r && r.data && r.data.items) { r.data._clicks = (r.clicks as Record<string, number>) || {}; showListPage(r.data, code, r.views); return; }
    } catch (e) { /* */ }
    showToast("Ro'yxat topilmadi", 'fa-circle-xmark text-red-500');
    return;
  }
  // Hash URL fallback
  const hm = url.match(/#s=(.+)/);
  if (hm) {
    const data = decodeShareList(hm[1]);
    if (data && data.items) { showListPage(data, null, 0); return; }
  }
  window.open(url, '_blank');
}

function Row({ h, idx, views, onDel }: { h: ShareHist; idx: number; views: Views; onDel: () => void }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const tm = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(tm); }, [copied]);
  const d = new Date(h.ts);
  const dateStr = d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  const isShort = h.code && !h.url.includes('#s=');
  const title = h.title || "E-Link ro'yxati";
  const tgUrl = 'https://t.me/share/url?url=' + encodeURIComponent(h.url) + '&text=' + encodeURIComponent(title + ' — E-Link UZ');
  const waUrl = 'https://wa.me/?text=' + encodeURIComponent(title + ' — E-Link UZ\n' + h.url);
  const vw = views[idx];
  const copy = async () => { await copyText(h.url); api.getState().showToast('Havola nusxalandi! 🎉', 'fa-link text-violet-400'); setCopied(true); };
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-violet-50/50 dark:hover:bg-violet-500/5 transition-colors group border-b border-slate-100 dark:border-slate-800/80 last:border-0">
      {/* Icon */}
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
        <i className="fa-solid fa-share-nodes text-white text-[9px]" />
      </div>
      {/* Info */}
      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openSharedListPreview(api.getState().showToast, h.url)}>
        <div className="flex items-center gap-1.5">
          <p className="text-[12px] font-black text-slate-800 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{h.title || t("Ro'yxat")}</p>
          {isShort
            ? <span className="shrink-0 text-[8px] font-black bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">{t('qisqa')}</span>
            : <span className="shrink-0 text-[8px] font-black bg-amber-50 dark:bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded-full">hash</span>}
        </div>
        <p className="text-[10px] text-slate-400 leading-none mt-0.5 flex items-center gap-1">
          <i className="fa-solid fa-layer-group text-[8px]" />{t(`${h.count || 0} resurs`)}
          <span className="text-slate-200 dark:text-slate-700">·</span>{dateStr} {timeStr}
          {isShort ? <><span className="text-slate-200 dark:text-slate-700">·</span>
            <span id={'shViews_' + idx}>{vw ? (
              <><i className="fa-solid fa-eye text-violet-400 text-[9px]" /><span className="text-violet-500 dark:text-violet-400 font-black">{vw.v.toLocaleString()}</span><span className="text-slate-400 font-normal">{t(" ko'rildi")}</span>
                {vw.opens ? <> <span className="text-slate-300">·</span> <i className="fa-solid fa-arrow-pointer text-violet-400 text-[9px]" /><span className="text-violet-500 dark:text-violet-400 font-black">{vw.opens.toLocaleString()}</span><span className="text-slate-400 font-normal">{t(' marta ochildi')}</span></> : null}</>
            ) : <><i className="fa-solid fa-eye text-[8px] opacity-40" /> —</>}</span></> : null}
        </p>
      </div>
      {/* Actions */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button onClick={copy} aria-label={t('Havolani nusxalash')}
          className={`h-7 px-2.5 flex items-center gap-1 rounded-lg bg-violet-500 hover:bg-violet-600 text-white text-[10px] font-bold transition-all active:scale-95 shadow-sm shadow-violet-500/20${copied ? ' bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200' : ''}`}>
          {copied ? <><i className="fa-solid fa-check text-[10px]" />{t(' Nusxalandi')}</>
            : <><i className="fa-solid fa-copy text-[9px]" aria-hidden="true" /> <span className="hidden sm:inline text-[10px]">{t('Nusxalash')}</span></>}
        </button>
        <button onClick={() => window.open(tgUrl, '_blank')} aria-label={t('Telegram orqali ulashish')}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-[#2AABEE] hover:bg-[#2AABEE]/10 transition-all active:scale-95">
          <i className="fa-brands fa-telegram text-sm" aria-hidden="true" />
        </button>
        <button onClick={() => window.open(waUrl, '_blank')} aria-label={t('WhatsApp orqali ulashish')}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-[#25D366] hover:bg-[#25D366]/10 transition-all active:scale-95">
          <i className="fa-brands fa-whatsapp text-sm" aria-hidden="true" />
        </button>
        <button onClick={onDel} aria-label={t("Ulashish tarixidan o'chirish")}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all active:scale-95">
          <i className="fa-solid fa-trash text-[10px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** "O'chirilsinmi?" / "Barchasi o'chirilsinmi?" */
function Confirm({ all, onYes, onNo }: { all: boolean; onYes: () => void; onNo: () => void }) {
  const t = useCatalog(s => s.t);
  return (
    <div id="_shareDelConfirm" className="fixed inset-0 z-[700] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" id="_sdcBg" onClick={onNo} />
      <div className="relative glass rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 w-full max-w-xs text-center animate-fade-up">
        <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-3">
          <i className={`fa-solid ${all ? 'fa-trash-can' : 'fa-trash'} text-red-500 text-sm`} />
        </div>
        <p className="text-sm font-black text-slate-800 dark:text-white mb-1">{t(all ? "Barchasi o'chirilsinmi?" : "O'chirilsinmi?")}</p>
        <p className="text-[11px] text-slate-400 mb-4">{t(all ? "Barcha ulashgan ro'yxatlar tarixdan o'chiriladi" : "Bu ro'yxat tarixdan o'chiriladi")}</p>
        <div className="flex gap-2">
          <button id="_sdcCancel" onClick={onNo} className="flex-1 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
            {t('Bekor')}
          </button>
          <button id="_sdcConfirm" onClick={onYes} className="flex-1 py-2 rounded-xl text-[12px] font-bold bg-red-500 hover:bg-red-600 text-white transition-all active:scale-95">
            {t(all ? 'Tozalash' : "O'chirish")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ShareHistoryDrawer() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const open = useLists(s => s.shareHist);
  const [hist, setHist] = useState<ShareHist[]>([]);
  const [views, setViews] = useState<Views>({});
  const [shown, setShown] = useState(false);
  const [confirm, setConfirm] = useState<{ url?: string; all: boolean } | null>(null);
  const close = () => listsUi.setState({ shareHist: 0 });

  useEffect(() => {
    setShown(false); setViews({});
    if (!open) return;
    const h = getShareHistory();
    if (!h.length) { close(); return; }
    setHist(h);
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    // Ko'rishlar soni fonda
    const codes = h.slice(0, 30).map((x, idx) => ({ code: x.code, idx })).filter(x => x.code);
    if (codes.length) {
      fetchShareViews(codes.map(x => x.code as string)).then(rows => {
        if (!rows) return;
        const v: Views = {};
        rows.forEach(row => {
          const entry = codes.find(x => x.code === row.id);
          if (!entry) return;
          v[entry.idx] = { v: row.views || 0, opens: Object.values(row.item_clicks || {}).reduce((s, n) => s + (+n || 0), 0) };
        });
        setViews(v);
      }).catch(e => console.warn('[shareViews]', (e as Error).message));
    }
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); document.removeEventListener('keydown', esc); };
  }, [open]);

  const onYes = () => {
    const c = confirm!;
    setConfirm(null);
    if (c.all) {
      try { localStorage.removeItem(SHARE_HIST_KEY); } catch (e) { /* */ }
      listsUi.setState(s => ({ histVer: s.histVer + 1 }));
      close();
      api.getState().showToast('Tarix tozalandi', 'fa-trash text-slate-400');
      return;
    }
    saveShareHistory(getShareHistory().filter(x => x.url !== c.url));
    close();
    api.getState().showToast("Ro'yxat o'chirildi", 'fa-trash text-slate-400');
    setTimeout(() => listsUi.setState({ shareHist: nextN() }), 100);
  };

  return (
    <>
      {open ? (
        <div id="shareHistDrawer" className="fixed inset-0 z-[580] flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={close} />
          <div id="shareHistBox" className="relative glass w-full max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform transition-all duration-200 overflow-hidden"
            style={{ maxHeight: '80dvh', ...(shown ? { transform: 'translateY(0)', opacity: 1 } : { transform: 'translateY(1rem)', opacity: 0 }) }}>
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-share-nodes text-white text-[10px]" />
                </div>
                <span className="text-[13px] font-black text-slate-800 dark:text-white">{t("Ulashgan ro'yxatlarim")}</span>
                <span className="text-[10px] font-bold text-violet-500 bg-violet-50 dark:bg-violet-500/15 px-2 py-0.5 rounded-full">{hist.length}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setConfirm({ all: true })} aria-label={t("Barcha ulashish tarixini o'chirish")} className="h-7 px-2.5 text-[10px] font-bold text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all flex items-center gap-1">
                  <i className="fa-solid fa-trash-can text-[9px]" aria-hidden="true" />{t(" Hammasini o'chirish")}
                </button>
                <button onClick={close} aria-label={t('Yopish')} className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-all text-sm">
                  <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
                </button>
              </div>
            </div>
            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {hist.map((h, idx) => <Row key={h.url} h={h} idx={idx} views={views} onDel={() => setConfirm({ url: h.url, all: false })} />)}
            </div>
          </div>
        </div>
      ) : null}
      {confirm && <Confirm all={confirm.all} onYes={onYes} onNo={() => setConfirm(null)} />}
    </>
  );
}
