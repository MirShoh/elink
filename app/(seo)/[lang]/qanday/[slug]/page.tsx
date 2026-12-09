// /qanday/<slug>/ — qo'llanma sahifasi (asl qanday.js). Ruscha/inglizcha: qanday/ru|en/<slug>.md, interfeys matnlari guides-ui.json
import { notFound } from 'next/navigation';
import { isLang, LANGS, P, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE, favicon, host } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { BHM, CALC_NAMES, CLUSTER_ICONS, getGuideSet, getGuideView, som, staleDays, uzDate } from '@/lib/server/guides';
import { altOf, catLinksOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell, { A } from '@/components/seo/Shell';
import { CatLinks, JsonLd } from '@/components/seo/common';
import { Ls, Lx } from '@/components/seo/guide-i18n';
import { Blocks } from '@/components/seo/guide/Block';
import { Feedback, NeedList, PrintBtn, QrButton, QrDialog, ShareBtn, StepsList, TgLink, Toc, Views } from '@/components/seo/guide/GuideClient';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() {
  return prebuildParams(async () => {
    const out: { lang: string; slug: string }[] = [];
    for (const lang of LANGS) (await getGuideSet(lang)).tasks.forEach(t => out.push({ lang, slug: t.slug }));
    return out;
  });
}

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const v = await getGuideView(lang, slug);
  if (!v) return {};
  const m = v.guide.meta, p = `/qanday/${slug}/`;
  return pageMeta({
    title: Ls(lang, `${m.title} — qadamma-qadam qo'llanma | eLink.uz`),
    description: Ls(lang, m.description || m.short || m.title),
    canonical: SITE + PREFIX[lang] + p, alt: altOf(p), robots: m.draft ? 'noindex, nofollow' : undefined, lang,
  });
}

