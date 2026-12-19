// GET /sitemap.xml — asl seo.js dagi sitemap bilan bir xil: bosh sahifalar, kategoriyalar, qo'llanmalar,
// resurs sahifalari (ruscha/inglizchasi faqat tavsifi tarjima qilinganlari)
import { LANGS, P } from '@/lib/i18n/core';
import { SITE } from '@/lib/catalog-meta';
import { hasDescFor } from '@/lib/server/catalog';
import { getSeo } from '@/lib/server/seo-data';
import { getGuideIndex } from '@/lib/server/guides';

export const dynamic = 'force-dynamic';

export async function GET() {
  const seo = await getSeo();
  const today = new Date().toISOString().slice(0, 10);
  const url = (loc: string, freq: string, pr: string, mod = today) => `  <url><loc>${SITE}${loc}</loc><lastmod>${mod}</lastmod><changefreq>${freq}</changefreq><priority>${pr}</priority></url>`;
  const sm: string[] = [];
  for (const lang of LANGS) {
    sm.push(url(P(lang, '/'), 'daily', lang === 'uz' ? '1.0' : '0.9'));
    sm.push(url(P(lang, '/category/'), 'weekly', '0.9'));
    seo.cats.forEach(c => sm.push(url(P(lang, `/category/${c.slug}/`), 'weekly', '0.8')));
  }
  for (const lang of LANGS) {
    const { published } = await getGuideIndex(lang);
    if (!published.length) continue;
    sm.push(url(P(lang, '/how-to/'), 'weekly', '0.9'), url(P(lang, '/how-to/calculator/'), 'monthly', '0.7'), url(P(lang, '/advertise/'), 'monthly', '0.5'));
    published.forEach(t => sm.push(url(P(lang, `/how-to/${t.slug}/`), 'monthly', '0.9', /^\d{4}-\d{2}-\d{2}$/.test(t.meta.checked || '') ? t.meta.checked : today)));
  }
  for (const lang of LANGS) for (const [s, r] of seo.res) if (hasDescFor(seo.st, r.i.d, lang)) sm.push(url(P(lang, `/r/${s}/`), 'monthly', '0.6'));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
