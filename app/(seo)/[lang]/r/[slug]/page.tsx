// /r/<slug>/ — har bir resurs uchun alohida sahifa (asl seo.js → renderResource). So'ralganda chiziladi va keshlanadi.
import OwnerCtaClient from '@/components/seo/OwnerCtaClient';
import type { ReactNode } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import OLD_SLUGS from '@/lib/old-slugs.json';
import { isLang, LANGS, P, TAGS, UI, catName, type Lang } from '@/lib/i18n/core';
import { SITE, catSlug, cut, favicon, host, safeUrl } from '@/lib/catalog-meta';
import { descFor, hasDescFor } from '@/lib/server/catalog';
import { getSeo } from '@/lib/server/seo-data';
import { cardTime, getGuideIndex, guidesByHost } from '@/lib/server/guides';
import { resourceGraph } from '@/lib/server/jsonld';
import { getResourceText } from '@/lib/server/resource-text';
import { firstSentences, resourceTitle } from '@/lib/seo-title';
import '@/styles/resource-text.css';
import { altOf, cardOf, catLinksOf, mainTags, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell, { A } from '@/components/seo/Shell';
import { CatLinks, JsonLd, ResourceCards } from '@/components/seo/common';
import { newsText } from '@/lib/news';
import { CLOSED_BADGE, INSTEAD, INSTEAD_BTN, closedDesc, closedText, closedTitle, isClosed } from '@/lib/closed';
import ShareButton from '@/components/seo/ShareButton';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export const dynamicParams = true;
// ~3500 × 3 sahifa — build paytida emas, birinchi so'rovda chiziladi (ISR)
export function generateStaticParams() { return []; }

type Props = { params: Promise<{ lang: string; slug: string }> };

// Qo'shimcha matn bloki sarlavhalari (i18n/resurs/<slug>.json bo'lsa)
const RT = {
  uz: { about: (n: string) => `${n} haqida`, for: 'Kimga kerak', can: 'Nima qilish mumkin', tip: 'Maslahat', alts: "Muqobil va bog'liq xizmatlar", checked: 'Tekshirilgan' },
  ru: { about: (n: string) => `О сервисе ${n}`, for: 'Кому пригодится', can: 'Что можно сделать', tip: 'Совет', alts: 'Альтернативы и похожие сервисы', checked: 'Проверено' },
  en: { about: (n: string) => `About ${n}`, for: 'Who it is for', can: 'What you can do', tip: 'Tip', alts: 'Alternatives and related services', checked: 'Checked' },
} satisfies Record<Lang, Record<string, unknown>>;
const fmtDay = (d: string, lang: Lang) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };

async function data(lang: Lang, slug: string) {
  const seo = await getSeo();
  const r = seo.res.get(slug);
  if (!r) return null;
  const { c, i } = r, ui = UI[lang], rt = getResourceText(slug)?.[lang];
  const d = descFor(seo.st, i.d, lang) || i.n;
  const name = catName(c.id, c.name, lang);
  const p = `/r/${slug}/`;
  return {
    seo, r, d, name, p, url: SITE + P(lang, p),
    title: rt?.title || (i.cl ? closedTitle(i.n, i.cl, lang) : resourceTitle(i.n, d)),
    description: rt ? firstSentences(rt.about) : i.cl ? cut(closedDesc(i.n, i.cl, lang, d), 300) : cut(ui.resDesc(i.n, d.replace(/[.!]+$/, ''), name), 300),
    // Tavsifi hali tarjima qilinmagan ruscha/inglizcha sahifa — Google'ga ko'rsatilmaydi (o'zbekcha nusxa bilan takror bo'lmasin)
    robots: hasDescFor(seo.st, i.d, lang) ? undefined : 'noindex, follow',
    // hreflang faqat tavsifi tarjima qilingan (indekslanadigan) tillarga — noindex nusxaga ko'rsatilmasin
    langs: LANGS.filter(l => l === 'uz' || hasDescFor(seo.st, i.d, l)),
  };
}

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  const x = isLang(lang) ? await data(lang, slug) : null;
  if (!x) return {};
  return pageMeta({ title: x.title, description: x.description, canonical: x.url, alt: altOf(x.p), robots: x.robots, langs: x.langs, lang: lang as Lang, image: `/og/r/${slug}.png` });
}

