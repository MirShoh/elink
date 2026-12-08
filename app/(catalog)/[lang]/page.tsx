// Katalog bosh sahifasi: / (uz), /ru/, /en/
import { isLang } from '@/lib/i18n/core';
import CatalogPage from '@/components/catalog/CatalogPage';

// Katalog (admin o'zgarishlari) va qo'llanmalar 5 daqiqada bir yangilanadi
export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <CatalogPage lang={isLang(lang) ? lang : 'uz'} />;
}
