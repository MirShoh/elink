// "Qanday qilinadi?" — chap menyuda ajralib turadigan karta. Katalog menyusi ham, statik sahifalar menyusi ham shuni chizadi.
import type { Lang } from '@/lib/i18n/core';
import '@/styles/guide-card.css';

const T = {
  uz: { title: 'Qanday qilinadi?', sub: (n: number) => `${n} ta qo'llanma` },
  ru: { title: 'Как сделать?', sub: (n: number) => `Инструкций: ${n}` },
  en: { title: 'How-to guides', sub: (n: number) => `${n} guides` },
};

export default function GuideCard({ lang, href, n, on = false }: { lang: Lang; href: string; n: number; on?: boolean }) {
  const t = T[lang];
  return (
    <a className={'gd-card' + (on ? ' on' : '')} href={href} title={t.title} aria-current={on ? 'page' : undefined}>
      <span className="ic"><i className="fa-solid fa-book-open" aria-hidden="true" /></span>
      <span className="tx"><b>{t.title}</b>{n ? <small>{t.sub(n)}</small> : null}</span>
      <i className="go fa-solid fa-chevron-right" aria-hidden="true" />
    </a>
  );
}
