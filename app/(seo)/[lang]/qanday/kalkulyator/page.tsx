// /qanday/kalkulyator/ — BHM → so'm, ish staji, kredit to'lovi (asl qanday.js → calcPage)
import { notFound } from 'next/navigation';
import { isLang, LANGS, P, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { BHM, som, uzDate } from '@/lib/server/guides';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell, { A } from '@/components/seo/Shell';
import { JsonLd } from '@/components/seo/common';
import { Ls } from '@/components/seo/guide-i18n';
import Calculators from '@/components/seo/guide/Calculators';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

type Props = { params: Promise<{ lang: string }> };
const PATH = '/qanday/kalkulyator/';

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMeta({
    title: Ls(lang, "Kalkulyatorlar: BHM, ish staji, kredit to'lovi | eLink.uz"),
    description: Ls(lang, `BHM ni so'mga o'girish (1 BHM = ${som(BHM.value)}), ish stajini hisoblash va kredit bo'yicha oylik to'lovni hisoblash — bepul onlayn kalkulyatorlar.`),
    canonical: SITE + PREFIX[lang] + PATH, alt: altOf(PATH), lang: lang as Lang,
  });
}

export default async function CalcPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const seo = await getSeo();
  const L = (s: string) => Ls(lang, s);
  const jsonld = JSON.parse(L(JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Kalkulyatorlar', url: `${SITE}/qanday/kalkulyator/`, inLanguage: 'uz',
    isPartOf: { '@id': `${SITE}/#website` } })));
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active="qanday" alt={altOf(PATH)} nav={navOf(seo)}
      crumbs={[{ label: 'eLink', href: '/' }, { label: L('Qanday qilinadi?'), href: P(lang, '/qanday/') }, { label: L('Kalkulyatorlar') }]}>
      <div className="g-head"><div className="g-top"><A className="g-back" href={P(lang, '/qanday/')}><i className="fa-solid fa-arrow-left" aria-hidden="true" />{L("Barcha qo'llanmalar")}</A></div>
        <h1>{L('Kalkulyatorlar')}</h1><p className="lead">{L("Davlat to'lovlari, ish staji va kredit bo'yicha tez hisob-kitob. Natijalar taxminiy — aniq summa rasmiy portalda ko'rsatiladi.")}</p></div>
      <Calculators lang={lang} bhm={BHM.value} since={uzDate(BHM.since)} />
      <p className="note"><i className="fa-solid fa-circle-info" aria-hidden="true" /><span>{L("Hisob-kitoblar ma'lumot uchun. Aniq summa va staj rasmiy portallarda ko'rsatiladi.")}</span></p>
    </Shell></>
  );
}
