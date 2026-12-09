// /kategoriya/ — kategoriyalar ro'yxati (asl seo.js)
import { notFound } from 'next/navigation';
import { isLang, LANGS, P, UI, catName, catIntro, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import { JsonLd } from '@/components/seo/common';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

type Props = { params: Promise<{ lang: string }> };
const PATH = '/kategoriya/';

async function data(lang: Lang) {
  const seo = await getSeo();
  const ui = UI[lang];
  return { seo, title: ui.listTitle(seo.total), description: ui.listDesc(seo.cats.length, seo.total), url: SITE + P(lang, PATH) };
}

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description, url } = await data(lang);
  return pageMeta({ title, description, canonical: url, alt: altOf(PATH), lang });
}

export default async function CategoriesPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { seo, title, description, url } = await data(lang);
  const ui = UI[lang];
  const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: title, description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` } };
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active="kategoriyalar" alt={altOf(PATH)} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: ui.crumbCats }]}>
      <h1>{ui.listH1}</h1>
      <p className="lead">{description}</p>
      {seo.cats.map(c => [
        <h2 key={c.id + 'h'}><i className={'fa-solid ' + c.icon} style={{ color: 'var(--brand)', fontSize: 17, marginRight: 6 }} aria-hidden="true" /><a href={P(lang, `/kategoriya/${c.slug}/`)}>{catName(c.id, c.name, lang)}</a> <span className="h">{ui.count(c.items.length)}</span></h2>,
        <p key={c.id + 'p'} className="lead">{catIntro(c.id, c.intro, lang)} {c.items.slice(0, 8).map((i, k) => [k ? ', ' : null, <a key={k} href={P(lang, `/r/${seo.slugOf.get(i)}/`)}>{i.n}</a>])}…</p>,
      ])}
    </Shell></>
  );
}
