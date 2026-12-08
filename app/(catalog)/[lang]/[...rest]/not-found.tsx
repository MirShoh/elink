// 404: katalog ilovasi (til — root layout parametri). [lang]/ da emas, shu segmentda — aks holda bu
// chegara (katalog ma'lumotlari bilan) har bir katalog sahifasiga qo'shilib ketardi.
import { lang as rootLang } from 'next/root-params';
import { isLang, type Lang } from '@/lib/i18n/core';
import CatalogPage from '@/components/catalog/CatalogPage';

export default async function NotFound() {
  const l = await rootLang();
  const lang: Lang = isLang(l) ? l : 'uz';
  // 404 sahifasi brauzerda chiziladi (skript u yerda ishlamaydi)
  return <CatalogPage lang={lang} pending={false} />;
}
