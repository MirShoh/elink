// /shartlar/ — resurs joylashtirish shartlari (bepul / tez ko'rib chiqish / featured), uch tilda.
// 0-bosqich: onlayn to'lov hali yo'q — matn yurist/buxgalter ko'rib chiqquncha noindex.
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { altOf, navOf, pageMeta } from '@/lib/server/seo-page';
import { FEATURED_DAYS, priceLabel } from '@/lib/listing-plans';
import Shell from '@/components/seo/Shell';

type Props = { params: Promise<{ lang: string }> };

function text(lang: Lang) {
  const fast = priceLabel('fast', lang), feat = priceLabel('featured', lang);
  if (lang === 'ru') return {
    title: 'Условия размещения ресурсов', crumb: 'Условия размещения',
    lead: 'Как ресурс попадает в каталог eLink: бесплатно или с платным вариантом.',
    sections: [
      ['Варианты', [
        '<b>Бесплатно.</b> Предложение попадает в общую очередь. После проверки модератором ресурс добавляется в общий список каталога.',
        `<b>Быстрая проверка — ${fast}.</b> Решение по предложению в течение 24 часов.`,
        `<b>Featured — ${feat}.</b> Быстрая проверка, а после одобрения ресурс ${FEATURED_DAYS} дней показывается вверху своего раздела с пометкой «Спонсор». Затем он остаётся в обычном списке.`,
      ]],
      ['Модерация', [
        'Оплата не обходит модерацию. Мы не размещаем мошеннические, вредоносные, незаконные ресурсы и сайты, которые не открываются.',
        'Если ресурс не прошёл модерацию, оплата не взимается, а если уже оплачена — возвращается полностью.',
      ]],
      ['Оплата', [
        'Онлайн-оплата скоро появится. Сейчас, если вы выбрали платный вариант, мы свяжемся с вами по указанному Telegram или телефону и сообщим, как оплатить.',
        'Срок Featured начинается с момента, когда ресурс появился вверху раздела.',
      ]],
      ['Пометка рекламы', [
        'Платные места всегда отмечены как «Спонсор», а ссылки на них имеют атрибут rel="sponsored". Мы не обещаем позиции в поиске Google или Яндекс.',
        'В каждом разделе ограниченное число мест Featured. Если места заняты, мы предложим ближайшую свободную дату.',
      ]],
    ],
  };
  if (lang === 'en') return {
    title: 'Resource listing terms', crumb: 'Listing terms',
    lead: 'How a resource gets into the eLink catalog: free, or with a paid option.',
    sections: [
      ['Options', [
        '<b>Free.</b> Your submission joins the regular queue. After a moderator reviews it, the resource is added to the catalog\'s main list.',
        `<b>Fast review — ${fast}.</b> A decision on your submission within 24 hours.`,
        `<b>Featured — ${feat}.</b> Fast review, and once approved the resource is shown at the top of its category for ${FEATURED_DAYS} days, marked "Sponsored". After that it stays in the regular list.`,
      ]],
      ['Moderation', [
        'Payment does not bypass moderation. We do not list fraudulent, harmful or illegal resources, or sites that do not open.',
        'If a resource is not approved, you are not charged, or you get a full refund if you have already paid.',
      ]],
      ['Payment', [
        'Online payment is coming soon. For now, if you choose a paid option, we will contact you via the Telegram or phone you gave and explain how to pay.',
        'The Featured period starts when the resource appears at the top of its category.',
      ]],
      ['Advertising label', [
        'Paid placements are always marked "Sponsored", and their links carry rel="sponsored". We do not promise any position in Google or other search engines.',
        'Each category has a limited number of Featured slots. If they are taken, we will offer the nearest free date.',
      ]],
    ],
  };
  return {
    title: 'Resurs joylashtirish shartlari', crumb: 'Joylashtirish shartlari',
    lead: "Resurs eLink katalogiga qanday qo'shiladi: bepul yoki pullik tanlov bilan.",
    sections: [
      ['Tanlovlar', [
        "<b>Bepul.</b> Taklif umumiy navbatga tushadi. Moderator ko'rib chiqqach, resurs katalogning umumiy ro'yxatiga qo'shiladi.",
        `<b>Tez ko'rib chiqish — ${fast}.</b> Taklif bo'yicha 24 soat ichida qaror qilinadi.`,
        `<b>Featured — ${feat}.</b> Tez ko'rib chiqish, ma'qullangach esa resurs ${FEATURED_DAYS} kun o'z bo'limining tepasida "Homiy" belgisi bilan ko'rsatiladi. Keyin oddiy ro'yxatda qoladi.`,
      ]],
      ['Moderatsiya', [
        "To'lov moderatsiyani chetlab o'tmaydi. Firibgar, zararli, qonunga zid yoki ochilmaydigan saytlar joylashtirilmaydi.",
        "Resurs moderatsiyadan o'tmasa, to'lov olinmaydi, agar to'langan bo'lsa — to'liq qaytariladi.",
      ]],
      ["To'lov", [
        "Onlayn to'lov tez orada qo'shiladi. Hozircha pullik tanlovni tanlasangiz, siz ko'rsatgan Telegram yoki telefon orqali bog'lanib, qanday to'lashni aytamiz.",
        "Featured muddati resurs bo'lim tepasida paydo bo'lgan kundan boshlanadi.",
      ]],
      ['Reklama belgisi', [
        "Pullik joylar doim \"Homiy\" deb belgilanadi, ularning havolalarida rel=\"sponsored\" bo'ladi. Google yoki Yandex qidiruvida biror o'rin va'da qilinmaydi.",
        "Har bo'limda Featured joylar soni cheklangan. Joy band bo'lsa, eng yaqin bo'sh sanani taklif qilamiz.",
      ]],
    ],
  };
}

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = text(lang);
  return pageMeta({ title: `${t.title} | eLink.uz`, description: t.lead, canonical: SITE + PREFIX[lang] + '/shartlar/', alt: altOf('/shartlar/'), robots: 'noindex, follow', lang });
}

export default async function TermsPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const seo = await getSeo();
  const t = text(lang);
  return (
    <Shell lang={lang} active="" alt={altOf('/shartlar/')} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: '/' }, { label: t.crumb }]}>
      <h1>{t.title}</h1>
      <p className="lead">{t.lead}</p>
      {t.sections.map(([h, ps]) => (
        <section key={h as string}>
          <h2>{h}</h2>
          <ul className="terms">{(ps as string[]).map((p, i) => <li key={i} dangerouslySetInnerHTML={{ __html: p }} />)}</ul>
        </section>
      ))}
    </Shell>
  );
}
