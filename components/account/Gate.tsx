'use client';
// Kirmagan odam shaxsiy bo'limni ochganda: bu nima va bitta "Kirish" tugmasi
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { check } from '@/lib/account/saved';
import { openAccount } from '@/lib/account/gate';

type Kind = 'my' | 'fav' | 'plan';
const ICON: Record<Kind, string> = { my: 'fa-folder-open', fav: 'fa-heart', plan: 'fa-list-check' };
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
      <i className={'fa-solid ' + ICON[kind]} aria-hidden="true" />
      <h2>{t[kind][0]}</h2>
      <p>{t[kind][1]}</p>
      <button type="button" onClick={openAccount}>{t.in}</button>
      {n ? <small>{t.has(n)}</small> : null}
    </section>
  );
}
