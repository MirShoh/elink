// Ulashilgan ro'yxat: /share-<id> (proxy → /uz/share/<id>/). Katalog ilovasi ochiladi, ro'yxatni SharedListPage ko'rsatadi.
import { isLang } from '@/lib/i18n/core';
import CatalogPage from '@/components/catalog/CatalogPage';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)
// id lar oldindan ma'lum emas (layout dynamicParams=false faqat tilga tegishli)
export const dynamicParams = true;

export default async function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  return <CatalogPage lang={isLang(lang) ? lang : 'uz'} shareId={id} />;
}
