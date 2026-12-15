'use client';
// Tepadagi profil menyusi: profil, saqlanganlar, bildirishnomalar, sozlamalar, moderatsiya, til, chiqish.
// Kirmagan odamga: kirish va til. Til almashtirilganda shu sahifaning o'zi boshqa tilda ochiladi.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Avatar from './Avatar';
import { LANGS, PREFIX, type Lang } from '@/lib/i18n/core';

export type MenuUser = { name: string; username: string; avatar: string | null };
type L = { profile: string; saved: string; notif: string; settings: string; mod: string; lang: string; logout: string; signIn: string; menu: string };

export default function UserMenu({ lang, user, unread, modN, isMod, labels }: { lang: Lang; user: MenuUser | null; unread: number; modN: number; isMod: boolean; labels: L }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = (usePathname() || '/').replace(/^\/(ru|en)(?=\/|$)/, '') || '/';
  const P = PREFIX[lang];
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const back = P + path;
  const loginHref = `${P}/kirish/?qaytish=${encodeURIComponent(back)}`;
  const dot = unread + modN;
  return (
    <div className="um" ref={box}>
      <button type="button" className={user ? 'me um-btn' : 'btn btn-ico um-btn'} aria-expanded={open} aria-haspopup="menu" aria-label={labels.menu + (dot ? ` (${dot})` : '')} onClick={() => setOpen(o => !o)}>
        {user ? <><Avatar name={user.name} src={user.avatar} size={32} /><span className="hide-m">{user.name.split(' ')[0]}</span><i className="fa-solid fa-chevron-down um-chev hide-m" aria-hidden="true" /></>
          : <i className="fa-solid fa-globe" aria-hidden="true" />}
        {dot ? <span className="um-dot" aria-hidden="true">{dot > 99 ? '99+' : dot}</span> : null}
      </button>
      {open ? (
        <div className="um-panel fade" role="menu">
          {user ? (
            <>
              <a className="um-head" href={`${P}/u/${user.username}/`} role="menuitem">
                <Avatar name={user.name} src={user.avatar} size={44} />
                <span><b>{user.name}</b><small>@{user.username}</small></span>
              </a>
              <a href={`${P}/u/${user.username}/`} role="menuitem"><i className="fa-solid fa-user" aria-hidden="true" />{labels.profile}</a>
              <a href={`${P}/u/${user.username}/?tab=saqlangan`} role="menuitem"><i className="fa-solid fa-bookmark" aria-hidden="true" />{labels.saved}</a>
              <a href={P + '/bildirishnomalar/'} role="menuitem"><i className="fa-solid fa-bell" aria-hidden="true" />{labels.notif}{unread ? <span className="um-n">{unread > 99 ? '99+' : unread}</span> : null}</a>
              {isMod ? <a href={P + '/moderatsiya/'} role="menuitem"><i className="fa-solid fa-shield-halved" aria-hidden="true" />{labels.mod}{modN ? <span className="um-n">{modN}</span> : null}</a> : null}
              <a href={P + '/sozlamalar/'} role="menuitem"><i className="fa-solid fa-gear" aria-hidden="true" />{labels.settings}</a>
            </>
          ) : <a className="btn btn-acc um-login" href={loginHref} role="menuitem"><i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{labels.signIn}</a>}
          <div className="um-lang">
            <span><i className="fa-solid fa-globe" aria-hidden="true" />{labels.lang}</span>
            <nav aria-label={labels.lang}>
              {LANGS.map(x => <a key={x} href={PREFIX[x] + path} hrefLang={x} lang={x} aria-current={x === lang ? 'true' : undefined}>{x.toUpperCase()}</a>)}
            </nav>
          </div>
          {user ? (
            <form method="post" action="/api/auth/logout">
              <input type="hidden" name="qaytish" value={P + '/'} />
              <button type="submit" className="um-out" role="menuitem"><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{labels.logout}</button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
