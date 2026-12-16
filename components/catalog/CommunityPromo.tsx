'use client';
// eLink Community e'loni: bir martalik oyna (har brauzerda bir marta, localStorage 'el_cm_promo').
// Birinchi tashrifda chiqmaydi (u yerda tanishtiruv oynasi bor) — tanishtiruvni ko'rganlarga keyingi tashrifda.
// Faqat community sayti bor hostlarda (CommunityLink.useCommunityUrl): elink.uz, test.elink.uz.
import { useCallback, useEffect, useState } from 'react';
import { useCatalog } from '@/lib/catalog/store';
import { useCommunityUrl } from './CommunityLink';

const KEY = 'el_cm_promo';

const TX = {
  uz: {
    badge: 'Yangi', title: 'eLink Community ochildi!',
    sub: "Katalogdagi resurslar haqida gaplashadigan, tajriba ulashadigan joy.",
    f: [
      ['fa-comments', 'Tajriba ulashing', "Qaysi sayt nimaga yaradi — o'z fikringizni yozing"],
      ['fa-circle-question', 'Savol bering', "Kerakli vositani topishda boshqalardan yordam so'rang"],
      ['fa-bookmark', 'Kutubxona yig\'ing', "Foydali resurslarni papkalarga saqlang va ulashing"],
    ],
    go: "Community'ga o'tish", later: 'Keyinroq', close: 'Yopish', free: "Bepul · Google yoki Telegram bilan 1 bosishda kirish",
  },
  ru: {
    badge: 'Новое', title: 'Открылось eLink Community!',
    sub: 'Место, где обсуждают ресурсы каталога и делятся опытом.',
    f: [
      ['fa-comments', 'Делитесь опытом', 'Расскажите, чем полезен тот или иной сайт'],
      ['fa-circle-question', 'Задавайте вопросы', 'Попросите помощи в поиске нужного инструмента'],
      ['fa-bookmark', 'Собирайте библиотеку', 'Сохраняйте полезное в папки и делитесь ими'],
    ],
    go: 'Перейти в Community', later: 'Позже', close: 'Закрыть', free: 'Бесплатно · вход через Google или Telegram в 1 клик',
  },
  en: {
    badge: 'New', title: 'eLink Community is open!',
    sub: 'A place to talk about catalog resources and share experience.',
    f: [
      ['fa-comments', 'Share experience', 'Tell others what a site is good for'],
      ['fa-circle-question', 'Ask questions', 'Get help finding the right tool'],
      ['fa-bookmark', 'Build a library', 'Save useful resources into folders and share them'],
    ],
    go: 'Open Community', later: 'Later', close: 'Close', free: 'Free · one-tap sign-in with Google or Telegram',
  },
} as const;

export default function CommunityPromo() {
  const lang = useCatalog(s => s.lang);
  const base = useCommunityUrl();
  const [vis, setVis] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!base) return;
    try {
      if (localStorage.getItem(KEY)) return;
      if (!localStorage.getItem('lh_onboarded')) return;      // birinchi tashrif: tanishtiruv oynasi navbatda
      if (location.hash.startsWith('#import') || new URLSearchParams(location.search).get('list')) return;
    } catch { return; }
    const tm = setTimeout(() => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]:not(.hidden)')) return;   // boshqa oyna ochiq bo'lsa — keyingi safar
      setVis(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    }, 2500);
    return () => clearTimeout(tm);
  }, [base]);

  const close = useCallback(() => {
    try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    setOpen(false);
    setTimeout(() => setVis(false), 280);
  }, []);

  useEffect(() => {
    if (!vis) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [vis, close]);

  if (!vis || !base) return null;
  const L = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const x = TX[L];
  const href = base + (L === 'uz' ? '' : L + '/');

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cmpTitle" className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4">
      <div onClick={close} className={`absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div className={`relative w-full sm:max-w-[600px] max-h-[100dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden transition-all duration-300 ease-out pb-safe ${open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
        <div className="relative px-6 pt-6 pb-6 sm:px-8 bg-gradient-to-br from-violet-600 via-violet-500 to-fuchsia-500 text-white overflow-hidden">
          <div className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/15" aria-hidden="true" />
          <div className="absolute right-10 bottom-[-30px] w-20 h-20 rounded-full bg-white/10" aria-hidden="true" />
          <button onClick={close} aria-label={x.close} className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/35 flex items-center justify-center transition-colors">
            <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
          </button>
          <div className="relative flex items-center gap-3 mb-3 sm:mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shadow-lg" aria-hidden="true">
              <i className="fa-solid fa-users text-2xl" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest bg-white text-violet-600 px-2 py-0.5 rounded-full">{x.badge}</span>
          </div>
          <h2 id="cmpTitle" className="relative text-[22px] sm:text-[24px] font-black leading-tight pr-8">{x.title}</h2>
          <p className="relative text-[14px] text-white/85 leading-relaxed mt-2">{x.sub}</p>
        </div>
        <ul className="px-5 pt-5 space-y-3.5 sm:px-8 sm:pt-6 sm:space-y-4">
          {x.f.map(([ico, h, d]) => (
            <li key={h} className="flex items-start gap-3">
              <span className="w-11 h-11 shrink-0 rounded-2xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center" aria-hidden="true"><i className={`fa-solid ${ico} text-base`} /></span>
              <span className="min-w-0">
                <span className="block text-[15px] font-black text-slate-800 dark:text-white leading-snug">{h}</span>
                <span className="block text-[12.5px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="px-5 pt-5 pb-5 sm:px-8 sm:pt-6 sm:pb-6 space-y-2">
          <a href={href} onClick={() => { try { localStorage.setItem(KEY, '1'); } catch { /* */ } }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-[15px] text-white bg-gradient-to-r from-violet-600 to-fuchsia-500 shadow-lg shadow-violet-500/30 hover:opacity-95 active:scale-[.98] transition">
            {x.go}<i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
          </a>
          <button onClick={close} className="w-full rounded-2xl py-3 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">{x.later}</button>
          <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-1">{x.free}</p>
        </div>
      </div>
    </div>
  );
}
