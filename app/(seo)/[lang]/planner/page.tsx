// /planner/ — "Kun tartibim": shaxsiy ish rejalashtiruvchi. Kirmagan odamda ishlar faqat brauzerda;
// kirsa — akkaunt bilan tenglashadi (lib/planner/sync.ts, /api/planner/*). Productionda yopiq (404) — ochish: PLANNER=1 (lib/nav-menu.ts).
import { notFound } from 'next/navigation';
import { isLang, P, PREFIX } from '@/lib/i18n/core';
import { pt } from '@/lib/planner/i18n';
import { PLANNER_ON } from '@/lib/nav-menu';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import Planner from '@/components/planner/Planner';
import '@/components/planner/planner.css';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang) || !PLANNER_ON) return {};
  return pageMeta({ title: pt(lang, 'Kun tartibim') + ' | eLink.uz', description: pt(lang, "Ishlaringizni tartiblang va o'z vaqtida bajaring"), canonical: SITE + PREFIX[lang] + '/planner/', alt: altOf('/planner/'), robots: 'noindex, nofollow', lang });
}

export default async function PlannerPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang) || !PLANNER_ON) notFound();
  const seo = await getSeo();
  return (
    <Shell lang={lang} active="planner" noFooter alt={altOf('/planner/')} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: pt(lang, 'Kun tartibim') }]}>
      <Planner lang={lang} />
    </Shell>
  );
}
