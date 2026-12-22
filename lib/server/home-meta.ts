// Bosh sahifa (katalog) meta ma'lumotlari — asl index.html <head> va server.js → HOME_META (ru/en)
import type { Metadata } from 'next';
import { LOCALE, type Lang } from '@/lib/i18n/core';
import { withTotal } from '@/lib/round-total';
import { homeGraph } from './jsonld';

const SITE = 'https://elink.uz';

const META: Record<Lang, { title: string; desc: string; ogDesc: string; twTitle: string; twDesc: string }> = {
  uz: {
    title: 'eLink — Onlayn resurslar katalogi | elink.uz',
    desc: "eLink.uz — 3000+ onlayn resurs bitta joyda: davlat xizmatlari (my.gov.uz), banklar va to'lovlar, ta'lim, tibbiyot, AI vositalar va mobil ilovalar.",
    ogDesc: "eLink.uz — Har bir mutaxassis uchun 3000+ onlayn resurs bitta joyda: davlat xizmatlari, AI vositalar, ta'lim, tibbiyot, to'lov tizimlari va ko'proq. Tez toping, oson foydalaning!",
    twTitle: 'eLink — Har bir mutaxassis uchun onlayn resurslar katalogi | elink.uz',
    twDesc: 'Har bir mutaxassis uchun 3000+ onlayn resurs bitta joyda. Tez toping, oson foydalaning!',
  },
  ru: {
    title: 'Каталог онлайн-ресурсов Узбекистана | eLink',
    desc: 'eLink.uz — 3000+ онлайн-ресурсов в одном месте: госуслуги (my.gov.uz), банки и платежи, образование, AI-инструменты, узбекские стартапы и приложения. Находите быстро!',
    ogDesc: '', twTitle: '', twDesc: '',
  },
  en: {
    title: 'Uzbekistan online resources catalog | eLink',
    desc: 'eLink.uz — 3000+ online resources in one place: Uzbek government services (my.gov.uz), banks and payments, education, AI tools, local startups and apps. Find it fast!',
    ogDesc: '', twTitle: '', twDesc: '',
  },
};

/** total — katalogdagi resurslar soni: matnlardagi "3000+" 500 ga yaxlitlangan haqiqiy songa almashadi (lib/round-total) */
export function homeMetadata(lang: Lang, total = 0): Metadata {
  const m = JSON.parse(withTotal(JSON.stringify(META[lang]), total)) as (typeof META)[Lang];
  const url = lang === 'uz' ? SITE + '/' : `${SITE}/${lang}/`;
  // ru/en: asl server.js → langIndex() barcha description/title meta'larini shu tilga almashtirardi
  const ogTitle = lang === 'uz' ? m.title : m.title;
  const ogDesc = lang === 'uz' ? m.ogDesc : m.desc;
  const twTitle = lang === 'uz' ? m.twTitle : m.title;
  const twDesc = lang === 'uz' ? m.twDesc : m.desc;
  const other: Record<string, string> = {
    'geo.region': 'UZ', 'geo.country': 'Uzbekistan', 'geo.placename': "Toshkent, O'zbekiston",
    copyright: 'eLink', bingbot: 'index, follow',
    'msapplication-TileColor': '#8b5cf6', 'msapplication-TileImage': '/images/android-chrome-192x192.png', 'msapplication-config': 'none',
    'mobile-web-app-capable': 'yes',
  };
  if (lang === 'uz') Object.assign(other, { language: 'Uzbek', 'content-language': 'uz', 'DC.language': 'uz' });
  return {
    metadataBase: new URL(SITE),
    title: m.title,
    description: m.desc,
    keywords: "elink, elink uz, elink.uz, e-link, eLink sayt, eLink katalog, onlayn resurslar uzbekistan, o'zbek saytlar katalogi, my.gov.uz, dmed.uz, hemis.uz, lex.uz, e-xizmat, davlat portali, payme click uzum, AI vositalar, ta'lim platformalari, tibbiyot portali, uzbekistan online services, o'zbekiston ilovalar, o'zbekiston saytlari",
    authors: [{ name: 'eLink' }],
    applicationName: 'eLink',
    robots: {
      index: true, follow: true,
      'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1,
      googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
    },
    alternates: {
      canonical: url,
      languages: { uz: SITE + '/', ru: SITE + '/ru/', en: SITE + '/en/', 'x-default': SITE + '/' },
    },
    openGraph: {
      type: 'website', url, siteName: 'eLink', title: ogTitle, description: ogDesc, locale: LOCALE[lang],
      images: [{ url: SITE + '/og-image.png', secureUrl: SITE + '/og-image.png', width: 1200, height: 630, type: 'image/png', alt: 'eLink.uz — Onlayn resurslar katalogi' }],
    },
    twitter: {
      card: 'summary_large_image', title: twTitle, description: twDesc,
      images: [{ url: SITE + '/og-image.png', alt: 'eLink.uz katalogi' }],
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/images/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
        { url: '/images/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
        { url: '/images/android-chrome-192x192.png', type: 'image/png', sizes: '192x192' },
        { url: '/images/android-chrome-512x512.png', type: 'image/png', sizes: '512x512' },
      ],
      apple: [{ url: '/images/apple-touch-icon.png', sizes: '180x180' }],
    },
    manifest: '/images/site.webmanifest',
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'eLink' },
    other,
  };
}

// JSON-LD (lib/server/jsonld.ts → homeGraph): har til o'z manzili va matni bilan; FAQ olib tashlandi — sahifada ko'rinmasdi
const HOME_LD: Record<Lang, { siteDesc: string; orgDesc: string; listName: string }> = {
  uz: {
    siteDesc: "Har bir mutaxassis uchun 3000+ onlayn resurs katalogi: davlat xizmatlari, AI vositalar, ta'lim, tibbiyot va ko'proq.",
    orgDesc: "eLink.uz — O'zbekiston aholisi uchun 3000+ onlayn resurslar katalogi. Davlat xizmatlari, ta'lim, tibbiyot, AI vositalar va ko'proq.",
    listName: 'eLink katalogi kategoriyalari',
  },
  ru: { siteDesc: '', orgDesc: '', listName: 'Категории каталога eLink' },
  en: { siteDesc: '', orgDesc: '', listName: 'eLink catalog categories' },
};

export function homeJsonLd(lang: Lang, total: number, cats: { name: string; slug: string }[]) {
  const m = JSON.parse(withTotal(JSON.stringify(META[lang]), total)) as (typeof META)[Lang];
  const u = JSON.parse(withTotal(JSON.stringify(HOME_LD.uz), total)) as (typeof HOME_LD)['uz'];
  return homeGraph({ lang, title: m.title, description: m.desc, siteDesc: u.siteDesc, orgDesc: u.orgDesc, listName: HOME_LD[lang].listName, cats });
}

/** <script type="application/ld+json"> uchun xavfsiz matn */
export const ldJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
