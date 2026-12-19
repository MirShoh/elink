'use client';
// Qidiruv maydonlari (kompyuter — chap menyuda, telefon — sarlavhada) va ostidagi takliflar ro'yxati
// (asl render.js → setupSearch, buildDropHTML, updateDrops, hideDrop, applySearch, applyGlobalSearch, removeHist)
import { useMemo, useRef } from 'react';
import type { Category, GuideListItem, Item } from '@/lib/types';
import { guidesHref, useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { isSponsored, splitSponsored } from '@/lib/sponsored';
import { SEARCH } from '@/lib/catalog/search';
import { GUIDE_ICONS, matchGuides } from '@/lib/catalog/guides';
import ItemIcon from './ItemIcon';
import { Verified, hl } from './bits';
import { showVerified } from '@/lib/verified';

type Sugg = Item & { _c: Category; _score: number };

type DropData = { histFiltered: string[]; isGlobal: boolean; catSugg: Sugg[]; otherSugg: Sugg[]; guideSugg: GuideListItem[] };

/** Takliflar ma'lumoti (asl buildDropHTML hisob qismi) — faqat ro'yxat ochiq bo'lsa hisoblanadi */
function useDrop(): DropData | null {
  const dropOpen = useCatalog(s => s.dropOpen);
  const q = useCatalog(s => s.query);
  const activeCat = useCatalog(s => s.activeCat);
  const srchHist = useCatalog(s => s.srchHist);
  const data = useCatalog(s => s.data);
  const guides = useCatalog(s => s.guides);
  return useMemo(() => {
    if (!dropOpen) return null;
    const histFiltered = q ? srchHist.filter(h => h.toLowerCase().includes(q.toLowerCase())) : srchHist;
    const isGlobal = activeCat === 'all' || activeCat === 'home' || activeCat === 'favorites';
    let catSugg: Sugg[] = [];
    const otherSugg: Sugg[] = [];
    // "Qanday qilinadi?" qo'llanmalari ham ("pasport", "jarima", "загранпаспорт") — natijalar tepasida
    const guideSugg = q.trim().length >= 2 && activeCat !== 'my_apps' ? matchGuides(guides, q, 3).map(x => x.g) : [];
    if (q.length >= 1) {
      data.forEach(c => {
        if (c.id === 'my_apps') return;
        c.items.forEach(i => {
          const score = SEARCH.score(i, c, q);
          if (!score) return;
          if (isGlobal || c.id === activeCat) catSugg.push({ ...i, _c: c, _score: score });
          else if (otherSugg.length < 3) otherSugg.push({ ...i, _c: c, _score: score });
        });
      });
      catSugg.sort((a, b) => (b._score || 0) - (a._score || 0));
      // "Homiy" resurslar (mos kelsa, ko'pi bilan 3 ta) — natijalar tepasida, katalogdagi ro'yxat bilan bir xil
      const [spSugg, restSugg] = splitSponsored(catSugg);
      catSugg = [...spSugg, ...restSugg].slice(0, 8);
    }
    if (!(catSugg.length || otherSugg.length || histFiltered.length || guideSugg.length)) return null;
    return { histFiltered, isGlobal, catSugg, otherSugg, guideSugg };
  }, [dropOpen, q, activeCat, srchHist, data, guides]);
}

function DropContent({ r }: { r: DropData }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const q = useCatalog(s => s.query);
  const activeCat = useCatalog(s => s.activeCat);
  const data = useCatalog(s => s.data);
  const globalClicks = useCatalog(s => s.globalClicks);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);

  const { histFiltered, isGlobal, catSugg, otherSugg, guideSugg } = r;
  const cat = data.find(c => c.id === activeCat);
  const s = () => api.getState();

  return (
    <>
      {!isGlobal && activeCat !== 'my_apps' && (catSugg.length || otherSugg.length) ? (
        <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
          <i className={`fa-solid ${cat?.icon || 'fa-filter'} text-[9px] text-violet-400`} />
          <span className="text-[10px] font-black text-violet-500 uppercase tracking-wider flex-1">{t(`${cat?.title || ''} ichida`)}</span>
        </div>
      ) : null}

      {guideSugg.length ? (
        <>
          <div className="flex items-center gap-1.5 px-3 pt-2 pb-1">
            <i className="fa-solid fa-book-open text-[9px] text-violet-400" />
            <span className="text-[10px] font-black text-violet-500 uppercase tracking-wider">{t('Qanday qilinadi?')}</span>
            <span className="ml-auto text-[10px] font-bold text-slate-300 dark:text-slate-600">{t(`${guideSugg.length} ta`)}</span>
          </div>
          {guideSugg.map(g => (
            <a key={'g' + g.slug} href={guidesHref({ prefix, guideDrafts }, g.slug)}
              onMouseDown={() => s().commitHist(q)}
              className="s-row w-full text-left flex items-center gap-3 px-3 py-2.5 group">
              <div className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white flex items-center justify-center shadow-sm">
                <i className={`fa-solid ${GUIDE_ICONS[g.cluster] || 'fa-book-open'} text-[14px]`} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors">{hl(g.title, q)}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-snug truncate"><i className="fa-regular fa-clock text-[9px] mr-1" aria-hidden="true" />{g.duration || t("Qanday qilinadi? · qadamma-qadam qo'llanma")}</p>
              </div>
              <i className="fa-solid fa-arrow-right text-[10px] text-slate-300 group-hover:text-violet-500 transition-colors" aria-hidden="true" />
            </a>
          ))}
          {catSugg.length ? <div className="mx-2 my-1.5 border-t border-slate-100 dark:border-slate-700/50" /> : null}
        </>
      ) : null}

      {catSugg.length ? (
        <>
          <div className="flex items-center gap-1.5 px-3 pt-2 pb-1">
            <i className="fa-solid fa-magnifying-glass text-[9px] text-slate-300 dark:text-slate-600" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t('Natijalar')}</span>
            <span className="ml-auto text-[10px] font-bold text-slate-300 dark:text-slate-600">{t(`${catSugg.length} ta`)}</span>
          </div>
          {catSugg.map((i, idx) => {
            const isMob = i.t?.includes('mobil');
            const isBep = i.t?.includes('bepul');
            const isPul = i.t?.includes('pullik');
            const hasW = i.t?.includes('web') || i.isCustom || (i.u && !i.u.includes('play.google.com') && !i.u.includes('apps.apple.com'));
            const clk = globalClicks[i.n] || 0;
            const catLabel = isGlobal && i._c ? i._c.title.replace(/^\S+\s/, '').substring(0, 22) : '';
            return (
              <button key={idx} onClick={() => s().applySearch(i.n)}
                className={`s-row w-full text-left flex items-center gap-3 px-3 py-2.5 ${idx === 0 && q ? 'bg-violet-50/60 dark:bg-violet-500/8' : ''}`}>
                <div className="shrink-0 w-9 h-9 rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 flex items-center justify-center shadow-sm">
                  <ItemIcon item={i} cls="w-7 h-7 object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  {catLabel ? <div className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">{catLabel}</div> : null}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors">{hl(i.n, q)}</p>
                    {showVerified(api.getState().data, i) ? <Verified title={t('Rasmiy platforma')} /> : null}
                  </div>
                  {i.d ? <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-snug">{hl(i.d, q)}</p> : null}
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {isSponsored(i) ? <span className="badge-sp"><i className="fa-solid fa-star" aria-hidden="true" />{t('Homiy')}</span> : null}
                    {isBep ? <span className="badge-bepul">{t('✓ Bepul')}</span> : null}
                    {isPul ? <span className="badge-pullik">{t('💎 Pullik')}</span> : null}
                    {hasW && isMob ? <span className="badge-web" title={t('Veb-sayt')}><i className="fa-solid fa-globe text-[9px]" /></span> : null}
                    {isMob ? <span className="badge-mob" title={t('Mobil ilova')}><i className="fa-solid fa-mobile-screen-button text-[9px]" /></span> : null}
                    {clk > 0 ? <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-orange-400"><i className="fa-solid fa-fire text-[8px]" />{clk}</span> : null}
                  </div>
                </div>
              </button>
            );
          })}
        </>
      ) : null}

      {!isGlobal && activeCat !== 'my_apps' && otherSugg.length ? (
        <>
          <div className="mx-2 my-1.5 border-t border-slate-100 dark:border-slate-700/50" />
          <button onClick={() => s().applyGlobalSearch(q)} className="s-row w-full flex items-center gap-2 px-3 py-1.5 group">
            <i className="fa-solid fa-earth-asia text-[9px] text-slate-300 dark:text-slate-600 group-hover:text-violet-400 transition-colors" />
            <span className="text-[10px] font-black text-slate-400 group-hover:text-violet-500 uppercase tracking-wider transition-colors flex-1">{t('Barcha resurslardan qidirish')}</span>
            <span className="text-[9px] font-bold bg-violet-100 dark:bg-violet-500/15 text-violet-500 px-1.5 py-0.5 rounded-md">{otherSugg.length}+</span>
          </button>
          {otherSugg.slice(0, 2).map((i, k) => (
            <button key={k} onClick={() => s().applyGlobalSearch(q)} className="s-row w-full text-left flex items-center gap-2.5 px-3 py-2 opacity-55 hover:opacity-100 group">
              <div className="shrink-0 w-7 h-7 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-700/60 bg-white dark:bg-slate-800 flex items-center justify-center">
                <ItemIcon item={i} cls="w-5 h-5 object-contain" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-slate-600 dark:text-slate-400 truncate">{hl(i.n, q)}</p>
                {i.d ? <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{i.d}</p> : null}
              </div>
              <span className="text-[9px] text-slate-300 dark:text-slate-600 whitespace-nowrap shrink-0">{(i._c?.title || '').replace(/^\S+\s/, '').substring(0, 16)}</span>
            </button>
          ))}
        </>
      ) : null}

      {histFiltered.length ? (
        <>
          {catSugg.length || otherSugg.length ? <div className="mx-2 my-1.5 border-t border-slate-100 dark:border-slate-700/50" /> : null}
          <div className="flex items-center gap-1.5 px-3 pt-1.5 pb-1">
            <i className="fa-solid fa-clock-rotate-left text-[9px] text-slate-300 dark:text-slate-600" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t('Oxirgi qidiruvlar')}</span>
          </div>
          {histFiltered.slice(0, 4).map(h => (
            <div key={h} className="s-row flex items-center gap-2 px-3 py-1.5 group">
              <button onClick={() => s().applySearch(h)} className="flex-1 text-left flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-clock-rotate-left text-[9px] text-slate-300 dark:text-slate-600" />
                </div>
                <span className="text-[12.5px] font-semibold text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">{hl(h, q)}</span>
              </button>
              <button onClick={e => { e.stopPropagation(); s().removeHist(h); }}
                className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md flex items-center justify-center text-slate-300 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all text-[9px]">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
          ))}
        </>
      ) : null}

      {q.length >= 1 && (catSugg.length > 0 || otherSugg.length > 0) ? (
        <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700/50 flex items-center gap-2">
          <span className="text-[10px] text-slate-300 dark:text-slate-600 flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 font-mono text-[9px]">↵</kbd>
            {t(' barcha natijalar')}
          </span>
          <span className="ml-auto text-[10px] text-slate-300 dark:text-slate-600 flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 font-mono text-[9px]">Esc</kbd>
            {t(' yopish')}
          </span>
        </div>
      ) : null}
    </>
  );
}

