// Bir varaqli chop etiladigan ro'yxat: /how-to/<slug>/checklist/ (A4, oq-qora, QR bilan; "PDF sifatida saqlash" ham shu).
// Alohida, sayt qobig'isiz HTML hujjat (asl qanday.js → printSheet), ruscha/inglizchasi localizeGuide bilan.
import { isLang, type Lang } from '@/lib/i18n/core';
import { getGuideSet, extractLists, bhmToSom, esc, som, uzDate } from '@/lib/server/guides';
import { Ls } from '@/components/seo/guide-i18n';

export const revalidate = 86400; // katalog o'zgarsa — admin updateTag bilan darhol (lib/actions/admin.ts)

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const t = isLang(lang) ? (await getGuideSet(lang)).bySlug.get(slug) : null;
  const lists = t ? extractLists(t.body) : null;
  if (!t || !(lists.need.length || lists.steps.length)) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const m = t.meta;
  const url = `https://elink.uz/qanday/${t.slug}/`;
  const facts = ([['Narxi', m.price], ['Muddati', m.duration], ['Qayerda', m.where]] as [string, string][]).filter(f => f[1]);
  const priceSom = bhmToSom(m.price);
  const box = (s: string) => `<li><span class="bx" aria-hidden="true"></span><span>${esc(s)}</span></li>`;
  const html = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(m.title)} — ro'yxat | eLink.uz</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${url}">
<style>
*{box-sizing:border-box}body{margin:0;background:#eef0f5;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#0f172a}
.bar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:14px}
.bar a,.bar button{font:inherit;font-size:14px;font-weight:700;border-radius:999px;padding:9px 18px;cursor:pointer;text-decoration:none;border:1px solid #cbd5e1;background:#fff;color:#334155}
.bar .pri{background:#7c3aed;border-color:#7c3aed;color:#fff}
.sheet{width:210mm;min-height:297mm;margin:0 auto 24px;background:#fff;padding:16mm 16mm 12mm;box-shadow:0 8px 30px rgba(15,23,42,.12);display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;border-bottom:2px solid #0f172a;padding-bottom:10px}
.brand{font-weight:900;font-size:13px;letter-spacing:.04em;color:#7c3aed}h1{font-size:23px;line-height:1.2;margin:4px 0 0}
.qr{text-align:center;flex:none}.qr img{width:30mm;height:30mm;display:block}.qr small{font-size:9px;color:#475569}
.facts{display:flex;flex-wrap:wrap;gap:6px 18px;margin:10px 0 4px;font-size:13px}.facts b{font-weight:800}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;margin:16px 0 8px}
ul,ol{margin:0;padding:0;list-style:none}ul li{display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-bottom:1px dashed #cbd5e1}
.bx{flex:none;width:15px;height:15px;border:1.6px solid #0f172a;border-radius:3px;margin-top:3px}
ol{counter-reset:s}ol li{counter-increment:s;display:flex;gap:10px;padding:5px 0}ol li::before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;border:1.6px solid #0f172a;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}
.notes{margin-top:16px;flex:1;min-height:30mm;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;font-size:12px;color:#64748b}
footer{margin-top:12px;font-size:10.5px;color:#475569;display:flex;justify-content:space-between;gap:12px}
@media (max-width:820px){.sheet{width:auto;min-height:0;margin:0 10px 20px;padding:20px}}
@media print{@page{size:A4;margin:0}body{background:#fff}.bar{display:none}.sheet{margin:0;box-shadow:none;width:210mm;min-height:297mm}}
</style></head><body>
<div class="bar"><button type="button" class="pri" onclick="window.print()">Chop etish / PDF saqlash</button><a href="/how-to/${t.slug}/">Qo'llanmaga qaytish</a></div>
<main class="sheet">
<header><div><div class="brand">ELINK.UZ · QANDAY QILINADI?</div><h1>${esc(m.title)}</h1></div>
<div class="qr"><img src="/qr.svg?u=${encodeURIComponent(url)}" alt="QR kod"><small>Batafsil — skanerlang</small></div></header>
${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<span><b>${k}:</b> ${esc(v)}${k === 'Narxi' && priceSom ? ` (≈ ${som(priceSom)})` : ''}</span>`).join('')}</div>` : ''}
${lists.need.length ? `<h2>Kerakli hujjatlar va narsalar</h2><ul>${lists.need.map(box).join('')}</ul>` : ''}
${lists.steps.length ? `<h2>Qadamlar</h2><ol>${lists.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>` : ''}
<div class="notes">Eslatmalar:</div>
<footer><span>${m.checked ? `Tekshirilgan: ${esc(uzDate(m.checked))}. ` : ''}Narx va talablar o'zgarishi mumkin — rasmiy saytda tekshiring.</span><span>${esc(url.replace(/^https?:\/\//, ''))}</span></footer>
</main></body></html>`;
  return new Response(Ls(lang as Lang, html), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}
