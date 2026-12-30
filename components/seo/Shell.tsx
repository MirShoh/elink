// Statik sahifalar qobig'i (asl seo.js → layout() + sidebar() + crumbNav()): chap menyu, yuqori panel, asosiy qism, pastki qator.
// Katalog ilovasiga havolalar oddiy <a> — boshqa root layout, sahifa to'liq yuklanadi (asl saytdagidek).
import GuideCard from '@/components/shared/GuideCard';
import { AccountButton } from '@/components/account/Account';
import type { ReactNode } from 'react';
import { LANGS, LABEL, UI, P, catName, type Lang } from '@/lib/i18n/core';
import { catSlug } from '@/lib/catalog-meta';
import { CommunityButton, CountBadge, MenuButton, PlanBadge, Lock, QandayLink, SuggestButton, ThemeButton } from './ShellClient';
import { SbCats, type SbRow } from './Compact';
import { type Pin, PINNED, PINNED_CATS } from '@/lib/nav-menu';
import { pt } from '@/lib/planner/i18n';
import SbToggle from '@/components/SbToggle';
import { getGuideList } from '@/lib/server/guides';
import SiteFooter from '@/components/SiteFooter';
import SaleBar from '@/components/shared/SaleBar';
import SalePopup from '@/components/shared/SalePopup';
import StaleReload from '@/components/StaleReload';

export type Crumb = { label: string; href?: string };
export type NavCat = { id: string; name: string; icon: string; count: number };
export type Nav = { cats: NavCat[]; total: number };
/** Sahifaning boshqa tillardagi manzillari: { uz: '/r/x/', ru: '/ru/r/x/', en: '/en/r/x/' } */
export type Alt = Record<Lang, string>;

/** href "/how-to/" bo'lsa — tekshiruv rejimini hisobga oluvchi havola */
export function A({ href, className, children, current, title, rel }: { href: string; className?: string; children: ReactNode; current?: boolean; title?: string; rel?: string }) {
  if (href === '/how-to/') return <QandayLink className={className} aria-current={current ? 'page' : undefined} title={title}>{children}</QandayLink>;
  return <a className={className} href={href} rel={rel} aria-current={current ? 'page' : undefined} title={title}>{children}</a>;
}

// active: 'qanday' | 'kategoriyalar' | 'cat:<id>'
async function Sidebar({ active, lang, nav }: { active: string; lang: Lang; nav: Nav }) {
  const guidesN = (await getGuideList(lang).catch(() => [])).length;
  const u = UI[lang];
  const home = P(lang, '/');
  const Item = ({ href, icon, label, extra, on = false, cls = '' }: { href: string; icon: string; label: string; extra?: ReactNode; on?: boolean; cls?: string }) => (
    <A className={'sb-item' + (on ? ' on' : '') + (cls ? ' ' + cls : '')} href={href} current={on} title={label} rel={href.includes('?url=') ? 'nofollow' : undefined}>
      <i className={'fa-solid ' + icon} aria-hidden="true" /><span>{label}</span>{extra}
    </A>
  );
  const pin = (p: Pin) => {
    const cnt = p.count === 'cat' ? (nav.cats.find(c => c.id === p.cat)?.count || 0) : 0;
    if (p.hideEmpty && !cnt) return null;
    if (p.page) return <Item key={p.id} href={P(lang, p.page)} icon={p.icon} label={pt(lang, p.label)} extra={<><PlanBadge />{p.isNew ? <b className="new">{u.isNew}</b> : null}<Lock /></>} on={active === p.id} />;
    const label = p.ui ? u[p.ui] : catName(p.cat as string, nav.cats.find(c => c.id === p.cat)?.name || p.label, lang);
    // Haqiqiy kategoriya — o'z sahifasiga (/category/x/): "/?url=x" Google uchun bosh sahifaning nusxasi (canonical), bo'limga foydasi yo'q edi (2026-12-24).
    // Shaxsiy bo'limlar (ro'yxatim, saqlanganlar, tavsiyalar) faqat katalog ilovasida bor.
    const href = p.id === 'home' ? home : p.count === 'cat' ? P(lang, `/category/${encodeURIComponent(catSlug(p.cat as string))}/`) : home + '?url=' + encodeURIComponent(catSlug(p.cat as string));
    const on = active === 'cat:' + p.cat;
    const extra = <>{p.count === 'my' || p.count === 'fav' || p.count === 'picks' ? <CountBadge kind={p.count} className={p.tone === 'rose' ? 'fav' : undefined} /> : null}
      {cnt ? <em className={p.tone === 'amber' ? 'sug' : undefined}>{cnt}</em> : null}{p.isNew ? <b className="new">{u.isNew}</b> : null}{p.own ? <Lock /> : null}</>;
    return <Item key={p.id} href={href} icon={p.icon} label={label} extra={extra} on={on} cls={p.tone === 'amber' ? 'sug' : ''} />;
  };
  return (
    <aside className="sb glass" id="sb" aria-label={u.menu}>
      <div className="sb-top">
        <div className="sb-head"><a className="sb-brand" href={home} title="eLink"><img src="/images/eLink_Logo-128.png" alt="" width={36} height={36} /><span><b>e<span>Link</span></b><small>{nav.total} {u.resources}</small></span></a><SbToggle label={u.sbToggle} /></div>
        <form className="sb-search" action={home} method="get" role="search"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /><input name="q" type="search" placeholder={u.search} aria-label={u.searchLabel} autoComplete="off" /></form>
      </div>
      <div className="sb-pin">
        {/* Tepa bandlar — umumiy ro'yxatdan (lib/nav-menu.ts), katalog menyusi bilan bir xil */}
        {PINNED.filter(p => !p.low).map(pin)}
        <div className="sb-hr" />
      </div>
      <div className="sb-label">{u.cats}</div>
      <nav className="sb-nav" aria-label={u.cats}>
        <GuideCard lang={lang} href={P(lang, '/how-to/')} n={guidesN} on={active === 'qanday'} />
        <Item href={home + '?url=barchasi'} icon="fa-border-all" label={u.all} extra={<em className="all">{nav.total}</em>} />
        {PINNED.filter(p => p.low && p.id !== 'guides').map(pin)}
        <SbCats base={P(lang, '/category/')} active={active} rows={nav.cats.filter(c => !PINNED_CATS.has(c.id)).map((c): SbRow => [c.id, encodeURIComponent(catSlug(c.id)), c.icon || 'fa-folder', catName(c.id, c.name, lang), c.count])} />
      </nav>
      <div className="sb-bottom"><div data-stats-slot /><AccountButton lang={lang} variant="side" /><CommunityButton label={{ uz: "Community'ga kirish", ru: 'Войти в Community', en: 'Go to Community' }[lang]} /><SuggestButton className="sb-cta"><i className="fa-solid fa-lightbulb" aria-hidden="true" />{u.suggest}</SuggestButton></div>
    </aside>
  );
}

