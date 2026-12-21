'use client';
// Tashrif vidjeti bosilganda ochiladigan "Statistika" oynasi: 4 ta raqam, so'nggi 30 kunlik grafik (GET /api/stats)
// va bir qatorli izoh. Ataylab kam matn — asosiysi raqamlar va grafik (foydalanuvchi talabi 2026-12-21).
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';

type Stats = { days: { d: string; v: number }[]; month: number; total: number | null; at: string };

const TX = {
  uz: { title: 'Sayt statistikasi', close: 'Yopish', online: 'Onlayn', today: 'Bugun', month: '30 kun', total: 'Jami', avg: "o'rtacha",
    chart: "So'nggi 30 kun", note: '1 brauzer = kuniga 1 tashrif · botlar sanalmaydi', upd: 'Yangilandi', err: "Hozir yuklab bo'lmadi", ad: 'Reklama', adLink: '/advertise/' },
  ru: { title: 'Статистика сайта', close: 'Закрыть', online: 'Онлайн', today: 'Сегодня', month: '30 дней', total: 'Всего', avg: 'в среднем',
    chart: 'Последние 30 дней', note: '1 браузер = 1 визит в день · без ботов', upd: 'Обновлено', err: 'Не удалось загрузить', ad: 'Реклама', adLink: '/ru/advertise/' },
  en: { title: 'Site statistics', close: 'Close', online: 'Online', today: 'Today', month: '30 days', total: 'Total', avg: 'average',
    chart: 'Last 30 days', note: '1 browser = 1 visit per day · no bots', upd: 'Updated', err: "Couldn't load", ad: 'Advertise', adLink: '/en/advertise/' },
} as const;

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
  const avg = days.length ? Math.round(days.reduce((n, d) => n + d.v, 0) / days.length) : 0;
  const fmtDay = (d: string) => L === 'uz' ? `${+d.slice(8, 10)}-${UZ_MON[+d.slice(5, 7) - 1]}`
    : new Date(d + 'T12:00:00Z').toLocaleDateString(LOC[L], { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const fmtAt = (iso: string) => { const t = new Date(Date.parse(iso) + 5 * 3600_000).toISOString(); return fmtDay(t.slice(0, 10)) + ', ' + t.slice(11, 16); };
  const cur = pick ?? days.length - 1;
  const sel = days[cur];
  const dash = '—';
  const cards: [keyof typeof ICONS, string, string][] = [
    ['online', x.online, online != null ? num(Math.max(1, online)) : dash],
    ['today', x.today, today != null ? num(today) : dash],
    ['month', x.month, s ? num(s.month) : dash],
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
        <div className="sm-cards">
          {cards.map(([k, label, val]) => (
            <div key={k} className={'sm-card sm-' + k}>
              <span className="sm-ic" aria-hidden="true">{ICONS[k]}</span>
              <b>{val}</b><span>{label}</span>
            </div>
          ))}
        </div>
        {err && <p className="sm-err">{x.err}</p>}
        {!s && !err && <div className="sm-chart sm-skel" aria-hidden="true" />}
        {s && days.length > 0 && <>
          <div className="sm-ch-top">
            <span>{x.chart}</span>
            {sel && <span className="sm-sel"><b>{num(sel.v)}</b> · {fmtDay(sel.d)}</span>}
          </div>
          <div className="sm-chart" role="img" aria-label={`${x.chart}: ${x.avg} ${avg}`} onMouseLeave={() => setPick(null)}>
            <div className="sm-avg" style={{ bottom: `calc(6px + (100% - 12px) * ${(avg / max).toFixed(3)})` }}><span>{x.avg} {num(avg)}</span></div>
            {days.map((d, i) => (
              <button type="button" key={d.d} className={'sm-bar' + (i === cur ? ' on' : '')} title={`${fmtDay(d.d)}: ${d.v}`}
                aria-label={`${fmtDay(d.d)}: ${d.v}`} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)}>
                <i style={{ height: Math.max(3, Math.round(d.v / max * 100)) + '%' }} />
              </button>
            ))}
          </div>
          <div className="sm-axis"><span>{fmtDay(days[0].d)}</span><span>{fmtDay(days[days.length - 1].d)}</span></div>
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
