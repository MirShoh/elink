// Statik sahifalardagi umumiy bo'laklar: JSON-LD, kategoriyalar ro'yxati, resurs kartalari
import { P, UI, catName, type Lang } from '@/lib/i18n/core';
import { host, logoOf, safeUrl } from '@/lib/catalog-meta';
import type { Item } from '@/lib/types';
import { newsText } from '@/lib/news';
import { CLOSED_BADGE, isClosed, isClosing } from '@/lib/closed';
import { splitSponsored } from '@/lib/sponsored';
import { Cards, CatList, type CardRow, type CatRow } from './Compact';

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export type CatLink = { id: string; name: string; icon: string; slug: string; count: number };

/** "Boshqa kategoriyalar" / "Katalog bo'limlari" ro'yxati (belgilash — Compact.tsx, ixcham RSC) */
export function CatLinks({ lang, cats }: { lang: Lang; cats: CatLink[] }) {
  return <CatList base={P(lang, '/category/')} rows={cats.map((c): CatRow => [c.id, c.slug, c.icon, catName(c.id, c.name, lang), c.count])} />;
}

export type CardArgs = { i: Item; slug: string | undefined; desc: string | undefined; tags: string; guide?: string };

/** Resurs kartalari (kategoriya va resurs sahifalarida, <ul className="res"> ichida) — belgilash Compact.tsx'da */
/** sponsor — bo'lim sahifasida "Homiy" resurslar (ko'pi bilan 3 ta) tepaga chiqadi va belgilanadi */
export function ResourceCards({ lang, cards, sponsor = false }: { lang: Lang; cards: CardArgs[]; sponsor?: boolean }) {
  const ui = UI[lang];
  const [spCards, rest] = sponsor ? splitSponsored(cards.map(c => ({ ...c, n: c.i.n, sp: c.i.sp, spH: c.i.spH }))) : [[], cards];
  const row = ({ i, slug, desc, tags, guide }: CardArgs, sp: boolean): CardRow => {
    const u = safeUrl(i.u);
    const nw = newsText(i, lang);
    return [slug || '', i.n, desc || '', host(u), tags, u, guide || '', nw || '', sp ? '1' : '', isClosed(i.cl) ? CLOSED_BADGE[lang][0] : isClosing(i.cl) ? '!' + CLOSED_BADGE[lang][1] : undefined, logoOf(i) || undefined];
  };
  const rows = [...spCards.map(c => row(c, true)), ...rest.map(c => row(c, false))];
  return <Cards rows={rows} rBase={P(lang, '/r/')} gBase={P(lang, '/how-to/')} openSite={ui.openSite} guides={ui.guides} newBadge={ui.newBadge} spBadge={ui.sponsored} />;
}
