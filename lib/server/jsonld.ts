// schema.org (JSON-LD) belgilari — barcha sahifa turlari uchun bitta joyda (2026-12-22).
// Qoida: faqat sahifada ko'rinadigan narsani belgilaymiz; url = kanonik manzil, inLanguage = sahifa tili.
// Reyting (aggregateRating/review) yo'q — saytda haqiqiy baholar yo'q, soxtasi Google jazosiga olib keladi.
import 'server-only';
import { P, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import type { Item } from '@/lib/types';

export const WEBSITE_ID = `${SITE}/#website`;
export const ORG_ID = `${SITE}/#organization`;
export const LOGO = { '@type': 'ImageObject', url: `${SITE}/images/eLink_Logo.png`, width: 344, height: 344 };
export const OG_IMAGE = `${SITE}/og-image.png`;

type Node = Record<string, unknown>;

/** Sahifaning to'liq manzili: abs('ru', '/category/x/') → https://elink.uz/ru/category/x/ */
export const abs = (lang: Lang, p: string) => SITE + P(lang, p);

/** Ichki sahifalardagi qisqa WebSite va Organization (to'liq varianti bosh sahifada) — @id havolalari shu sahifaning o'zida topilsin */
export const siteNodes = (): Node[] => [
  { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${SITE}/`, name: 'eLink', publisher: { '@id': ORG_ID } },
  { '@type': 'Organization', '@id': ORG_ID, name: 'eLink', url: `${SITE}/`, logo: LOGO, email: 'support@elink.uz' },
];

/** Non qatori — sahifadagi crumbs bilan bir xil nomlar */
export const crumbsLd = (id: string, list: [string, string][]): Node => ({
  '@type': 'BreadcrumbList', '@id': id,
  itemListElement: list.map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item })),
});

const itemList = (list: { name: string; url: string }[], name?: string): Node => ({
  '@type': 'ItemList', ...(name ? { name } : {}), numberOfItems: list.length,
  itemListElement: list.map((x, k) => ({ '@type': 'ListItem', position: k + 1, name: x.name, url: x.url })),
});

const graph = (nodes: Node[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

/** Bosh sahifa: WebSite + Organization (to'liq) + shu tildagi WebPage + haqiqiy kategoriyalar ro'yxati */
export function homeGraph(o: {
  lang: Lang; title: string; description: string; siteDesc: string; orgDesc: string; listName: string;
  cats: { name: string; slug: string }[];
}) {
  const url = abs(o.lang, '/');
  return graph([
    { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${SITE}/`, name: 'eLink',
      alternateName: ['elink.uz', 'eLink UZ', 'elink uz', 'E-Link', 'eLink katalog'],
      description: o.siteDesc, inLanguage: ['uz', 'ru', 'en'], publisher: { '@id': ORG_ID },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${url}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
    { '@type': 'Organization', '@id': ORG_ID, name: 'eLink',
      alternateName: ['elink.uz', 'eLink UZ', 'elink uz', 'E-Link Uzbekistan', 'eLink katalog', 'E-Link UZ'],
      url: `${SITE}/`, logo: LOGO, image: OG_IMAGE, email: 'support@elink.uz',
      areaServed: { '@type': 'Country', name: 'Uzbekistan' }, description: o.orgDesc,
      foundingLocation: { '@type': 'Place', name: "Toshkent, O'zbekiston" } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: o.title, description: o.description, inLanguage: o.lang,
      isPartOf: { '@id': WEBSITE_ID }, about: { '@id': ORG_ID }, publisher: { '@id': ORG_ID },
      primaryImageOfPage: { '@type': 'ImageObject', url: OG_IMAGE, width: 1200, height: 630 },
      mainEntity: itemList(o.cats.map(c => ({ name: c.name, url: abs(o.lang, `/category/${c.slug}/`) })), o.listName) },
  ]);
}

/** /category/ — kategoriyalar ro'yxati */
export function categoryIndexGraph(o: { lang: Lang; title: string; description: string; crumbCats: string; cats: { name: string; slug: string }[] }) {
  const url = abs(o.lang, '/category/');
  return graph([
    { '@type': 'CollectionPage', '@id': url + '#page', url, name: o.title, description: o.description, inLanguage: o.lang,
      isPartOf: { '@id': WEBSITE_ID }, publisher: { '@id': ORG_ID }, breadcrumb: { '@id': url + '#breadcrumb' },
      mainEntity: itemList(o.cats.map(c => ({ name: c.name, url: abs(o.lang, `/category/${c.slug}/`) }))) },
    crumbsLd(url + '#breadcrumb', [['eLink', abs(o.lang, '/')], [o.crumbCats, url]]),
    ...siteNodes(),
  ]);
}

/** /category/<slug>/ — bitta kategoriya va uning resurslari (birinchi 100 tasi) */
export function categoryGraph(o: {
  lang: Lang; url: string; title: string; description: string; name: string; crumbCats: string; total: number;
  items: { name: string; url: string }[];
}) {
  const list = itemList(o.items.slice(0, 100));
  list.numberOfItems = o.total;
  return graph([
    { '@type': 'CollectionPage', '@id': o.url + '#page', url: o.url, name: o.title, description: o.description, inLanguage: o.lang,
      isPartOf: { '@id': WEBSITE_ID }, publisher: { '@id': ORG_ID }, breadcrumb: { '@id': o.url + '#breadcrumb' }, mainEntity: list },
    crumbsLd(o.url + '#breadcrumb', [['eLink', abs(o.lang, '/')], [o.crumbCats, abs(o.lang, '/category/')], [o.name, o.url]]),
    ...siteNodes(),
  ]);
}

