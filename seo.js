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

const { CSS, THEME_HEAD, SHELL_JS } = require('./seo-shell');
const favicon = host => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;

// Chap menyu ma'lumotlari — build() to'ldiradi (kategoriyalar, jami resurslar, qo'llanmalar bormi)
const NAV = { cats: [], total: 0, guides: false };

// active: 'qanday' | 'kategoriyalar' | 'cat:<id>'
function sidebar(active) {
  const item = (href, icon, label, extra = '', on = false, cls = '') =>
    `<a class="sb-item${on ? ' on' : ''}${cls ? ' ' + cls : ''}" href="${href}"${on ? ' aria-current="page"' : ''}><i class="fa-solid ${icon}" aria-hidden="true"></i><span>${esc(label)}</span>${extra}</a>`;
  return `<aside class="sb glass" id="sb" aria-label="Asosiy menyu">
<div class="sb-top">
<a class="sb-brand" href="/"><img src="/images/eLink_Logo.png" alt="" width="36" height="36"><span><b>e<span>Link</span></b><small>${NAV.total} ta resurs</small></span></a>
<form class="sb-search" action="/" method="get" role="search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input name="q" type="search" placeholder="Qidirish... (Ctrl+K)" aria-label="Resurslarni qidirish" autocomplete="off"></form>
<div class="sb-chips"><a class="sb-chip c-free" href="/?f=bepul"><i class="fa-solid fa-check-circle" aria-hidden="true"></i>Bepul</a><a class="sb-chip c-app" href="/?f=mobil"><i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i>Ilova</a><a class="sb-chip c-web" href="/?f=web"><i class="fa-solid fa-globe" aria-hidden="true"></i>Veb</a></div>
</div>
<nav class="sb-nav">
${item('/?cat=my_apps', 'fa-folder-open', "Shaxsiy ro'yxat")}
${item('/?cat=favorites', 'fa-heart', 'Saqlanganlar')}
${item('/?cat=collections', 'fa-star', 'Tavsiyalar')}
${item('/qanday/', 'fa-book-open', 'Qanday qilinadi?', '<b class="new">Yangi</b>', active === 'qanday', 'gd')}
<div class="sb-hr"></div>
<div class="sb-label">Kategoriyalar</div>
${item('/', 'fa-border-all', 'Barchasi', `<em>${NAV.total}</em>`)}
${NAV.cats.map(c => item(`/?cat=${encodeURIComponent(c.id)}`, c.icon || 'fa-folder', c.name, `<em>${c.items.length}</em>`, active === 'cat:' + c.id)).join('\n')}
</nav>
<div class="sb-bottom"><button class="sb-cta" type="button" data-suggest><i class="fa-solid fa-lightbulb" aria-hidden="true"></i>Resurs taklif qilish</button></div>
</aside>`;
}

// "eLink › A › B" → uy belgisi, ajratgichlar va joriy sahifa (oxirgi qism) aniq ko'rinadi
function crumbNav(crumbs) {
  const parts = crumbs.split(' › ');
  const html = parts.map((p, i) => {
    const last = i === parts.length - 1;
    if (i === 0) p = p.replace('>eLink<', '><i class="fa-solid fa-house" aria-hidden="true"></i><span>eLink</span><');
    return last ? `<span class="cur" aria-current="page">${p.replace(/<[^>]+>/g, '')}</span>` : p;
  }).join('<i class="fa-solid fa-chevron-right sep" aria-hidden="true"></i>');
  return `<nav class="crumbs" aria-label="breadcrumb">${html}</nav>`;
}

