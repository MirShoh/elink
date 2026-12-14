'use client';
// Chap menyu (kompyuter) va pastki panel (telefon). Faol sahifa — brauzerdagi manzil bo'yicha.
import { usePathname } from 'next/navigation';

export type NavItem = { href: string; label: string; icon: string; match: string; cls?: string };

function useActive(items: NavItem[]) {
  const p = (usePathname() || '/').replace(/^\/(ru|en)(?=\/)/, '');
  return (it: NavItem) => (it.match === '/' ? p === '/' : p.startsWith(it.match));
}

export function SideNav({ items, extra }: { items: NavItem[]; extra?: { href: string; label: string } }) {
  const on = useActive(items);
  return (
    <nav className="side" aria-label="Community">
      {items.map(it => (
        <a key={it.href} href={it.href} aria-current={on(it) ? 'page' : undefined}><i className={'fa-solid ' + it.icon} aria-hidden="true" />{it.label}</a>
      ))}
      {extra ? <><hr /><a className="side-ext" href={extra.href}><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />{extra.label}</a></> : null}
    </nav>
  );
}

export function TabBar({ items }: { items: NavItem[] }) {
  const on = useActive(items);
  return (
    <nav className="tabbar" aria-label="Community">
      {items.map(it => (
        <a key={it.href} href={it.href} className={it.cls} aria-current={on(it) ? 'page' : undefined}><i className={'fa-solid ' + it.icon} aria-hidden="true" />{it.label}</a>
      ))}
    </nav>
  );
}
