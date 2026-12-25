// /category/<slug>/ — kategoriya sahifasi (asl seo.js)
import { notFound, redirect } from 'next/navigation';
import { isLang, LANGS, P, UI, catName, catIntro, type Lang } from '@/lib/i18n/core';
import { SITE, catSlug } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { guidesByHost } from '@/lib/server/guides';
import { categoryGraph } from '@/lib/server/jsonld';
import { altOf, cardOf, catLinksOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import { CatLinks, JsonLd, ResourceCards } from '@/components/seo/common';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() {
  return prebuildParams(async () => { const seo = await getSeo(); return LANGS.flatMap(lang => seo.cats.map(c => ({ lang, slug: c.slug }))); });
}

type Props = { params: Promise<{ lang: string; slug: string }> };

async function data(lang: Lang, slug: string) {
  const seo = await getSeo();
  const c = seo.catBySlug.get(slug);
  if (!c) return null;
  const ui = UI[lang];
  const p = `/category/${c.slug}/`;
  const name = catName(c.id, c.name, lang), intro = catIntro(c.id, c.intro, lang);
  const top = c.items.slice(0, 4).map(i => i.n).join(', ');
  return {
    seo, c, p, name, intro, url: SITE + P(lang, p), title: ui.catTitle(name, c.items.length),
    description: intro ? `${ui.catChip(c.items.length)}. ${intro}` : ui.catDesc(name, c.items.length, top),
  };
}

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  const d = isLang(lang) ? await data(lang, slug) : null;
  if (!d) return {};
  return pageMeta({ title: d.title, description: d.description, canonical: d.url, alt: altOf(d.p), lang: lang as Lang });
}

/** ui.catOpen() HTML matni → matn + havola */
function CatOpen({ html }: { html: string }) {
  const m = /^([\s\S]*?)<a href="([^"]+)">([\s\S]*?)<\/a>([\s\S]*)$/.exec(html);
  if (!m) return <>{html}</>;
  return <>{m[1]}<a href={m[2].replace(/&amp;/g, '&')}>{m[3]}</a>{m[4]}</>;
}

export default async function CategoryPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const d = await data(lang, slug);
  // "Takliflar" bo'sh paytda (resurslar o'z bo'limiga ko'chgan) — 404 emas, bo'limlar ro'yxatiga (vaqtincha yo'naltirish)
  if (!d && slug === 'suggested') redirect(P(lang, '/category/'));
  if (!d) notFound();
  const { seo, c, p, name, intro, url, title, description } = d;
  const ui = UI[lang];
  const gmap = await guidesByHost();
  const jsonld = categoryGraph({ lang, url, title, description, name, crumbCats: ui.crumbCats, total: c.items.length,
    items: c.items.slice(0, 100).map(i => ({ name: i.n, url: SITE + P(lang, `/r/${seo.slugOf.get(i)}/`) })) });
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active={'cat:' + c.id} alt={altOf(p)} nav={navOf(seo)}
      crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: ui.crumbCats, href: P(lang, '/category/') }, { label: name }]}>
      <span className="chip"><i className={'fa-solid ' + c.icon} aria-hidden="true" />{ui.catChip(c.items.length)}</span>
      <h1>{ui.catH1(name, c.items.length)}</h1>
      <p className="lead">{intro || ui.catLead(name)}<CatOpen html={ui.catOpen(catSlug(c.id))} /></p>
      <ul className="res">
        <ResourceCards lang={lang} sponsor cards={c.items.map(i => cardOf(seo, gmap, lang, i))} />
      </ul>
      <h2>{ui.otherCats}</h2>
      <CatLinks lang={lang} cats={catLinksOf(seo)} />
    </Shell></>
  );
}