export default async function ResourcePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const x = await data(lang, slug);
  if (!x) {
    // Nomi o'zgargan yoki takrori olib tashlangan resurs — yangi manziliga (scripts/old-slugs.mjs)
    const to = (OLD_SLUGS as Record<string, string>)[slug];
    if (to && (await getSeo()).res.has(to)) permanentRedirect(P(lang, `/r/${to}/`));
    notFound();
  }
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
  // Qo'shimcha matn va muqobillar (bo'lmasa — sahifa avvalgidek)
  const rt = getResourceText(slug), txt = rt?.[lang];
  const cl = i.cl, off = isClosed(cl);
  const alts = cl && !rt?.alts?.length ? cl.a.map(a => seo.catalogByName.get(a.toLowerCase())).filter((x): x is NonNullable<typeof x> => !!x && x !== i) : txt ? (rt?.alts || []).map(s => seo.res.get(s)?.i).filter((x): x is NonNullable<typeof x> => !!x && x !== i) : [];
  const nearShown = near.filter(n => !alts.includes(n));
  const rtT = RT[lang];
  const catHref = P(lang, `/category/${c.slug}/`);
  const fact = (icon: string, label: string, val: ReactNode, show: unknown) => show
    ? <div className="fact card"><i className={'fa-solid ' + icon} aria-hidden="true" /><div><small>{label}</small><span>{val}</span></div></div> : null;
  const jsonld = resourceGraph({ lang, url, title, description, item: i, siteUrl: u, desc: d, catName: name, catUrl: SITE + catHref,
    guides: g.map(t => SITE + P(lang, `/how-to/${t.slug}/`)) });
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active={'cat:' + c.id} alt={altOf(p)} nav={navOf(seo)}
      crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: name, href: catHref }, { label: i.n }]}>
      <div className="rp-hero card">
        <img className="rp-logo" src={favicon(h, 128)} alt={i.n} width={72} height={72} />
        <div>
          <h1>{i.n}</h1>
          <p className="lead">{d}</p>
          {cl ? <p className="rp-cl"><span className={'rc-cl' + (off ? '' : ' soon')}>{CLOSED_BADGE[lang][off ? 0 : 1]}</span>{closedText(i.n, cl, lang)}</p> : null}
          {newsText(i, lang) ? <p className="rp-news"><span className="rc-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{ui.newBadge}</span>{newsText(i, lang)}</p> : null}
          {tags.length ? <div className="rp-tags">{tags.map(t => <span key={t.k} className={'rp-tag' + (t.k === 'bepul' ? ' ok' : '')}>{t.label}</span>)}</div> : null}
          <div className="rp-btns">{off ? (alts.length ? <a className="rp-go" href="#alts">{INSTEAD_BTN[lang]}<i className="fa-solid fa-arrow-down" aria-hidden="true" /></a> : null) : <a className="rp-go" href={u} target="_blank" rel="noopener">{ui.visit}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a>}
            <a className="g-act" rel="nofollow" href={`${P(lang, '/')}?url=${encodeURIComponent(catSlug(c.id))}&q=${encodeURIComponent(i.n)}`}><i className="fa-solid fa-border-all" aria-hidden="true" />{ui.openCatalog}</a>
            <ShareButton copied={ui.copied}><i className="fa-solid fa-share-nodes" aria-hidden="true" />{ui.share}</ShareButton></div>
        </div>
      </div>
      <div className="facts rp-facts">
        {fact(c.icon, ui.category, <a href={catHref}>{name}</a>, true)}
        {fact('fa-globe', ui.address, off ? h : <a href={u} target="_blank" rel="noopener">{h}</a>, true)}
        {fact('fa-tag', ui.price, price, price && !off)}
        {fact('fa-mobile-screen-button', ui.type, type, type)}
      </div>
      {txt ? <section className="rt">
        <h2>{rtT.about(i.n)}</h2>
        <p className="rt-about">{txt.about}</p>
        <div className="rt-cols">
          {txt.for.length ? <div className="rt-box card"><b><i className="fa-solid fa-user-group" aria-hidden="true" />{rtT.for}</b><ul>{txt.for.map((x, k) => <li key={k}>{x}</li>)}</ul></div> : null}
          {txt.can.length ? <div className="rt-box card"><b><i className="fa-solid fa-list-check" aria-hidden="true" />{rtT.can}</b><ul className="rt-ok">{txt.can.map((x, k) => <li key={k}>{x}</li>)}</ul></div> : null}
        </div>
        {txt.tip ? <p className="rt-tip"><i className="fa-solid fa-lightbulb" aria-hidden="true" /><span><b>{rtT.tip}:</b> {txt.tip}</span></p> : null}
        {rt?.checked ? <p className="rt-chk"><i className="fa-solid fa-circle-check" aria-hidden="true" />{rtT.checked}: {fmtDay(rt.checked, lang)}</p> : null}
      </section> : null}
      {alts.length ? <>
        <h2 id="alts">{cl ? `${INSTEAD[lang]}` : rtT.alts}</h2>
        <ul className="res"><ResourceCards lang={lang} cards={alts.map(n => cardOf(seo, gmap, lang, n))} /></ul>
      </> : null}
      {off ? null : <OwnerCtaClient lang={lang} name={i.n} url={u} />}
      {g.length ? <>
        <h2><i className="fa-solid fa-book-open" style={{ color: 'var(--brand)', fontSize: 18, marginRight: 8 }} aria-hidden="true" />{ui.guidesFor(i.n)}{ui.guideNote}</h2>
        <ul className="rel">{g.map(t0 => { const t = gTitle(t0); return (
          <li key={t.slug}><A className="card" href={P(lang, `/how-to/${t.slug}/`)}><span>{t.meta.title}{cardTime(t.meta) ? <small>{cardTime(t.meta)}</small> : null}</span><i className="fa-solid fa-arrow-right ar" aria-hidden="true" /></A></li>
        ); })}</ul>
      </> : null}
      {nearShown.length ? <>
        <h2>{ui.similar(name)}</h2>
        <ul className="res">
          <ResourceCards lang={lang} cards={nearShown.map(n => cardOf(seo, gmap, lang, n))} />
        </ul>
        <p style={{ margin: '14px 0 0' }}><a className="g-act" href={catHref}><i className="fa-solid fa-arrow-right" aria-hidden="true" />{ui.allInCat(name, c.items.length)}</a></p>
      </> : null}
      <h2>{ui.otherCats}</h2>
      <CatLinks lang={lang} cats={catLinksOf(seo)} />
      <p className="note" style={{ marginTop: 24 }}><i className="fa-solid fa-circle-info" aria-hidden="true" /><span>{ui.external}</span></p>
    </Shell></>
  );
}
