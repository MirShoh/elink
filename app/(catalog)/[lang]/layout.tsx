// Katalog ilovasi (/, /ru/, /en/, /share-<id>) — asl index.html <head> va <body> qobig'i.
// Statik sahifalar (kategoriya, resurs, qo'llanma) boshqa root layout'da — uslublari aralashmaydi.
import type { Viewport } from 'next';
import Script from 'next/script';
import { notFound } from 'next/navigation';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/brands.min.css';
import '@/styles/catalog.css';
import '@/styles/account.css';
import { jakarta } from '@/lib/fonts';
import { SALE_HEAD } from '@/lib/sale';
import { ACCOUNT_WAYS, PLANNER_ON } from '@/lib/nav-menu';
import { catName, isLang, LANGS, UI } from '@/lib/i18n/core';
import { ACCOUNT_HEAD } from '@/lib/account/head';
import AccountHost from '@/components/account/Account';
import News from '@/components/account/News';
import NavBusy from '@/components/shared/NavBusy';
import { SPECULATION } from '@/lib/speculation';
import { keepHead } from '@/lib/head-keep';
import { loginUrl } from '@/lib/server/planner-user';
import NewYear from '@/components/widgets/NewYear';
import Salyut from '@/components/widgets/Salyut';
import { homeJsonLd, homeMetadata, ldJson } from '@/lib/server/home-meta';
import { getSeo } from '@/lib/server/seo-data';

const catalogTotal = () => getSeo().then(s => s.total, () => 0);
// Bosh sahifa JSON-LD uchun: haqiqiy kategoriyalar (nomi shu tilda + /category/<slug>/)
const catalogCats = (lang: Parameters<typeof catName>[2]) => getSeo().then(s => s.cats.map(c => ({ name: catName(c.id, c.name, lang), slug: c.slug })), () => []);
import { catalogAsset } from '@/lib/server/catalog-asset';
import { prebuildParams } from '@/lib/server/static-params';

// Til noto'g'ri bo'lsa — layout notFound() beradi
export const dynamicParams = true;
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return homeMetadata(isLang(lang) ? lang : 'uz', await catalogTotal());
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#8b5cf6' },
    { media: '(prefers-color-scheme: dark)', color: '#8b5cf6' },
  ],
  colorScheme: 'light dark',
};

// Til: /ru/, /en/ yoki ?lang=uz ochilgan bo'lsa — shu til eslab qolinadi. Tanlanmagan bo'lsa — O'zbekistonda
// o'zbekcha, MDH hududi yoki rus brauzeri — ruscha, boshqa joyda — inglizcha (asl index.html dagi birinchi skript)
const LANG_SCRIPT = `(function(){try{var p=location.pathname,pl=/^\\/(ru|en)\\//.exec(p);
if(pl)localStorage.setItem('elink_lang',pl[1]);else if(/[?&]lang=uz/.test(location.search))localStorage.setItem('elink_lang','uz');
var l=localStorage.getItem('elink_lang');
if(!l){var tz='',ls=(navigator.languages||[navigator.language||'']).map(function(x){return String(x).toLowerCase()});
  try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(x){}
  if(/^Asia\\/(Tashkent|Samarkand)$/.test(tz)||ls.some(function(x){return x.indexOf('uz')===0}))l='uz';
  else if(/^ru|^kk|^ky|^tg|^be|^uk/.test(ls[0]||'')||/^(Europe\\/(Moscow|Minsk|Kiev|Kyiv|Kaliningrad|Samara|Volgograd)|Asia\\/(Almaty|Bishkek|Dushanbe|Ashgabat|Baku|Tbilisi|Yerevan|Yekaterinburg|Novosibirsk|Omsk|Krasnoyarsk|Irkutsk|Vladivostok|Qyzylorda|Aqtobe|Aqtau|Oral|Atyrau))$/.test(tz))l='ru';
  else if(tz)l='en';}
if((p==='/'||p==='/index.html')&&(l==='ru'||l==='en')&&!/[?&]lang=uz/.test(location.search)&&!/bot|crawl|spider|lighthouse/i.test(navigator.userAgent))location.replace('/'+l+'/'+location.search);}catch(e){}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-lang]');if(!a)return;
try{localStorage.setItem('elink_lang',a.getAttribute('data-lang'))}catch(x){}var q=location.search.replace(/([?&])lang=uz&?/,'$1').replace(/[?&]$/,'');
a.setAttribute('href',a.getAttribute('href').split('?')[0]+q);},true);})();`;

