// /how-to/ — barcha qo'llanmalar, guruhlab (asl qanday.js → hub). /how-to/?qoralama=1 — qoralamalar bilan (tekshiruv uchun, noindex).
// ?qoralama=1 ni o'qigani uchun bu sahifa har so'rovda chiziladi (ma'lumot xotirada tayyor).
import { notFound } from 'next/navigation';
import { isLang, P, PREFIX, UI, type Lang } from '@/lib/i18n/core';
import { SITE, favicon } from '@/lib/catalog-meta';
import { getSeo } from '@/lib/server/seo-data';
import { cardTime, CLUSTER_ICONS, getGuideSet, searchNorm, type Guide } from '@/lib/server/guides';
import { altOf, catLinksOf, navOf, pageMeta } from '@/lib/server/seo-page';
import Shell from '@/components/seo/Shell';
import { CatLinks, JsonLd } from '@/components/seo/common';
import { Ls, Lx } from '@/components/seo/guide-i18n';
import GuideHub, { type HubGroup } from '@/components/seo/guide/GuideHub';
import { tashkentToday } from '@/lib/news';
import { guideIndexGraph } from '@/lib/server/jsonld';

// ?qoralama=1 o'qiladi — har so'rovda chiziladi (build'da oldindan tayyorlanmagani uchun buni aniq aytish shart)
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const DESC = "O'zbekistonda davlat xizmatlari, hujjatlar, soliq, ta'lim va to'lovlarni onlayn qanday bajarish bo'yicha qadamma-qadam qo'llanmalar.";

async function data(lang: Lang, sp: Record<string, string | string[] | undefined>) {
  const set = await getGuideSet(lang);
  const withDrafts = lang === 'uz' && sp.qoralama === '1';
  return { withDrafts, list: withDrafts ? set.tasks : set.published };
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { withDrafts, list } = await data(lang, await searchParams);
  return pageMeta({
    title: Ls(lang, "Qanday qilinadi? — onlayn xizmatlar bo'yicha qo'llanmalar | eLink.uz"), description: Ls(lang, DESC),
    canonical: SITE + PREFIX[lang] + '/how-to/', alt: altOf('/how-to/'), robots: (withDrafts || !list.length) ? 'noindex, follow' : undefined, lang,
  });
}

const isFree = (t: Guide) => /bepul|бесплат|free/i.test(t.meta.price || '');
const short = (v: string) => { const s = String(v || ''); const cut = s.indexOf('. '); return cut > 40 && cut < 170 ? s.slice(0, cut + 1) : (s.length > 170 ? s.slice(0, 167) + '…' : s); };
const searchText = (t: Guide) => searchNorm([t.meta.title, t.meta.short, t.meta.description, t.meta.cluster, ...(t.meta.keywords || []), ...(t.hosts || [])].join(' '));

export default async function GuidesHubPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { withDrafts, list } = await data(lang, await searchParams);
  const seo = await getSeo();
  const L = (s: string) => Ls(lang, s), X = (s: string) => Lx(lang, s);
  const by = new Map<string, Guide[]>();
  list.forEach(t => { const c = t.meta.cluster || 'Boshqa'; if (!by.has(c)) by.set(c, []); by.get(c).push(t); });
  // "Yangi" qo'llanmalar (md: new_until) — bo'limlar va bo'lim ichida eng oldinda
  const today = tashkentToday();
  const isNew = (t: Guide) => !!t.meta.new_until && String(t.meta.new_until).slice(0, 10) >= today;
  // top: true — "Yangi" bo'lib turganda bo'limi bilan birga eng boshida
  const isTop = (t: Guide) => isNew(t) && !!t.meta.top;
  by.forEach((ts, c) => by.set(c, [...ts.filter(isTop), ...ts.filter(t => isNew(t) && !isTop(t)), ...ts.filter(t => !isNew(t))]));
  const rank = (ts: Guide[]) => ts.some(isTop) ? 2 : ts.some(isNew) ? 1 : 0;
  const groups: HubGroup[] = [...by].sort((a, b) => rank(b[1]) - rank(a[1])).map(([c, ts]) => ({
    c: L(c), label: X(c), chip: L(c), icon: CLUSTER_ICONS[c] || 'fa-bookmark',
    items: ts.map(t => {
      const pr = t.meta.price || '';
      return {
        slug: t.slug, href: P(lang, `/how-to/${t.slug}/`), q: L(searchText(t)), free: isFree(t), title: L(t.meta.title),
        short: L(short(t.meta.short || t.meta.description)), duration: L(cardTime(t.meta)), price: L(pr.length > 28 ? pr.slice(0, 26) + '…' : pr),
        draft: !!t.meta.draft, nw: isNew(t), logos: (t.hosts || []).slice(0, 3).map(h => favicon(h)), view: 'qanday/' + t.slug,
      };
    }),
  }));
  const jsonld = JSON.parse(L(JSON.stringify(guideIndexGraph({ title: 'Qanday qilinadi?', description: DESC,
    guides: list.filter(t => !t.meta.draft).map(t => ({ name: t.meta.title || t.slug, slug: t.slug })) }))));
  return (
    <><JsonLd data={jsonld} />
    <Shell lang={lang} active="qanday" alt={altOf('/how-to/')} nav={navOf(seo)} crumbs={[{ label: 'eLink', href: '/' }, { label: L('Qanday qilinadi?') }]}>
      {withDrafts ? <p className="draft"><i className="fa-solid fa-pen-to-square" aria-hidden="true" />{L("Qoralamalar bilan birga ko'rinish (faqat tekshiruv uchun).")}</p> : null}
      <div className="hub-hero"><span className="chip"><i className="fa-solid fa-book-open" aria-hidden="true" />{L(`${list.length} ta qo'llanma`)}</span> <a className="chip" href={P(lang, '/how-to/calculator/')}><i className="fa-solid fa-calculator" aria-hidden="true" />{X('Kalkulyatorlar')}</a>
        <h1>{L('Qanday qilinadi?')}</h1>
        <p className="lead">{L(DESC)}</p></div>
      {list.length ? <GuideHub lang={lang} groups={groups} total={list.length} text={{
        ph: L('Qaysi ishni bajarmoqchisiz? Masalan: pasport, soliq, ERI'), searchLabel: L("Qo'llanmalarni qidirish"), chipsLabel: L("Bo'lim bo'yicha saralash"),
        all: X('Hammasi '), free: X('Bepul'), draft: X('qoralama'), open: L("Qo'llanmani ochish"), emptyTitle: L("Bu bo'yicha qo'llanma hali yo'q"),
        emptyText: L("Katalogdan saytni qidirib ko'ring yoki bizga qaysi qo'llanma kerakligini yozing — navbatdagilardan qilamiz."),
        catSearch: L('Katalogda qidirish'), ask: L("Qo'llanma so'rash"), catHome: P(lang, '/'), newBadge: UI[lang].newBadge,
      }} /> : <p className="lead">{L("Qo'llanmalar tez orada qo'shiladi.")}</p>}
      <h2>{L("Katalog bo'limlari")}</h2>
      <CatLinks lang={lang} cats={catLinksOf(seo)} />
    </Shell></>
  );
}
