'use client';
// Tashrif vidjeti bosilganda ochiladigan "Statistika" oynasi: 4 ta raqam (2×2), so'nggi 30 kunlik grafik (GET /api/stats, VisitChart)
// va bir qatorli izoh. Ataylab kam matn — asosiysi raqamlar va grafik (foydalanuvchi talabi 2026-12-21).
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import VisitChart, { fmtDay as fmtDayL, num, type ChartDay } from './VisitChart';

type Stats = { days: ChartDay[]; month: number; total: number | null; at: string; online?: number | null; today?: number | null };

const TX = {
  uz: { title: 'Sayt statistikasi', close: 'Yopish', online: 'Hozir saytda', today: 'Bugun kirdi', month: (n: number) => `${n} kunda kirdi`, since: (d: string) => `${d}dan beri kirdi`, total: 'Jami tashrifchi',
    upd: 'Yangilandi', err: "Hozir yuklab bo'lmadi", ad: 'Reklama', adLink: '/advertise/' },
  ru: { title: 'Статистика сайта', close: 'Закрыть', online: 'Сейчас на сайте', today: 'Зашли сегодня', month: (n: number) => `Зашли за ${n} дн.`, since: (d: string) => `Зашли с ${d}`, total: 'Всего посетителей',
    upd: 'Обновлено', err: 'Не удалось загрузить', ad: 'Реклама', adLink: '/ru/advertise/' },
  en: { title: 'Site statistics', close: 'Close', online: 'On the site now', today: 'Visited today', month: (n: number) => `Visited in ${n} days`, since: (d: string) => `Visited since ${d}`, total: 'Total visitors',
    upd: 'Updated', err: "Couldn't load", ad: 'Advertise', adLink: '/en/advertise/' },
};

const UZ_FULL = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

type Key = 'online' | 'today' | 'month' | 'total';

export default function StatsModal({ lang, online, today, onClose }: { lang: Lang; online: number | null; today: number | null; onClose: () => void }) {
  const L = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const x = TX[L];
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let off = false;
    fetch('/api/stats', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (!off) setS(d); }).catch(() => { if (!off) setErr(true); });
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { off = true; document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);

  const allDays = s?.days || [];
  const fmtDay = (d: string) => fmtDayL(L, d);
  const fmtAt = (iso: string) => { const t = new Date(Date.parse(iso) + 5 * 3600_000).toISOString(); return fmtDay(t.slice(0, 10)) + ', ' + t.slice(11, 16); };
  // 30 kun to'lmagan bo'lsa "4-dekabrdan beri ...", to'lgach "30 kunda ..."
  const from = allDays.length && allDays.length < 30 ? (L === 'uz' ? `${+allDays[0].d.slice(8, 10)}-${UZ_FULL[+allDays[0].d.slice(5, 7) - 1]}` : fmtDay(allDays[0].d)) : null;
  const dash = '—';
  const cards: [Key, string, string][] = [
    // Hamma raqam bitta javobdan (oyna ochilgan payt) — grafik bilan farq qilmasin; javob kelguncha vidjet soni turadi
    ['online', x.online, (s?.online ?? online) != null ? num(Math.max(1, (s?.online ?? online)!)) : dash],
    ['today', x.today, (s?.today ?? today) != null ? num((s?.today ?? today)!) : dash],
    ['month', from ? x.since(from) : x.month(30), s ? num(s.month) : dash],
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
        {/* 4 ta raqam bitta panelda (2×2), "Jami" birinchi va gradient rangda */}
        <div className="sm-grid">
          {[cards[3], cards[0], cards[1], cards[2]].map(([k, label, val]) => (
            <div key={k} className={'sm-st sm-' + k}>
              <span className="sm-lb"><i className="sm-dot" aria-hidden="true" />{label}</span>
              <b>{val}</b>
            </div>
          ))}
        </div>
        {err && <p className="sm-err">{x.err}</p>}
        {!s && !err && <div className="sm-chart sm-skel" aria-hidden="true" />}
        {s && <VisitChart lang={L} days={s.days} />}
        <div className="sm-foot">
          {s ? <span>{x.upd}: {fmtAt(s.at)}</span> : <span />}
          <a href={x.adLink}>{x.ad} →</a>
        </div>
      </div>
    </div>
  );
}
