// Elink Community — alohida root layout (o'z dizayni: styles/community.css). Faqat community.elink.uz /
// test-community.elink.uz hostlarida ochiladi (proxy.ts). Sahifalar har so'rovda serverda chiziladi (kirgan odamga qarab),
// Cloudflare HTML keshi faqat elink.uz uchun — bu hostlarga tegmaydi.
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';
import '@/styles/community.css';
import { jakarta } from '@/lib/fonts';
import { isLang, LANGS, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { catalogSize, isMod, modCounts, siteInfo, unreadCount } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import Avatar from '@/components/community/Avatar';
import ThemeToggle from '@/components/community/ThemeToggle';
import { SideNav, TabBar, type NavItem } from '@/components/community/Nav';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }], apple: '/images/apple-touch-icon.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#5b3df5' };

const THEME_HEAD = `(function(){try{var t=localStorage.getItem('cm_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');}catch(e){}})();`;

export default async function CommunityLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: l } = await params;
  if (!isLang(l)) notFound();
  const lang: Lang = l;
  const [me, site, size] = await Promise.all([currentUser(), siteInfo(), catalogSize()]);
  const [unread, mc] = await Promise.all([me ? unreadCount(me.id) : 0, isMod(me) ? modCounts() : null]);
  const modN = mc ? mc.queue + mc.reports : 0;
  const P = PREFIX[lang];
  const nav: NavItem[] = [
    { href: P + '/', label: ct(lang, 'navFeed'), icon: 'fa-house', match: '/' },
    { href: P + '/kashf/', label: ct(lang, 'navExplore'), icon: 'fa-compass', match: '/kashf/' },
    { href: P + '/yangi/', label: ct(lang, 'navNew'), icon: 'fa-plus', match: '/yangi/', cls: 'tb-new' },
    me ? { href: `${P}/u/${me.username}/`, label: ct(lang, 'navProfile'), icon: 'fa-user', match: '/u/' }
      : { href: `${P}/kirish/?qaytish=${encodeURIComponent(P + '/')}`, label: ct(lang, 'signIn'), icon: 'fa-right-to-bracket', match: '/kirish/' },
  ];
  return (
    <html lang={lang} className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_HEAD }} />
        <meta name="robots" content={site.test ? 'noindex, nofollow' : 'index, follow'} />
      </head>
      <body>
        <a className="skip" href="#main">{lang === 'uz' ? "Asosiy qismga o'tish" : lang === 'ru' ? 'К основному содержимому' : 'Skip to content'}</a>
        <header className="hdr">
          <div className="hdr-in">
            <a className="logo" href={P + '/'} aria-label={ct(lang, 'brand')}>
              <span className="logo-mark" aria-hidden="true">e</span>
              <span>elink<small>community</small></span>
            </a>
            <span className="hdr-sp" />
            <nav className="langs" aria-label={ct(lang, 'lang')}>
              {LANGS.map(x => <a key={x} href={PREFIX[x] + '/'} hrefLang={x} lang={x} aria-current={x === lang ? 'true' : undefined}>{x.toUpperCase()}</a>)}
            </nav>
            <a className="btn btn-ico hide-m" href={P + '/qidiruv/'} aria-label={ct(lang, 'searchTitle')} title={ct(lang, 'searchTitle')}><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /></a>
            {me ? (
              <a className="btn btn-ico bell" href={P + '/bildirishnomalar/'} aria-label={ct(lang, 'notifTitle') + (unread ? ` (${unread})` : '')} title={ct(lang, 'notifTitle')}>
                <i className={(unread ? 'fa-solid' : 'fa-regular') + ' fa-bell'} aria-hidden="true" />{unread ? <span className="badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</span> : null}
              </a>
            ) : null}
            <ThemeToggle label={ct(lang, 'theme')} />
            <a className="btn btn-acc hide-m" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>
            {me ? (
              <a className="me" href={`${P}/u/${me.username}/`} aria-label={ct(lang, 'navProfile')}>
                <Avatar name={me.display_name} src={me.avatar_url} size={32} /><span className="hide-m">{me.display_name.split(' ')[0]}</span>
              </a>
            ) : (
              <a className="btn btn-ink" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/')}`}>{ct(lang, 'signIn')}</a>
            )}
          </div>
        </header>
        <div className="wrap">
          <SideNav items={[...nav.slice(0, 2), { href: P + '/qidiruv/', label: ct(lang, 'searchTitle'), icon: 'fa-magnifying-glass', match: '/qidiruv/' }, ...(me ? [{ href: P + '/bildirishnomalar/', label: ct(lang, 'notifTitle') + (unread ? ` (${unread})` : ''), icon: 'fa-bell', match: '/bildirishnomalar/' }] : []), ...nav.slice(2), ...(mc ? [{ href: P + '/moderatsiya/', label: ct(lang, 'modTitle') + (modN ? ` (${modN})` : ''), icon: 'fa-shield-halved', match: '/moderatsiya/' }] : [])]} user={me ? { name: me.display_name, username: me.username, avatar: me.avatar_url, href: `${P}/u/${me.username}/` } : null}
            extra={{ href: site.catalog + P + '/', label: ct(lang, 'navCatalog'), sub: ct(lang, 'catalogSub').replace('{n}', size.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU')) }} />
          {children}
        </div>
        <TabBar items={[...nav.slice(0, 3), { href: P + '/qidiruv/', label: ct(lang, 'searchTitle'), icon: 'fa-magnifying-glass', match: '/qidiruv/' }, nav[3]]} />
      </body>
    </html>
  );
}
