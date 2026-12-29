// /sponsor/?k=<maxfiy kalit> — homiy uchun hisobot: necha marta ko'rsatildi, necha marta bosildi, kunlik grafik, "Uzaytirish".
// Havolani admin beradi (Takliflar → "Hisobot havolasi"). Qidiruvga chiqmaydi (noindex), har ochilishda yangi raqamlar.
import { notFound } from 'next/navigation';
import { catName, isLang, P, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE, logoOf } from '@/lib/catalog-meta';
import Logo from '@/components/seo/Logo';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import { nameFromCode, nameFromKey, normCode, sponsorReport } from '@/lib/server/sponsor-report';
import Shell from '@/components/seo/Shell';
import SponsorRenew from '@/components/seo/SponsorRenew';
import { FEATURED_DAYS } from '@/lib/listing-plans';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ k?: string; c?: string }> };

const T = {
  uz: {
    loginH: 'Homiylik hisobotini ko\'rish', loginP: "eLink jamoasi bergan 8 belgili hisobot kodini kiriting — resursingiz necha marta ko'rsatilgani va bosilganini ko'rasiz.",
    codeL: 'Hisobot kodi', codeBtn: 'Hisobotni ochish', codeBad: "Kod noto'g'ri. Tekshirib qayta kiriting — masalan: ABCD-EFGH.", codeHelp: "Kod yo'qmi? Uni homiylik to'lovidan keyin eLink jamoasi yuboradi.",
    title: 'Homiylik hisoboti', crumb: 'Hisobot', bad: "Hisobot havolasi noto'g'ri yoki eskirgan. eLink jamoasidan yangi havola so'rang.",
    home: 'Bosh sahifa + bo\'lim tepasi', cat: "Bo'lim tepasi", active: (n: number, d: string) => `Faol — ${d} gacha (${n} kun qoldi)`,
    ended: (d: string) => `Muddati tugagan (${d})`, none: 'Hozir homiylik yo\'q — oxirgi 30 kun ko\'rsatilgan',
    views: "Ko'rdi", clicks: "Saytingizga o'tdi", ctr: 'Bosish ulushi', noViews: "ko'rishlar hali sanalmayapti",
    viewsS: "kishi resursingizni ko'rdi", clicksS: 'kishi havolani bosdi', ctrS: (n: string) => `har 100 kishidan ~${n} tasi bosgan`,
    sum: (d: number, v: string, c: string) => <>So'nggi <b>{d} kunda</b> resursingizni <b>{v} kishi</b> ko'rdi va <b>{c} kishi</b> saytingizga o'tdi.</>,
    sumC: (d: number, c: string) => <>So'nggi <b>{d} kunda</b> <b>{c} kishi</b> saytingizga o'tdi.</>,
    prog: (a: number) => `Homiylik muddati: ${a}-kun / ${FEATURED_DAYS}`, left: (n: number) => `${n} kun qoldi`,
    chart: "Har kuni: necha kishi ko'rdi va bosdi", total: 'jami', legendV: "ko'rdi", legendC: 'bosdi', rowV: "Ko'rdi", rowC: "saytga o'tdi", best: (d: string, n: string) => `eng ko'p: ${d} — ${n}`, tap: "Ustunga bosing yoki sichqonchani olib boring — o'sha kun soni chiqadi", period: (a: string, b: string) => `${a} — ${b}`,
    renewH: "Natija yoqdimi?", renewP: "Muddat tugashidan oldin uzaytirsangiz, resurs tepadan tushmaydi.", renew: 'Uzaytirish',
    open: "Resurs sahifasi", demo: "Namuna ma'lumot (lokal ko'rinish) — haqiqiy raqamlar serverda chiqadi.",
    note: "Ko'rdi — resurs kartasi ekranda chiqqan (1 brauzer kuniga 1 marta). O'tdi — saytingiz havolasi bosilgan. Robotlar sanalmaydi.",
  },
  ru: {
    loginH: 'Отчёт о спонсорстве', loginP: 'Введите 8-значный код отчёта от команды eLink — увидите, сколько раз ваш ресурс показали и сколько раз по нему перешли.',
    codeL: 'Код отчёта', codeBtn: 'Открыть отчёт', codeBad: 'Код неверный. Проверьте и введите снова — например: ABCD-EFGH.', codeHelp: 'Нет кода? Команда eLink присылает его после оплаты спонсорства.',
    title: 'Отчёт о спонсорстве', crumb: 'Отчёт', bad: 'Ссылка на отчёт неверна или устарела. Запросите новую у команды eLink.',
    home: 'Главная + верх раздела', cat: 'Верх раздела', active: (n: number, d: string) => `Активно — до ${d} (осталось ${n} дн.)`,
    ended: (d: string) => `Срок истёк (${d})`, none: 'Сейчас спонсорства нет — показаны последние 30 дней',
    views: 'Увидели', clicks: 'Перешли на сайт', ctr: 'Доля переходов', noViews: 'показы пока не считаются',
    viewsS: 'человек увидели ваш ресурс', clicksS: 'человек открыли ссылку', ctrS: (n: string) => `~${n} из каждых 100 человек`,
    sum: (d: number, v: string, c: string) => <>За последние <b>{d} дн.</b> ваш ресурс увидели <b>{v} чел.</b>, а <b>{c} чел.</b> перешли на ваш сайт.</>,
    sumC: (d: number, c: string) => <>За последние <b>{d} дн.</b> на ваш сайт перешли <b>{c} чел.</b></>,
    prog: (a: number) => `Срок спонсорства: день ${a} из ${FEATURED_DAYS}`, left: (n: number) => `осталось ${n} дн.`,
    chart: 'Каждый день: сколько увидели и перешли', total: 'всего', legendV: 'увидели', legendC: 'перешли', rowV: 'Увидели', rowC: 'перешли на сайт', best: (d: string, n: string) => `максимум: ${d} — ${n}`, tap: 'Нажмите на столбец или наведите курсор — появится число за день', period: (a: string, b: string) => `${a} — ${b}`,
    renewH: 'Понравился результат?', renewP: 'Продлите до окончания срока — ресурс останется наверху без перерыва.', renew: 'Продлить',
    open: 'Страница ресурса', demo: 'Пример данных (локальный просмотр) — реальные цифры будут на сервере.',
    note: 'Увидели — карточка ресурса появилась на экране (1 браузер раз в день). Перешли — открыта ссылка на ваш сайт. Роботы не учитываются.',
  },
  en: {
    loginH: 'Sponsorship report', loginP: 'Enter the 8-character report code from the eLink team to see how many times your resource was shown and clicked.',
    codeL: 'Report code', codeBtn: 'Open report', codeBad: 'That code is wrong. Check it and try again — e.g. ABCD-EFGH.', codeHelp: 'No code? The eLink team sends it after the sponsorship payment.',
    title: 'Sponsorship report', crumb: 'Report', bad: 'This report link is invalid or outdated. Ask the eLink team for a new one.',
    home: 'Homepage + top of category', cat: 'Top of category', active: (n: number, d: string) => `Active — until ${d} (${n} days left)`,
    ended: (d: string) => `Ended (${d})`, none: 'No active sponsorship — showing the last 30 days',
    views: 'Saw it', clicks: 'Visited your site', ctr: 'Click rate', noViews: 'impressions not counted yet',
    viewsS: 'people saw your resource', clicksS: 'people clicked the link', ctrS: (n: string) => `~${n} out of every 100 people`,
    sum: (d: number, v: string, c: string) => <>In the last <b>{d} days</b>, <b>{v} people</b> saw your resource and <b>{c} people</b> visited your site.</>,
    sumC: (d: number, c: string) => <>In the last <b>{d} days</b>, <b>{c} people</b> visited your site.</>,
    prog: (a: number) => `Sponsorship: day ${a} of ${FEATURED_DAYS}`, left: (n: number) => `${n} days left`,
    chart: 'Each day: how many saw it and clicked', total: 'total', legendV: 'saw', legendC: 'clicked', rowV: 'Saw it', rowC: 'visited site', best: (d: string, n: string) => `best day: ${d} — ${n}`, tap: 'Tap or hover a bar to see that day\'s number', period: (a: string, b: string) => `${a} — ${b}`,
    renewH: 'Happy with the results?', renewP: 'Renew before it ends and your resource stays on top without a break.', renew: 'Renew',
    open: 'Resource page', demo: 'Sample data (local preview) — real numbers appear on the server.',
    note: 'Saw it — the resource card appeared on screen (1 browser once a day). Visited — your site link was opened. Bots are not counted.',
  },
} satisfies Record<Lang, unknown>;

