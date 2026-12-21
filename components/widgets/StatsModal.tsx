'use client';
// Tashrif vidjeti bosilganda ochiladigan "Statistika" oynasi: raqamlar qayerdan kelishini ochiq ko'rsatadi —
// so'nggi 30 kunlik grafik (GET /api/stats), qanday hisoblanishi va "jami" ning tarkibi (oldingi hisoblagich alohida).
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';

type Stats = { days: { d: string; v: number }[]; month: number; total: number | null; base: number; at: string };

const TX = {
  uz: {
    title: 'Sayt statistikasi', sub: 'elink.uz tashrifchilari — haqiqiy raqamlar', close: 'Yopish',
    online: 'Hozir onlayn', today: 'Bugun', month: "So'nggi 30 kun", avg: "Kuniga o'rtacha",
    chart: "So'nggi 30 kun: har kuni nechta odam kirgan", total: 'Jami tashrifchilar',
    cur: 'Hozirgi hisoblagich', prev: 'Oldingi hisoblagichdan',
    how: 'Qanday hisoblaymiz',
    rules: [
      'Bir brauzer bir kunda faqat bir marta sanaladi (Toshkent vaqti bilan).',
      "Odam sahifada biror narsani bosgandan keyingina sanaladi — sahifani o'zi ochadigan qidiruv botlari hisobga olinmaydi.",
      "\"Onlayn\" — so'nggi 2 daqiqada saytda faol bo'lganlar.",
      "\"Jami\" ga eski hisoblagichdagi tashrifchilar ham kiritilgan, ular yuqorida alohida ko'rsatilgan.",
    ],
    upd: 'Yangilangan', err: "Statistikani hozir yuklab bo'lmadi. Birozdan keyin qayta urinib ko'ring.", load: 'Yuklanmoqda…',
    ad: "Reklama joylashtirmoqchimisiz?", adLink: '/advertise/',
  },
  ru: {
    title: 'Статистика сайта', sub: 'Посетители elink.uz — реальные цифры', close: 'Закрыть',
    online: 'Сейчас онлайн', today: 'Сегодня', month: 'За 30 дней', avg: 'В среднем в день',
    chart: 'Последние 30 дней: сколько людей заходило каждый день', total: 'Всего посетителей',
    cur: 'Текущий счётчик', prev: 'Из прежнего счётчика',
    how: 'Как мы считаем',
    rules: [
      'Один браузер засчитывается один раз в день (по времени Ташкента).',
      'Посетитель засчитывается только после действия на странице — поисковые боты не учитываются.',
      '«Онлайн» — активные на сайте за последние 2 минуты.',
      '«Всего» включает посетителей прежнего счётчика — они показаны выше отдельно.',
    ],
    upd: 'Обновлено', err: 'Не удалось загрузить статистику. Попробуйте чуть позже.', load: 'Загрузка…',
    ad: 'Хотите разместить рекламу?', adLink: '/ru/advertise/',
  },
  en: {
    title: 'Site statistics', sub: 'elink.uz visitors — real numbers', close: 'Close',
    online: 'Online now', today: 'Today', month: 'Last 30 days', avg: 'Daily average',
    chart: 'Last 30 days: how many people visited each day', total: 'Total visitors',
    cur: 'Current counter', prev: 'From the previous counter',
    how: 'How we count',
    rules: [
      'One browser is counted once per day (Tashkent time).',
      'A visitor is counted only after an action on the page — search bots are not counted.',
      '"Online" means active on the site in the last 2 minutes.',
      '"Total" includes visitors from the previous counter, shown separately above.',
    ],
    upd: 'Updated', err: "Couldn't load the statistics. Please try again a bit later.", load: 'Loading…',
    ad: 'Want to advertise?', adLink: '/en/advertise/',
  },
} as const;

const LOC = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' } as const;
// uz-UZ oy nomlarini hamma brauzer bilmaydi ("M12 21" chiqadi) — o'zbekchasi qo'lda
const UZ_MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
const num = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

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
  const sel = pick != null ? days[pick] : days[days.length - 1];

  return (
    <div className="sm-back" onClick={onClose}>
      <div className="sm-box" role="dialog" aria-modal="true" aria-labelledby="smTitle" tabIndex={-1} ref={box} onClick={e => e.stopPropagation()}>
        <div className="sm-head">
          <div><b id="smTitle">{x.title}</b><small>{x.sub}</small></div>
          <button type="button" className="sm-x" onClick={onClose} aria-label={x.close}>×</button>
        </div>
        <div className="sm-cards">
          <div><span className="sm-dot" />{x.online}<b>{online != null ? num(Math.max(1, online)) : '—'}</b></div>
          <div>{x.today}<b>{today != null ? num(today) : '—'}</b></div>
          <div>{x.month}<b>{s ? num(s.month) : '—'}</b></div>
        </div>
        {err && <p className="sm-err">{x.err}</p>}
        {!s && !err && <p className="sm-load">{x.load}</p>}
        {s && <>
          <div className="sm-chart-h"><span>{x.chart}</span></div>
          <div className="sm-pick">{sel && <><b>{num(sel.v)}</b> · {fmtDay(sel.d)}</>}<span>{x.avg}: <b>{num(avg)}</b></span></div>
          <div className="sm-chart" role="img" aria-label={`${x.chart}. ${x.avg}: ${avg}`} onMouseLeave={() => setPick(null)}>
            {days.map((d, i) => (
              <button type="button" key={d.d} className={'sm-bar' + (i === (pick ?? days.length - 1) ? ' on' : '')} title={`${fmtDay(d.d)}: ${d.v}`}
                aria-label={`${fmtDay(d.d)}: ${d.v}`} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)}>
                <i style={{ height: Math.max(3, Math.round(d.v / max * 100)) + '%' }} />
              </button>
            ))}
          </div>
          <div className="sm-axis"><span>{fmtDay(days[0].d)}</span><span>{fmtDay(days[days.length - 1].d)}</span></div>
          {s.total != null && (
            <div className="sm-total">
              <div className="sm-total-h">{x.total}<b>{num(s.total + s.base)}</b></div>
              <div className="sm-row"><span>{x.cur}</span><b>{num(s.total)}</b></div>
              <div className="sm-row"><span>{x.prev}</span><b>{num(s.base)}</b></div>
            </div>
          )}
        </>}
        <div className="sm-how">
          <b>{x.how}</b>
          <ul>{x.rules.map(r => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="sm-foot">
          {s ? <span>{x.upd}: {fmtAt(s.at)}</span> : <span />}
          <a href={x.adLink}>{x.ad} →</a>
        </div>
      </div>
    </div>
  );
}
