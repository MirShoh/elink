// /kirish/ — yagona Elink akkauntiga kirish (Telegram, Google). Sahifa hamma uchun bir xil (keshlanadi),
// kim kirganini LoginPanel /api/auth/me dan oladi. Qidiruv tizimlariga ko'rsatilmaydi.
import { notFound } from 'next/navigation';
import '@fortawesome/fontawesome-free/css/brands.min.css';
import { isLang, LANGS, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import LoginPanel from '@/components/auth/LoginPanel';
import { t } from '@/components/auth/texts';
import { prebuildParams } from '@/lib/server/static-params';

export const revalidate = 86400;
export function generateStaticParams() { return prebuildParams(() => LANGS.map(lang => ({ lang }))); }

type Props = { params: Promise<{ lang: string }> };
const PATH = '/kirish/';

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMeta({
    title: t(lang, 'title') + ' | eLink.uz', description: t(lang, 'lead'), canonical: SITE + PREFIX[lang] + PATH,
    alt: altOf(PATH), lang: lang as Lang, robots: 'noindex, follow',
  });
}

export default async function LoginPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const seo = await getSeo();
  return (
    <Shell lang={lang} active="" alt={altOf(PATH)} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: '/' }, { label: t(lang, 'title') }]}>
      <LoginPanel lang={lang} />
    </Shell>
  );
}
