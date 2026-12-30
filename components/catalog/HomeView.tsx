'use client';
// ═════════════ Bosh sahifa: qisqa va tushunarli ═════════════
// Birinchi kirganda 3000+ resurs birdan chiqmaydi: salomlashish, qidiruv, 3 qadamli yo'riqnoma,
// mashhur bo'limlar va qo'llanmalar. Qidiruv yoki filtr yoqilsa — odatdagi natijalar ("Barchasi" kabi).
import { useEffect, useRef, useState } from 'react';
import { guidesHref, useCatalog, useCatalogApi } from '@/lib/catalog/store';
import { SEARCH } from '@/lib/catalog/search';
import { GUIDE_ICONS, matchGuides } from '@/lib/catalog/guides';
import { totalOf } from '@/lib/catalog/util';
import { logMiss } from '@/lib/catalog/miss';
import type { Category, GuideListItem, Item } from '@/lib/types';
import { isClosed } from '@/lib/closed';
import ItemIcon from './ItemIcon';
import { hl } from './bits';
import { isHomeSponsored, isSponsored, splitSponsored } from '@/lib/sponsored';
import { countSponsorViews } from '@/lib/sponsor-views';
import { PLANNER_ON } from '@/lib/nav-menu';
import { askFor, onWant, useLocked } from '@/lib/account/gate';
import { quickAdd, quickDone, useToday } from '@/lib/planner/use-today';
import { langOf, lowDay, MONS, pt } from '@/lib/planner/i18n';

/** Bosh sahifada ko'pi bilan nechta homiy ("Bosh sahifa" tarifi; ko'p bo'lsa — har kirishda tasodifiy 4 tasi) */
const HOME_SPONSORS = 4;

/** "Kun tartibim" kartasi (bosh blokning o'ng tomoni): bugungi varaq. Shu yerning o'zida ish yoziladi va bajarildi deb belgilanadi.
 *  Brauzer xotirasidan o'qiladi; sana ham faqat brauzerda yoziladi (statik sahifadagi sana eskirib qoladi) */
const PLAN_IDEAS = ['Hisobot 18:00', 'Ertaga shifokorga'];
function HomePlan({ prefix }: { prefix: string }) {
  const lang = langOf(prefix), L = (uz: string, v?: Record<string, string | number>) => pt(lang, uz, v);
  const today = useToday(), lock = useLocked(), { left, late, done, list } = lock ? { left: 0, late: 0, done: 0, list: [] } : today;
  const [now, setNow] = useState<Date | null>(null);
  const [v, setV] = useState('');
  const [msg, setMsg] = useState<{ t: string; undo?: () => void } | null>(null);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { setNow(new Date()); }, [left]);
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 6000); return () => clearTimeout(id); }, [msg]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onWant('plan', x => put(x)), [lang]);
  const add = () => {
    if (!v.trim()) { inp.current?.focus(); return; }
    if (lock) return askFor('plan', v.trim());   // kirgach o'zi yoziladi
    put(v);
  };
  const put = (text: string) => {
    const when = quickAdd(text, lang);
    setMsg({ t: when ? L('Yozildi: {d}', { d: lowDay(when, lang) }) : L("Saqlab bo'lmadi, brauzer xotirasi yopiq") });
    if (when) setV('');
  };
  return (
    <section className="hm-plan" aria-label={L('Kun tartibim')}>
      <a className="hp-h" href={prefix + '/planner/'}>
        <span className="hp-d" aria-hidden="true"><small>{now ? MONS[lang][now.getMonth()].slice(0, 3) : '\u00a0'}</small><b>{now ? now.getDate() : '\u00a0'}</b></span>
        <span className="hp-n"><b>{L('Kun tartibim')}</b>
          <small>{left ? <>{L('Bugun {n} ta ish qoldi', { n: left })}{late ? <em>{late === left ? L('kechikdi') : L('{n} tasi kechikdi', { n: late })}</em> : null}</> : done ? L('Bugungi ishlar bajarildi') : L('Bugungi ishlar bir joyda')}</small></span>
        <i className="fa-solid fa-arrow-right" aria-hidden="true" />
      </a>
      {left ? <ul className="hp-l">{list.map(x => (
        <li key={x.id} className={x.late ? 'late' : undefined}>
          <button type="button" aria-label={L('{n}: bajarildi', { n: x.title })} onClick={() => { const undo = quickDone(x.id); setMsg({ t: L('Bajarildi'), undo }); }}><i className="fa-solid fa-check" aria-hidden="true" /></button>
          <span>{x.title}</span>{x.time || x.late ? <time>{x.time || L('kechikdi')}</time> : null}
        </li>))}</ul>
        : <div className="hp-i">{PLAN_IDEAS.map(q => <button key={q} type="button" onClick={() => { setV(L(q)); inp.current?.focus(); }}>{L(q)}</button>)}</div>}
      <p className="hp-m" role="status">{msg ? <>{msg.t}{msg.undo ? <button type="button" onClick={() => { msg.undo?.(); setMsg(null); }}>{L('Qaytarish')}</button> : null}</> : null}</p>
      <form className="hp-f" onSubmit={e => { e.preventDefault(); add(); }}>
        <input ref={inp} value={v} onChange={e => setV(e.target.value)} maxLength={160} autoComplete="off" enterKeyHint="done" aria-label={L('Yangi ish')} placeholder={L('Bugun nima qilasiz?')} />
        <button type="submit" aria-label={L("Ish qo'shish")}><i className="fa-solid fa-plus" aria-hidden="true" /></button>
      </form>
    </section>
  );
}

