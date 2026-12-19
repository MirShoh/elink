'use client';
// "Resursingizni tepaga chiqaring" e'loni: CommunityPromo bilan bir xil ko'rinish va qoida — har brauzerda bir marta
// (localStorage 'el_ad_promo'). Navbat: tanishtiruv oynasi → Community e'loni → keyingi tashrifda shu oyna. Tugma /advertise/ ga olib boradi.
import { useCallback, useEffect, useState } from 'react';
import { useCatalog } from '@/lib/catalog/store';
import { P, type Lang } from '@/lib/i18n/core';
import { priceLabel } from '@/lib/listing-plans';

const KEY = 'el_ad_promo';

const TX: Record<Lang, { badge: string; title: string; sub: string; f: [string, string, string][]; go: string; later: string; close: string; note: (p: string) => string }> = {
  uz: {
    badge: 'Yangi', title: 'Resursingizni tepaga chiqaring!',
    sub: "Saytingiz yoki ilovangiz bormi? Endi uni eLink'da ko'proq odamga ko'rsatish mumkin.",
    f: [
      ['fa-crown', 'Bosh sahifada', "Saytga kirganlarga birinchilardan bo'lib ko'rinadi"],
      ['fa-arrow-trend-up', "Bo'lim tepasida", "O'z bo'limida boshqalardan oldin turadi"],
      ['fa-chart-column', 'Natija hisoboti', "Necha marta ko'rsatilgani va bosilganini kunma-kun ko'rasiz"],
    ],
    go: "Batafsil ko'rish", later: 'Keyinroq', close: 'Yopish', note: p => `30 kun ${p} dan · katalogga qo'shish bepul`,
  },
  ru: {
    badge: 'Новое', title: 'Поднимите свой ресурс наверх!',
    sub: 'Есть свой сайт или приложение? Теперь на eLink его могут увидеть больше людей.',
    f: [
      ['fa-crown', 'На главной странице', 'Посетители видят его одним из первых'],
      ['fa-arrow-trend-up', 'Вверху раздела', 'Стоит выше остальных в своём разделе'],
      ['fa-chart-column', 'Отчёт о результатах', 'Показы и переходы по дням'],
    ],
    go: 'Подробнее', later: 'Позже', close: 'Закрыть', note: p => `30 дней от ${p} · добавление в каталог бесплатно`,
  },
  en: {
    badge: 'New', title: 'Put your resource on top!',
    sub: 'Have a website or an app? Now more people can see it on eLink.',
    f: [
      ['fa-crown', 'On the homepage', 'One of the first things visitors see'],
      ['fa-arrow-trend-up', 'Top of its category', 'Listed above the others in its category'],
      ['fa-chart-column', 'Results report', 'See impressions and clicks day by day'],
    ],
    go: 'See details', later: 'Later', close: 'Close', note: p => `30 days from ${p} · adding to the catalog is free`,
  },
};

const seen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ } };

export default function AdvertisePromo() {
  const lang = useCatalog(s => s.lang);
  const [vis, setVis] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
      // Tanishtiruv va Community e'loni hali ko'rilmagan bo'lsa — navbat ularniki (bir tashrifda ikkita oyna chiqmaydi)
      if (!localStorage.getItem('lh_onboarded') || !localStorage.getItem('el_cm_promo')) return;
      if (location.hash.startsWith('#import') || location.pathname.startsWith('/share-') || new URLSearchParams(location.search).get('list')) return;
    } catch { return; }
    const tm = setTimeout(() => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]:not(.hidden)')) return;   // boshqa oyna ochiq bo'lsa — keyingi safar
      setVis(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    }, 2500);
    return () => clearTimeout(tm);
  }, []);

  const close = useCallback(() => {
    seen();
    setOpen(false);
    setTimeout(() => setVis(false), 280);
  }, []);

  useEffect(() => {
    if (!vis) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [vis, close]);

  if (!vis) return null;
  const L: Lang = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const x = TX[L];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="adpTitle" className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4">
      <div onClick={close} className={`absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div className={`relative w-full sm:max-w-[600px] max-h-[100dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 shadow-2xl transition-all duration-300 ease-out pb-safe ${open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
        <div className="relative px-6 pt-6 pb-6 sm:px-8 bg-gradient-to-br from-amber-600 via-orange-600 to-rose-600 text-white overflow-hidden">
          <div className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/15" aria-hidden="true" />
          <div className="absolute right-10 bottom-[-30px] w-20 h-20 rounded-full bg-white/10" aria-hidden="true" />
          <button onClick={close} aria-label={x.close} className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/35 flex items-center justify-center transition-colors">
            <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
          </button>
          <div className="relative flex items-center gap-3 mb-3 sm:mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shadow-lg" aria-hidden="true">
              <i className="fa-solid fa-rocket text-2xl" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest bg-white text-orange-700 px-2 py-0.5 rounded-full">{x.badge}</span>
          </div>
          <h2 id="adpTitle" className="relative text-[22px] sm:text-[24px] font-black leading-tight pr-8">{x.title}</h2>
          <p className="relative text-[14px] text-white/90 leading-relaxed mt-2">{x.sub}</p>
        </div>
        <ul className="px-5 pt-5 space-y-3.5 sm:px-8 sm:pt-6 sm:space-y-4">
          {x.f.map(([ico, h, d]) => (
            <li key={h} className="flex items-start gap-3">
              <span className="w-11 h-11 shrink-0 rounded-2xl bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-300 flex items-center justify-center" aria-hidden="true"><i className={`fa-solid ${ico} text-base`} /></span>
              <span className="min-w-0">
                <span className="block text-[15px] font-black text-slate-800 dark:text-white leading-snug">{h}</span>
                <span className="block text-[12.5px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="px-5 pt-5 pb-5 sm:px-8 sm:pt-6 sm:pb-6 space-y-2">
          <a href={P(L, '/advertise/')} onClick={seen}
            className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-[15px] text-white bg-gradient-to-r from-amber-600 to-orange-600 shadow-lg shadow-orange-500/30 hover:opacity-95 active:scale-[.98] transition">
            {x.go}<i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
          </a>
          <button onClick={close} className="w-full rounded-2xl py-3 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">{x.later}</button>
          <p className="text-center text-[11px] text-slate-500 dark:text-slate-400 pt-1">{x.note(priceLabel('fast', L))}</p>
        </div>
      </div>
    </div>
  );
}
