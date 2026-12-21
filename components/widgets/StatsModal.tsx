'use client';
// Tashrif vidjeti bosilganda ochiladigan "Statistika" oynasi: 4 ta raqam, so'nggi 30 kunlik grafik (GET /api/stats)
// va bir qatorli izoh. Ataylab kam matn — asosiysi raqamlar va grafik (foydalanuvchi talabi 2026-12-21).
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';

type Stats = { days: { d: string; v: number }[]; month: number; total: number | null; at: string; online?: number | null; today?: number | null };

const TX = {
  uz: { title: 'Sayt statistikasi', close: 'Yopish', online: 'Hozir saytda', today: 'Bugun kirdi', month: (n: number) => `${n} kunda kirdi`, total: 'Jami tashrifchi', avg: "kuniga o'rtacha",
    chart: 'Har kuni nechta odam kirdi', people: 'kishi', now: 'Bugun (davom etyapti)', none: "ma'lumot yo'q", note: '1 brauzer = kuniga 1 tashrif · botlar sanalmaydi', upd: 'Yangilandi', err: "Hozir yuklab bo'lmadi", ad: 'Reklama', adLink: '/advertise/' },
  ru: { title: 'Статистика сайта', close: 'Закрыть', online: 'Сейчас на сайте', today: 'Зашли сегодня', month: (n: number) => `Зашли за ${n} дн.`, total: 'Всего посетителей', avg: 'в среднем за день',
    chart: 'Сколько людей заходило каждый день', people: 'чел.', now: 'Сегодня (ещё идёт)', none: 'нет данных', note: '1 браузер = 1 визит в день · без ботов', upd: 'Обновлено', err: 'Не удалось загрузить', ad: 'Реклама', adLink: '/ru/advertise/' },
  en: { title: 'Site statistics', close: 'Close', online: 'On the site now', today: 'Visited today', month: (n: number) => `Visited in ${n} days`, total: 'Total visitors', avg: 'daily average',
    chart: 'How many people visited each day', people: 'people', now: 'Today (so far)', none: 'no data', note: '1 browser = 1 visit per day · no bots', upd: 'Updated', err: "Couldn't load", ad: 'Advertise', adLink: '/en/advertise/' },
};

const LOC = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' } as const;
// uz-UZ oy nomlarini hamma brauzer bilmaydi ("M12 21" chiqadi) — o'zbekchasi qo'lda
const UZ_MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
const num = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

