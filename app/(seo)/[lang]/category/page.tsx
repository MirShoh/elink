// /category/ — kategoriyalar ro'yxati (asl seo.js)
import { notFound } from 'next/navigation';
import { isLang, LANGS, P, UI, catName, catIntro, type Lang } from '@/lib/i18n/core';
import { SITE, logoOf } from '@/lib/catalog-meta';
import Logo from '@/components/seo/Logo';
import CatFilter from '@/components/seo/CatFilter';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import { JsonLd } from '@/components/seo/common';
import { prebuildParams } from '@/lib/server/static-params';
import { categoryIndexGraph } from '@/lib/server/jsonld';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

type Props = { params: Promise<{ lang: string }> };
const PATH = '/category/';
// Sahifa matnlari (2026-12-21 qayta dizayn: kartalar to'ri, qidiruv, har bo'limda 3 ta mashhur sayt)
const T = {
  uz: { cats: "bo'lim", res: 'sayt va ilova', filter: "Bo'limni qidiring: bank, AI, ta'lim...", none: "Bunday bo'lim topilmadi", top: 'Mashhur:', all: 'Barchasi' },
  ru: { cats: 'разделов', res: 'сайтов и приложений', filter: 'Найти раздел: банк, AI, обучение...', none: 'Такой раздел не найден', top: 'Популярные:', all: 'Все' },
  en: { cats: 'categories', res: 'websites and apps', filter: 'Find a category: bank, AI, learning...', none: 'No such category', top: 'Popular:', all: 'All' },
} satisfies Record<Lang, Record<string, string>>;
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const fmt = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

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
  const ui = UI[lang], t = T[lang];
  const jsonld = categoryIndexGraph({ lang, title, description, crumbCats: ui.crumbCats, cats: seo.cats.map(c => ({ name: catName(c.id, c.name, lang), slug: c.slug })) });
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active="kategoriyalar" alt={altOf(PATH)} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: ui.crumbCats }]}>
      <header className="cx-hero">
        <h1>{ui.listH1}</h1>
        <p className="cx-lead">{description}</p>
        <div className="cx-stats"><span><b>{seo.cats.length}</b> {t.cats}</span><span><b>{fmt(seo.total)}</b> {t.res}</span></div>
        <CatFilter placeholder={t.filter} none={t.none} />
      </header>
      <div className="cx-grid" id="cxGrid">{seo.cats.map(c => {
        const name = catName(c.id, c.name, lang), href = P(lang, `/category/${c.slug}/`);
        return (
          <article key={c.id} className="cx-card" data-q={(name + ' ' + c.name + ' ' + c.items.slice(0, 30).map(i => i.n).join(' ')).toLowerCase()}>
            <div className="cx-h">
              <span className="cx-ic"><i className={'fa-solid ' + c.icon} aria-hidden="true" /></span>
              <h2><a href={href} className="cx-a">{name}</a></h2>
              <span className="cx-n">{fmt(c.items.length)}</span>
            </div>
            <p className="cx-d">{catIntro(c.id, c.intro, lang)}</p>
            <div className="cx-top">{c.items.slice(0, 3).map(i => {
              const h = host(i.u);
              return <a key={i.n} href={P(lang, `/r/${seo.slugOf.get(i)}/`)}>{h ? <Logo h={h} logo={logoOf(i)} sz={32} px={16} lazy /> : null}{i.n}</a>;
            })}<a className="cx-more" href={href}>{t.all} →</a></div>
          </article>
        );
      })}</div>
    </Shell></>
  );
}
