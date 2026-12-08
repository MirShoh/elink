// Kichik umumiy bo'laklar: tasdiqlangan belgi, qidiruv so'zini ajratib ko'rsatish (asl hl()), til almashtirgich
import type { ReactNode } from 'react';
import { escRe } from '@/lib/catalog/util';
import type { Lang } from '@/lib/i18n/core';

/** Qidiruv so'zini <mark> bilan ajratadi (asl hl(): matn xavfsiz chiqadi) */
export function hl(s: unknown, q: string): ReactNode {
  const str = s == null ? '' : String(s);
  if (!q || !str) return str;
  const parts = str.split(new RegExp(`(${escRe(String(q))})`, 'gi'));
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

export function Verified({ title }: { title: string }) {
  return (
    <span className="verified-icon" title={title}><svg width="16" height="16" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.477-1.044.507-1.68.135-.636.08-1.3-.144-1.9.587-.274 1.087-.705 1.443-1.245.356-.54.555-1.17.574-1.817z" fill="#1D9BF0" /><path d="M9.662 14.854l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246-5.683 6.206z" fill="white" /></svg></span>
  );
}

/** UZ / RU / EN (data-lang — tanlov eslab qolinadi, layout dagi skript) */
export function LangSwitch({ lang, small }: { lang: Lang; small?: boolean }) {
  return (
    <nav className={small ? 'lang-sw lang-sw-sm' : 'lang-sw '} aria-label="Til / Язык / Language">
      <a href="/" hrefLang="uz" data-lang="uz" className={lang === 'uz' ? 'on' : undefined}>UZ</a>
      <a href="/ru/" hrefLang="ru" data-lang="ru" className={lang === 'ru' ? 'on' : undefined}>RU</a>
      <a href="/en/" hrefLang="en" data-lang="en" className={lang === 'en' ? 'on' : undefined}>EN</a>
    </nav>
  );
}

/** Tashqi havolani yangi oynada ochish (asl window.open(url,'_blank','noopener,noreferrer')) */
export const openUrl = (url: string) => { window.open(url, '_blank', 'noopener,noreferrer'); };
