// Statik sahifalardagi umumiy bo'laklar: JSON-LD, kategoriyalar ro'yxati, resurs kartasi
import { P, UI, catName, type Lang } from '@/lib/i18n/core';
import { favicon, host, safeUrl } from '@/lib/catalog-meta';
import type { Item } from '@/lib/types';
import { A } from './Shell';

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export type CatLink = { id: string; name: string; icon: string; slug: string; count: number };

/** "Boshqa kategoriyalar" / "Katalog bo'limlari" ro'yxati */
export function CatLinks({ lang, cats }: { lang: Lang; cats: CatLink[] }) {
  return (
    <ul className="cats">
      {cats.map(c => (
        <li key={c.id}><a href={P(lang, `/kategoriya/${c.slug}/`)}><i className={'fa-solid ' + c.icon} aria-hidden="true" />{catName(c.id, c.name, lang)} <span className="h">{c.count}</span></a></li>
      ))}
    </ul>
  );
}

/** Resurs kartasi (kategoriya va resurs sahifalarida): karta → resurs sahifasi, burchakdagi tugma → saytning o'zi */
export function ResourceCard({ lang, i, slug, desc, tags, guide }: { lang: Lang; i: Item; slug: string; desc: string | undefined; tags: string; guide?: string }) {
  const u = safeUrl(i.u), h = host(u), ui = UI[lang];
  return (
    <li className="rc card">
      <a className="rc-main" href={P(lang, `/r/${slug}/`)}>
        <span className="rh"><img className="logo-img" src={favicon(h)} alt="" width={36} height={36} loading="lazy" /><strong>{i.n}</strong></span>
        {desc ? <p>{desc}</p> : null}
        <span className="h">{h}{tags ? <> · <span className="tags">{tags}</span></> : null}</span>
      </a>
      <a className="rc-ext" href={u} target="_blank" rel="noopener" aria-label={`${ui.openSite}: ${i.n}`} title={ui.openSite}><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a>
      {guide ? <A className="rc-g" href={P(lang, `/qanday/${guide}/`)}><i className="fa-solid fa-book-open" aria-hidden="true" />{ui.guides}</A> : null}
    </li>
  );
}
