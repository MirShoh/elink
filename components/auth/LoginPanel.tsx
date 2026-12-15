'use client';
// Kirish paneli: holat /api/auth/me dan olinadi (sahifa HTML'i Cloudflare'da keshlanadi — shaxsiy ma'lumot unda bo'lmasligi kerak).
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { errText, t } from './texts';
import s from './login.module.css';

export type User = { id: number; username: string; display_name: string; avatar_url: string | null; providers: string[] };
export type Me = { user: User | null; providers: { telegram: boolean; google: boolean; email?: boolean }; tgBot: string };

/** Qaytish manzili: faqat shu saytdagi yo'l yoki https://*.elink.uz (server ham qayta tekshiradi) */
export function safeBack(raw: string | null): string {
  const v = (raw || '').trim();
  if (v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\')) return v;
  try { const u = new URL(v); if (u.protocol === 'https:' && !u.username && (u.hostname === 'elink.uz' || u.hostname.endsWith('.elink.uz'))) return u.toString(); } catch { /* noto'g'ri */ }
  return '/';
}

/** Telegram'ning rasmiy kirish tugmasi (iframe telegram.org'dan). Bosilganda Telegram bizning /api/auth/telegram ga qaytaradi. */
export function TelegramButton({ bot, back, lang, cls }: { bot: string; back: string; lang: Lang; cls?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el || !bot) return;
    el.innerHTML = '';
    const sc = document.createElement('script');
    sc.src = 'https://telegram.org/js/telegram-widget.js?22';
    sc.async = true;
    sc.setAttribute('data-telegram-login', bot);
    sc.setAttribute('data-size', 'large');
    sc.setAttribute('data-radius', '12');
    sc.setAttribute('data-lang', lang === 'uz' ? 'en' : lang);
    sc.setAttribute('data-auth-url', '/api/auth/telegram?qaytish=' + encodeURIComponent(back));
    el.appendChild(sc);
  }, [bot, back, lang]);
  return <div ref={box} className={cls ?? s.tgBox} />;
}

export default function LoginPanel({ lang }: { lang: Lang }) {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [back, setBack] = useState('/');
  const [error, setError] = useState('');
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setBack(safeBack(sp.get('qaytish')));
    setError((sp.get('xato') || '').replace(/[^a-z_]/g, '').slice(0, 30));
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(setMe).catch(() => setFailed(true));
  }, []);
  const q = '?qaytish=' + encodeURIComponent(back);

  let body: React.ReactNode;
  if (failed) body = <p className={s.err} role="alert">{t(lang, 'off')}</p>;
  else if (!me) body = <div className={s.stack} aria-busy="true" aria-label={t(lang, 'loading')}><div className={s.sk} /><div className={s.sk} /></div>;
  else if (me.user) {
    const u = me.user;
    const has = (p: string) => u.providers.includes(p);
    body = <>
      <div className={s.me}>
        {u.avatar_url ? <img className={s.ava} src={u.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className={s.ava} aria-hidden="true">{u.display_name.slice(0, 1).toUpperCase()}</span>}
        <div><div className={s.user}>{t(lang, 'hello')}</div><div className={s.name}>{u.display_name}</div><div className={s.user}>@{u.username}</div></div>
      </div>
      <div className={s.chips}><span>{t(lang, 'linked')}</span>{u.providers.map(p => <span key={p} className={s.chip}>{p === 'google' ? 'Google' : 'Telegram'}</span>)}</div>
      <div className={s.stack}>
        <a className={`${s.btn} ${s.primary}`} href={back}>{t(lang, 'back')}</a>
        {!has('google') && me.providers.google ? <a className={s.btn} href={'/api/auth/google' + q}><i className="fa-brands fa-google" aria-hidden="true" />{t(lang, 'linkGoogle')}</a> : null}
        {!has('telegram') && me.providers.telegram ? <><p className={s.tg}>{t(lang, 'linkTg')}</p><TelegramButton bot={me.tgBot} back={back} lang={lang} /></> : null}
        <form method="post" action="/api/auth/logout"><input type="hidden" name="qaytish" value={back} />
          <button className={s.btn} type="submit"><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{t(lang, 'logout')}</button></form>
      </div>
    </>;
  } else if (!me.providers.google && !me.providers.telegram) body = <p className={s.err} role="alert">{t(lang, 'off')}</p>;
  else body = <div className={s.stack}>
    {me.providers.google ? <a className={`${s.btn} ${s.primary}`} href={'/api/auth/google' + q}><i className="fa-brands fa-google" aria-hidden="true" />{t(lang, 'google')}</a> : null}
    {me.providers.telegram ? <><p className={s.tg}>{t(lang, 'tgHint')}</p><TelegramButton bot={me.tgBot} back={back} lang={lang} /></> : null}
  </div>;

  return (
    <section className={`card ${s.wrap}`} aria-labelledby="kirish-h">
      <h1 id="kirish-h">{t(lang, 'title')}</h1>
      <p className={s.lead}>{t(lang, 'lead')}</p>
      {error ? <p className={s.err} role="alert">{errText(lang, error)}</p> : null}
      {body}
      <p className={s.note}>{t(lang, 'privacy')}</p>
    </section>
  );
}