/** Qidiruv maydoni + tozalash tugmasi + takliflar. mob — telefon sarlavhasidagi varianti */
export default function SearchBox({ mob }: { mob?: boolean }) {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const query = useCatalog(s => s.query);
  const searchPh = useCatalog(s => s.searchPh);
  const r = useDrop();
  const hasDrop = !!r;
  const inpRef = useRef<HTMLInputElement>(null);
  const showClr = !!query;
  const ph = t(searchPh ?? (mob ? 'Qidirish...' : 'Qidirish... (Ctrl+K)'));

  const clearS = () => {
    api.getState().clearSearch();
    (window.innerWidth > 768 ? document.getElementById('deskSrc') : document.getElementById('mobSrc'))?.focus();
  };
  const handlers = {
    value: query,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => api.getState().setQuery(e.target.value),
    onFocus: () => api.getState().setDropOpen(true),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') clearS();
      if (e.key === 'Enter') { const s = api.getState(); s.commitHist(s.query); s.setDropOpen(false); s.renderNow(); }
    },
    // maydondan chiqib ketish (natijalarni ko'rishga o'tish) ham yakunlangan qidiruv hisoblanadi
    onBlur: () => { setTimeout(() => { const s = api.getState(); s.commitHist(s.query); }, 250); },
  };
  const drop = r ? <DropContent r={r} /> : null;

  if (mob) {
    return (
      <div className="px-4 pb-2 search-wrapper relative" id="mobSWrap">
        <i className="fa-solid fa-magnifying-glass absolute left-7 text-slate-400 text-xs z-10 pointer-events-none" aria-hidden="true" />
        <label htmlFor="mobSrc" className="sr-only">{t('Resurslarni qidirish')}</label>
        <input ref={inpRef} id="mobSrc" type="text" autoComplete="off" placeholder={ph}
          aria-label={t('Resurslarni qidirish')} {...handlers}
          className="w-full text-sm bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60 rounded-2xl pl-8 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500/30 placeholder-slate-400" />
        <button id="mobClr" onClick={clearS} aria-label={t('Qidiruvni tozalash')} className={`absolute right-6 flex items-center justify-center w-6 h-6 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 z-10${showClr ? '' : ' opacity-0 pointer-events-none'}`}>
          <i className="fa-solid fa-circle-xmark text-[13px]" aria-hidden="true" />
        </button>
        <div id="mobDrop" className={`${hasDrop ? '' : 'hidden '}absolute top-full mt-1 left-4 right-4 glass rounded-xl z-[60] s-drop`}>
          <div id="mobDropIn" className="p-2">{hasDrop ? drop : null}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="sb-search search-wrapper mb-3" id="deskSWrap">
      <i className="fa-solid fa-magnifying-glass absolute left-3 text-slate-400 text-xs pointer-events-none" />
      <input ref={inpRef} id="deskSrc" type="text" autoComplete="off" spellCheck={false} placeholder={ph}
        aria-label={t('Resurslarni qidirish')} {...handlers}
        className="w-full text-sm bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60 rounded-xl pl-8 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500/30 placeholder-slate-400 transition-all" />
      <button id="deskClr" onClick={clearS} aria-label={t('Qidiruvni tozalash')} className={`absolute right-2 flex items-center justify-center w-6 h-6 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300 transition-all z-10${showClr ? '' : ' opacity-0 pointer-events-none'}`}>
        <i className="fa-solid fa-circle-xmark text-[13px]" />
      </button>
      <div id="deskDrop" className={`${hasDrop ? '' : 'hidden '}absolute top-full mt-1.5 left-0 right-0 glass rounded-xl z-[60] s-drop`}>
        <div id="deskDropIn" className="p-2">{hasDrop ? drop : null}</div>
      </div>
    </div>
  );
}
