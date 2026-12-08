// Statik sahifalar uchun umumiy: <head> meta teglari (asl seo.js → layout() boshi), chap menyu ma'lumoti, manzillar
import 'server-only';
import type { Metadata } from 'next';
import { LANGS, LOCALE, P, TAGS, type Lang } from '@/lib/i18n/core';
import { SITE, host, safeUrl } from '@/lib/catalog-meta';
import type { Alt, Nav } from '@/components/seo/Shell';
import type { Item } from '@/lib/types';
import { descFor } from './catalog';
import type { SeoData } from './seo-data';

export const DEFAULT_ROBOTS = 'index, follow, max-snippet:-1, max-image-preview:large';

/** Sahifaning uch tildagi manzillari: altOf('/kategoriya/x/') → { uz: '/kategoriya/x/', ru: '/ru/kategoriya/x/', ... } */
export const altOf = (p: string): Alt => Object.fromEntries(LANGS.map(l => [l, P(l, p)])) as Alt;

export function pageMeta({ title, description, canonical, alt, robots, lang }:
  { title: string; description: string; canonical: string; alt: Alt; robots?: string; lang: Lang }): Metadata {
  return {
    title: { absolute: title },
    description,
    robots: robots || DEFAULT_ROBOTS,
    alternates: {
      canonical,
      languages: { ...Object.fromEntries(LANGS.map(l => [l, SITE + alt[l]])), 'x-default': SITE + alt.uz },
    },
    openGraph: { type: 'website', siteName: 'eLink', locale: LOCALE[lang], url: canonical, title, description, images: [SITE + '/og-image.png'] },
    twitter: { card: 'summary_large_image' },
  };
}

export const navOf = (seo: SeoData): Nav => ({ total: seo.total, cats: seo.cats.map(c => ({ id: c.id, name: c.name, icon: c.icon, count: c.items.length })) });

// Asosiy teglar (bepul, ilova, ...) — tanlangan tilda
export const mainTags = (t: unknown, lang: Lang) => (Array.isArray(t) ? t : []).filter(x => TAGS[x]).map(x => ({ k: x as string, label: TAGS[x][lang] }));

/** Resurs kartasi uchun ma'lumot (components/seo/common → ResourceCard) */
export function cardOf(seo: SeoData, gmap: Map<string, { slug: string }[]>, lang: Lang, i: Item) {
  return {
    i, slug: seo.slugOf.get(i), desc: descFor(seo.st, i.d, lang),
    tags: mainTags(i.t, lang).slice(0, 3).map(t => t.label).join(' · '),
    guide: (gmap.get(host(safeUrl(i.u))) || [])[0]?.slug,
  };
}

export const catLinksOf = (seo: SeoData) => seo.cats.map(c => ({ id: c.id, name: c.name, icon: c.icon, slug: c.slug, count: c.items.length }));

export const breadcrumbLd = (list: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item })) });