const fmtDate = (d: string, lang: Lang) => new Date(d + 'T00:00:00Z').toLocaleDateString(lang === 'uz' ? 'uz-Latn-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const num = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMeta({ title: `${T[lang].title} | eLink.uz`, description: T[lang].title, canonical: SITE + PREFIX[lang] + '/sponsor/', alt: altOf('/sponsor/'), robots: 'noindex, nofollow', lang });
}

export default async function SponsorPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { k = '', c = '' } = await searchParams;
  const t = T[lang];
  const seo = await getSeo();
  const name = k ? nameFromKey(k) : c ? await nameFromCode(c) : null;
  const r = name ? await sponsorReport(name) : null;
  const shell = (body: React.ReactNode) => (
    <Shell lang={lang} active="" alt={altOf('/sponsor/')} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: t.crumb }]}>{body}</Shell>);
  // Kod/kalit yo'q yoki noto'g'ri — kod kiritish oynasi (GET forma: ?c=KOD)
  if (!r) return shell(
    <form className="spr-login card" method="get" action={P(lang, '/sponsor/')}>
      <span className="spr-lock" aria-hidden="true"><i className="fa-solid fa-chart-column" /></span>
      <h1>{t.loginH}</h1>
      <p>{t.loginP}</p>
      {k ? <p className="spr-err" role="alert"><i className="fa-solid fa-circle-exclamation" aria-hidden="true" />{t.bad}</p>
        : c ? <p className="spr-err" role="alert"><i className="fa-solid fa-circle-exclamation" aria-hidden="true" />{t.codeBad}</p> : null}
      <label htmlFor="sprCode">{t.codeL}</label>
      <input id="sprCode" name="c" defaultValue={c ? normCode(c).replace(/^(.{4})(.+)$/, '$1-$2') : ''} placeholder="ABCD-EFGH" maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} required autoFocus />
      <button type="submit" className="spr-go"><i className="fa-solid fa-unlock-keyhole" aria-hidden="true" />{t.codeBtn}</button>
      <small>{t.codeHelp}</small>
    </form>);

  const h = (() => { try { return new URL(r.item.u).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const max = Math.max(1, ...r.rows.map(x => Math.max(x.views, x.clicks)));
  const status = r.active ? t.active(r.daysLeft, fmtDate(r.until!, lang)) : r.until ? t.ended(fmtDate(r.until, lang)) : t.none;
  const ctr = r.views ? (r.clicks / r.views * 100) : null;
  const nDays = r.rows.length;
  const few = nDays <= 14;
  const step = Math.max(1, Math.ceil(nDays / 6));           // pastda ~6 ta sana
  const topV = Math.max(1, ...r.rows.map(x => x.views));
  const topC = Math.max(1, ...r.rows.map(x => x.clicks));
  const cy = (n: number) => 6 + n / topC * 80;               // chiziq balandligi, % (pastdan) — ustunlar bilan bir maydonda                                  // kam kun — har ustun ustida son va ostida sana
  const dayN = Math.max(1, FEATURED_DAYS - r.daysLeft + 1); // homiylikning nechanchi kuni
  return shell(<>
    <div className="spr-head card">
      <Logo h={h} logo={logoOf(r.item)} sz={128} px={56} className="spr-logo" />
      <div className="spr-ht">
        <p className="spr-kicker">{t.title}</p>
        <h1>{r.item.n}</h1>
        <p className="spr-meta"><span className={'spr-st' + (r.active ? ' on' : '')}><i className={'fa-solid ' + (r.active ? 'fa-circle-check' : 'fa-clock')} aria-hidden="true" />{status}</span>
          {r.until ? <span className="spr-tier"><i className={'fa-solid ' + (r.home ? 'fa-house' : 'fa-arrow-up')} aria-hidden="true" />{r.home ? t.home : t.cat}</span> : null}
          {r.catName ? <span className="spr-cat">{catName(r.catId, r.catName, lang)}</span> : null}</p>
        {r.active ? <div className="spr-prog">
          <div className="spr-prog-t"><span>{t.prog(dayN)}</span><b>{t.left(r.daysLeft)}</b></div>
          <div className="spr-prog-bar"><i style={{ width: `${Math.min(100, dayN / FEATURED_DAYS * 100)}%` }} /></div>
        </div> : null}
      </div>
    </div>
    {r.demo ? <p className="note"><i className="fa-solid fa-flask" aria-hidden="true" /><span>{t.demo}</span></p> : null}
    {/* Oddiy tilda xulosa — raqamlarni o'qimasdan ham tushunarli bo'lsin */}
    <p className="spr-sum card"><i className="fa-solid fa-lightbulb" aria-hidden="true" /><span>{r.views == null ? t.sumC(nDays, num(r.clicks)) : t.sum(nDays, num(r.views), num(r.clicks))}</span></p>
    <div className="spr-stats">
      <div className="spr-stat card"><span><i className="fa-solid fa-eye" aria-hidden="true" />{t.views}</span><b>{r.views == null ? '—' : num(r.views)}</b><small>{r.views == null ? t.noViews : t.viewsS}</small></div>
      <div className="spr-stat card c"><span><i className="fa-solid fa-arrow-pointer" aria-hidden="true" />{t.clicks}</span><b>{num(r.clicks)}</b><small>{t.clicksS}</small></div>
      <div className="spr-stat card"><span><i className="fa-solid fa-percent" aria-hidden="true" />{t.ctr}</span><b>{ctr == null ? '—' : ctr.toFixed(1) + '%'}</b><small>{ctr == null ? '\u00a0' : t.ctrS(String(Math.max(1, Math.round(ctr))))}</small></div>
    </div>
    <section className="spr-chart card" aria-label={t.chart}>
      <div className="spr-ch-h"><h2>{t.chart}</h2>{few ? <span className="spr-leg"><i className="v" />{t.legendV}<i className="c" />{t.legendC}</span>
        : <span className="spr-leg">{r.views != null ? <><i className="v" />{t.legendV}</> : null}<i className="c ln" />{t.rowC}</span>}</div>
      {few ? <div className="spr-bars few">{r.rows.map(x => (
        <div key={x.day} className="spr-day" title={`${fmtDate(x.day, lang)}: ${x.views} ${t.legendV}, ${x.clicks} ${t.legendC}`}>
          <div className="spr-pair">
            {r.views != null ? <div className="spr-col v"><em>{num(x.views)}</em><i style={{ height: `${x.views / max * 100}%` }} /></div> : null}
            <div className="spr-col c"><em>{num(x.clicks)}</em><i style={{ height: `${x.clicks / max * 100}%` }} /></div>
          </div>
          <span className="spr-d">{fmtDate(x.day, lang)}</span>
        </div>))}</div>
      : <>
        {/* Ko'p kun — bitta grafik: ustun = ko'rganlar, to'q sariq chiziq = saytga o'tganlar (o'z o'lchamida, aks holda ko'rinmay qoladi).
            Ustunga bosilsa/olib borilsa — o'sha kunning ikkala soni */}
        <div className="spr-combo">
          <div className="spr-line">{r.rows.map((x, i) => (
            <div key={x.day} className="spr-cell" tabIndex={0} aria-label={`${fmtDate(x.day, lang)}: ${x.views} ${t.legendV}, ${x.clicks} ${t.legendC}`}>
              {r.views != null ? <i style={{ height: `${Math.max(2, x.views / topV * 100)}%` }} /> : null}
              <span className="spr-dot" style={{ bottom: `${cy(x.clicks)}%` }} />
              <em><small>{fmtDate(x.day, lang)}</small>{r.views != null ? <span><i className="v" />{num(x.views)} {t.legendV}</span> : null}<span><i className="c" />{num(x.clicks)} {t.legendC}</span></em>
            </div>))}</div>
          <svg className="spr-curve" viewBox={`0 0 ${nDays * 10} 100`} preserveAspectRatio="none" aria-hidden="true">
            <polyline points={r.rows.map((x, i) => `${i * 10 + 5},${100 - cy(x.clicks)}`).join(' ')} />
          </svg>
        </div>
        <div className="spr-dates">{r.rows.map((x, i) => <span key={x.day}>{i % step === 0 || i === nDays - 1 ? fmtDate(x.day, lang) : ''}</span>)}</div>
        <p className="spr-tap">{t.tap}</p>
      </>}
    </section>
    <div className="spr-cta card">
      <div><b>{t.renewH}</b><p>{t.renewP}</p></div>
      <div className="spr-btns"><SponsorRenew name={r.item.n} url={r.item.u} label={t.renew} />
        {r.slug ? <a className="g-act" href={P(lang, `/r/${r.slug}/`)}>{t.open}</a> : null}</div>
    </div>
    <p className="spr-note">{t.note}</p>
  </>);
}
