// Bosh sahifa (katalog) meta ma'lumotlari — asl index.html <head> va server.js → HOME_META (ru/en)
import type { Metadata } from 'next';
import { LOCALE, type Lang } from '@/lib/i18n/core';
import { roundTotal, withTotal } from '@/lib/round-total';

const SITE = 'https://elink.uz';

const META: Record<Lang, { title: string; desc: string; ogDesc: string; twTitle: string; twDesc: string }> = {
  uz: {
    title: 'eLink — Onlayn resurslar katalogi | elink.uz',
    desc: "eLink.uz — Har bir mutaxassis uchun 3000+ onlayn resurslar bitta joyda. Davlat xizmatlari (my.gov.uz), tibbiyot, ta'lim, AI vositalar, to'lov tizimlari va mobil ilovalar. eLink orqali tez toping!",
    ogDesc: "eLink.uz — Har bir mutaxassis uchun 3000+ onlayn resurs bitta joyda: davlat xizmatlari, AI vositalar, ta'lim, tibbiyot, to'lov tizimlari va ko'proq. Tez toping, oson foydalaning!",
    twTitle: 'eLink — Har bir mutaxassis uchun onlayn resurslar katalogi | elink.uz',
    twDesc: 'Har bir mutaxassis uchun 3000+ onlayn resurs bitta joyda. Tez toping, oson foydalaning!',
  },
  ru: {
    title: 'eLink — каталог онлайн-ресурсов Узбекистана | elink.uz',
    desc: 'eLink.uz — 3000+ онлайн-ресурсов в одном месте: госуслуги (my.gov.uz), банки и платежи, образование, AI-инструменты, узбекские стартапы и приложения. Находите быстро!',
    ogDesc: '', twTitle: '', twDesc: '',
  },
  en: {
    title: 'eLink — catalog of online resources for Uzbekistan | elink.uz',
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
      card: 'summary_large_image', site: '@elink_uz', creator: '@elink_uz', title: twTitle, description: twDesc,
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

// JSON-LD (asl index.html dagi @graph)
const HOME_JSONLD_BASE = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite', '@id': 'https://elink.uz/#website', url: 'https://elink.uz/', name: 'eLink',
      alternateName: ['elink.uz', 'eLink UZ', 'elink uz', 'E-Link', 'eLink katalog'],
      description: "Har bir mutaxassis uchun 3000+ onlayn resurs katalogi: davlat xizmatlari, AI vositalar, ta'lim, tibbiyot va ko'proq.",
      inLanguage: 'uz', publisher: { '@id': 'https://elink.uz/#organization' },
      potentialAction: [{ '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: 'https://elink.uz/?q={search_term_string}' }, 'query-input': 'required name=search_term_string' }],
    },
    {
      '@type': 'Organization', '@id': 'https://elink.uz/#organization', name: 'eLink',
      alternateName: ['elink.uz', 'eLink UZ', 'elink uz', 'E-Link Uzbekistan', 'eLink katalog', 'E-Link UZ'],
      url: 'https://elink.uz/',
      logo: { '@type': 'ImageObject', url: 'https://elink.uz/images/eLink_Logo.png', width: 512, height: 512 },
      sameAs: ['https://t.me/elink_uz', 'https://elink.uz/'],
      areaServed: { '@type': 'Country', name: 'Uzbekistan' },
      description: "eLink.uz — O'zbekiston aholisi uchun 3000+ onlayn resurslar katalogi. Davlat xizmatlari, ta'lim, tibbiyot, AI vositalar va ko'proq.",
      foundingLocation: { '@type': 'Place', name: "Toshkent, O'zbekiston" },
    },
    {
      '@type': 'WebPage', '@id': 'https://elink.uz/#webpage', url: 'https://elink.uz/',
      name: "eLink — O'zbekiston onlayn resurslar katalogi | elink.uz",
      description: "eLink.uz — O'zbekiston uchun 3000+ onlayn resurs bitta joyda: davlat xizmatlari, AI vositalar, ta'lim, tibbiyot va ko'proq.",
      isPartOf: { '@id': 'https://elink.uz/#website' }, about: { '@id': 'https://elink.uz/#organization' }, inLanguage: 'uz',
      breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Bosh sahifa', item: 'https://elink.uz/' }] },
      potentialAction: { '@type': 'ReadAction', target: ['https://elink.uz/'] },
    },
    {
      '@type': 'ItemList', name: "O'zbekiston onlayn resurslar kategoriyalari", description: 'eLink.uz saytidagi asosiy resurs kategoriyalari',
      url: 'https://elink.uz/', numberOfItems: 3000,
      itemListElement: ['Davlat xizmatlari', "Ta'lim portallari", 'Tibbiyot resurslari', 'AI vositalar', "To'lov tizimlari", 'Mobil ilovalar', 'Huquq va qonunchilik', 'Iqtisodiyot va moliya']
        .map((name, k) => ({ '@type': 'ListItem', position: k + 1, name, url: 'https://elink.uz/' })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        ['eLink nima?', "eLink (elink.uz) — O'zbekiston aholisi uchun 3000+ onlayn resursni bitta joyda jamlagan katalog. Davlat xizmatlari, ta'lim, tibbiyot, AI vositalar, to'lov tizimlari va ko'plab foydali saytlarni tezda topishingiz mumkin."],
        ['eLink.uz qaysi sayt?', "eLink.uz — O'zbekistondagi eng yirik onlayn resurslar katalogi. Rasmiy manzil: https://elink.uz. Bu saytda davlat portallari, ta'lim, tibbiyot, moliya, AI va boshqa 3000+ resurs mavjud."],
        ['eLink uz — bu nima?', "eLink uz yoki eLink UZ — bu elink.uz saytining nomi. O'zbekiston uchun eng ko'p ishlatiladigan onlayn xizmatlar, saytlar va ilovalarning katalogi."],
        ['eLink.uz da qanday resurslar bor?', "eLink.uz da my.gov.uz, hemis.uz, lex.uz, dmed.uz, Payme, Click, Uzum kabi 3000+ O'zbek onlayn resurslar, shuningdek global AI vositalar, ta'lim platformalari, tibbiyot portallari va ko'plab foydali saytlar mavjud."],
        ['eLink.uz bepulmi?', "Ha, eLink.uz mutlaqo bepul. Ro'yxatdan o'tmasdan ham barcha resurslardan foydalanishingiz mumkin."],
        ['eLink.uz da qanday qidiruv ishlaydi?', "eLink.uz da tezkor qidiruv mavjud. Qidiruv qatoriga sayt nomi yoki kalit so'z yozsangiz, katalogdagi 3000+ resurs ichidan bir zumda topasiz. Saytni https://elink.uz/?q=soʻrov orqali to'g'ridan-to'g'ri qidirishingiz ham mumkin."],
      ].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
    },
  ],
};

export function homeJsonLd(total = 0) {
  const v = JSON.parse(withTotal(JSON.stringify(HOME_JSONLD_BASE), total));
  if (total >= 500) v['@graph'].forEach((g: { numberOfItems?: number }) => { if (g.numberOfItems) g.numberOfItems = roundTotal(total); });
  return v;
}

/** <script type="application/ld+json"> uchun xavfsiz matn */
export const ldJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
