// /advertise/ — "Reklama beruvchilar uchun": auditoriya raqamlari (oxirgi 30 kun), tariflar, qanday ishlaydi, savollar.
// Raqamlar bazadan (33.6 get_ad_stats), soatiga bir marta yangilanadi; baza javob bermasa — faqat katalog hajmi.
import { notFound } from 'next/navigation';
import { catName, isLang, P, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import { adStats } from '@/lib/server/sponsor-report';
import { visitDays } from '@/lib/server/visit-stats';
import VisitChart from '@/components/widgets/VisitChart';
import { PLAN_TEXT, type ListingPlan } from '@/lib/listing-plans';
import NyDecor from '@/components/shared/NyDecor';
import Price from '@/components/shared/Price';
import { SALE_TEXT } from '@/lib/sale';
import Shell from '@/components/seo/Shell';
import AdvertiseCta from '@/components/seo/AdvertiseCta';
import AdvertisePlan from '@/components/seo/AdvertisePlan';

export const revalidate = 3600;
type Props = { params: Promise<{ lang: string }> };

const T = {
  uz: {
    title: 'Reklama beruvchilar uchun', crumb: 'Reklama', kicker: 'eLink · reklama',
    h1: "Saytingizni kerakli odamlar ko'rsin",
    lead: "eLink — O'zbekistondagi foydali sayt va ilovalar katalogi. Odamlar bu yerga aynan nima ishlatishni tanlash uchun kiradi — resursingizni ularning ko'z o'ngiga qo'ying.",
    cta: 'Resursni tepaga chiqarish', pick: 'Shu tarifni tanlash',
    statsH: 'Auditoriya', vTotal: 'jami tashrifchi', v30: 'tashrifchi oxirgi 30 kunda', cTotal: "saytlarga o'tish (jami)", resources: 'resurs katalogda', cats: (n: number) => `${n} ta bo'limda`,
    demo: "Namuna raqamlar (lokal ko'rinish).",
    live: 'Jonli · har soat yangilanadi',
    perDay: (n: string) => `kuniga ~${n} kishi`, since: 'sayt ochilganidan beri', c30: (n: string) => `oxirgi 30 kunda: ${n}`,
    plansH: 'Tariflar', perMonth: '30 kun', usdNote: (u: string) => `xorijdan: ${u}`,
    howH: 'Qanday ishlaydi', how: [
      ['fa-hand-pointer', 'Tanlang', "Saytingizni yozing va tarifni tanlang."],
      ['fa-credit-card', "To'lang", "Bog'lanib, to'lov yo'lini aytamiz. Rad etilsa — pul qaytadi."],
      ['fa-arrow-up', 'Tepada', "12–24 soatda \"Homiy\" belgisi bilan 30 kunga tepaga chiqadi."],
      ['fa-chart-column', 'Hisobot', "Ko'rishlar va bosishlarni kunma-kun kuzatasiz."],
    ],
    topH: "Eng ko'p bosiladigan bo'limlar", topNote: "oxirgi 30 kundagi saytga o'tishlar bo'yicha",
    faqH: 'Savollar', faq: [
      ['Reklama ekanligi ko\'rinadimi?', "Ha. Pullik joylar doim \"Homiy\" deb belgilanadi va havolalarida rel=\"sponsored\" bo'ladi — bu foydalanuvchilar va qidiruv tizimlari oldida halol."],
      ['Joylar cheklanganmi?', "Ha: har bo'limda ko'pi bilan 3 ta, bosh sahifada 4 ta homiy. Joy band bo'lsa, eng yaqin bo'sh sanani taklif qilamiz."],
      ['Qanday saytlar qabul qilinmaydi?', "Firibgarlik, qimor, kattalar uchun kontent, noqonuniy xizmatlar va ishlamaydigan saytlar. Bunday holatda to'lov olinmaydi yoki qaytariladi."],
      ['Muddat tugagach nima bo\'ladi?', "Resurs katalogda qoladi, faqat tepadagi joy va \"Homiy\" belgisi olib tashlanadi. Hisobot sahifasidan bir tugma bilan uzaytirish mumkin."],
    ],
    terms: "Batafsil shartlar", contact: 'Savol bormi? Yozing:',
  },
  ru: {
    title: 'Рекламодателям', crumb: 'Реклама', kicker: 'eLink · реклама',
    h1: 'Пусть ваш сайт увидят нужные люди',
    lead: 'eLink — каталог полезных сайтов и приложений Узбекистана. Сюда приходят, чтобы выбрать, чем пользоваться, — поставьте свой ресурс прямо перед ними.',
    cta: 'Поднять ресурс наверх', pick: 'Выбрать этот тариф',
    statsH: 'Аудитория', vTotal: 'посетителей всего', v30: 'посетителей за 30 дней', cTotal: 'переходов на сайты (всего)', resources: 'ресурсов в каталоге', cats: (n: number) => `в ${n} разделах`,
    demo: 'Пример цифр (локальный просмотр).',
    live: 'Живые данные · обновляются каждый час',
    perDay: (n: string) => `~${n} человек в день`, since: 'с момента запуска сайта', c30: (n: string) => `за 30 дней: ${n}`,
    plansH: 'Тарифы', perMonth: '30 дней', usdNote: (u: string) => `из-за рубежа: ${u}`,
    howH: 'Как это работает', how: [
      ['fa-hand-pointer', 'Выберите', 'Укажите сайт и выберите тариф.'],
      ['fa-credit-card', 'Оплатите', 'Подскажем способ оплаты. Не прошёл модерацию — вернём деньги.'],
      ['fa-arrow-up', 'Наверху', 'За 12–24 часа — наверху с пометкой «Спонсор» на 30 дней.'],
      ['fa-chart-column', 'Отчёт', 'Показы и переходы по дням по личной ссылке.'],
    ],
    topH: 'Самые кликабельные разделы', topNote: 'по переходам на сайты за последние 30 дней',
    faqH: 'Вопросы', faq: [
      ['Видно, что это реклама?', 'Да. Платные места всегда помечены «Спонсор», а ссылки имеют rel="sponsored" — честно и для людей, и для поисковиков.'],
      ['Места ограничены?', 'Да: до 3 спонсоров в разделе и до 4 на главной. Если мест нет, предложим ближайшую свободную дату.'],
      ['Какие сайты не принимаются?', 'Мошенничество, азартные игры, контент для взрослых, незаконные услуги и неработающие сайты. В этом случае оплата не берётся или возвращается.'],
      ['Что после окончания срока?', 'Ресурс остаётся в каталоге, убираются только место наверху и пометка «Спонсор». Продлить можно одной кнопкой на странице отчёта.'],
    ],
    terms: 'Подробные условия', contact: 'Есть вопрос? Пишите:',
  },
  en: {
    title: 'Advertise on eLink', crumb: 'Advertise', kicker: 'eLink · advertising',
    h1: 'Get your site in front of the right people',
    lead: 'eLink is a catalog of useful sites and apps for Uzbekistan. People come here to choose what to use — put your resource right in front of them.',
    cta: 'Promote a resource', pick: 'Choose this plan',
    statsH: 'Audience', vTotal: 'visitors in total', v30: 'visitors in the last 30 days', cTotal: 'clicks to sites (total)', resources: 'resources in the catalog', cats: (n: number) => `in ${n} categories`,
    demo: 'Sample numbers (local preview).',
    live: 'Live · updated hourly',
    perDay: (n: string) => `~${n} people a day`, since: 'since the site launched', c30: (n: string) => `last 30 days: ${n}`,
    plansH: 'Plans', perMonth: '30 days', usdNote: (u: string) => `local price: ${u}`,
    howH: 'How it works', how: [
      ['fa-hand-pointer', 'Choose', 'Enter your site and pick a plan.'],
      ['fa-credit-card', 'Pay', 'We send payment options. Not approved — full refund.'],
      ['fa-arrow-up', 'On top', 'Within 12–24 h it goes to the top, marked "Sponsored", for 30 days.'],
      ['fa-chart-column', 'Report', 'Track impressions and clicks day by day.'],
    ],
    topH: 'Most-clicked categories', topNote: 'by clicks to sites over the last 30 days',
    faqH: 'Questions', faq: [
      ['Is it clear that it is an ad?', 'Yes. Paid spots are always marked "Sponsored" and their links use rel="sponsored" — honest for people and search engines.'],
      ['Are spots limited?', 'Yes: up to 3 sponsors per category and 4 on the homepage. If they are taken, we offer the nearest free date.'],
      ['What sites are not accepted?', 'Scams, gambling, adult content, illegal services and sites that do not work. In that case no payment is taken or it is refunded.'],
      ['What happens when it ends?', 'The resource stays in the catalog; only the top spot and the "Sponsored" mark are removed. You can renew with one button on the report page.'],
    ],
    terms: 'Full terms', contact: 'Questions? Email us:',
  },
} satisfies Record<Lang, unknown>;

const num = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = T[lang];
  return pageMeta({ title: `${t.title} — eLink.uz`, description: t.lead, canonical: SITE + PREFIX[lang] + '/advertise/', alt: altOf('/advertise/'), lang });
}

