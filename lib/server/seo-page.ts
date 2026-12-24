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

/** Sahifaning uch tildagi manzillari: altOf('/category/x/') → { uz: '/category/x/', ru: '/ru/kategoriya/x/', ... } */
export const altOf = (p: string): Alt => Object.fromEntries(LANGS.map(l => [l, P(l, p)])) as Alt;

/** Google natijada ~60–65 belgidan keyin sarlavhani kesadi: uzun bo'lsa avval " | eLink.uz" → " | eLink",
 *  keyin ham sig'masa o'rtadagi " — ..." qismi qisqartiriladi yoki (masalan " — qadamma-qadam qo'llanma") olib tashlanadi. */
export function fitTitle(t: string, max = 65) {
  if (t.length <= max) return t;
  const s = t.replace(/ \| eLink\.uz$/, ' | eLink');
  if (s.length <= max) return s;
  const m = /^(.+) — ([^|—]+)( \| eLink)$/.exec(s);
  if (!m) return s;
  // Bosh qismi qisqa bo'lsa (resurs nomi) — o'rtadagi tavsif so'z chegarasida qisqartiriladi; uzun bo'lsa (qo'llanma nomi) — olib tashlanadi
  const room = max - m[1].length - m[3].length - 3;
  if (room < 20) return m[1] + m[3];
  const mid = m[2].slice(0, room + 1).replace(/\s+\S*$/, '').replace(/[,.:;–-]+$/, '');
  return `${m[1]} — ${mid}${m[3]}`;
}

/** image — ulashilganda chiqadigan rasm manzili (app/og/...); berilmasa — umumiy rasm.
 *  langs — sahifa qaysi tillarda indekslanadi (hreflang faqat shularga); berilmasa — uchala til */
export function pageMeta({ title, description, canonical, alt, robots, lang, langs = LANGS, image = '/og-image.png' }:
  { title: string; description: string; canonical: string; alt: Alt; robots?: string; lang: Lang; langs?: readonly Lang[]; image?: string }): Metadata {
  title = fitTitle(title);
  return {
    title: { absolute: title },
    description,
    robots: robots || DEFAULT_ROBOTS,
    alternates: {
      canonical,
      languages: { ...Object.fromEntries(langs.map(l => [l, SITE + alt[l]])), 'x-default': SITE + alt.uz },
    },
    openGraph: { type: 'website', siteName: 'eLink', locale: LOCALE[lang], url: canonical, title, description, images: [{ url: SITE + image, width: 1200, height: 630 }] },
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

