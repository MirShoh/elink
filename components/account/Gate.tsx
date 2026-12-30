'use client';
// Kirmagan odam shaxsiy bo'limni ochganda: bu nima va bitta "Kirish" tugmasi
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { check } from '@/lib/account/saved';
import { openAccount } from '@/lib/account/gate';

type Kind = 'my' | 'fav' | 'plan';
/** Bo'lim ichi qanday ko'rinishi: uchta namuna qator (belgi, nom, o'ng chetdagi yozuv) */
type Peek = [icon: string, name: string, end: string][];
const PEEK: Record<Lang, Record<Kind, Peek>> = {
  uz: { plan: [['fa-check', 'Ertalabki mashq', '07:00'], ['', "Kommunal to'lov", '12:00'], ['', 'Ingliz tili darsi', '18:00']], fav: [['fa-building-columns', 'my.gov.uz', ''], ['fa-credit-card', 'Payme', ''], ['fa-robot', 'ChatGPT', '']], my: [['fa-folder', 'Ish', '8'], ['fa-folder', "O'qish", '5'], ['fa-folder', 'Uy', '3']] },
  ru: { plan: [['fa-check', 'Утренняя зарядка', '07:00'], ['', 'Коммунальные платежи', '12:00'], ['', 'Урок английского', '18:00']], fav: [['fa-building-columns', 'my.gov.uz', ''], ['fa-credit-card', 'Payme', ''], ['fa-robot', 'ChatGPT', '']], my: [['fa-folder', 'Работа', '8'], ['fa-folder', 'Учёба', '5'], ['fa-folder', 'Дом', '3']] },
  en: { plan: [['fa-check', 'Morning workout', '07:00'], ['', 'Pay the bills', '12:00'], ['', 'English class', '18:00']], fav: [['fa-building-columns', 'my.gov.uz', ''], ['fa-credit-card', 'Payme', ''], ['fa-robot', 'ChatGPT', '']], my: [['fa-folder', 'Work', '8'], ['fa-folder', 'Study', '5'], ['fa-folder', 'Home', '3']] },
};
const KEYS: Record<Kind, string[]> = { my: ['lh_custom_apps'], fav: ['lh_favs'], plan: ['el_planner_v1', 'el_planner_habits_v1'] };
const T: Record<Lang, Record<Kind, [string, string]> & { in: string; has: (n: number) => string }> = {
  uz: { my: ["Shaxsiy ro'yxat", "O'z saytlaringizni papkalarga yig'ing."], fav: ['Saqlanganlar', 'Yoqqan resurslaringiz bir joyda turadi.'], plan: ['Kun tartibim', 'Ishlaringizni yozing, Telegram eslatadi.'],
    in: 'Kirish', has: n => `Shu brauzerdagi ${n} ta yozuvingiz akkauntga qo'shiladi.` },
  ru: { my: ['Личный список', 'Собирайте свои сайты по папкам.'], fav: ['Сохранённое', 'Понравившиеся ресурсы в одном месте.'], plan: ['Мой план', 'Записывайте дела, Telegram напомнит.'],
    in: 'Войти', has: n => `Записи из этого браузера (${n}) добавятся в аккаунт.` },
  en: { my: ['Personal list', 'Keep your own sites in folders.'], fav: ['Saved', 'The resources you like, in one place.'], plan: ['My day', 'Write down your tasks, Telegram reminds you.'],
    in: 'Sign in', has: n => `Your entries in this browser (${n}) will be added to the account.` },
};

export default function Gate({ lang, kind }: { lang: Lang; kind: Kind }) {
  const t = T[lang], [n, setN] = useState(0);
  useEffect(() => {
    setN(KEYS[kind].reduce((a, k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return a + (Array.isArray(v) ? v.length : 0); } catch { return a; } }, 0));
    void check();   // Community'da kirgan bo'lsa, bo'lim o'zi ochiladi
  }, [kind]);
  return (
    <section className="acc-gate">
      <ul className={'peek ' + kind} aria-hidden="true">{PEEK[lang][kind].map(([i, name, end]) => (
        <li key={name} className={i === 'fa-check' ? 'done' : undefined}><span className="k">{i ? <i className={'fa-solid ' + i} /> : null}</span><b>{name}</b>{kind === 'fav' ? <i className="fa-solid fa-heart" /> : <em>{end}</em>}</li>))}</ul>
      <h2>{t[kind][0]}</h2>
      <p>{t[kind][1]}</p>
      <button type="button" data-acc-open="" onClick={openAccount}>{t.in}</button>
      {n ? <small>{t.has(n)}</small> : null}
    </section>
  );
}
