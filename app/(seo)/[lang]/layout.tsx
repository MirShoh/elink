// Statik sahifalar (kategoriyalar, resurslar, "Qanday qilinadi?") — alohida root layout (asl seo.js → layout()):
// o'z uslubi (styles/seo.css), tungi rejim skripti, tez o'tish (speculationrules), statistika va yordamchi vidjetlari.
import type { Metadata, Viewport } from 'next';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@/styles/seo.css';
import '@/styles/account.css';
import { jakarta } from '@/lib/fonts';
import { SALE_HEAD } from '@/lib/sale';
import { ACCOUNT_WAYS, PLANNER_ON } from '@/lib/nav-menu';
import { isLang, LANGS, UI } from '@/lib/i18n/core';
import SeoBody from '@/components/seo/SeoBody';
import SuggestDialog from '@/components/seo/SuggestDialog';
import { SbOverlay, ShellEffects, Toast } from '@/components/seo/ShellClient';
import StatsWidget from '@/components/widgets/StatsWidget';
import Yordam from '@/components/widgets/Yordam';
import { ACCOUNT_HEAD } from '@/lib/account/head';
import AccountHost from '@/components/account/Account';
import News from '@/components/account/News';
import NavBusy from '@/components/shared/NavBusy';
import { SPECULATION } from '@/lib/speculation';
import { keepHead } from '@/lib/head-keep';
import { loginUrl } from '@/lib/server/planner-user';
import NewYear from '@/components/widgets/NewYear';
import Salyut from '@/components/widgets/Salyut';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

export const metadata: Metadata = {
  metadataBase: new URL('https://elink.uz'),
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }], apple: '/images/apple-touch-icon.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#8b5cf6' };

const THEME_HEAD = `(function(){var d=document.documentElement;try{var _n=new Date(),_m=_n.getMonth(),_d=_n.getDate();if((_m===11&&_d>=10)||(_m===0&&_d<=14))d.classList.add('ny');if(localStorage.getItem('lh_sb_mini')==='1')d.classList.add('sb-mini');var t=localStorage.getItem('lh_theme');
if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');}catch(e){}
var K={KeyI:1,KeyJ:1,KeyC:1,KeyU:1};document.addEventListener('keydown',function(e){var m=e.ctrlKey||e.metaKey;
if(e.key==='F12'||(m&&!e.shiftKey&&!e.altKey&&e.code==='KeyU')||(m&&(e.shiftKey||e.altKey)&&K[e.code])){e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('contextmenu',function(e){var x=e.target;if(x&&x.closest&&x.closest('a[href],input,textarea,select,[contenteditable="true"],img'))return;
if(String(window.getSelection?window.getSelection():''))return;e.preventDefault();});})();`;
// Yuqoridagi to'siq (asl seo-shell.js, b5a4e69): F12, Ctrl+U, Ctrl+Shift+I/J/C va bo'sh joyda o'ng tugma menyusi — katalogdagidek
// Tez o'tish: sichqoncha havola ustiga kelganda sahifa oldindan tayyorlanadi (Chrome/Edge)

export default async function SeoLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: l } = await params;
  const lang = isLang(l) ? l : 'uz';   // noto'g'ri til — sahifaning o'zi 404 beradi (xato sahifasi ham shu qobiqda chizilsin)
  const u = UI[lang];
  const sg = { suggest: u.suggest, sgSub: u.sgSub, close: u.close, sgName: u.sgName, sgNamePh: u.sgNamePh, sgUrl: u.sgUrl, sgDesc: u.sgDesc,
    sgDescPh: u.sgDescPh, sgContact: u.sgContact, optional: u.optional, sgContactPh: u.sgContactPh, send: u.send, sending: u.sending,
    sgNeed: u.sgNeed, sgOk: u.sgOk, sgFail: u.sgFail };
  return (
    <html lang={lang} className={jakarta.variable} data-planner={PLANNER_ON ? '1' : undefined} data-account={ACCOUNT_WAYS.join() || undefined} data-login={ACCOUNT_WAYS.length ? loginUrl() : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: keepHead(THEME_HEAD + SALE_HEAD + ACCOUNT_HEAD) }} />
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: SPECULATION }} />
      </head>
      <SeoBody>
        <div className="bg-app" aria-hidden="true" />
        {children}
        <SuggestDialog u={sg} lang={lang} />
        <Toast />
        <SbOverlay />
        <ShellEffects />
        <StatsWidget lang={lang} />
        <Yordam lang={lang} bottom={84} bottomMobile={14} />
        <AccountHost lang={lang} />
        <News lang={lang} />
        <NavBusy />
        <NewYear label={u.nySnow} />
        <Salyut lang={lang} />
      </SeoBody>
    </html>
  );
}
