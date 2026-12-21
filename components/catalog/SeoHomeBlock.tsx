// Bosh sahifa uchun ko'rinadigan qo'llanma va kategoriya havolalari (asl seo.js → homeBlock(lang),
// index.html dagi <!--SEO_CATEGORIES--> o'rniga). Server HTML ida — qidiruv robotlari uchun. Faqat bosh sahifada ko'rinadi.
import { catName, P, UI, type Lang } from '@/lib/i18n/core';
import { META, safeUrl, slugify, stripEmoji } from '@/lib/catalog-meta';
import type { Category, GuideListItem } from '@/lib/types';
import { totalOf } from '@/lib/catalog/util';
import SiteFooter from '@/components/SiteFooter';
import FooterSuggest from './FooterSuggest';

const CSS = `.seo-cats{padding:40px 16px 96px;font-size:13px;color:#64748b}
.seo-cats h2{font-size:15px;font-weight:900;color:#334155;margin:0 0 10px}
.seo-cats ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.seo-cats a{display:inline-block;border:1px solid #e2e8f0;border-radius:999px;padding:4px 12px;color:inherit;text-decoration:none}
.seo-cats a:hover{color:#7c3aed;border-color:#a78bfa}
.seo-more>summary{cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#7c3aed;padding:6px 12px;border:1px solid #ddd6fe;border-radius:999px;list-style:none;margin-bottom:12px}.seo-more>summary::-webkit-details-marker{display:none}.seo-more>summary::after{content:"▾"}.seo-more[open]>summary::after{content:"▴"}.dark .seo-more>summary{color:#c4b5fd;border-color:#4c1d95}
main footer.ft{margin-top:28px}.seo-cats{padding:14px 6px 0}.seo-more>summary{margin-bottom:0}.seo-more[open]>summary{margin-bottom:14px}
.dark .seo-cats{color:#94a3b8}.dark .seo-cats h2{color:#e2e8f0}.dark .seo-cats a{border-color:#334155}`;

export default function SeoHomeBlock({ lang, data, guides }: { lang: Lang; data: Category[]; guides: GuideListItem[] }) {
  const ui = UI[lang];
  // asl seo.js → build(): bo'sh va my_apps bo'limlari chiqmaydi, manzilsiz resurslar sanalmaydi
  const cats = data
    .filter(c => c && c.id !== 'my_apps' && Array.isArray(c.items) && c.items.length)
    .map(c => ({
      id: c.id, name: stripEmoji(c.title),
      slug: (META[c.id] || [])[0] || slugify(c.title) || c.id,
      count: c.items.filter(i => i && i.n && safeUrl(i.u)).length,
    }))
    .filter(c => c.count);
  const published = guides.filter(g => !g.draft);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SiteFooter lang={lang} total={totalOf(data)} suggest={<FooterSuggest label={ui.suggest} />} more={
        <section className="seo-cats" aria-labelledby="seoCatsTitle">
          <details className="seo-more"><summary>{ui.allGuides} · {ui.allCats}</summary>
            {published.length ? <>
              <h2>{ui.guides}</h2>
              <ul style={{ marginBottom: 24 }}>
                {published.map(t => <li key={t.slug}><a href={P(lang, `/how-to/${t.slug}/`)}>{t.title}</a></li>)}
                <li><a href={P(lang, '/how-to/')}>{ui.allGuides} →</a></li>
              </ul>
            </> : null}
            <h2 id="seoCatsTitle">{ui.allCats}</h2>
            <ul>{cats.map(c => <li key={c.id}><a href={P(lang, `/category/${c.slug}/`)}>{catName(c.id, c.name, lang)} ({c.count})</a></li>)}</ul>
          </details>
        </section>} />
    </>
  );
}