/** "Homiy" qatori: barcha bo'limlardagi faol homiy resurslar. Ro'yxat brauzerda tuziladi (tasodifiy tartib server
 *  bilan to'qnashmasin), shuning uchun birinchi chizishda bo'sh — qidiruv qismi ostida, sahifa sakramaydi */
function HomeSponsors() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const [list, setList] = useState<{ i: Item; c: Category }[]>([]);
  useEffect(() => {
    const seen = new Set<string>(), all: { i: Item; c: Category }[] = [];
    data.forEach(c => { if (c.id !== 'my_apps') (c.items || []).forEach(i => {
      const k = (i.n || '').toLowerCase();
      if (!seen.has(k) && isHomeSponsored(i)) { seen.add(k); all.push({ i, c }); }
    }); });
    for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
    const shown = all.slice(0, HOME_SPONSORS);
    setList(shown);
    countSponsorViews(shown.map(x => x.i.n));
  }, [data]);
  if (!list.length) return null;
  return (
    <section className="hm-spb" aria-label={t('Homiylar')}>
      <div className="hm-sub"><span>{t('Homiylar')}</span><small className="hm-sp-note">{t('Pullik joylashuv')}</small></div>
      <div className="hm-sp">
        {list.map(({ i, c }) => {
          const u = /^https?:\/\//i.test(i.u || '') ? i.u : '';
          return (
            <a key={i.n} className="hm-spc" href={u || '#'} target="_blank" rel="sponsored noopener"
              onClick={e => { if (!u) e.preventDefault(); try { api.getState().addClick(i.n); } catch (_) { /* */ } }}>
              <span className="hm-spc-ic"><ItemIcon item={i} cls="w-full h-full object-contain" /></span>
              <span className="hm-spc-b">
                <span className="hm-spc-n"><b>{i.n}</b><span className="badge-sp"><i className="fa-solid fa-star" aria-hidden="true" />{t('Homiy')}</span></span>
                <small>{i.d ? String(i.d).slice(0, 80) : c.title}</small>
              </span>
              <i className="fa-solid fa-arrow-up-right-from-square hm-spc-go" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </section>
  );
}

/** Yangi yil taymeri (bezak davrida, html.ny): 1-yanvar 00:00 Toshkent vaqtigacha (= 31-dekabr 19:00 UTC); yanvarda — tabrik */
// Taymer belgisi: emoji o'rniga nozik oltinrang yulduzcha (multfilmcha ko'rinmasin)
const NY_SPARK = <svg className="ny-cd-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c.5 3.6 2.4 5.5 6 6-3.6.5-5.5 2.4-6 6-.5-3.6-2.4-5.5-6-6 3.6-.5 5.5-2.4 6-6z" fill="currentColor" /><path d="M13.5 10.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3z" fill="currentColor" opacity=".6" /></svg>;

/** Bosh sahifa blokining tepasidagi chiroqlar shodasi (faqat html.ny da ko'rinadi): bir xil iliq rang, sekin miltillaydi */
function NyGarland() {
  return <div className="ny-garland" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 0.37) % 2.4}s` }} />)}</div>;
}

function NyCountdown() {
  const t = useCatalog(s => s.t);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!document.documentElement.classList.contains('ny')) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return null;
  const tash = new Date(now + 5 * 3600e3);                 // Toshkent = UTC+5
  const y = tash.getUTCMonth() === 11 ? tash.getUTCFullYear() + 1 : tash.getUTCFullYear();
  const left = Date.UTC(y - 1, 11, 31, 19) - now;
  if (left <= 0) return <p className="ny-cd ny-cd-happy">{NY_SPARK} {t('Yangi yil muborak!')}</p>;
  const d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1e3) % 60;
  const p2 = (n: number) => String(n).padStart(2, '0');
  return (
    <p className="ny-cd" role="timer" aria-live="off">
      {NY_SPARK} {t('Yangi yilgacha')}
      {d ? <><b>{d}</b> {t('kun')}</> : null}
      <b className="ny-cd-clock">{p2(h)}:{p2(m)}:{p2(s)}</b>
    </p>
  );
}

const HOME_CATS = ['gov_uz', 'banks_uz', 'startups_uz', 'education', 'ai_chat', 'marketplace_uz', 'tools', 'telecom_uz'];
const HOME_QUICK = ['my.gov.uz', 'Soliq', 'Pasport', 'Payme', 'ChatGPT', 'Ish topish'];
// Bosh sahifa bo'limlari: rang va ikonka shu yerda (Tailwind gradient klasslari oldindan yig'ilgan CSS da bo'lmasligi mumkin)
const HOME_CAT_STYLE: Record<string, [string, string, string]> = {
  gov_uz: ['#2563eb', '#06b6d4', 'fa-landmark'],
  banks_uz: ['#059669', '#10b981', 'fa-building-columns'],
  startups_uz: ['#f97316', '#fb923c', 'fa-rocket'],
  education: ['#7c3aed', '#a855f7', 'fa-graduation-cap'],
  ai_chat: ['#8b5cf6', '#d946ef', 'fa-robot'],
  marketplace_uz: ['#f59e0b', '#f97316', 'fa-cart-shopping'],
  tools: ['#0ea5e9', '#6366f1', 'fa-screwdriver-wrench'],
  telecom_uz: ['#e11d48', '#f43f5e', 'fa-tower-cell'],
};

type Live = { q: string; top: { i: Item; c: Category }[]; gd: GuideListItem[]; total: number; nameHit: boolean } | null;

export default function HomeView() {
  const api = useCatalogApi();
  const t = useCatalog(s => s.t);
  const data = useCatalog(s => s.data);
  const prefix = useCatalog(s => s.prefix);
  const guideDrafts = useCatalog(s => s.guideDrafts);
  const total = totalOf(data);
  const cats = HOME_CATS.map(id => data.find(c => c.id === id)).filter(Boolean) as Category[];
  const inpRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const swRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Live>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fmt = total.toLocaleString('ru-RU');

  const homeSearch = (q: string) => {
    q = String(q || '').trim().slice(0, 100);
    const s = api.getState();
    s.commitHist(q);
    if (!q) { inpRef.current?.focus(); return; }
    s.applySearch(q);
  };

  // Bosh sahifadagi qidiruv: yozish bilan birga ostida mos resurslar chiqadi (jonli)
  const runLive = (raw: string) => {
    const q = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!q) { setLiveOpen(false); setLive(null); return; }
    const s = api.getState();
    const seen = new Set<string>(), res: { i: Item; c: Category; sc: number }[] = [];
    s.data.forEach(c => {
      if (c.id === 'my_apps') return;
      (c.items || []).forEach(i => {
        const sc = SEARCH.score(i, c, q); if (!sc) return;
        const k = (i.n || '').toLowerCase(); if (seen.has(k)) return; seen.add(k); res.push({ i, c, sc });
      });
    });
    res.sort((a, b) => b.sc - a.sc || s.getClicks(b.i.n) - s.getClicks(a.i.n));
    // "Homiy" resurslar (mos kelsa) — ro'yxat boshida
    { const [sp, rest] = splitSponsored(res.map(r => Object.assign(r, { n: r.i.n, sp: r.i.sp, spH: r.i.spH }))); res.splice(0, res.length, ...sp, ...rest); }
    // Mos "Qanday qilinadi?" qo'llanmalari ham (masalan: jarima, pasport, haydovchilik guvohnomasi) — ro'yxat boshida
    const gd = matchGuides(s.guides, q, 2).map(x => x.g);
    const top = res.slice(0, gd.length ? 5 : 6);
    // Resurs nomi bo'yicha aniq topilgan bo'lsa (masalan "Payme") — u birinchi, qo'llanmalar undan keyin
    setLive({ q, top, gd, total: res.length, nameHit: !!(res.length && res[0].sc >= 14) });
    setLiveOpen(true);
    if (!top.length && !gd.length) logMiss(api, q);
  };

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (swRef.current && !swRef.current.contains(e.target as Node)) setLiveOpen(false); };
    document.addEventListener('click', onDoc, true);
    return () => { document.removeEventListener('click', onDoc, true); if (timer.current) clearTimeout(timer.current); };
  }, []);

  const onBoxKey = (e: React.KeyboardEvent) => {
    const box = boxRef.current; if (!box) return;
    const items = [...box.querySelectorAll<HTMLElement>('a.hm-li, .hm-li-all')], i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : inpRef.current)?.focus(); }
    if (e.key === 'Escape') { inpRef.current?.focus(); }
  };

  const gdLinks = live ? live.gd.map(g => (
    <a key={'g' + g.slug} className="hm-li" role="option" href={guidesHref({ prefix, guideDrafts }, g.slug)}>
      <span className="hm-li-ic hm-li-gd" aria-hidden="true"><i className={`fa-solid ${GUIDE_ICONS[g.cluster] || 'fa-book-open'}`} /></span>
      <span className="hm-li-b"><b>{hl(g.title, live.q)}</b><small>{t(`Qanday qilinadi? · qadamma-qadam qo'llanma${g.duration ? ' · ' + g.duration : ''}`)}</small></span>
      <i className="fa-solid fa-arrow-right hm-li-go" aria-hidden="true" />
    </a>
  )) : null;

  return (
    <section className="hm animate-fade-up" aria-label={t('Bosh sahifa')}>
      <div className="hm-hero">
        <NyGarland />
        <div className="hm-main">
          <div className="hm-hello-row"><p className="hm-hello">{t('Assalomu alaykum!')}</p><NyCountdown /></div>
          <h3 className="hm-t">{t('Kerakli sayt va ilovani tez toping')}</h3>
          <p className="hm-s"><b>{fmt}</b>{t(' ta foydali sayt va ilova — bitta joyda.')}</p>
          <div className="hm-sw" ref={swRef}>
            <form className="hm-search" role="search" onSubmit={e => { e.preventDefault(); homeSearch(inpRef.current?.value || ''); }}>
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              <label htmlFor="hmSrc" className="sr-only">{t('Resurs qidirish')}</label>
              <input ref={inpRef} id="hmSrc" name="q" type="search" autoComplete="off" maxLength={100} placeholder={t('Masalan: soliq, pasport, Payme, ChatGPT...')} aria-controls="hmLive" aria-autocomplete="list"
                onInput={e => { const v = e.currentTarget.value; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => runLive(v), 120); }}
                onKeyDown={e => {
                  if (e.key === 'Escape') { e.currentTarget.value = ''; runLive(''); }
                  if (e.key === 'ArrowDown') { const f = boxRef.current?.querySelector<HTMLElement>('a.hm-li'); if (f) { e.preventDefault(); f.focus(); } }
                }}
                onFocus={e => { if (e.currentTarget.value.trim()) runLive(e.currentTarget.value); }} />
              <button type="submit">{t('Qidirish')}</button>
            </form>
            <div id="hmLive" ref={boxRef} className="hm-live" role="listbox" aria-label={t('Mos resurslar')} hidden={!liveOpen} onKeyDown={onBoxKey}>
              {live && ((live.top.length || live.gd.length) ? (
                <>
                  {!live.nameHit && gdLinks}
                  {live.top.map(({ i, c }, k) => {
                    const u = isClosed(i.cl) && i.cl?.s ? `${api.getState().lang === 'uz' ? '' : '/' + api.getState().lang}/r/${i.cl.s}/` : /^https?:\/\//i.test(i.u || '') ? i.u : '';
                    return (
                      <a key={k} className="hm-li" role="option" href={u || '#'} target="_blank" rel="noopener" data-k={k}
                        onClick={e => {
                          if (!u) e.preventDefault();
                          const s = api.getState();
                          s.commitHist(live.q);
                          try { s.addClick(i.n); } catch (_) { /* */ }
                        }}>
                        <span className="hm-li-ic"><ItemIcon item={i} cls="w-full h-full object-contain" /></span>
                        <span className="hm-li-b"><b>{hl(i.n, live.q)}{isSponsored(i) ? <span className="badge-sp ml-1.5 align-middle"><i className="fa-solid fa-star" aria-hidden="true" />{t('Homiy')}</span> : null}</b><small>{c.title}{i.d ? ' · ' + String(i.d).slice(0, 70) : ''}</small></span>
                        <i className="fa-solid fa-arrow-up-right-from-square hm-li-go" aria-hidden="true" />
                      </a>
                    );
                  })}
                  {live.nameHit && gdLinks}
                  {live.total ? <button type="button" className="hm-li-all" onClick={() => homeSearch(inpRef.current?.value || '')}>{t(`Barcha natijalar (${live.total}) `)}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></button> : null}
                </>
              ) : <div className="hm-li-none">{t(`"${live.q}" bo'yicha hech narsa topilmadi — boshqacha yozib ko'ring`)}</div>)}
            </div>
          </div>
          <div className="hm-quick"><span>{t("Ko'p qidiriladi:")}</span>{HOME_QUICK.map(q => <button key={q} type="button" onClick={() => homeSearch(q)}>{t(q)}</button>)}</div>
        </div>
        {PLANNER_ON ? <HomePlan prefix={prefix} /> : <ol className="hm-how" aria-label={t('Qanday foydalaniladi')}>
          <li><span className="hm-n">1</span><span><b>{t('Qidiring')}</b>{t(" yoki menyudan bo'lim tanlang")}</span></li>
          <li><span className="hm-n">2</span><span><b>{t('Oching')}</b>{t(" — sayt yoki ilovaga bir bosishda o'tasiz")}</span></li>
          <li><span className="hm-n">3</span><span><i className="fa-regular fa-heart" aria-hidden="true" /> <b>{t('Saqlang')}</b>{t(' — "Shaxsiy ro\'yxat"da papkalarga ajrating')}</span></li>
        </ol>}
      </div>

      <HomeSponsors />

      <div className="hm-sub"><span>{t("Mashhur bo'limlar")}</span><button type="button" onClick={() => api.getState().setCat('all')}>{t(`Barcha ${fmt} ta resurs `)}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></button></div>
      <div className="hm-cats">
        {cats.map(c => {
          const st = HOME_CAT_STYLE[c.id] || ['#8b5cf6', '#d946ef', c.icon || 'fa-layer-group'];
          return (
            <button key={c.id} type="button" className="hm-cat" onClick={() => api.getState().setCat(c.id)} aria-label={t(`${c.title} (${c.items.length} ta)`)}>
              <span className="hm-cat-ic" style={{ background: `linear-gradient(135deg,${st[0]},${st[1]})` }} aria-hidden="true"><i className={`fa-solid ${st[2]}`} /></span>
              <span className="hm-cat-t">{c.title}</span><span className="hm-cat-n">{t(`${c.items.length} ta`)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