export default async function GuidePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const v = await getGuideView(lang, slug);
  if (!v) notFound();
  const seo = await getSeo();
  const t = v.guide, m = t.meta;
  const L = (s: string) => Ls(lang, s), X = (s: string) => Lx(lang, s);
  const Q = (p: string) => P(lang, p);
  const url = `${SITE}/qanday/${t.slug}/`;   // asl: QR va Telegram havolasida o'zbekcha manzil (kodlangan, almashtirilmagan)
  const hasList = v.lists.need.length || v.lists.steps.length;
  const stale = staleDays(m.checked);
  const viewName = 'qanday/' + t.slug;
  const jsonld = JSON.parse(L(JSON.stringify({ '@context': 'https://schema.org', '@graph': v.graph })));
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active="qanday" alt={altOf(`/qanday/${slug}/`)} nav={navOf(seo)}
      crumbs={[{ label: 'eLink', href: '/' }, { label: L('Qanday qilinadi?'), href: Q('/qanday/') }, { label: L(m.title) }]}>
      {m.draft ? <p className="draft"><i className="fa-solid fa-pen-to-square" aria-hidden="true" />{L("QORALAMA — ma'lumotlar hali tekshirilmagan. Bu sahifa Google'ga ko'rsatilmaydi.")}</p> : null}
      {!m.draft && stale > 180 ? <p className="draft"><i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />{L(`Bu qo'llanma ${Math.floor(stale / 30)} oydan beri tekshirilmagan — ariza berishdan oldin rasmiy saytda tekshiring.`)}</p> : null}
      <div className="g-head">
        <div className="g-top"><A className="g-back" href={Q('/qanday/')}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{L("Barcha qo'llanmalar")}</A>
          {m.cluster ? <A className="chip" href={Q('/qanday/')}><i className={'fa-solid ' + (CLUSTER_ICONS[m.cluster] || 'fa-bookmark')} aria-hidden="true" />{X(m.cluster)}</A> : null}</div>
        <h1>{L(m.title)}</h1>
        {m.short ? <div className="answer"><span className="ic-box" aria-hidden="true"><i className="fa-solid fa-lightbulb" /></span><div><b>{L('Qisqa javob')}</b>{L(m.short)}</div></div> : null}
        {v.facts.length ? <div className="facts">{v.facts.map(([ic, k, val]) => (
          <div key={k} className="fact card"><span className="ic-box" aria-hidden="true"><i className={'fa-solid ' + ic} /></span><div><small>{X(k)}</small><span>{L(val)}</span>
            {k === 'Narxi' && v.priceSom ? <a className="som" href={Q('/qanday/kalkulyator/#bhm')} title={L(`1 BHM = ${som(BHM.value)}`)}>{L(`≈ ${som(v.priceSom)}`)}</a> : null}</div></div>
        ))}</div> : null}
        <div className="g-actions">
          {m.checked ? <span className="checked"><i className="fa-solid fa-circle-check" aria-hidden="true" />{L(`Tekshirilgan: ${uzDate(m.checked)}`)}</span> : null}
          {m.draft ? null : <Views lang={lang} name={viewName} />}
          <span className="spacer" />
          <ShareBtn lang={lang} title={L(m.title)} label={X('Ulashish')} />
          <TgLink initial={`https://t.me/share/url?url=${encodeURIComponent(url)}`} title={L(m.title)} />
          <QrButton label={X('QR kod')} />
          {hasList ? <a className="g-act" href={Q(`/qanday/${t.slug}/royxat/`)}><i className="fa-solid fa-clipboard-list" aria-hidden="true" /><span>{L("Ro'yxat (PDF)")}</span></a> : null}
          <PrintBtn label={X('Chop etish')} />
        </div>
      </div>
      <QrDialog file={`elink-${t.slug}-qr.png`} title={L(m.title)} src={`/qr.svg?u=${encodeURIComponent(url)}`} alt={L(`${m.title} — QR kod`)}
        host={L(url.replace(/^https?:\/\//, ''))} text={L("Telefon kamerasi bilan skanerlang. Chop etib, devorga yoki stendga osib qo'yish mumkin.")}
        closeLabel={X('Yopish')} pngLabel={L('PNG yuklab olish')} list={hasList ? { href: Q(`/qanday/${t.slug}/royxat/`), label: L("QR bilan ro'yxat") } : undefined} />
      <div className="g-layout">
        {v.toc.length ? <Toc label={L('Mundarija')} items={v.toc.map(x => ({ id: x.id, title: L(x.title) }))} /> : <div />}
        <article className="guide">
          {v.sections.map((s, si) => s.kind === 'intro' ? <Blocks key={si} list={s.after} /> : (
            <section key={si} id={s.id}><h2><span className="ic-box" aria-hidden="true"><i className={'fa-solid ' + s.icon} /></span>{L(s.title)}</h2>
              <Blocks list={s.before} />
              {s.items && s.kind === 'steps' ? <StepsList lang={lang} slug={t.slug} items={s.items} resetLabel={L('Qaytadan')} /> : null}
              {s.items && s.kind === 'need' ? <NeedList lang={lang} slug={t.slug} items={s.items} /> : null}
              {s.items && s.kind === 'warns' ? <ul className="warns">{s.items.map((h, i) => <li key={i}><i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /><div dangerouslySetInnerHTML={{ __html: h }} /></li>)}</ul> : null}
              {s.kind === 'faq' ? <><Blocks list={s.faqLead} />{s.faq.map((x, i) => (
                <details key={i} className="faq card" open={i === 0}><summary dangerouslySetInnerHTML={{ __html: x.q }} /><div className="a" dangerouslySetInnerHTML={{ __html: x.a }} /></details>
              ))}</> : null}
              <Blocks list={s.after} />
            </section>
          ))}
        </article>
      </div>
      <div className="after">
        {v.calc ? <a className="calc-link card" href={Q(`/qanday/kalkulyator/#${v.calc}`)}><span className="ic-box" aria-hidden="true"><i className="fa-solid fa-calculator" /></span><span><b>{L(CALC_NAMES[v.calc])}</b><small>{L("Kalkulyatorda hisoblab ko'ring")}</small></span><i className="fa-solid fa-arrow-right ar" aria-hidden="true" /></a> : null}
        {v.sources.length ? <div className="src card"><b><i className="fa-solid fa-building-columns" aria-hidden="true" />{L('Rasmiy manbalar')}</b><ul>{v.sources.map((s, i) => (
          <li key={i}><a href={s.u} target="_blank" rel="noopener"><img className="logo-img" style={{ width: 22, height: 22, padding: 2, borderRadius: 6 }} src={favicon(host(s.u))} alt="" loading="lazy" />{L(s.n)}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a></li>
        ))}</ul></div> : null}
        <p className="note"><i className="fa-solid fa-circle-info" aria-hidden="true" /><span>{L("eLink rasmiy davlat organi emas. Narx, muddat va talablar o'zgarishi mumkin — ariza berishdan oldin rasmiy saytda tekshiring.")}</span></p>
        <Feedback lang={lang} name={viewName} q={L("Bu qo'llanma foydali bo'ldimi?")} yes={X('Ha')} no={X("Yo'q")} old={X("Ma'lumot eskirgan")} />
        {v.related.length ? <><h2>{L("O'xshash qo'llanmalar")}</h2><ul className="rel">{v.related.map(r => (
          <li key={r.slug}><a className="card" href={Q(`/qanday/${r.slug}/`)}><span className="ic-box" aria-hidden="true"><i className={'fa-solid ' + (CLUSTER_ICONS[r.meta.cluster] || 'fa-book-open')} /></span><span>{L(r.meta.title)}{r.meta.duration ? <small><i className="fa-solid fa-clock" aria-hidden="true" /> {L(r.meta.duration)}</small> : null}</span><i className="fa-solid fa-arrow-right ar" aria-hidden="true" /></a></li>
        ))}</ul></> : null}
        <h2>{L("Katalog bo'limlari")}</h2>
        <CatLinks lang={lang} cats={catLinksOf(seo)} />
      </div>
    </Shell></>
  );
}
