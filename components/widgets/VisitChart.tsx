'use client';
// Kunlik grafik: har kuni nechta odam kirgani. "Statistika" oynasida (StatsModal)
// va /advertise/ sahifasida bir xil ko'rinadi (CSS: sm-* bloki catalog.css va seo.css da).
import { useState } from 'react';
import type { Lang } from '@/lib/i18n/core';

export type ChartDay = { d: string; v: number };

const TX = {
  uz: { chart: 'Har kuni nechta odam kirdi', people: 'kishi', now: 'Bugun (davom etyapti)', avg: "kuniga o'rtacha", note: '1 brauzer = kuniga 1 tashrif · botlar sanalmaydi' },
  ru: { chart: 'Сколько людей заходило каждый день', people: 'чел.', now: 'Сегодня (ещё идёт)', avg: 'в среднем за день', note: '1 браузер = 1 визит в день · без ботов' },
  en: { chart: 'How many people visited each day', people: 'people', now: 'Today (so far)', avg: 'daily average', note: '1 browser = 1 visit per day · no bots' },
};
const LOC = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' } as const;
// uz-UZ oy nomlarini hamma brauzer bilmaydi ("M12 21" chiqadi) — o'zbekchasi qo'lda
const UZ_MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
export const num = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
export const fmtDay = (lang: Lang, d: string) => lang !== 'ru' && lang !== 'en' ? `${+d.slice(8, 10)}-${UZ_MON[+d.slice(5, 7) - 1]}`
  : new Date(d + 'T12:00:00Z').toLocaleDateString(LOC[lang], { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function VisitChart({ lang, days: all }: { lang: Lang; days: ChartDay[] }) {
  const L = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const x = TX[L];
  const [pick, setPick] = useState<number | null>(null);
  // Yozuvi yo'q kun (masalan server o'chgan kun) ko'rsatilmaydi; bugungi kun 0 bo'lsa ham qoladi
  const days = all.filter((d, i) => d.v > 0 || i === all.length - 1);
  if (!days.length) return null;
  const max = Math.max(1, ...days.map(d => d.v));
  // hali tugamagan bugungi kun o'rtachani tushirmasin
  const full = days.filter((d, i) => d.v > 0 && i < days.length - 1);
  const avg = full.length ? Math.round(full.reduce((n, d) => n + d.v, 0) / full.length) : 0;
  const ticks = days.length > 1 ? [...new Set([0, Math.round((days.length - 1) / 3), Math.round((days.length - 1) * 2 / 3), days.length - 1])] : [0];
  const cur = pick ?? days.length - 1;
  const sel = days[cur];
  const n = days.length;
  return (
    <div className="sm-vc">
      <div className="sm-ch-top">
        <span>{x.chart}</span>
        <span className="sm-sel">{cur === n - 1 ? x.now : fmtDay(L, sel.d)}: <b>{num(sel.v)}</b> {x.people}</span>
      </div>
      <div className="sm-chart" role="img" aria-label={`${x.chart}: ${x.avg} ${avg}`} onMouseLeave={() => setPick(null)}>
        <div className="sm-avg" style={{ bottom: `calc(6px + (100% - 36px) * ${(avg / max).toFixed(3)})` }} />
        {days.map((d, i) => (
          <button type="button" key={d.d} className={'sm-bar' + (i === cur ? ' on' : '')} title={`${fmtDay(L, d.d)}: ${d.v}`}
            aria-label={`${fmtDay(L, d.d)}: ${d.v} ${x.people}`} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)}>
            {i === cur && d.v > 0 && <em style={{ bottom: `calc(${Math.round(d.v / max * 100)}% + 6px)` }}>{num(d.v)}</em>}
            <i style={{ height: Math.max(3, Math.round(d.v / max * 100)) + '%' }} />
          </button>
        ))}
      </div>
      <div className="sm-axis">{ticks.map(i => <span key={i}>{fmtDay(L, days[i].d)}</span>)}</div>
      <div className="sm-leg"><span><i className="sm-k-avg" aria-hidden="true" />{x.avg}: <b>{num(avg)}</b> {x.people}</span></div>
      <p className="sm-note">{x.note}</p>
    </div>
  );
}
