'use client';
// Statik sahifalardagi uzun ro'yxatlar (chap menyu kategoriyalari, "Boshqa kategoriyalar", resurs kartalari) — ixcham shaklda.
// Sabab: server komponentdagi har <a>/<i>/<span> sahifa ichidagi RSC ma'lumotida to'liq daraxt bo'lib takrorlanardi
// (menyu qatori ~280 bayt, karta ~900 bayt; menyu esa "sahifa topilmadi" chegarasi uchun yana bir marta). Endi server
// faqat qisqa massiv yuboradi, belgilash shu yerda chiziladi — HTML va ko'rinish avvalgidek, bir xil.
import { useEffect } from 'react';
import { favicon } from '@/lib/catalog-meta';
import { countSponsorViews } from '@/lib/sponsor-views';

/** [kategoriya id, manzil so'zi (kodlangan), ikonka, nomi, soni] */
export type SbRow = [string, string, string, string, number];

/** Chap menyudagi kategoriyalar (Shell → Sidebar); base = P(lang, '/category/') */
export function SbCats({ base, rows, active }: { base: string; rows: SbRow[]; active: string }) {
  return <>{rows.map(([id, slug, icon, label, count]) => {
    const on = active === 'cat:' + id;
    return (
      <a key={id} className={'sb-item' + (on ? ' on' : '')} href={`${base}${slug}/`} aria-current={on ? 'page' : undefined} title={label}>
        <i className={'fa-solid ' + icon} aria-hidden="true" /><span>{label}</span><em>{count}</em>
      </a>
    );
  })}</>;
}

/** [kategoriya id, slug, ikonka, nomi, soni] */
export type CatRow = [string, string, string, string, number];

/** "Boshqa kategoriyalar" / "Katalog bo'limlari"; base = P(lang, '/category/') */
export function CatList({ base, rows }: { base: string; rows: CatRow[] }) {
  return (
    <ul className="cats">
      {rows.map(([id, slug, icon, label, count]) => (
        <li key={id}><a href={`${base}${slug}/`}><i className={'fa-solid ' + icon} aria-hidden="true" />{label} <span className="h">{count}</span></a></li>
      ))}
    </ul>
  );
}

/** [resurs slug, nomi, tavsif, domen, teglar, sayt manzili, qo'llanma slug] — bo'sh qism = '' */
/** [slug, nom, tavsif, host, teglar, manzil, qo'llanma, "Yangi" eslatmasi, homiy ('1'), yopilgan belgisi matni ('!' bilan boshlansa — endi yopiladi)] */
export type CardRow = [string, string, string, string, string, string, string, string?, string?, string?];

/** Resurs kartalari (<ul className="res"> ichida): karta → resurs sahifasi, burchakdagi tugma → saytning o'zi.
 *  rBase = P(lang, '/r/'), gBase = P(lang, '/how-to/') */
export function Cards({ rows, rBase, gBase, openSite, guides, newBadge, spBadge }: { rows: CardRow[]; rBase: string; gBase: string; openSite: string; guides: string; newBadge?: string; spBadge?: string }) {
  const spKey = rows.filter(r => r[8]).map(r => r[1]).join('\n');
  useEffect(() => { if (spKey) countSponsorViews(spKey.split('\n')); }, [spKey]);
  return <>{rows.map(([slug, name, desc, h, tags, u, guide, news, sp, cl]) => (
    <li key={slug} className={'rc card' + (cl && cl[0] !== '!' ? ' is-cl' : sp ? ' is-sp' : news ? ' is-new' : '')}>
      <a className="rc-main" href={`${rBase}${slug}/`}>
        <span className="rh"><img className="logo-img" src={favicon(h)} alt="" width={36} height={36} loading="lazy" /><strong>{name}</strong>{sp ? <span className="rc-sp"><i className="fa-solid fa-star" aria-hidden="true" />{spBadge}</span> : null}{cl ? <span className={'rc-cl' + (cl[0] === '!' ? ' soon' : '')}>{cl.replace(/^!/, '')}</span> : null}{news ? <span className="rc-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{newBadge}</span> : null}</span>
        {news ? <span className="rc-news">{news}</span> : null}
        {desc ? <p>{desc}</p> : null}
        <span className="h">{h}{tags ? <> · <span className="tags">{tags}</span></> : null}</span>
      </a>
      {cl && cl[0] !== '!' ? null : <a className="rc-ext" href={u} target="_blank" rel={sp ? 'sponsored noopener' : 'noopener'} aria-label={`${openSite}: ${name}`} title={openSite}><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a>}
      {guide ? <a className="rc-g" href={`${gBase}${guide}/`}><i className="fa-solid fa-book-open" aria-hidden="true" />{guides}</a> : null}
    </li>
  ))}</>;
}