// Tungi rejim — sahifa chizilishidan oldin (miltillamasin)
const THEME_SCRIPT = `(function(){var d=document.documentElement;try{var _n=new Date(),_m=_n.getMonth(),_d=_n.getDate();if((_m===11&&_d>=10)||(_m===0&&_d<=14))d.classList.add('ny');if(localStorage.lh_sb_mini==='1')d.classList.add('sb-mini');if(localStorage.lh_theme==='dark'||(!('lh_theme' in localStorage)&&window.matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');else d.classList.remove('dark');}catch(e){}})();`;

// Tez o'tish: sichqoncha havola ustiga kelganda sahifa oldindan tayyorlanadi (Chrome/Edge)

const SW_SCRIPT = `if('serviceWorker' in navigator && location.hostname !== 'localhost' && !location.hostname.includes('127.0.0.1')){
  window.addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(e){ console.warn('[SW] Error:', e); }); });
}`;

export default async function CatalogLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  // Katalog alohida, bir yilga keshlanadigan faylda (asl data.js kabi) — gidratsiyadan oldin yuklanadi
  const [cat, total, cats] = await Promise.all([catalogAsset(lang), catalogTotal(), catalogCats(lang)]);
  return (
    <html lang={lang} prefix="og: https://ogp.me/ns#" className={jakarta.variable} data-planner={PLANNER_ON ? '1' : undefined} data-account={ACCOUNT_WAYS.join() || undefined} data-login={ACCOUNT_WAYS.length ? loginUrl() : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: keepHead(THEME_SCRIPT + SALE_HEAD + ACCOUNT_HEAD) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(homeJsonLd(lang, total, cats)) }} />
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: SPECULATION }} />
        <link rel="preconnect" href="https://www.google.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
      </head>
      <body className="text-slate-800 dark:text-slate-200 antialiased overflow-hidden h-screen flex relative">
        <noscript>
          <div className="noscript-msg">
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
            <h2>JavaScript o&apos;chirilgan</h2>
            <p>eLink.uz saytidan to&apos;liq foydalanish uchun brauzerdagi JavaScript&apos;ni yoqing. Uni yoqish uchun brauzer sozlamalariga kiring yoki boshqa brauzer ishlating.</p>
            <p>Murojaat uchun: <a href="mailto:support@elink.uz">support@elink.uz</a></p>
          </div>
        </noscript>
        <Script id="elink-data" src={`/catalog-data/${lang}.js?v=${cat.hash}`} strategy="beforeInteractive" />
        {children}
        <AccountHost lang={isLang(lang) ? lang : 'uz'} />
        <News lang={isLang(lang) ? lang : 'uz'} />
        <NavBusy />
        <NewYear label={UI[isLang(lang) ? lang : 'uz'].nySnow} />
        <Salyut lang={isLang(lang) ? lang : 'uz'} />
        <Script src="https://datafa.st/js/script.js" data-website-id="dfid_MZpbc9LEpehoLWr4MRXKx" data-domain="elink.uz" strategy="afterInteractive" />
        {/* Google Analytics — load eventdan keyin (TBT kamaytiradi) */}
        <Script id="ga" strategy="lazyOnload">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
gtag('js',new Date());gtag('config','G-2QYRFQMN3H',{send_page_view:false});
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-2QYRFQMN3H';s.onload=function(){gtag('event','page_view');};document.head.appendChild(s);`}</Script>
        <Script id="sw" strategy="afterInteractive">{SW_SCRIPT}</Script>
      </body>
    </html>
  );
}
