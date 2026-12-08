// Mavjud bo'lmagan kategoriya / resurs / qo'llanma — HTTP 404 (asl server bu yerda katalog ilovasini 404 bilan berardi)
import { lang as rootLang } from 'next/root-params';
import { isLang, P, UI, type Lang } from '@/lib/i18n/core';
import { getSeo } from '@/lib/server/seo-data';
import { navOf } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';

const TEXT: Record<Lang, [string, string]> = {
  uz: ['Sahifa topilmadi', "Bu manzil o'zgargan yoki o'chirilgan bo'lishi mumkin."],
  ru: ['Страница не найдена', 'Возможно, адрес изменился или страница удалена.'],
  en: ['Page not found', 'The address may have changed or the page was removed.'],
};

export default async function NotFound() {
  // headers() emas: u har bir sahifani dinamik qilib qo'yardi (not-found chegarasi hamma sahifada bor)
  const l = await rootLang();
  const lang: Lang = isLang(l) ? l : 'uz';
  const seo = await getSeo();
  const ui = UI[lang];
  return (
    <Shell lang={lang} active="" alt={{ uz: '/', ru: '/ru/', en: '/en/' }} nav={navOf(seo)}>
      <title>{`${TEXT[lang][0]} | eLink.uz`}</title>
      <h1>{TEXT[lang][0]}</h1>
      <p className="lead">{TEXT[lang][1]}</p>
      <p><a className="g-act" href={P(lang, '/')}><i className="fa-solid fa-house" aria-hidden="true" />{ui.home}</a> <a className="g-act" href={P(lang, '/kategoriya/')}><i className="fa-solid fa-border-all" aria-hidden="true" />{ui.allCats}</a></p>
    </Shell>
  );
}