export default async function AdvertisePage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = T[lang], pt = PLAN_TEXT[lang];
  const [seo, st, vd] = await Promise.all([getSeo(), adStats(), visitDays()]);
  const plans: ListingPlan[] = ['featured', 'fast'];
  const [usdPre, usdPost] = t.usdNote('|').split('|');   // boshqa valyutadagi narx (o'zbekchada — dollarda)
  const maxTop = Math.max(1, ...st.topCats.map(c => c.clicks));
  const daily = st.visitors ? Math.max(1, Math.round(st.visitors / 30)) : 0;
  return (
    <Shell lang={lang} active="" alt={altOf('/advertise/')} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: P(lang, '/') }, { label: t.crumb }]}>
      <div className="ad-hero card">
        <div className="ad-ht">
          <p className="ad-kicker">{t.kicker}</p>
          <h1>{t.h1}</h1>
          <p className="lead">{t.lead}</p>
        </div>
        <div className="sale-hero">
          <NyDecor left={false} lights={11} />
          <span className="sale-hero-g ny-gold"><span className="sale-soon">{SALE_TEXT[lang].soon}</span><span className="sale-now">{SALE_TEXT[lang].now}</span></span>
          <b className="sale-hero-t">{SALE_TEXT[lang].until}</b>
          <ul>{plans.map(p => <li key={p}><span>{pt.items[p][0]}</span><b><Price plan={p} lang={lang} /></b></li>)}</ul>
        </div>
        <div className="ad-btns"><AdvertiseCta label={t.cta} /></div>
      </div>

      <div className="ad-sh"><h2>{t.statsH}</h2>{st.demo ? null : <span className="ad-live"><i aria-hidden="true" />{t.live}</span>}</div>
      {st.demo ? <p className="note"><i className="fa-solid fa-flask" aria-hidden="true" /><span>{t.demo}</span></p> : null}
      <div className="ad-stats">
        {st.visitors != null ? <div className="ad-stat card s-cyan"><i className="fa-solid fa-user-clock" aria-hidden="true" /><b>{num(st.visitors)}</b><span>{t.v30}</span><small>{t.perDay(num(daily))}</small></div> : null}
        {st.visitorsTotal != null ? <div className="ad-stat card s-violet"><i className="fa-solid fa-users" aria-hidden="true" /><b>{num(st.visitorsTotal)}</b><span>{t.vTotal}</span><small>{t.since}</small></div> : null}
        {st.clicksTotal != null ? <div className="ad-stat card s-orange"><i className="fa-solid fa-arrow-pointer" aria-hidden="true" /><b>{num(st.clicksTotal)}</b><span>{t.cTotal}</span>{st.clicks ? <small>{t.c30(num(st.clicks))}</small> : null}</div> : null}
        <div className="ad-stat card s-green"><i className="fa-solid fa-layer-group" aria-hidden="true" /><b>{num(st.resources)}</b><span>{t.resources}</span><small>{t.cats(st.cats)}</small></div>
      </div>
      {/* Jonli kunlik grafik — sayt vidjetidagi "Statistika" oynasi bilan bir xil ma'lumot */}
      {vd && vd.days.length ? <div className="ad-chart card"><VisitChart lang={lang} days={vd.days} /></div> : null}

      <h2>{t.plansH}</h2>
      <div className="sale-note card"><i className="fa-solid fa-gift" aria-hidden="true" /><span><b>{SALE_TEXT[lang].until}</b><small>{SALE_TEXT[lang].rule}</small></span></div>
      <div className="ad-plans">{plans.map(p => (
        <AdvertisePlan key={p} plan={p} pick={t.pick} className={'ad-plan card' + (p === 'featured' ? ' hot' : '')}>
          {p === 'featured' ? <span className="ad-badge">{pt.badge}</span> : null}
          <div className="ad-ph"><i className={'fa-solid ' + (p === 'featured' ? 'fa-house' : 'fa-arrow-up')} aria-hidden="true" />
            <div><b>{pt.items[p][0]}</b><small>{pt.items[p][1]}</small></div></div>
          <p className="ad-price"><b><Price plan={p} lang={lang} /></b> / {t.perMonth}<small>{usdPre}<Price plan={p} lang={lang === 'uz' ? 'en' : 'uz'} old={false} />{usdPost}</small></p>
          <ul>{pt.perks[p].map(k => <li key={k}><i className="fa-solid fa-check" aria-hidden="true" />{k}</li>)}</ul>
        </AdvertisePlan>))}
      </div>

      <h2>{t.howH}</h2>
      {/* Qadamlar chizig'i: rangli doira (belgi + raqam), orasida bog'lovchi chiziq; telefonda tik */}
      <ol className="ad-how card">{t.how.map(([ic, h, p], i) => (
        <li key={h}><span className="ad-hc"><i className={'fa-solid ' + ic} aria-hidden="true" /><em>{i + 1}</em></span><b>{h}</b><p>{p}</p></li>))}
      </ol>

      {st.topCats.length ? <>
        <h2>{t.topH}</h2>
        <p className="ad-sub">{t.topNote}</p>
        <ul className="ad-top">{st.topCats.map(c => (
          <li key={c.slug}><a href={P(lang, `/category/${c.slug}/`)}><i className={'fa-solid ' + c.icon} aria-hidden="true" /><span>{catName(c.id, c.name, lang)}</span>
            <em style={{ width: `${Math.max(8, c.clicks / maxTop * 100)}%` }} /><b>{num(c.clicks)}</b></a></li>))}
        </ul>
      </> : null}

      <h2>{t.faqH}</h2>
      <div className="ad-faq">{t.faq.map(([q, a]) => <details key={q} className="card"><summary>{q}</summary><p>{a}</p></details>)}</div>

      <div className="ad-end card">
        <div className="ad-btns"><AdvertiseCta label={t.cta} /></div>
        <p><a href={P(lang, '/terms/')}>{t.terms}</a> · {t.contact} <a href="mailto:support@elink.uz">support@elink.uz</a></p>
      </div>
    </Shell>
  );
}