// "eLink › A › B" → uy belgisi, ajratgichlar va joriy sahifa (oxirgi qism) aniq ko'rinadi
function Crumbs({ crumbs }: { crumbs: Crumb[] }) {
  const out: ReactNode[] = [];
  crumbs.forEach((c, i) => {
    if (i) out.push(<i key={'s' + i} className="fa-solid fa-chevron-right sep" aria-hidden="true" />);
    const last = i === crumbs.length - 1;
    if (last) out.push(<span key={i} className="cur" aria-current="page">{c.label}</span>);
    else if (i === 0) out.push(<A key={i} href={c.href}><i className="fa-solid fa-house" aria-hidden="true" /><span>{c.label}</span></A>);
    else out.push(c.href ? <A key={i} href={c.href}>{c.label}</A> : c.label);
  });
  return <nav className="crumbs" aria-label="breadcrumb">{out}</nav>;
}

export default function Shell({ lang, active, crumbs, alt, nav, children, noFooter }: { lang: Lang; active: string; crumbs?: Crumb[]; alt: Alt; nav: Nav; children: ReactNode; noFooter?: boolean }) {
  const u = UI[lang];
  return (
    <div className="shell">
      <StaleReload />
      <SalePopup lang={lang} />
      <Sidebar active={active} lang={lang} nav={nav} />
      <div className="col">
        <header className="topbar glass">
          <MenuButton label={u.openMenu} />
          <a className="tb-logo" href={P(lang, '/')}><img src="/images/eLink_Logo-128.png" alt="" width={32} height={32} /><span><b>e<span>Link</span></b><small>{nav.total} {u.resources}</small></span></a>
          {crumbs ? <Crumbs crumbs={crumbs} /> : null}
          <span className="spacer" />
          <nav className="lang-sw" aria-label={u.lang}>
            {LANGS.map(l => (
              <a key={l} href={alt[l]} hrefLang={l} lang={l} className={l === lang ? 'on' : undefined} aria-current={l === lang ? 'true' : undefined} title={LABEL[l]}>{l.toUpperCase()}</a>
            ))}
          </nav>
          <ThemeButton dark={u.dark} light={u.light} toDark={u.toDark} toLight={u.toLight} />
          <AccountButton lang={lang} variant="top" />
        </header>
        {/* Reklama sahifasida aksiya tariflar yonida yozilgan — chiziq takrorlanmaydi */}
        {alt.uz === '/advertise/' ? null : <SaleBar lang={lang} />}
        <main>{children}</main>
        {noFooter ? null : <SiteFooter lang={lang} total={nav.total} suggest={<SuggestButton className="ft-link">{u.suggest}</SuggestButton>} guides={<A href={P(lang, '/how-to/')}>{u.guides}</A>} />}
      </div>
    </div>
  );
}