function layout({ title, description, canonical, body, jsonld, robots, active, crumbs }) {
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
${THEME_HEAD}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/fontawesome.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/solid.min.css">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body${active === 'qanday' ? ' class="focus"' : ''}>
<div class="bg-app" aria-hidden="true"></div>
<div class="shell">
${sidebar(active)}
<div class="col">
<header class="topbar glass">
<button class="tb-btn menu-btn" type="button" aria-label="Menyuni ochish" aria-controls="sb" aria-expanded="false"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
<a class="tb-logo" href="/"><img src="/images/eLink_Logo.png" alt="" width="30" height="30"><b>e<span>Link</span></b></a>
${crumbs ? crumbNav(crumbs) : ''}
<span class="spacer"></span>
<button class="tb-btn" type="button" data-theme-btn><i class="fa-solid fa-moon" aria-hidden="true"></i><span class="lbl">Tungi rejim</span></button>
</header>
<main>
${body}
</main>
<footer>© eLink.uz — O'zbekiston uchun onlayn resurslar katalogi · <a href="/kategoriya/">Barcha kategoriyalar</a> · <a href="/qanday/">Qanday qilinadi?</a> · <a href="https://t.me/elink_uz" rel="noopener">Telegram</a></footer>
</div>
</div>
<div class="sg-back" id="sg" hidden>
<form class="sg-box" id="sgForm" role="dialog" aria-modal="true" aria-labelledby="sgTitle" novalidate>
<div class="sg-head"><span class="sg-ic" aria-hidden="true"><i class="fa-solid fa-lightbulb"></i></span>
<div><b id="sgTitle">Resurs taklif qilish</b><small>Foydali sayt yoki ilovani bilsangiz, katalogga qo'shamiz</small></div>
<button class="sg-x" type="button" data-sg-close aria-label="Yopish"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
<label><span>Sayt / ilova nomi <span class="req" aria-hidden="true">*</span></span><input name="name" required maxlength="200" placeholder="Masalan: Zoodpay" autocomplete="off"></label>
<label><span>URL manzil <span class="req" aria-hidden="true">*</span></span><input name="url" required maxlength="500" placeholder="https://..." inputmode="url" autocomplete="off"></label>
<label><span>Qisqacha tavsif</span><input name="desc" maxlength="1000" placeholder="Bu sayt nima uchun foydali?" autocomplete="off"></label>
<label><span>Telegram / telefon <span class="opt">(ixtiyoriy)</span></span><input name="contact" maxlength="200" placeholder="@username yoki +998..." autocomplete="off"></label>
<p class="sg-err" id="sgErr" role="alert" hidden></p>
<button class="sg-send" type="submit"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i><span>Yuborish</span></button>
</form></div>
<div class="sg-toast" id="sgToast" role="status" hidden><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span></span></div>
<div class="sb-overlay" aria-hidden="true"></div>
<script>${SHELL_JS}</script>
<link rel="stylesheet" href="/widgets-style.min.css">
<script>window.SUPA_PROXY='/api/supabase';</script>
<script src="/widgets.min.js" defer></script>
<script src="/yordam.js?v=2" defer data-bottom="84" data-bottom-mobile="14"></script>
</body>
</html>`;
}

// exclude: o'chirilgan resurslar nomlari (kichik harfda) — admin paneldan o'chirilganlar sahifalarda ham ko'rinmaydi
function build(staticDir, { exclude } = {}) {
  const data = decodeData(staticDir);
  const gone = exclude instanceof Set ? exclude : new Set();
  const cats = data
    .filter(c => c && c.id !== 'my_apps' && Array.isArray(c.items) && c.items.length)
    .map(c => {
      const meta = META[c.id] || [];
      const name = stripEmoji(c.title);
      const items = c.items.filter(i => i && i.n && safeUrl(i.u) && !gone.has(String(i.n).toLowerCase()));
      return { id: c.id, name, icon: /^fa-[a-z0-9-]+$/.test(c.icon || '') ? c.icon : 'fa-folder', slug: meta[0] || slugify(c.title) || c.id, intro: meta[1] || '', items };
    });
  const total = cats.reduce((n, c) => n + c.items.length, 0);
  const pages = new Map();
  NAV.cats = cats; NAV.total = total;
  const catLinks = cats.map(c => `<li><a href="/kategoriya/${c.slug}/"><i class="fa-solid ${c.icon}" aria-hidden="true"></i>${esc(c.name)} <span class="h">${c.items.length}</span></a></li>`).join('');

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
      return `<li><a class="rc card" href="${esc(u)}" target="_blank" rel="noopener"><span class="rh"><img class="logo-img" src="${favicon(host(u))}" alt="" width="36" height="36" loading="lazy"><strong>${esc(i.n)}</strong></span>` +
        (i.d ? `<p>${esc(i.d)}</p>` : '') +
        `<span class="h">${esc(host(u))}${tags ? ` · <span class="tags">${esc(tags)}</span>` : ''}</span></a></li>`;
    }).join('\n');
    const crumbs = `<a href="/">eLink</a> › <a href="/kategoriya/">Kategoriyalar</a> › ${esc(c.name)}`;
    const body = `<span class="chip"><i class="fa-solid ${c.icon}" aria-hidden="true"></i>${c.items.length} ta resurs</span>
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
    pages.set(`/kategoriya/${c.slug}/`, layout({ title, description, canonical: url, body, jsonld, active: 'cat:' + c.id, crumbs }));
  }

  // Kategoriyalar ro'yxati
  {
    const url = `${SITE}/kategoriya/`;
    const title = `Barcha kategoriyalar — ${total}+ onlayn resurs | eLink.uz`;
    const description = `O'zbekiston uchun onlayn resurslar katalogi: ${cats.length} ta kategoriya, ${total} ta sayt va ilova — davlat xizmatlari, banklar, ta'lim, AI vositalar, dizayn, dasturlash va boshqalar.`;
    const crumbs = `<a href="/">eLink</a> › Kategoriyalar`;
    const body = `<h1>Onlayn resurslar kategoriyalari</h1>
<p class="lead">${esc(description)}</p>
${cats.map(c => `<h2><i class="fa-solid ${c.icon}" style="color:var(--brand);font-size:17px;margin-right:6px" aria-hidden="true"></i><a href="/kategoriya/${c.slug}/">${esc(c.name)}</a> <span class="h">${c.items.length} ta</span></h2>
<p class="lead">${esc(c.intro)} ${c.items.slice(0, 8).map(i => esc(i.n)).join(', ')}…</p>`).join('\n')}`;
    const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: title, description, inLanguage: 'uz',
      isPartOf: { '@id': `${SITE}/#website` } };
    pages.set('/kategoriya/', layout({ title, description, canonical: url, body, jsonld, active: 'kategoriyalar', crumbs }));
  }

  // "Qanday qilinadi?" qo'llanmalari (qanday/*.md)
  const catalogByName = new Map();
  cats.forEach(c => c.items.forEach(i => { const k = i.n.toLowerCase(); if (!catalogByName.has(k)) catalogByName.set(k, i); }));
  const tasks = require('./qanday').build({ staticDir, site: SITE, esc, layout, catalogByName, catLinks, favicon });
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
<ul style="margin-bottom:24px">${tasks.published.map(t => `<li><a href="/qanday/${t.slug}/">${esc(t.meta.title)}</a></li>`).join('')}<li><a href="/qanday/">Barcha qo'llanmalar →</a></li></ul>` : ''}
<h2 id="seoCatsTitle">Kategoriyalar bo'yicha resurslar</h2>
<ul>${cats.map(c => `<li><a href="/kategoriya/${c.slug}/">${esc(c.name)} (${c.items.length})</a></li>`).join('')}</ul>
</section>`;

  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>${SITE}/kategoriya/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
${cats.map(c => `  <url><loc>${SITE}/kategoriya/${c.slug}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join('\n')}
${tasks.published.length ? `  <url><loc>${SITE}/qanday/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>${SITE}/qanday/kalkulyator/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n` : ''}${tasks.published.map(t => `  <url><loc>${SITE}/qanday/${t.slug}/</loc><lastmod>${/^\d{4}-\d{2}-\d{2}$/.test(t.meta.checked || '') ? t.meta.checked : today}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`).join('\n')}
</urlset>
`;

  return { pages, sitemap, homeBlock, guidesJson: tasks.json, guidesJsonAll: tasks.jsonAll,
    cats, guideTasks: tasks.published.concat(tasks.drafts),
    stats: { categories: cats.length, resources: total, tasks: tasks.published.length, drafts: tasks.drafts.length } };
}

module.exports = { build };
