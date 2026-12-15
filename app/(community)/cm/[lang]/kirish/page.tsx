// Community kirish sahifasi: community.elink.uz/kirish/ (o'z dizayni). elink.uz/kirish/ o'zgarmaydi.
import type { Metadata } from 'next';
import '@fortawesome/fontawesome-free/css/brands.min.css';
import { isLang, type Lang } from '@/lib/i18n/core';
import { t } from '@/components/auth/texts';
import { ct } from '@/lib/community/texts';
import CmLogin from '@/components/community/CmLogin';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${t(l, 'title')} — ${ct(l, 'brand')}`, robots: 'noindex' };
}

export default async function CmLoginPage({ params }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  return <main id="main" className="main main-wide"><CmLogin lang={lang} /></main>;
}
