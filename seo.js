// SEO: Google o'qiy oladigan statik sahifalar (server ishga tushganda xotirada yaratiladi).
//
// Katalog data.js ichida shifrlangan va brauzerda JavaScript bilan chiziladi — qidiruv tizimlari uni
// deyarli ko'rmaydi. Shu modul har bir kategoriya uchun oddiy HTML sahifa (/kategoriya/<slug>/),
// kategoriyalar ro'yxati (/kategoriya/), sitemap.xml va bosh sahifaga kategoriya havolalarini tayyorlaydi.
// Fayl yozilmaydi: hammasi data.js dan har ishga tushishda qayta quriladi, shuning uchun doim mos.
'use strict';
const fs = require('fs');
const path = require('path');

const SITE = 'https://elink.uz';
const KEY = 'elink_uz_2026_secure';

// Har kategoriya uchun manzil (slug) va qisqa noyob tavsif. Yangi kategoriya qo'shilsa, slug sarlavhadan
// avtomatik yasaladi; tavsifni bu yerga qo'shish tavsiya etiladi.
const META = {
  gov_uz:              ['davlat-xizmatlari', "O'zbekiston davlat xizmatlari portallari va ilovalari: my.gov.uz, soliq, pensiya, hujjatlar, kommunal to'lovlar va boshqa elektron xizmatlar bir joyda."],
  startups_uz:         ['milliy-startaplar', "O'zbekistonda yaratilgan startaplar va mahalliy onlayn servislar — yetkazib berish, taksi, ta'lim, moliya va kundalik hayot uchun ilovalar."],
  marketplace_uz:      ['onlayn-bozorlar', "O'zbekistondagi onlayn do'konlar va marketpleyslar: Uzum Market, OLX va boshqa xarid platformalari."],
  banks_uz:            ['bank-ilovalari', "O'zbekiston banklari va to'lov tizimlarining mobil ilovalari va internet-banking xizmatlari: Payme, Click, Uzum, bank kabinetlari."],
  telecom_uz:          ['mobil-operatorlar', "O'zbekiston mobil operatorlari va internet provayderlarining shaxsiy kabinetlari, tariflari va ilovalari."],
  education:           ['talim-resurslari', "Onlayn ta'lim platformalari: universitet va maktab tizimlari (HEMIS, eMaktab), video darslar, kurslar va imtihonga tayyorgarlik saytlari."],
  tools:               ['foydali-vositalar', "Har kuni kerak bo'ladigan bepul onlayn vositalar: fayl konvertorlari, PDF, rasm va video bilan ishlash, matn, hisoblagichlar va boshqalar."],
  languages:           ['til-organish', "Ingliz, rus, koreys va boshqa tillarni o'rganish uchun ilovalar va saytlar: lug'atlar, tarjimonlar, IELTS tayyorgarlik va suhbat amaliyoti."],
  news_uz:             ['yangiliklar', "O'zbekiston yangiliklar saytlari va axborot portallari — mamlakat va dunyo yangiliklari o'zbek va rus tillarida."],
  social_entertainment:['ijtimoiy-tarmoqlar', "Ijtimoiy tarmoqlar, messenjerlar va ko'ngilochar platformalar: Telegram, Instagram, YouTube, TikTok va boshqalar."],
  ai_chat:             ['ai-chatbotlar', "Sun'iy intellekt chatbotlari va AI yordamchilar: ChatGPT, Claude, Gemini va boshqa suhbat, yozish va tahlil vositalari."],
  productivity:        ['ish-samarasi', "Ish samaradorligini oshiruvchi vositalar: vazifalar, eslatmalar, kalendar, hujjatlar, jamoaviy ish va vaqtni boshqarish ilovalari."],
  business:            ['biznes-va-marketing', "Biznes va marketing uchun onlayn vositalar: SMM, reklama, CRM, email-marketing, SEO va tahlil servislari."],
  streaming_uz:        ['streaming-va-musiqa', "Film, serial va musiqa tinglash uchun streaming xizmatlari — O'zbekistonda ishlaydigan onlayn kinoteatrlar va musiqa platformalari."],
  security:            ['xavfsizlik-va-vpn', "Internetda xavfsizlik vositalari: VPN, parol menejerlari, antiviruslar, ikki bosqichli himoya va maxfiylik servislari."],
  ai_image:            ['ai-rasm', "Sun'iy intellekt bilan rasm yaratish va tahrirlash: matndan rasm, fon olib tashlash, rasm sifatini oshirish va AI dizayn vositalari."],
  ai_media:            ['ai-media', "Video, ovoz va musiqa uchun AI vositalar: matndan video, ovoz sintezi, subtitr, montaj va avatar yaratish servislari."],
  ai_dev:              ['ai-dasturlash', "Dasturchilar uchun AI yordamchilar: kod yozish, tushuntirish, xatolarni topish va ilova yaratish vositalari."],
  design:              ['dizayn-va-kreativ', "Dizayn va kreativ ish uchun resurslar: grafik muharrirlar, shriftlar, ikonkalar, ranglar, mokaplar va bepul rasm banklari."],
  webdev:              ['web-dasturlash', "Web dasturlash uchun vositalar va resurslar: frameworklar, hosting, API, kod muharrirlari, test va deploy servislari."],
  dev_learning:        ['dasturlash-organish', "Dasturlashni o'rganish platformalari: bepul kurslar, interaktiv mashqlar, hujjatlar va dasturchilar hamjamiyatlari."],
  presentations:       ['taqdimot-vositalari', "Taqdimot tayyorlash vositalari: slayd yaratish, AI taqdimot generatorlari, shablonlar va infografika servislari."],
  science_research:    ['ilmiy-tadqiqot', "Ilmiy tadqiqot uchun resurslar: maqolalar bazalari, Google Scholar, iqtibos, ilmiy yozuv va ma'lumot qidirish vositalari."],
  crypto_finance:      ['moliya-va-kripto', "Moliya, investitsiya va kriptovalyuta resurslari: birjalar, kurslar, hamyonlar, moliyaviy tahlil va shaxsiy byudjet ilovalari."],
  remote_work:         ['masofaviy-ish', "Masofaviy ish va frilans platformalari: vakansiyalar, frilans birjalar, rezyume yaratish va onlayn ishga yollash servislari."],
  nocode:              ['kodsiz-sayt-yaratish', "Kod yozmasdan sayt, ilova va avtomatlashtirish yaratish vositalari: konstruktorlar, no-code va low-code platformalar."],
  data_analysis:       ['malumotlar-tahlili', "Ma'lumotlar tahlili va vizualizatsiya vositalari: jadvallar, BI, statistika, Python va SQL uchun servislar."],
  games_uz:            ['oyinlar', "Onlayn o'yinlar va o'yin platformalari — brauzerda o'ynash, o'yin do'konlari va o'yinchilar hamjamiyatlari."],
  ui_components:       ['ui-komponentlar', "Web interfeys uchun tayyor UI komponentlar va kutubxonalar: Tailwind, React komponentlari, animatsiyalar va shablonlar."],
};

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const stripEmoji = s => String(s || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim();
const slugify = s => stripEmoji(s).toLowerCase()
  .replace(/[ʻʼ'`‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

function decodeData(staticDir) {
  const src = fs.readFileSync(path.join(staticDir, 'data.js'), 'utf8');
  const m = src.match(/_D\s*=\s*"([^"]+)"/);
  if (!m) throw new Error('data.js: _D topilmadi');
  const b = Buffer.from(m[1], 'base64');
  for (let i = 0; i < b.length; i++) b[i] ^= KEY.charCodeAt(i % KEY.length);
  const data = JSON.parse(b.toString('utf8'));
  if (!Array.isArray(data)) throw new Error('data.js: massiv emas');
  return data;
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f172a;background:#f8fafc}
a{color:#6d28d9}header,main,footer{max-width:960px;margin:0 auto;padding:0 16px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:18px;padding-bottom:18px}
.logo{font-weight:900;font-size:20px;text-decoration:none;color:#0f172a}.logo b{color:#7c3aed}
.btn{display:inline-block;background:linear-gradient(90deg,#8b5cf6,#d946ef);color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:10px 16px;font-size:14px}
nav.crumbs{font-size:13px;color:#64748b;margin:4px 0 8px}nav.crumbs a{color:#64748b}
h1{font-size:clamp(26px,4vw,36px);line-height:1.2;margin:8px 0 10px}h2{font-size:20px;margin:36px 0 12px}
.lead{color:#334155;max-width:720px;margin:0 0 20px}
ul.res{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
ul.res li{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px}
ul.res a{font-weight:700;text-decoration:none;color:#0f172a}ul.res a:hover{color:#6d28d9}
ul.res p{margin:4px 0 6px;font-size:14px;color:#475569}.h{font-size:12px;color:#94a3b8}
.tags{font-size:11px;color:#7c3aed}
ul.cats{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px}
ul.cats a{display:inline-block;background:#fff;border:1px solid #e2e8f0;border-radius:999px;padding:6px 12px;font-size:14px;text-decoration:none;color:#334155}
ul.cats a:hover{border-color:#8b5cf6;color:#6d28d9}
footer{color:#64748b;font-size:13px;padding-top:32px;padding-bottom:40px}
.draft{background:#fef3c7;color:#92400e;border:1px solid #fcd34d;border-radius:10px;padding:8px 12px;font-size:14px;font-weight:700}
.answer{background:#f5f3ff;border-left:4px solid #8b5cf6;border-radius:10px;padding:14px 16px;margin:0 0 18px;max-width:760px}
table.facts{border-collapse:collapse;margin:0 0 20px;font-size:15px}table.facts th{text-align:left;color:#64748b;font-weight:600;padding:6px 18px 6px 0;vertical-align:top}table.facts td{padding:6px 0}
.guide{max-width:760px}.guide h2{margin-top:30px}.guide h3{font-size:17px;margin:20px 0 6px}.guide li{margin:6px 0}
.guide table{border-collapse:collapse;width:100%;font-size:14px}.guide th,.guide td{border:1px solid #e2e8f0;padding:8px;text-align:left;vertical-align:top}
a.go{display:inline-block;margin:2px 0;background:#ede9fe;color:#5b21b6;font-weight:700;font-size:14px;border-radius:10px;padding:4px 10px;text-decoration:none}a.go:hover{background:#ddd6fe}
.note{font-size:13px;color:#64748b;max-width:760px;margin-top:28px}
.fb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:18px 0;font-size:14px}
.fb button{font:inherit;cursor:pointer;background:#fff;border:1px solid #e2e8f0;border-radius:999px;padding:6px 12px}.fb button:hover{border-color:#8b5cf6}
ul.tasks{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
ul.tasks li{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px}ul.tasks a{font-weight:700;text-decoration:none}ul.tasks p{margin:4px 0 0;font-size:14px;color:#475569}
@media (prefers-color-scheme:dark){body{background:#0b1120;color:#e2e8f0}a{color:#c4b5fd}.logo,ul.res a{color:#f1f5f9}
ul.res li,ul.cats a{background:#111827;border-color:#1f2937}ul.res p,.lead{color:#cbd5e1}ul.cats a{color:#cbd5e1}
.answer{background:#1e1b4b}a.go{background:#2e1065;color:#ddd6fe}ul.tasks li,.fb button{background:#111827;border-color:#1f2937;color:#e2e8f0}
ul.tasks p{color:#cbd5e1}ul.tasks a{color:#c4b5fd}.guide th,.guide td{border-color:#1f2937}.draft{background:#422006;color:#fde68a;border-color:#92400e}}`;

function layout({ title, description, canonical, body, jsonld, robots }) {
  return `<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${robots || 'index, follow, max-snippet:-1, max-image-preview:large'}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="eLink">
<meta property="og:locale" content="uz_UZ">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#8b5cf6">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header><a class="logo" href="/">e<b>Link</b>.uz</a><a class="btn" href="/">Katalogni ochish</a></header>
<main>
${body}
</main>
<footer>© eLink.uz — O'zbekiston uchun onlayn resurslar katalogi. <a href="/kategoriya/">Barcha kategoriyalar</a> · <a href="/qanday/">Qanday qilinadi?</a> · <a href="https://t.me/elink_uz" rel="noopener">Telegram</a></footer>
</body>
</html>`;
}

function build(staticDir) {
  const data = decodeData(staticDir);
  const cats = data
    .filter(c => c && c.id !== 'my_apps' && Array.isArray(c.items) && c.items.length)
    .map(c => {
      const meta = META[c.id] || [];
      const name = stripEmoji(c.title);
      const items = c.items.filter(i => i && i.n && safeUrl(i.u));
      return { id: c.id, name, slug: meta[0] || slugify(c.title) || c.id, intro: meta[1] || '', items };
    });
  const total = cats.reduce((n, c) => n + c.items.length, 0);
  const pages = new Map();
  const catLinks = cats.map(c => `<li><a href="/kategoriya/${c.slug}/">${esc(c.name)} <span class="h">${c.items.length}</span></a></li>`).join('');

  for (const c of cats) {
    const url = `${SITE}/kategoriya/${c.slug}/`;
    const title = `${c.name} — ${c.items.length} ta onlayn resurs | eLink.uz`;
    const top = c.items.slice(0, 4).map(i => i.n).join(', ');
    const description = c.intro
      ? `${c.items.length} ta resurs. ${c.intro}`
      : `${c.name}: ${c.items.length} ta foydali sayt va ilova — ${top} va boshqalar.`;
    const list = c.items.map(i => {
      const u = safeUrl(i.u);
      const tags = Array.isArray(i.t) ? i.t.filter(t => typeof t === 'string').slice(0, 4).join(' · ') : '';
      return `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(i.n)}</a>` +
        (i.d ? `<p>${esc(i.d)}</p>` : '') +
        `<div class="h">${esc(host(u))}${tags ? ` · <span class="tags">${esc(tags)}</span>` : ''}</div></li>`;
    }).join('\n');
    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › <a href="/kategoriya/">Kategoriyalar</a> › ${esc(c.name)}</nav>
<h1>${esc(c.name)} — ${c.items.length} ta sayt va ilova</h1>
<p class="lead">${esc(c.intro || `${c.name} bo'yicha eng foydali onlayn resurslar bir joyda.`)} Qidiruv, saralash va saqlash uchun <a href="/?cat=${encodeURIComponent(c.id)}">eLink katalogida oching</a>.</p>
<ul class="res">
${list}
</ul>
<h2>Boshqa kategoriyalar</h2>
<ul class="cats">${catLinks}</ul>`;
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', '@id': url + '#page', url, name: title, description, inLanguage: 'uz',
          isPartOf: { '@id': `${SITE}/#website` },
          mainEntity: { '@type': 'ItemList', numberOfItems: c.items.length,
            itemListElement: c.items.slice(0, 100).map((i, k) => ({ '@type': 'ListItem', position: k + 1, name: i.n, url: safeUrl(i.u) })) } },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'eLink', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Kategoriyalar', item: `${SITE}/kategoriya/` },
          { '@type': 'ListItem', position: 3, name: c.name, item: url } ] },
      ],
    };
    pages.set(`/kategoriya/${c.slug}/`, layout({ title, description, canonical: url, body, jsonld }));
  }

  // Kategoriyalar ro'yxati
  {
    const url = `${SITE}/kategoriya/`;
    const title = `Barcha kategoriyalar — ${total}+ onlayn resurs | eLink.uz`;
    const description = `O'zbekiston uchun onlayn resurslar katalogi: ${cats.length} ta kategoriya, ${total} ta sayt va ilova — davlat xizmatlari, banklar, ta'lim, AI vositalar, dizayn, dasturlash va boshqalar.`;
    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › Kategoriyalar</nav>
<h1>Onlayn resurslar kategoriyalari</h1>
<p class="lead">${esc(description)}</p>
${cats.map(c => `<h2><a href="/kategoriya/${c.slug}/">${esc(c.name)}</a> <span class="h">${c.items.length} ta</span></h2>
<p class="lead">${esc(c.intro)} ${c.items.slice(0, 8).map(i => esc(i.n)).join(', ')}…</p>`).join('\n')}`;
    const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: title, description, inLanguage: 'uz',
      isPartOf: { '@id': `${SITE}/#website` } };
    pages.set('/kategoriya/', layout({ title, description, canonical: url, body, jsonld }));
  }

  // "Qanday qilinadi?" qo'llanmalari (qanday/*.md)
  const catalogByName = new Map();
  cats.forEach(c => c.items.forEach(i => { const k = i.n.toLowerCase(); if (!catalogByName.has(k)) catalogByName.set(k, i); }));
  const tasks = require('./qanday').build({ staticDir, site: SITE, esc, layout, catalogByName, catLinks });
  tasks.pages.forEach((html, p) => pages.set(p, html));

  // Bosh sahifa uchun ko'rinadigan kategoriya havolalari (index.html dagi <!--SEO_CATEGORIES--> o'rniga)
  const homeBlock = `<style>
.seo-cats{padding:40px 16px 96px;font-size:13px;color:#64748b}
.seo-cats h2{font-size:15px;font-weight:900;color:#334155;margin:0 0 10px}
.seo-cats ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.seo-cats a{display:inline-block;border:1px solid #e2e8f0;border-radius:999px;padding:4px 12px;color:inherit;text-decoration:none}
.seo-cats a:hover{color:#7c3aed;border-color:#a78bfa}
.dark .seo-cats{color:#94a3b8}.dark .seo-cats h2{color:#e2e8f0}.dark .seo-cats a{border-color:#334155}
</style>
<section class="seo-cats" aria-labelledby="seoCatsTitle">
${tasks.published.length ? `<h2>Qanday qilinadi?</h2>
<ul style="margin-bottom:24px">${tasks.published.slice(0, 12).map(t => `<li><a href="/qanday/${t.slug}/">${esc(t.meta.title)}</a></li>`).join('')}<li><a href="/qanday/">Barcha qo'llanmalar →</a></li></ul>` : ''}
<h2 id="seoCatsTitle">Kategoriyalar bo'yicha resurslar</h2>
<ul>${cats.map(c => `<li><a href="/kategoriya/${c.slug}/">${esc(c.name)} (${c.items.length})</a></li>`).join('')}</ul>
</section>`;

  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>${SITE}/kategoriya/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
${cats.map(c => `  <url><loc>${SITE}/kategoriya/${c.slug}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join('\n')}
${tasks.published.length ? `  <url><loc>${SITE}/qanday/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n` : ''}${tasks.published.map(t => `  <url><loc>${SITE}/qanday/${t.slug}/</loc><lastmod>${/^\d{4}-\d{2}-\d{2}$/.test(t.meta.checked || '') ? t.meta.checked : today}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`).join('\n')}
</urlset>
`;

  return { pages, sitemap, homeBlock,
    stats: { categories: cats.length, resources: total, tasks: tasks.published.length, drafts: tasks.drafts.length } };
}

module.exports = { build };
