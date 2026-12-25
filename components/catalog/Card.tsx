'use client';
// Resurs kartasi (asl render.js → card()). Shaxsiy (isCustom) kartalarda papka / tahrirlash / o'chirish tugmalari —
// ularning amallari ro'yxatlar agenti ro'yxatdan o'tkazgan ext handler'lar orqali.
import { showVerified } from '@/lib/verified';
import { memo, useEffect, useState } from 'react';
import type { Item } from '@/lib/types';
import { useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { copyText, hostOf, unEnt } from '@/lib/catalog/util';
import ItemIcon from './ItemIcon';
import { Verified, hl, openUrl } from './bits';
import { newsActive } from '@/lib/news';
import { CLOSED_BADGE, INSTEAD, isClosed, isClosing } from '@/lib/closed';

/** Ko'rishlar soni (asl #cb-<nom>): klik qilinganda "sakraydi" */
function ClickCount({ name, label }: { name: string; label: string }) {
  const t = useCatalog(s => s.t);
  const c = useCatalog(s => s.globalClicks[name] || 0);
  const popN = useCatalog(s => (s.pop && s.pop.name === name ? s.pop.n : 0));
  const [pop, setPop] = useState(false);
  useEffect(() => {
    if (!popN) return;
    setPop(true);
    const tm = setTimeout(() => setPop(false), 200);
    return () => clearTimeout(tm);
  }, [popN]);
  const on = c > 0 || popN > 0;
  return (
    <div className={`flex items-center gap-1 text-[10px] font-bold rounded-full px-1.5 py-0.5
      ${on ? 'text-violet-500 dark:text-violet-400' : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity'}${pop ? ' do-pop' : ''}`}
      id={'cb-' + name.replace(/[^a-zA-Z0-9]/g, '_')} aria-label={t(`${label} ko'rishlar soni: ${c || 0}`)}>
      <i className="fa-regular fa-eye text-[9px]" aria-hidden="true" />
      <span>{c || 0}</span>
    </div>
  );
}

/** catLabel — qidiruv natijalarida resurs qaysi bo'limdanligi */
/** sponsored — pullik "Homiy" joy (lib/sponsored.ts): oltin ramka + ochiq "Homiy" belgisi */
function Card({ item, sponsored = false, catLabel }: { item: Item; sponsored?: boolean; catLabel?: string }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const q2 = useCatalog(s => s.cq.trim());
  const isFav = useCatalog(s => s.favorites.includes(item.n));
  const itemGuides = useCatalog(s => (!item.isCustom && s.guideByHost.get(hostOf(item.u))) || null);
  // Yurakcha bosilgandan keyin tugma klasslari asl toggleFav() dagidek qayta yoziladi
  const [favTouched, setFavTouched] = useState(false);

  const isBepul = item.t?.includes('bepul');
  const isPullik = item.t?.includes('pullik');
  const isMob = item.t?.includes('mobil');
  const hasWeb = item.t?.includes('web') || item.isCustom ||
    (item.u && !item.u.includes('play.google.com') && !item.u.includes('apps.apple.com') && !item.u.includes('appgallery.huawei'));
  const isCustom = !!item.isCustom;
  const lang = useCatalog(s => s.lang);
  // Yopilgan xizmat: sayt o'rniga eLink'dagi sahifasi ochiladi (nima bo'lgani va muqobillar)
  const off = !isCustom && isClosed(item.cl), soon = !isCustom && isClosing(item.cl);
  const catData = useCatalog(s => s.data);
  const isVerified = showVerified(catData, item);
  const rawUrl = (item.u || '').trim();
  // Faqat http(s) va market URL-lariga ruxsat
  const safeRawUrl = /^(https?:\/\/|market:\/\/)/i.test(rawUrl) ? rawUrl : '';
  const name = isCustom ? unEnt(item.n) : item.n;
  const desc = isCustom ? unEnt(item.d || '') : (item.d || '');
  // "Yangi" belgisi (admin qo'ygan, muddati bor) — matn katalog tilida keladi
  const news = !isCustom && newsActive(item.nw) ? item.nw.t : '';

  const mainClick = () => {
    const s = api.getState();
    if (isCustom) { if (!s.ext.openItemUrls?.(item.n)) openUrl(safeRawUrl); return; }
    if (off && item.cl?.s) { location.href = `${lang === 'uz' ? '' : '/' + lang}/r/${item.cl.s}/`; return; }
    if (isMob || item.androidUrl) { s.openPlatformModal(item.n, safeRawUrl, !!hasWeb, !!(isMob || item.androidUrl)); return; }
    s.addClick(item.n);
    setTimeout(() => api.getState().rerenderClickFor(item.n), 50);
    openUrl(safeRawUrl);
  };

  const favCls = favTouched
    ? 'fav-btn w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] transition-colors ' + (isFav ? 'bg-rose-100 text-rose-500 dark:bg-rose-500/20' : 'text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10')
    : `fav-btn w-7 h-7 rounded-full flex items-center justify-center text-[11px] shadow-sm backdrop-blur-sm transition-colors ${isFav ? 'bg-rose-100 text-rose-500 dark:bg-rose-500/20' : isCustom ? 'bg-transparent text-slate-300 opacity-0 group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10' : 'bg-white/80 dark:bg-slate-800/80 text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'}`;

  return (
    <article onClick={mainClick} aria-label={name} className={`card glass rounded-2xl p-4 flex flex-col h-full group relative cursor-pointer${sponsored ? ' card-sp' : ''}${off ? ' card-cl' : ''}`}>

      {/* TOP RIGHT: fav + drag handle for custom */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
        {isCustom && (
          <div className="drag-handle opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing" title={t("Tartibni o'zgartirish")}>
            <i className="fa-solid fa-grip-dots-vertical text-[9px]" />
          </div>
        )}
        <button onClick={e => { e.stopPropagation(); setFavTouched(true); api.getState().toggleFav(item.n); }}
          aria-label={t(isFav ? `${name}ni sevimlilardan olib tashlash` : `${name}ni sevimlilarga qo'shish`)}
          aria-pressed={isFav}
          className={favCls}>
          <i className={`fa-${isFav ? 'solid' : 'regular'} fa-heart`} aria-hidden={favTouched ? undefined : 'true'} />
        </button>
      </div>

      {/* LOGO + NAME + BADGES */}
      <div className="flex items-start gap-3 mb-2.5 relative z-10 pr-9">
        <div className="shrink-0">
          <div className="card-logo-wrap">
            <ItemIcon item={item} cls="w-11 h-11 object-contain" />
          </div>
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <div className="font-black text-[14px] text-slate-900 dark:text-white leading-snug flex items-center gap-1.5">
            <span className="truncate">{hl(name, q2)}</span>
            {isVerified && <Verified title={t('Rasmiy va ishonchli platforma')} />}
          </div>
          <div className="flex flex-wrap gap-1 mt-1.5 items-center">
            {sponsored && <span className="badge-sp" title={t("Pullik joylashuv — resurs egasi homiylik qilgan")}><i className="fa-solid fa-star" aria-hidden="true" />{t('Homiy')}</span>}
            {(off || soon) && <span className={'badge-cl' + (soon ? ' soon' : '')}>{CLOSED_BADGE[lang][off ? 0 : 1]}</span>}
            {news && <span className="badge-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{t('Yangi')}</span>}
            {itemGuides && (
              <button type="button" className="badge-guide" onClick={e => { e.stopPropagation(); api.getState().openGuides(item.n, hostOf(item.u)); }}
                title={t(`${name} orqali nima qilish mumkin — qadamma-qadam qo'llanma`)}
                aria-label={t(`${name} bo'yicha qo'llanmalar (${itemGuides.length} ta)`)}>
                <i className="fa-solid fa-book-open" aria-hidden="true" />{itemGuides.length > 1 ? t(itemGuides.length + " ta qo'llanma") : t("Qo'llanma")}
              </button>
            )}
            {isBepul && !off && <span className="badge-bepul">{t('✓ Bepul')}</span>}
            {isPullik && !off && <span className="badge-pullik">{t('💎 Pullik')}</span>}
            {isCustom && <span className="badge-custom">{t('Shaxsiy')}</span>}
            {catLabel && <span className="inline-flex items-center max-w-[150px] truncate text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400" title={catLabel}>{catLabel}</span>}
            {hasWeb && isMob && <span className="badge-web" title={t('Veb-sayt')}><i className="fa-solid fa-globe text-[9px]" /></span>}
            {isMob && <span className="badge-mob" title={t('Mobil ilova')}><i className="fa-solid fa-mobile-screen-button text-[9px]" /></span>}
          </div>
        </div>
      </div>

      {news && <p className="card-news relative z-10" title={news}>{news}</p>}

      {/* DESCRIPTION */}
      <p className={`text-[11.5px] text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors leading-relaxed ${isCustom ? '' : 'flex-1'} relative z-10`}>{hl(desc, q2)}{off && item.cl?.a.length ? <span className="card-cl-alt">{INSTEAD[lang]}: {item.cl.a.slice(0, 2).join(', ')}</span> : null}</p>

      {/* CARD FOOTER */}
      <div className={`flex items-center justify-between ${isCustom ? 'mt-1.5 pt-1.5' : 'mt-2.5 pt-2'} border-t border-slate-100/80 dark:border-slate-800/50 relative z-10`}>
        {isCustom ? (
          <>
            {/* Shaxsiy: o'ng pastda hover ikonkalar */}
            <div className="flex-1" />
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 fd-acts transition-opacity">
              <button onClick={e => { e.stopPropagation(); api.getState().ext.openMoveFolder?.(item.n, e.currentTarget); }} aria-label={t(`${name}ni papkaga ko'chirish`)} title={t("Papkaga ko'chirish")}
                className="card-action-btn text-slate-400 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10">
                <i className="fa-solid fa-folder-open text-[11px]" aria-hidden="true" />
              </button>
              <button onClick={e => { e.stopPropagation(); api.getState().ext.openEditModal?.(item.n); }} aria-label={t(`${name}ni tahrirlash`)}
                className="card-action-btn text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10">
                <i className="fa-solid fa-pen text-[11px]" aria-hidden="true" />
              </button>
              <button onClick={e => { e.stopPropagation(); api.getState().ext.deleteCustomApp?.(item.n); }} aria-label={t(`${name}ni o'chirish`)}
                className="card-action-btn text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
                <i className="fa-solid fa-trash text-[11px]" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Oddiy: Ko'rishlar + Report + Share */}
            <ClickCount name={item.n} label={name} />
            <div className="flex items-center gap-1.5">
              {/* Sayt egasi uchun: resursni homiy qilish (tepaga chiqarish). Faqat sichqoncha olib kelinganda ko'rinadi */}
              <button onClick={e => { e.stopPropagation(); api.getState().openSponsorModal(item.n, safeRawUrl); }}
                aria-label={t(`${name}ni homiy qilish`)} title={t('Homiy qilish — tepaga chiqarish')}
                className="card-action-btn sp-btn text-slate-400 dark:text-slate-500 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10">
                <i className="fa-solid fa-rocket text-[12px]" aria-hidden="true" />
              </button>
              <button onClick={e => { e.stopPropagation(); api.getState().openReportModal(item.n, safeRawUrl); }}
                aria-label={t(`${name} uchun muammo bildirish`)}
                className="card-action-btn text-slate-400 dark:text-slate-500 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10">
                <i className="fa-solid fa-triangle-exclamation text-sm" aria-hidden="true" />
              </button>
              <button onClick={e => { e.stopPropagation(); shareCard(api.getState(), item.n, safeRawUrl); }}
                aria-label={t(`${name}ni ulashish`)}
                className="card-action-btn text-slate-400 dark:text-slate-500 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10">
                <i className="fa-solid fa-share-nodes text-sm" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

export default memo(Card);

/** Kartani ulashish: telefonda — tizim oynasi, kompyuterda — havolani nusxalash (asl shareCard) */
export async function shareCard(s: { showToast: (m: string, ic?: string) => void }, name: string, url: string) {
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const shareData = { title: name + ' — E-Link UZ', text: name + ' — E-Link UZ da toping!', url };
  if (isMobile && navigator.share) {
    try { await navigator.share(shareData); return; } catch (e) { /* bekor qilindi */ }
  }
  // Desktop: clipboard copy
  await copyText(url);
  s.showToast(`"${name}" havolasi nusxalandi!`, 'fa-link text-violet-400');
}
