// Statik sahifalardagi umumiy bo'laklar: JSON-LD, kategoriyalar ro'yxati, resurs kartalari
import { P, UI, catName, type Lang } from '@/lib/i18n/core';
import { host, safeUrl } from '@/lib/catalog-meta';
import type { Item } from '@/lib/types';
import { newsText } from '@/lib/news';
import { Cards, CatList, type CardRow, type CatRow } from './Compact';

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export type CatLink = { id: string; name: string; icon: string; slug: string; count: number };

/** "Boshqa kategoriyalar" / "Katalog bo'limlari" ro'yxati (belgilash — Compact.tsx, ixcham RSC) */
export function CatLinks({ lang, cats }: { lang: Lang; cats: CatLink[] }) {
  return <CatList base={P(lang, '/kategoriya/')} rows={cats.map((c): CatRow => [c.id, c.slug, c.icon, catName(c.id, c.name, lang), c.count])} />;
}

export type CardArgs = { i: Item; slug: string | undefined; desc: string | undefined; tags: string; guide?: string };

/** Resurs kartalari (kategoriya va resurs sahifalarida, <ul className="res"> ichida) — belgilash Compact.tsx'da */
export function ResourceCards({ lang, cards }: { lang: Lang; cards: CardArgs[] }) {
  const ui = UI[lang];
  const rows = cards.map(({ i, slug, desc, tags, guide }): CardRow => {
    const u = safeUrl(i.u);
    const nw = newsText(i, lang);
    return nw ? [slug || '', i.n, desc || '', host(u), tags, u, guide || '', nw] : [slug || '', i.n, desc || '', host(u), tags, u, guide || ''];
  });
  return <Cards rows={rows} rBase={P(lang, '/r/')} gBase={P(lang, '/qanday/')} openSite={ui.openSite} guides={ui.guides} newBadge={ui.newBadge} />;
}
