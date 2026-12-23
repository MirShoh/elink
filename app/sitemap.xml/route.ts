// GET /sitemap.xml — bosh sahifalar, kategoriyalar, qo'llanmalar, resurs sahifalari
// (ruscha/inglizchasi faqat tavsifi tarjima qilinganlari).
// lastmod faqat haqiqiy sana bo'lsa yoziladi (2026-12-22): har kuni hammasiga "bugun" yozilsa, Google sanalarga ishonmay qo'yadi.
//   bosh sahifa — bugun (har kuni yangi resurslar va sonlar o'zgaradi); qo'llanma — "Tekshirilgan" sanasi;
//   resurs — "Yangi" belgisi qo'yilgan kun; kategoriya va qo'llanmalar ro'yxati — ichidagilarning eng yangi sanasi.
// changefreq/priority yozilmaydi: Google ularni ishlatmaydi.
import { LANGS, P } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { hasDescFor } from '@/lib/server/catalog';
import { getSeo } from '@/lib/server/seo-data';
import { getGuideIndex } from '@/lib/server/guides';
import { PLANNER_ON } from '@/lib/nav-menu';
import type { Item } from '@/lib/types';

export const dynamic = 'force-dynamic';

const day = (v: unknown) => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : ''; };
const newest = (list: string[]) => list.reduce((a, b) => (b > a ? b : a), '');
const itemDay = (i: Item) => day(i.nw?.a);

export async function GET() {
  const seo = await getSeo();
  const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // Toshkent sanasi
  const url = (loc: string, mod = '') => `  <url><loc>${SITE}${loc}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`;
  const catDay = new Map(seo.cats.map(c => [c.slug, newest(c.items.map(itemDay))]));
  const sm: string[] = [];
  for (const lang of LANGS) {
    sm.push(url(P(lang, '/'), today));
    sm.push(url(P(lang, '/category/'), newest([...catDay.values()])));
    if (PLANNER_ON) sm.push(url(P(lang, '/planner/')));
    seo.cats.forEach(c => sm.push(url(P(lang, `/category/${c.slug}/`), catDay.get(c.slug))));
  }
  for (const lang of LANGS) {
    const { published } = await getGuideIndex(lang);
    if (!published.length) continue;
    const gd = published.map(t => day(t.meta.checked));
    sm.push(url(P(lang, '/how-to/'), newest(gd)), url(P(lang, '/how-to/calculator/')), url(P(lang, '/advertise/')));
    published.forEach((t, k) => sm.push(url(P(lang, `/how-to/${t.slug}/`), gd[k])));
  }
  for (const lang of LANGS) for (const [s, r] of seo.res) if (hasDescFor(seo.st, r.i.d, lang)) sm.push(url(P(lang, `/r/${s}/`), itemDay(r.i)));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
