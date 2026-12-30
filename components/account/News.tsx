'use client';
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { ACCOUNT_WAYS } from '@/lib/nav-menu';
import { openAccount } from '@/lib/account/gate';
import { NEWS_KEY, NEWS_NOW, newsState } from '@/lib/account/news';
import { getState } from '@/lib/account/saved';
import { deferPromos } from '@/lib/promo-queue';
import NyDecor from '@/components/shared/NyDecor';
import '@/styles/sale.css';
import { Dialog, G_ICON, TG_ICON } from './Account';

type Text = { tag: string; h: string; acc: [string, string]; fav: [string, string]; plan: [string, string]; cm: [string, string]; task: string; ask: string; reply: string; in: string; go: string; ok: string; later: string; close: string };
const T: Record<Lang, Text> = {
  uz: { tag: '2027-yil yangiligi', h: 'eLink yangilandi', acc: ['Bitta akkaunt', 'Parolsiz kirasiz'], fav: ['Saqlanganlar', 'Hamma qurilmangizda'], plan: ['Kun tartibim', 'Telegram eslatadi'], cm: ['Community', "Savolga a'zolar javob beradi"],
    task: 'Ingliz tili darsi', ask: 'Dizaynni qayerda qilay?', reply: "Canva'da, bepul", in: 'Kirish', go: "Ko'rish", ok: 'Boshlash', later: 'Keyinroq', close: 'Yopish' },
  ru: { tag: 'Новое в 2027 году', h: 'eLink обновился', acc: ['Один аккаунт', 'Вход без пароля'], fav: ['Избранное', 'На всех устройствах'], plan: ['Мой день', 'Telegram напомнит'], cm: ['Community', 'Участники ответят на вопрос'],
    task: 'Урок английского', ask: 'Где сделать дизайн?', reply: 'В Canva, бесплатно', in: 'Войти', go: 'Посмотреть', ok: 'Начать', later: 'Позже', close: 'Закрыть' },
  en: { tag: 'New in 2027', h: 'Meet the new eLink', acc: ['One account', 'No password needed'], fav: ['Saved items', 'On all your devices'], plan: ['My day', 'Telegram reminds you'], cm: ['Community', 'Members answer your questions'],
    task: 'English class', ask: 'Where can I design?', reply: 'Canva, for free', in: 'Sign in', go: 'Take a look', ok: 'Get started', later: 'Later', close: 'Close' },
};
/** Eski sahifani yangilaydi: qo'shimcha belgi 2 daqiqalik sahifa keshini chetlab o'tadi */
const fresh = () => { const u = new URL(location.href); u.searchParams.set('y', '2027'); location.replace(u); };
const SKIP = /\/(advertise|sponsor|terms|planner)\/|^\/share-/;

export default function News({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false), t = T[lang], on = ACCOUNT_WAYS.length > 0;
  useEffect(() => {
    const preview = !/^(www\.)?elink\.uz$/.test(location.hostname);
    const seen = () => { try { return !!localStorage.getItem(NEWS_KEY) || !localStorage.getItem('lh_onboarded'); } catch { return true; } };
    if (SKIP.test(location.pathname) || location.hash.startsWith('#import') || new URLSearchParams(location.search).get('list') || seen()) return;
    let s = 0, asked = 0;
    const tm = setInterval(async () => {
      if (document.visibilityState === 'hidden' || ++s < 3) return;
      const st = newsState(Date.now(), on, preview);
      if (st === 'off') return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.querySelector('.salyut,dialog[open],.acc-menu,[role="dialog"][aria-modal="true"]:not(.hidden)')) { s = 1; return; }   // salyut tugashini kutadi
      if (st === 'ask') {
        if (Date.now() - asked < 20_000) return;
        asked = Date.now();
        const r = await fetch('/api/account/me', { cache: 'no-store' }).then(x => x.json()).catch(() => null);
        if (!r?.on) return;
      }
      if (seen()) return clearInterval(tm);
      clearInterval(tm);
      try { localStorage.setItem(NEWS_KEY, '1'); sessionStorage.setItem(NEWS_NOW, '1'); } catch { return; }
      deferPromos();
      setOpen(true);
    }, 1000);
    return () => clearInterval(tm);
  }, [on]);
  if (!open) return null;
  const user = on && getState().user;
  const shut = () => { setOpen(false); if (!on) fresh(); };        // eski sahifa yangilanadi
  const main = () => { setOpen(false); if (!on) fresh(); else if (!user) openAccount(); };
  return (
    <Dialog cls="news" label={t.h} close={t.close} onClose={shut}>
      <div className="acc-news">
        <NyDecor />
        <small>{t.tag}</small>
        <h2>{t.h}</h2>
        {/* Har kartada shu imkoniyatning kichik ko'rinishi, belgi emas */}
        <ul>
          <li><div className="v v-acc" aria-hidden="true"><span>{G_ICON}</span><i /><img src="/images/eLink_Logo-128.png" alt="" width={46} height={46} /><i /><span>{TG_ICON}</span></div><b>{t.acc[0]}</b><p>{t.acc[1]}</p></li>
          <li><div className="v v-fav" aria-hidden="true">{['pc', 'ph'].map(d => <span key={d} className={d}>{[0, 1, 2].map(n => <em key={n}><i className="fa-solid fa-heart" /></em>)}</span>)}</div><b>{t.fav[0]}</b><p>{t.fav[1]}</p></li>
          <li><div className="v v-plan" aria-hidden="true"><span className="msg">{TG_ICON}<span><b>{t.task}</b>18:00</span></span></div><b>{t.plan[0]}</b><p>{t.plan[1]}</p></li>
          <li><div className="v v-cm" aria-hidden="true"><span>{t.ask}</span><span className="me">{t.reply}</span></div><b>{t.cm[0]}</b><p>{t.cm[1]}</p></li>
        </ul>
        <button type="button" className="go" onClick={main}>{!on ? t.go : user ? t.ok : t.in}</button>
        {on && !user ? <button type="button" className="no" onClick={shut}>{t.later}</button> : null}
      </div>
    </Dialog>
  );
}
