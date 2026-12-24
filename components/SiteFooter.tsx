// Rasmiy footer (pastki qism) — bosh sahifa va statik sahifalarda bir xil. Uslublar: styles/seo.css va styles/catalog.css dagi "ft-" bloki.
import type { ReactNode } from 'react';
import { UI, P, type Lang } from '@/lib/i18n/core';

// Rasmiy pastki qism (footer) matnlari — tinch, bir rangli; user so'rovi 2026-12-21
const FT = {
  uz: { about: "O'zbekiston uchun foydali sayt va ilovalar — bitta joyda. Tekshirilgan havolalar, qo'llanmalar va tavsiyalar.", cat: 'Katalog', home: 'Bosh sahifa', part: 'Hamkorlik', report: 'Homiylik hisoboti', contact: 'Aloqa', terms: 'Foydalanish shartlari', rights: 'Barcha huquqlar himoyalangan.' },
  ru: { about: 'Полезные сайты и приложения для Узбекистана — в одном месте. Проверенные ссылки, инструкции и рекомендации.', cat: 'Каталог', home: 'Главная', part: 'Сотрудничество', report: 'Отчёт спонсора', contact: 'Контакты', terms: 'Условия использования', rights: 'Все права защищены.' },
  en: { about: 'Useful websites and apps for Uzbekistan — in one place. Checked links, how-to guides and picks.', cat: 'Catalog', home: 'Home', part: 'Partnership', report: 'Sponsor report', contact: 'Contact', terms: 'Terms of use', rights: 'All rights reserved.' },
} satisfies Record<Lang, Record<string, string>>;

/** Saytning rasmiy pastki qismi: bosh sahifa (katalog ilovasi) va statik sahifalar uchun bitta.
 *  suggest — "Resurs taklif qilish" tugmasi (har ilovada o'z oynasini ochadi), guides — "Qanday qilinadi?" havolasi, more — qo'shimcha qator (bosh sahifada: barcha qo'llanma/kategoriya havolalari). */
export default function SiteFooter({ lang, total, suggest, guides, more }: { lang: Lang; total: number; suggest: ReactNode; guides?: ReactNode; more?: ReactNode }) {
  const u = UI[lang], t = FT[lang];
  return (
    <footer className="ft">
      <div className="ft-in">
      <div className="ft-top">
        <div className="ft-brand">
          <div className="ft-head">
            <a className="ft-logo" href={P(lang, '/')}><img src="/images/eLink_Logo-128.png" alt="" width={36} height={36} /><b>e<span>Link</span></b></a>
            <span className="ft-count"><b>{total.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')}</b>{u.resources}</span>
          </div>
          <p>{t.about}</p>
        </div>
        <nav className="ft-col" aria-label={t.cat}><b>{t.cat}</b>
          <a href={P(lang, '/')}>{t.home}</a><a href={P(lang, '/category/')}>{u.allCats}</a>{guides ?? <a href={P(lang, '/how-to/')}>{u.guides}</a>}
        </nav>
        <nav className="ft-col" aria-label={t.part}><b>{t.part}</b>
          <a href={P(lang, '/advertise/')}>{u.advertise}</a>{suggest}<a href={P(lang, '/sponsor/')} rel="nofollow">{t.report}</a>
        </nav>
        <nav className="ft-col" aria-label={t.contact}><b>{t.contact}</b>
          <a href="mailto:support@elink.uz"><i className="fa-regular fa-envelope" aria-hidden="true" />support@elink.uz</a>
          <a href="https://community.elink.uz/"><i className="fa-solid fa-users" aria-hidden="true" />Community</a>
          <a href={P(lang, '/terms/')}>{t.terms}</a>
        </nav>
      </div>
      <div className="ft-bot"><span>© {new Date().getFullYear()} eLink.uz — {u.footer}. {t.rights}</span>{more}</div>
      </div>
    </footer>
  );
}