const ICONS = {
  online: <svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3.2" fill="currentColor" /><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" opacity=".35" /></svg>,
  today: <svg viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="13" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 6.5h13M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>,
  month: <svg viewBox="0 0 16 16" fill="none"><path d="M2 13.5h12M4 11V8M7 11V5M10 11V7M13 11V3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  total: <svg viewBox="0 0 16 16" fill="none"><circle cx="6" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 13.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="11.5" cy="6" r="1.8" stroke="currentColor" strokeWidth="1.3" /><path d="M12 9.6c1.6.3 2.5 1.6 2.5 3.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

export default function StatsModal({ lang, online, today, onClose }: { lang: Lang; online: number | null; today: number | null; onClose: () => void }) {
  const L = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const x = TX[L];
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let off = false;
    fetch('/api/stats').then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (!off) setS(d); }).catch(() => { if (!off) setErr(true); });
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { off = true; document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);

  const days = s?.days || [];
  const max = Math.max(1, ...days.map(d => d.v));
  // yozuvi yo'q kun va hali tugamagan bugungi kun o'rtachani tushirmasin
  const withData = days.filter((d, i) => d.v > 0 && i < days.length - 1);
  const avg = withData.length ? Math.round(withData.reduce((n, d) => n + d.v, 0) / withData.length) : 0;
  const ticks = days.length > 1 ? [0, Math.round((days.length - 1) / 3), Math.round((days.length - 1) * 2 / 3), days.length - 1] : [0];
  const fmtDay = (d: string) => L === 'uz' ? `${+d.slice(8, 10)}-${UZ_MON[+d.slice(5, 7) - 1]}`
    : new Date(d + 'T12:00:00Z').toLocaleDateString(LOC[L], { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const fmtAt = (iso: string) => { const t = new Date(Date.parse(iso) + 5 * 3600_000).toISOString(); return fmtDay(t.slice(0, 10)) + ', ' + t.slice(11, 16); };
  const cur = pick ?? days.length - 1;
  const sel = days[cur];
  const dash = '—';
  const cards: [keyof typeof ICONS, string, string][] = [
    // Vidjet soni bo'lsa — o'sha (har 30 s yangilanadi), bo'lmasa /api/stats dagisi
    ['online', x.online, (online ?? s?.online) != null ? num(Math.max(1, (online ?? s?.online)!)) : dash],
    ['today', x.today, (today ?? s?.today) != null ? num((today ?? s?.today)!) : dash],
    ['month', x.month(days.length || 30), s ? num(s.month) : dash],
    ['total', x.total, s && s.total != null ? num(s.total) : dash],
  ];

  return (
    <div className="sm-back" onClick={onClose}>
      <div className="sm-box" role="dialog" aria-modal="true" aria-labelledby="smTitle" tabIndex={-1} ref={box} onClick={e => e.stopPropagation()}>
        <div className="sm-head">
          <b id="smTitle">{x.title}</b>
          <button type="button" className="sm-x" onClick={onClose} aria-label={x.close}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>
        {/* Tepada katta "Jami" banneri, ostida 3 ta ixcham katak */}
        <div className="sm-hero">
          <span className="sm-hero-ic" aria-hidden="true">{ICONS.total}</span>
          <div><span>{cards[3][1]}</span><b>{cards[3][2]}</b></div>
        </div>
        <div className="sm-cards">
          {cards.slice(0, 3).map(([k, label, val]) => (
            <div key={k} className={'sm-card sm-' + k}>
              <span className="sm-lb"><i className="sm-ic" aria-hidden="true">{ICONS[k]}</i>{label}</span>
              <b>{val}</b>
            </div>
          ))}
        </div>
        {err && <p className="sm-err">{x.err}</p>}
        {!s && !err && <div className="sm-chart sm-skel" aria-hidden="true" />}
        {s && days.length > 0 && <>
          <div className="sm-ch-top">
            <span>{x.chart}</span>
            {sel && <span className="sm-sel">{cur === days.length - 1 ? x.now : fmtDay(sel.d)}: {sel.v ? <><b>{num(sel.v)}</b> {x.people}</> : x.none}</span>}
          </div>
          <div className="sm-chart" role="img" aria-label={`${x.chart}: ${x.avg} ${avg}`} onMouseLeave={() => setPick(null)}>
            <div className="sm-avg" style={{ bottom: `calc(6px + (100% - 30px) * ${(avg / max).toFixed(3)})` }} />
            {days.map((d, i) => (
              <button type="button" key={d.d} className={'sm-bar' + (i === cur ? ' on' : '') + (d.v ? '' : ' nil')} title={`${fmtDay(d.d)}: ${d.v || x.none}`}
                aria-label={`${fmtDay(d.d)}: ${d.v || x.none}`} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)}>
                {i === cur && d.v > 0 && <em style={{ bottom: `calc(${Math.round(d.v / max * 100)}% + 4px)` }}>{num(d.v)}</em>}
                <i style={{ height: d.v ? Math.max(3, Math.round(d.v / max * 100)) + '%' : '100%' }} />
              </button>
            ))}
          </div>
          <div className="sm-axis">{ticks.map(i => <span key={i}>{fmtDay(days[i].d)}</span>)}</div>
          {/* O'rtacha yozuvi grafik ichida emas — tanlangan kun pufakchasi bilan ustma-ust tushardi */}
          <div className="sm-leg"><i aria-hidden="true" /><span>{x.avg}: <b>{num(avg)}</b> {x.people}</span></div>
        </>}
        <p className="sm-note">{x.note}</p>
        <div className="sm-foot">
          {s ? <span>{x.upd}: {fmtAt(s.at)}</span> : <span />}
          <a href={x.adLink}>{x.ad} →</a>
        </div>
      </div>
    </div>
  );
}