/** /r/<slug>/ — resurs sahifasi. Resurs o'zi: veb-sayt (WebSite) yoki faqat ilova bo'lsa CreativeWork.
 *  SoftwareApplication atayin emas: Google unda reyting talab qiladi, bizda reyting yo'q. */
export function resourceGraph(o: {
  lang: Lang; url: string; title: string; description: string; item: Item; siteUrl: string; desc: string;
  catName: string; catUrl: string; guides: string[];
}) {
  const i = o.item, has = (t: string) => (i.t || []).includes(t);
  const apps = [i.androidUrl, i.iosUrl].filter((x): x is string => typeof x === 'string' && /^https:\/\//.test(x));
  const res: Node = {
    '@type': has('mobil') && !has('web') ? 'CreativeWork' : 'WebSite', '@id': o.url + '#resource',
    name: i.n, url: o.siteUrl, description: o.desc, genre: o.catName,
  };
  if (has('bepul')) res.isAccessibleForFree = true; else if (has('pullik')) res.isAccessibleForFree = false;
  if (has('uz')) res.countryOfOrigin = { '@type': 'Country', name: 'Uzbekistan' };
  if (apps.length) res.sameAs = apps;
  return graph([
    { '@type': 'WebPage', '@id': o.url + '#page', url: o.url, name: o.title, description: o.description, inLanguage: o.lang,
      isPartOf: { '@id': WEBSITE_ID }, publisher: { '@id': ORG_ID }, breadcrumb: { '@id': o.url + '#breadcrumb' },
      about: { '@id': o.url + '#resource' },
      ...(o.guides.length ? { relatedLink: o.guides.slice(0, 10) } : {}) },
    res,
    crumbsLd(o.url + '#breadcrumb', [['eLink', abs(o.lang, '/')], [o.catName, o.catUrl], [i.n, o.url]]),
    ...siteNodes(),
  ]);
}

/** /how-to/ — qo'llanmalar ro'yxati. Matnlar o'zbekcha: sahifa ularni L() bilan tilga o'giradi (manzillar ham). */
export function guideIndexGraph(o: { title: string; description: string; guides: { name: string; slug: string }[] }) {
  const url = `${SITE}/how-to/`;
  return graph([
    { '@type': 'CollectionPage', '@id': url + '#page', url, name: o.title, description: o.description, inLanguage: 'uz',
      isPartOf: { '@id': WEBSITE_ID }, publisher: { '@id': ORG_ID }, breadcrumb: { '@id': url + '#breadcrumb' },
      mainEntity: itemList(o.guides.map(g => ({ name: g.name, url: `${SITE}/how-to/${g.slug}/` }))) },
    crumbsLd(url + '#breadcrumb', [['eLink', `${SITE}/`], [o.title, url]]),
    ...siteNodes(),
  ]);
}

/** 2026-11-27 → 2026-11-27T00:00:00+05:00 (Toshkent vaqti) */
export const tashkentDate = (d: unknown) => {
  const s = String(d ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00+05:00`;
  return /^\d{4}-\d{2}-\d{2}T/.test(s) ? s : undefined;
};

/** /how-to/<slug>/ — qo'llanma: Article (+ HowTo, FAQPage — qadamlar va savollar sahifada ko'rinadi).
 *  Matnlar o'zbekcha, sahifa L() bilan tilga o'giradi. Qaytadi: @graph ichidagi tugunlar. */
export function guideGraph(o: {
  slug: string; title: string; description: string; checked?: unknown; published?: unknown; cluster?: string;
  keywords?: string[]; sources: { n: string; u: string }[]; steps: string[]; faq: { q: string; a: string }[];
}): Node[] {
  const url = `${SITE}/how-to/${o.slug}/`, art = url + '#article';
  const nodes: Node[] = [
    { '@type': 'Article', '@id': art, headline: o.title, description: o.description, inLanguage: 'uz', url,
      mainEntityOfPage: { '@id': url + '#page' }, image: OG_IMAGE,
      author: { '@id': ORG_ID }, publisher: { '@id': ORG_ID },
      datePublished: tashkentDate(o.published), dateModified: tashkentDate(o.checked),
      articleSection: o.cluster || undefined,
      keywords: o.keywords?.length ? o.keywords.join(', ') : undefined,
      citation: o.sources.length ? o.sources.map(s => ({ '@type': 'CreativeWork', name: s.n, url: s.u })) : undefined,
      isPartOf: { '@id': WEBSITE_ID } },
    { '@type': 'WebPage', '@id': url + '#page', url, name: o.title, inLanguage: 'uz', isPartOf: { '@id': WEBSITE_ID },
      breadcrumb: { '@id': url + '#breadcrumb' }, mainEntity: { '@id': art } },
    crumbsLd(url + '#breadcrumb', [['eLink', `${SITE}/`], ['Qanday qilinadi?', `${SITE}/how-to/`], [o.title, url]]),
    ...siteNodes(),
  ];
  if (o.steps.length) nodes.push({ '@type': 'HowTo', '@id': url + '#howto', name: o.title, inLanguage: 'uz', isPartOf: { '@id': art },
    step: o.steps.map((s, k) => ({ '@type': 'HowToStep', position: k + 1, text: s })) });
  if (o.faq.length) nodes.push({ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: 'uz', isPartOf: { '@id': art },
    mainEntity: o.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return nodes;
}
