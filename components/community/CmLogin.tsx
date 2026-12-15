'use client';
// Community ichidagi kirish sahifasi (o'z dizayni). Mantiq elink.uz/kirish bilan bir xil: holat /api/auth/me dan,
// Google — /api/auth/google, Telegram — rasmiy vidjet → /api/auth/telegram. Sessiya cookie'si shu hostning o'zida.
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { errText, t } from '@/components/auth/texts';
import { safeBack, TelegramButton, type Me } from '@/components/auth/LoginPanel';
import { ct } from '@/lib/community/texts';
import EmailLogin from './EmailLogin';

export default function CmLogin({ lang }: { lang: Lang }) {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [back, setBack] = useState('/');
  const [error, setError] = useState('');
  const [usul, setUsul] = useState('');
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setBack(safeBack(sp.get('qaytish')));
    setError((sp.get('xato') || '').replace(/[^a-z_]/g, '').slice(0, 30));
    setUsul(sp.get('usul') || '');
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(setMe).catch(() => setFailed(true));
  }, []);
  const q = '?qaytish=' + encodeURIComponent(back);
  const u = me?.user;
  const perks: [string, string, [string, string]][] = [
    ['fa-paper-plane', ct(lang, 'perkShare'), ['#8b5cf6', '#6366f1']],
    ['fa-heart', ct(lang, 'perkLike'), ['#ec4899', '#f43f5e']],
    ['fa-bookmark', ct(lang, 'perkSave'), ['#f59e0b', '#f97316']],
    ['fa-user-plus', ct(lang, 'perkFollow'), ['#10b981', '#06b6d4']],
  ];

  let body: React.ReactNode;
  if (failed || (me && !u && !me.providers.google && !me.providers.telegram && !me.providers.email)) body = <div className="share-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{t(lang, 'off')}</div>;
  else if (!me) body = <div className="lg-stack" aria-busy="true" aria-label={t(lang, 'loading')}><div className="lg-sk" /><div className="lg-sk" /></div>;
  else if (u) {
    const has = (p: string) => u.providers.includes(p);
    body = (
      <div className="lg-stack">
        <div className="lg-me">
          {u.avatar_url ? <img className="av" src={u.avatar_url} alt="" width={56} height={56} referrerPolicy="no-referrer" /> : <span className="av lg-ava" aria-hidden="true">{u.display_name.slice(0, 1).toUpperCase()}</span>}
          <div><small>{t(lang, 'hello')}</small><b>{u.display_name}</b><small>@{u.username} · {u.providers.map(p => p === 'google' ? 'Google' : p === 'email' ? ct(lang, 'emailMethod') : 'Telegram').join(', ')}</small></div>
        </div>
        <a className="btn btn-white lg-btn" href={back}>{t(lang, 'back')}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></a>
        {!has('google') && me.providers.google ? <a className="btn btn-ghost lg-btn" href={'/api/auth/google' + q}><i className="fa-brands fa-google" aria-hidden="true" />{t(lang, 'linkGoogle')}</a> : null}
        {!has('email') && me.providers.email ? <EmailLogin lang={lang} back={back} autoFocus={usul === 'email'} /> : null}
        {!has('telegram') && me.providers.telegram ? <div className="lg-tg"><span>{t(lang, 'linkTg')}</span><TelegramButton bot={me.tgBot} back={back} lang={lang} cls="lg-tgbox" /></div> : null}
        <form method="post" action="/api/auth/logout"><input type="hidden" name="qaytish" value={back} />
          <button className="btn btn-ghost lg-btn" type="submit"><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{t(lang, 'logout')}</button></form>
      </div>
    );
  } else body = (
    <div className="lg-stack">
      {me.providers.telegram ? <div className="lg-tg"><span><i className="fa-brands fa-telegram" aria-hidden="true" /> {t(lang, 'tgHint')}</span><TelegramButton bot={me.tgBot} back={back} lang={lang} cls="lg-tgbox" /></div> : null}
      {me.providers.telegram && (me.providers.google || me.providers.email) ? <div className="lg-or"><span>{ct(lang, 'or')}</span></div> : null}
      {me.providers.google ? <a className="btn btn-white lg-btn" href={'/api/auth/google' + q}><svg className="lg-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>{t(lang, 'google')}</a> : null}
      {me.providers.email && (me.providers.telegram || me.providers.google) ? <div className="lg-or"><span>{ct(lang, 'or')}</span></div> : null}
      {me.providers.email ? <EmailLogin lang={lang} back={back} autoFocus={usul === 'email'} /> : null}
    </div>
  );

  return (
    <div className="lg">
      <section className="xhero lg-hero fade" aria-labelledby="kirish-h">
        <div className="xhero-art" aria-hidden="true">
          <span className="xo xo1" /><span className="xo xo2" />
          <span className="xhero-badge"><i className="fa-solid fa-user" /></span>
        </div>
        <p className="xhero-hi">{ct(lang, 'brand')}</p>
        <h1 id="kirish-h">{u ? t(lang, 'hello') : ct(lang, 'loginBig')}</h1>
        <p className="xhero-lead">{t(lang, 'lead')}</p>
        {error ? <div className="share-err" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{errText(lang, error)}</div> : null}
        {body}
      </section>
      {!u ? (
        <div className="lg-perks">
          {perks.map(([ico, label, c]) => (
            <div key={label} className="xstat"><span className="xstat-ico" style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]})` }} aria-hidden="true"><i className={'fa-solid ' + ico} /></span><span>{label}</span></div>
          ))}
        </div>
      ) : null}
      <p className="lg-note"><i className="fa-solid fa-shield-halved" aria-hidden="true" />{t(lang, 'privacy')}</p>
    </div>
  );
}
