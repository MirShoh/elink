// Matndagi sayt manzillarini (telegram.org/restore, https://my.gov.uz ...) bosiladigan havolaga aylantiradi.
// Faqat ma'lum domen oxirlari — oddiy so'zlar ("bo'lsa.") havola bo'lib qolmasin.
import type { ReactNode } from 'react';

const RE = /((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:uz|org|com|net|gov|ru|io|app|me|info)(?:\/[^\s,;()«»"]*)?)/gi;

export function Linkify({ text }: { text: string }): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of String(text || '').matchAll(RE)) {
    let s = m[0];
    const at = m.index ?? 0;
    if (at > 0 && /[a-z0-9@]/i.test(text[at - 1])) continue;   // email yoki so'z o'rtasi
    s = s.replace(/[.!?:]+$/, '');                          // gap oxiridagi nuqta havolaga kirmaydi
    out.push(text.slice(last, at));
    const href = /^https?:\/\//i.test(s) ? s : 'https://' + s;
    out.push(<a key={at} className="g-link" href={href} target="_blank" rel="noopener nofollow">{s.replace(/^https?:\/\//i, '')}</a>);
    last = at + s.length;
  }
  if (!out.length) return text;
  out.push(text.slice(last));
  return <>{out}</>;
}
