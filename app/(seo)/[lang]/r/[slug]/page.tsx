// /r/<slug>/ — har bir resurs uchun alohida sahifa (asl seo.js → renderResource). So'ralganda chiziladi va keshlanadi.
import OwnerCtaClient from '@/components/seo/OwnerCtaClient';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { isLang, P, TAGS, UI, catName, type Lang } from '@/lib/i18n/core';
import { SITE, catSlug, cut, favicon, host, safeUrl } from '@/lib/catalog-meta';
import { descFor, hasDescFor } from '@/lib/server/catalog';
import { getSeo } from '@/lib/server/seo-data';
import { getGuideIndex, guidesByHost } from '@/lib/server/guides';
import { altOf, breadcrumbLd, cardOf, catLinksOf, mainTags, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell, { A } from '@/components/seo/Shell';
import { CatLinks, JsonLd, ResourceCards } from '@/components/seo/common';
import { newsText } from '@/lib/news';
import ShareButton from '@/components/seo/ShareButton';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export const dynamicParams = true;
// ~3500 × 3 sahifa — build paytida emas, birinchi so'rovda chiziladi (ISR)
export function generateStaticParams() { return []; }

type Props = { params: Promise<{ lang: string; slug: string }> };

async function data(lang: Lang, slug: string) {
  const seo = await getSeo();
  const r = seo.res.get(slug);
  if (!r) return null;
  const { c, i } = r, ui = UI[lang];
  const d = descFor(seo.st, i.d, lang) || i.n;
  const name = catName(c.id, c.name, lang);
  const p = `/r/${slug}/`;
  return {
    seo, r, d, name, p, url: SITE + P(lang, p),
    title: ui.resTitle(i.n, cut(d, 70)),
    description: cut(ui.resDesc(i.n, d.replace(/[.!]+$/, ''), name), 300),
    // Tavsifi hali tarjima qilinmagan ruscha/inglizcha sahifa — Google'ga ko'rsatilmaydi (o'zbekcha nusxa bilan takror bo'lmasin)
    robots: hasDescFor(seo.st, i.d, lang) ? undefined : 'noindex, follow',
  };
}

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  const x = isLang(lang) ? await data(lang, slug) : null;
  if (!x) return {};
  return pageMeta({ title: x.title, description: x.description, canonical: x.url, alt: altOf(x.p), robots: x.robots, lang: lang as Lang });
}

export default async function ResourcePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const x = await data(lang, slug);
  if (!x) notFound();
  const { seo, r: { c, i, k }, d, name, p, url, title, description } = x;
  const ui = UI[lang];
  const u = safeUrl(i.u), h = host(u);
  const tags = mainTags(i.t, lang);
  const has = (t: string) => (i.t || []).includes(t);
  const price = has('bepul') ? TAGS.bepul[lang] : has('pullik') ? TAGS.pullik[lang] : '';
  const type = [has('web') && TAGS.web[lang], has('mobil') && TAGS.mobil[lang]].filter(Boolean).join(', ');
  const gmap = await guidesByHost();
  const g = gmap.get(host(i.u)) || [];
  // Qo'llanma sarlavhasi tanlangan tilda (tarjimasi bo'lmasa — o'zbekcha)
  const gl = await getGuideIndex(lang);
  const gTitle = (t: (typeof g)[number]) => gl.published.find(y => y.slug === t.slug) || t;
  // O'xshashlar: shu bo'limda ro'yxatda yonma-yon turganlar (odatda mavzusi yaqin) — 12 ta
  const near = [];
  for (let s = 1; near.length < 12 && s < c.items.length; s++) {
    if (c.items[k + s]) near.push(c.items[k + s]);
    if (near.length < 12 && c.items[k - s]) near.push(c.items[k - s]);
  }
  const catHref = P(lang, `/category/${c.slug}/`);
  const fact = (icon: string, label: string, val: ReactNode, show: unknown) => show
    ? <div className="fact card"><i className={'fa-solid ' + icon} aria-hidden="true" /><div><small>{label}</small><span>{val}</span></div></div> : null;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url + '#page', url, name: title, description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` },
      about: { '@type': 'Thing', name: i.n, url: u, description: d } },
    breadcrumbLd([['eLink', SITE + P(lang, '/')], [name, SITE + catHref], [i.n, url]]),
  ] };
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active={'cat:' + c.id} alt={altOf(p)} nav={navOf(seo)}
      crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: name, href: catHref }, { label: i.n }]}>
      <div className="rp-hero card">
        <img className="rp-logo" src={favicon(h, 128)} alt={i.n} width={72} height={72} />
        <div>
          <h1>{i.n}</h1>
          <p className="lead">{d}</p>
          {newsText(i, lang) ? <p className="rp-news"><span className="rc-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{ui.newBadge}</span>{newsText(i, lang)}</p> : null}
          {tags.length ? <div className="rp-tags">{tags.map(t => <span key={t.k} className={'rp-tag' + (t.k === 'bepul' ? ' ok' : '')}>{t.label}</span>)}</div> : null}
          <div className="rp-btns"><a className="rp-go" href={u} target="_blank" rel="noopener">{ui.visit}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a>
            <a className="g-act" href={`${P(lang, '/')}?url=${encodeURIComponent(catSlug(c.id))}&q=${encodeURIComponent(i.n)}`}><i className="fa-solid fa-border-all" aria-hidden="true" />{ui.openCatalog}</a>
            <ShareButton copied={ui.copied}><i className="fa-solid fa-share-nodes" aria-hidden="true" />{ui.share}</ShareButton></div>
        </div>
      </div>
      <div className="facts rp-facts">
        {fact(c.icon, ui.category, <a href={catHref}>{name}</a>, true)}
        {fact('fa-globe', ui.address, <a href={u} target="_blank" rel="noopener">{h}</a>, true)}
        {fact('fa-tag', ui.price, price, price)}
        {fact('fa-mobile-screen-button', ui.type, type, type)}
      </div>
      <OwnerCtaClient lang={lang} name={i.n} url={u} />
      {g.length ? <>
        <h2><i className="fa-solid fa-book-open" style={{ color: 'var(--brand)', fontSize: 18, marginRight: 8 }} aria-hidden="true" />{ui.guidesFor(i.n)}{ui.guideNote}</h2>
        <ul className="rel">{g.map(t0 => { const t = gTitle(t0); return (
          <li key={t.slug}><A className="card" href={P(lang, `/how-to/${t.slug}/`)}><span>{t.meta.title}{t.meta.duration ? <small>{t.meta.duration}</small> : null}</span><i className="fa-solid fa-arrow-right ar" aria-hidden="true" /></A></li>
        ); })}</ul>
      </> : null}
      {near.length ? <>
        <h2>{ui.similar(name)}</h2>
        <ul className="res">
          <ResourceCards lang={lang} cards={near.map(n => cardOf(seo, gmap, lang, n))} />
        </ul>
        <p style={{ margin: '14px 0 0' }}><a className="g-act" href={catHref}><i className="fa-solid fa-arrow-right" aria-hidden="true" />{ui.allInCat(name, c.items.length)}</a></p>
      </> : null}
      <h2>{ui.otherCats}</h2>
      <CatLinks lang={lang} cats={catLinksOf(seo)} />
      <p className="note" style={{ marginTop: 24 }}><i className="fa-solid fa-circle-info" aria-hidden="true" /><span>{ui.external}</span></p>
    </Shell></>
  );
}
