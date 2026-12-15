'use client';
// Chap menyu (kompyuter) va pastki panel (telefon). Faol sahifa — brauzerdagi manzil bo'yicha.
import { usePathname } from 'next/navigation';
import Avatar from './Avatar';

export type NavItem = { href: string; label: string; icon: string; match: string; cls?: string };

function useActive(items: NavItem[]) {
  const p = (usePathname() || '/').replace(/^\/(ru|en)(?=\/)/, '');
  return (it: NavItem) => (it.match === '/' ? p === '/' : p.startsWith(it.match));
}

export type SideUser = { name: string; username: string; avatar: string | null; href: string };

export function SideNav({ items, extra, user }: { items: NavItem[]; extra?: { href: string; label: string; sub: string }; user?: SideUser | null }) {
  const on = useActive(items);
  return (
    <nav className="side" aria-label="Community">
      {items.map(it => (
        <a key={it.href} href={it.href} aria-current={on(it) ? 'page' : undefined}><i className={'fa-solid ' + it.icon} aria-hidden="true" />{it.label}</a>
      ))}
      {user ? (
        <a className="side-me" href={user.href}>
          <Avatar name={user.name} src={user.avatar} size={36} />
          <span className="t"><b>{user.name}</b><small>@{user.username}</small></span>
        </a>
      ) : null}
      {extra ? (
        <a className="side-cat" href={extra.href}>
          <b><i className="fa-solid fa-layer-group" aria-hidden="true" /> {extra.label}</b>
          <small>{extra.sub}</small>
        </a>
      ) : null}
    </nav>
  );
}

export function TabBar({ items }: { items: NavItem[] }) {
  const on = useActive(items);
  return (
    <nav className="tabbar" aria-label="Community">
      {items.map(it => (
        <a key={it.href} href={it.href} className={it.cls} aria-current={on(it) ? 'page' : undefined}>
          {it.cls === 'tb-new' ? <><span className="tb-plus" aria-hidden="true"><i className={'fa-solid ' + it.icon} /></span><span className="sr">{it.label}</span></>
            : <><i className={'fa-solid ' + it.icon} aria-hidden="true" /><span>{it.label}</span></>}
        </a>
      ))}
    </nav>
  );
}
