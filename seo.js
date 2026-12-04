// SEO: Google o'qiy oladigan statik sahifalar (server ishga tushganda xotirada yaratiladi).
//
// Katalog data.js ichida shifrlangan va brauzerda JavaScript bilan chiziladi — qidiruv tizimlari uni
// deyarli ko'rmaydi. Shu modul quyidagilarni tayyorlaydi (uch tilda: o'zbekcha /, ruscha /ru/, inglizcha /en/):
//   /kategoriya/              — kategoriyalar ro'yxati
//   /kategoriya/<slug>/       — kategoriya sahifasi
//   /r/<slug>/                — har bir resurs uchun alohida sahifa (so'ralganda chiziladi, xotirada oz joy oladi)
//   sitemap.xml va bosh sahifadagi kategoriya havolalari.
// Fayl yozilmaydi: hammasi data.js dan har ishga tushishda qayta quriladi, shuning uchun doim mos.
'use strict';
const fs = require('fs');
const path = require('path');
const I = require('./i18n');

const SITE = 'https://elink.uz';
const KEY = 'elink_uz_2026_secure';

// Har kategoriya uchun manzil (slug) va qisqa noyob tavsif. Yangi kategoriya qo'shilsa, slug sarlavhadan
// avtomatik yasaladi; tavsifni bu yerga (ruscha/inglizchasini i18n.js ga) qo'shish tavsiya etiladi.
// Katalog bo'limi manzili: elink.uz/?url=<slug> (slug — /kategoriya/<slug>/ bilan bir xil so'z)
const SPECIAL_SLUG = { all: 'barchasi', my_apps: 'shaxsiy', favorites: 'saqlanganlar', collections: 'tavsiyalar' };
const catSlug = id => SPECIAL_SLUG[id] || (META[id] || [])[0] || id;
const META = {
  gov_uz:              ['davlat-xizmatlari', "O'zbekiston davlat xizmatlari portallari va ilovalari: my.gov.uz, soliq, pensiya, hujjatlar, kommunal to'lovlar va boshqa elektron xizmatlar bir joyda."],
  startups_uz:         ['milliy-startaplar', "O'zbekistonda yaratilgan startaplar va mahalliy onlayn servislar — yetkazib berish, taksi, ta'lim, moliya va kundalik hayot uchun ilovalar."],
  marketplace_uz:      ['onlayn-bozorlar', "O'zbekistondagi onlayn do'konlar va marketpleyslar: Uzum Market, OLX va boshqa xarid platformalari."],
  banks_uz:            ['bank-ilovalari', "O'zbekiston banklari va to'lov tizimlarining mobil ilovalari va internet-banking xizmatlari: Payme, Click, Uzum, bank kabinetlari."],
  telecom_uz:          ['mobil-operatorlar', "O'zbekiston mobil operatorlari va internet provayderlarining shaxsiy kabinetlari, tariflari va ilovalari."],
  education:           ['talim-resurslari', "Onlayn ta'lim platformalari: universitet va maktab tizimlari (HEMIS, eMaktab), video darslar, kurslar va imtihonga tayyorgarlik saytlari."],
  otm_uz:              ['otmlar', "O'zbekiston oliy ta'lim muassasalari: davlat va xususiy universitetlar, Toshkentdagi xalqaro universitetlar va Mentalaba OTMlar katalogi."],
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
const host = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
const cut = (s, n) => { s = String(s || '').trim(); if (s.length <= n) return s; const t = s.slice(0, n); return t.slice(0, Math.max(t.lastIndexOf(' '), n - 15)).replace(/[\s,.:;—-]+$/, '') + '…'; };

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
const SHELL = Object.fromEntries(I.LANGS.map(l => [l, SHELL_JS(I.UI[l])]));
const favicon = (h, sz = 64) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=${sz}`;

// Resurs kartalari, til tugmalari va resurs sahifasi uchun qo'shimcha ko'rinish
const CSS2 = `
ul.res li.rc{position:relative;padding:0}
ul.res .rc-main{display:flex;flex-direction:column;gap:6px;height:100%;padding:14px 44px 14px 16px;text-decoration:none;color:var(--text);border-radius:var(--r)}
ul.res li.rc:hover{border-color:var(--brand)}
.rc-ext{position:absolute;top:10px;right:10px;width:30px;height:30px;display:grid;place-items:center;border-radius:10px;color:var(--soft);background:var(--card-2);border:1px solid var(--line);text-decoration:none;font-size:11px}
.rc-ext:hover{color:var(--brand);border-color:var(--brand)}
.rc-g{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;margin:-4px 16px 12px;font-size:11.5px;font-weight:700;color:var(--brand-ink);background:var(--brand-soft);border-radius:999px;padding:3px 10px;text-decoration:none}
.rc-g:hover{filter:brightness(.95)}
.lang-sw{display:inline-flex;flex:none;border:1px solid var(--line-2);border-radius:999px;background:var(--card);padding:2px}
.lang-sw a{font-size:11.5px;font-weight:800;color:var(--muted);text-decoration:none;padding:5px 9px;border-radius:999px;letter-spacing:.03em}
.lang-sw a:hover{color:var(--brand)}.lang-sw a.on{color:#fff;background:linear-gradient(135deg,var(--brand),var(--brand-2))}
.rp-hero{display:flex;gap:20px;align-items:flex-start;padding:22px;margin:4px 0 14px}
.rp-logo{width:72px;height:72px;border-radius:18px;background:#fff;border:1px solid var(--line);padding:8px;object-fit:contain;flex:none}
.rp-hero h1{margin:0 0 6px}.rp-hero .lead{margin:0 0 12px}
.rp-tags{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.rp-tag{font-size:12px;font-weight:700;color:var(--muted);background:var(--card-2);border:1px solid var(--line);border-radius:999px;padding:3px 10px}
.rp-tag.ok{color:var(--ok);background:var(--ok-soft);border-color:transparent}
.rp-btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.rp-go{display:inline-flex;align-items:center;gap:9px;font-weight:800;font-size:15px;color:#fff;text-decoration:none;padding:11px 18px;border-radius:14px;background:linear-gradient(135deg,var(--brand),var(--brand-2));box-shadow:0 8px 22px rgba(139,92,246,.3)}
.rp-go:hover{filter:brightness(1.06)}.rp-go i{font-size:12px}
.rp-host{font-size:13px;color:var(--soft);word-break:break-all}
.facts a{color:inherit;text-decoration:none;border-bottom:1px dashed var(--line-2)}.facts a:hover{color:var(--brand)}
.fact>i{color:var(--brand);margin-top:4px;width:16px;text-align:center}
@media (max-width:640px){.rp-hero{flex-direction:column;gap:12px;padding:18px}.rp-logo{width:56px;height:56px}.rp-go{flex:1 1 100%;justify-content:center}.rp-facts{grid-template-columns:1fr 1fr}.rp-facts .fact{padding:10px 12px}}
@media (max-width:900px){.lang-sw a{padding:5px 7px}}`;

// Statik sahifalar uslubi — bitta fayl (/seo.css?v=hash), bir yilga keshlanadi
const PAGE_CSS = CSS + CSS2;
const PAGE_CSS_HASH = require('crypto').createHash('sha1').update(PAGE_CSS).digest('hex').slice(0, 10);
const PAGE_CSS_FULL = () => PAGE_CSS;

// Chap menyu ma'lumotlari — build() to'ldiradi (kategoriyalar, jami resurslar)
const NAV = { cats: [], total: 0 };
const P = (lang, p) => I.PREFIX[lang] + p;   // tilga mos manzil: P('ru', '/kategoriya/') → '/ru/kategoriya/'

// active: 'qanday' | 'kategoriyalar' | 'cat:<id>'
function sidebar(active, lang) {
  const u = I.UI[lang];
  const item = (href, icon, label, extra = '', on = false, cls = '') =>
    `<a class="sb-item${on ? ' on' : ''}${cls ? ' ' + cls : ''}" href="${href}"${on ? ' aria-current="page"' : ''}><i class="fa-solid ${icon}" aria-hidden="true"></i><span>${esc(label)}</span>${extra}</a>`;
  const home = P(lang, '/');
  return `<aside class="sb glass" id="sb" aria-label="${esc(u.menu)}">
<div class="sb-top">
<a class="sb-brand" href="${home}"><img src="/images/eLink_Logo-128.png" alt="" width="36" height="36"><span><b>e<span>Link</span></b><small>${NAV.total} ${esc(u.resources)}</small></span></a>
<form class="sb-search" action="${home}" method="get" role="search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input name="q" type="search" placeholder="${esc(u.search)}" aria-label="${esc(u.searchLabel)}" autocomplete="off"></form>
</div>
<div class="sb-pin">
${item(home, 'fa-house', u.home)}
${item(home + '?url=shaxsiy', 'fa-folder-open', u.myList, '<em data-cnt="my" hidden></em>')}
${item(home + '?url=saqlanganlar', 'fa-heart', u.saved, '<em class="fav" data-cnt="fav" hidden></em>')}
${item(home + '?url=tavsiyalar', 'fa-star', u.picks, '<em data-cnt="picks" hidden></em>')}
${item(P(lang, '/qanday/'), 'fa-book-open', u.guides, `<b class="new">${esc(u.isNew)}</b>`, active === 'qanday', 'gd')}
<div class="sb-hr"></div>
</div>
<div class="sb-label">${esc(u.cats)}</div>
<nav class="sb-nav" aria-label="${esc(u.cats)}">
${item(home + '?url=barchasi', 'fa-border-all', u.all, `<em class="all">${NAV.total}</em>`)}
${NAV.cats.map(c => item(`${home}?url=${encodeURIComponent(catSlug(c.id))}`, c.icon || 'fa-folder', I.catName(c.id, c.name, lang), `<em>${c.items.length}</em>`, active === 'cat:' + c.id)).join('\n')}
</nav>
<div class="sb-bottom"><button class="sb-cta" type="button" data-suggest><i class="fa-solid fa-lightbulb" aria-hidden="true"></i>${esc(u.suggest)}</button></div>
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

// alt: { uz: '/r/x/', ru: '/ru/r/x/', en: '/en/r/x/' } — shu sahifaning boshqa tillardagi manzillari.
// Berilmasa (qo'llanmalar faqat o'zbekcha) — til tugmalari o'sha tilning bosh sahifasiga olib boradi.
function layout({ title, description, canonical, body, jsonld, robots, active, crumbs, lang = 'uz', alt }) {
  const u = I.UI[lang];
  const hreflang = alt ? I.LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}${alt[l]}">`).join('') +
    `<link rel="alternate" hreflang="x-default" href="${SITE}${alt.uz}">` : '';
  const sw = `<nav class="lang-sw" aria-label="${esc(u.lang)}">${I.LANGS.map(l => `<a href="${alt ? alt[l] : P(l, '/')}" hreflang="${l}" lang="${l}"${l === lang ? ' class="on" aria-current="true"' : ''} title="${I.LABEL[l]}">${l.toUpperCase()}</a>`).join('')}</nav>`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${hreflang}
<meta name="robots" content="${robots || 'index, follow, max-snippet:-1, max-image-preview:large'}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="eLink">
<meta property="og:locale" content="${I.LOCALE[lang]}">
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
<link rel="stylesheet" href="/seo.css?v=${PAGE_CSS_HASH}">
<!-- Tez o'tish: sichqoncha havola ustiga kelganda sahifa oldindan tayyorlanadi (Chrome/Edge) -->
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/api/*"}},{"not":{"href_matches":"/*?*qoralama*"}},{"not":{"selector_matches":"[target=_blank],[download],[data-no-prerender]"}}]},"eagerness":"moderate"}]}</script>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body${active === 'qanday' ? ' class="focus"' : ''}>
<div class="bg-app" aria-hidden="true"></div>
<div class="shell">
${sidebar(active, lang)}
<div class="col">
<header class="topbar glass">
<button class="tb-btn menu-btn" type="button" aria-label="${esc(u.openMenu)}" aria-controls="sb" aria-expanded="false"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
<a class="tb-logo" href="${P(lang, '/')}"><img src="/images/eLink_Logo-128.png" alt="" width="30" height="30"><b>e<span>Link</span></b></a>
${crumbs ? crumbNav(crumbs) : ''}
<span class="spacer"></span>
${sw}
<button class="tb-btn" type="button" data-theme-btn><i class="fa-solid fa-moon" aria-hidden="true"></i><span class="lbl">${esc(u.dark)}</span></button>
</header>
<main>
${body}
</main>
<footer>© eLink.uz — ${esc(u.footer)} · <a href="${P(lang, '/kategoriya/')}">${esc(u.allCats)}</a> · <a href="${P(lang, '/qanday/')}">${esc(u.guides)}</a> · <a href="https://t.me/elink_uz" rel="noopener">Telegram</a></footer>
</div>
</div>
<div class="sg-back" id="sg" hidden>
<form class="sg-box" id="sgForm" role="dialog" aria-modal="true" aria-labelledby="sgTitle" novalidate>
<div class="sg-head"><span class="sg-ic" aria-hidden="true"><i class="fa-solid fa-lightbulb"></i></span>
<div><b id="sgTitle">${esc(u.suggest)}</b><small>${esc(u.sgSub)}</small></div>
<button class="sg-x" type="button" data-sg-close aria-label="${esc(u.close)}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
<label><span>${esc(u.sgName)} <span class="req" aria-hidden="true">*</span></span><input name="name" required maxlength="200" placeholder="${esc(u.sgNamePh)}" autocomplete="off"></label>
<label><span>${esc(u.sgUrl)} <span class="req" aria-hidden="true">*</span></span><input name="url" required maxlength="500" placeholder="https://..." inputmode="url" autocomplete="off"></label>
<label><span>${esc(u.sgDesc)}</span><input name="desc" maxlength="1000" placeholder="${esc(u.sgDescPh)}" autocomplete="off"></label>
<label><span>${esc(u.sgContact)} <span class="opt">${esc(u.optional)}</span></span><input name="contact" maxlength="200" placeholder="${esc(u.sgContactPh)}" autocomplete="off"></label>
<p class="sg-err" id="sgErr" role="alert" hidden></p>
<button class="sg-send" type="submit"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i><span>${esc(u.send)}</span></button>
</form></div>
<div class="sg-toast" id="sgToast" role="status" hidden><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span></span></div>
<div class="sb-overlay" aria-hidden="true"></div>
<script>${SHELL[lang]}</script>
<link rel="stylesheet" href="/widgets-style.min.css">
<script>window.SUPA_PROXY='/api/supabase';</script>
<script src="/widgets.min.js" defer></script>
<script src="/yordam.js?v=2" defer data-bottom="84" data-bottom-mobile="14"></script>
</body>
</html>`;
}

// Asosiy teglar (bepul, ilova, ...) — tanlangan tilda
const mainTags = (t, lang) => (Array.isArray(t) ? t : []).filter(x => I.TAGS[x]).map(x => ({ k: x, label: I.TAGS[x][lang] }));

// exclude: o'chirilgan resurslar nomlari (kichik harfda) — admin paneldan o'chirilganlar sahifalarda ham ko'rinmaydi
function build(staticDir, { exclude, siteRes } = {}) {
  const data = decodeData(staticDir);
  if (siteRes) require('./catalog-merge').applySiteResources(data, siteRes);   // admin qo'shganlar ham sahifalarda
  I.loadDesc(staticDir);
  if (siteRes) I.addSiteDesc(siteRes);   // admin kiritgan tarjimalar lug'atdan ustun
  const gone = exclude instanceof Set ? exclude : new Set();
  const cats = data
    .filter(c => c && c.id !== 'my_apps' && Array.isArray(c.items) && c.items.length)
    .map(c => {
      const meta = META[c.id] || [];
      const name = stripEmoji(c.title);
      const items = c.items.filter(i => i && i.n && safeUrl(i.u) && !gone.has(String(i.n).toLowerCase()));
      return { id: c.id, name, icon: /^fa-[a-z0-9-]+$/.test(c.icon || '') ? c.icon : 'fa-folder', slug: meta[0] || slugify(c.title) || c.id, intro: meta[1] || '', items };
    })
    .filter(c => c.items.length);
  const total = cats.reduce((n, c) => n + c.items.length, 0);
  const pages = new Map();
  NAV.cats = cats; NAV.total = total;

  // ── Har bir resurs uchun barqaror manzil: /r/<nomdan-slug>/ (takrorlansa — domen qo'shiladi)
  const RES = new Map();          // slug → { c, i, k }
  const slugOf = new Map();       // item → slug
  for (const c of cats) c.items.forEach((i, k) => {
    const h = host(i.u);
    let s = slugify(i.n) || slugify(h) || 'resurs';
    if (s.length > 60) s = s.slice(0, 60).replace(/-+$/, '');
    if (RES.has(s)) { const s2 = `${s}-${slugify(h)}`.slice(0, 80); s = s2; let n = 2; while (RES.has(s)) s = `${s2}-${n++}`; }
    RES.set(s, { c, i, k }); slugOf.set(i, s);
  });
  const rHref = (lang, i) => P(lang, `/r/${slugOf.get(i)}/`);

  // ── "Qanday qilinadi?" qo'llanmalari (qanday/*.md) — resurs sahifalari va kartalarda ham ko'rsatiladi
  const catalogByName = new Map();
  cats.forEach(c => c.items.forEach(i => { const k = i.n.toLowerCase(); if (!catalogByName.has(k)) catalogByName.set(k, i); }));
  const catLinksFor = lang => cats.map(c => `<li><a href="${P(lang, `/kategoriya/${c.slug}/`)}"><i class="fa-solid ${c.icon}" aria-hidden="true"></i>${esc(I.catName(c.id, c.name, lang))} <span class="h">${c.items.length}</span></a></li>`).join('');
  const CATLINKS = Object.fromEntries(I.LANGS.map(l => [l, catLinksFor(l)]));
  const Q = require('./qanday');
  // O'zbekcha qo'llanmalar darhol quriladi. Ruscha/inglizchalarning faqat sarlavha qismi o'qiladi (ro'yxat, sitemap,
  // yordamchi uchun), sahifalarning o'zi esa birinchi so'rovda chiziladi — Lixev Free'da xotira kam.
  const TASKS = { uz: Q.build({ staticDir, site: SITE, esc, layout, catalogByName, catLinks: CATLINKS.uz, favicon, lang: 'uz' }) };
  TASKS.uz.pages.forEach((html, p) => pages.set(p, html));
  const tasks = TASKS.uz;
  const uzBySlug = new Map(tasks.published.concat(tasks.drafts).map(t => [t.slug, t]));
  for (const l of I.LANGS.filter(x => x !== 'uz')) {
    const dir = path.join(staticDir, 'qanday', l);
    const list = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.md') && uzBySlug.has(f.slice(0, -3))).sort()
      .map(f => { const { meta, body } = Q.parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8')); const slug = f.slice(0, -3);
        return { slug, meta, body, hosts: uzBySlug.get(slug).hosts || [] }; })
      .filter(t => t.meta.title);
    const published = list.filter(t => !t.meta.draft);
    TASKS[l] = { published, drafts: list.filter(t => t.meta.draft), built: false,
      json: JSON.stringify(published.map(t => ({ slug: t.slug, title: t.meta.title, cluster: t.meta.cluster || '', duration: t.meta.duration || '',
        href: `${P(l, `/qanday/${t.slug}/`)}`, hosts: t.hosts, draft: false, checked: t.meta.checked || '' }))) };
  }
  const guidePages = new Map();   // ruscha/inglizcha qo'llanma sahifalari (so'ralganda)
  function buildGuides(l) {
    if (!TASKS[l] || TASKS[l].built) return;
    TASKS[l].built = true;
    const b = Q.build({ staticDir, site: SITE, esc, layout, catalogByName, catLinks: CATLINKS[l], favicon, lang: l });
    b.pages.forEach((html, p) => guidePages.set(p, api.post ? api.post(html) : html));
  }
  // Qo'llanma sarlavhasi tanlangan tilda (tarjimasi bo'lmasa — o'zbekcha)
  const gTitle = (t, lang) => { const x = (TASKS[lang] || TASKS.uz).published.find(y => y.slug === t.slug); return x || t; };
  const GUIDES_BY_HOST = new Map();
  tasks.published.forEach(t => (t.hosts || []).forEach(h => {
    if (!GUIDES_BY_HOST.has(h)) GUIDES_BY_HOST.set(h, []);
    GUIDES_BY_HOST.get(h).push(t);
  }));
  const guidesOf = i => GUIDES_BY_HOST.get(host(i.u)) || [];

  // Resurs kartasi (kategoriya va resurs sahifalarida): karta → resurs sahifasi, burchakdagi tugma → saytning o'zi
  const card = (i, lang) => {
    const u = safeUrl(i.u), h = host(u), ui = I.UI[lang], d = I.desc(i.d, lang);
    const tags = mainTags(i.t, lang).slice(0, 3).map(t => t.label).join(' · ');
    const g = guidesOf(i);
    return `<li class="rc card"><a class="rc-main" href="${rHref(lang, i)}"><span class="rh"><img class="logo-img" src="${favicon(h)}" alt="" width="36" height="36" loading="lazy"><strong>${esc(i.n)}</strong></span>` +
      (d ? `<p>${esc(d)}</p>` : '') +
      `<span class="h">${esc(h)}${tags ? ` · <span class="tags">${esc(tags)}</span>` : ''}</span></a>` +
      `<a class="rc-ext" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(ui.openSite)}: ${esc(i.n)}" title="${esc(ui.openSite)}"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` +
      (g.length ? `<a class="rc-g" href="${P(lang, `/qanday/${g[0].slug}/`)}"><i class="fa-solid fa-book-open" aria-hidden="true"></i>${esc(ui.guides)}</a>` : '') + `</li>`;
  };

  // Kategoriya sahifalari ham so'ralganda chiziladi (Lixev Free'da xotira kam)
  const lazy = new Map();
  const homeCrumb = lang => `<a href="${P(lang, '/')}">eLink</a>`;
  const breadcrumbLd = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, item], k) => ({ '@type': 'ListItem', position: k + 1, name, item })) });

  for (const lang of I.LANGS) {
    const ui = I.UI[lang];
    // ── Kategoriya sahifalari
    for (const c of cats) {
      const p = `/kategoriya/${c.slug}/`;
      lazy.set(P(lang, p), () => {
      const name = I.catName(c.id, c.name, lang), intro = I.catIntro(c.id, c.intro, lang);
      const url = SITE + P(lang, p);
      const alt = Object.fromEntries(I.LANGS.map(l => [l, P(l, p)]));
      const title = ui.catTitle(name, c.items.length);
      const top = c.items.slice(0, 4).map(i => i.n).join(', ');
      const description = intro ? `${ui.catChip(c.items.length)}. ${intro}` : ui.catDesc(name, c.items.length, top);
      const crumbs = `${homeCrumb(lang)} › <a href="${P(lang, '/kategoriya/')}">${esc(ui.crumbCats)}</a> › ${esc(name)}`;
      const body = `<span class="chip"><i class="fa-solid ${c.icon}" aria-hidden="true"></i>${esc(ui.catChip(c.items.length))}</span>
<h1>${esc(ui.catH1(name, c.items.length))}</h1>
<p class="lead">${esc(intro || ui.catLead(name))}${ui.catOpen(catSlug(c.id))}</p>
<ul class="res">
${c.items.map(i => card(i, lang)).join('\n')}
</ul>
<h2>${esc(ui.otherCats)}</h2>
<ul class="cats">${CATLINKS[lang]}</ul>`;
      const jsonld = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', '@id': url + '#page', url, name: title, description, inLanguage: lang,
          isPartOf: { '@id': `${SITE}/#website` },
          mainEntity: { '@type': 'ItemList', numberOfItems: c.items.length,
            itemListElement: c.items.slice(0, 100).map((i, k) => ({ '@type': 'ListItem', position: k + 1, name: i.n, url: SITE + rHref(lang, i) })) } },
        breadcrumbLd([['eLink', SITE + P(lang, '/')], [ui.crumbCats, SITE + P(lang, '/kategoriya/')], [name, url]]),
      ] };
      return layout({ title, description, canonical: url, body, jsonld, active: 'cat:' + c.id, crumbs, lang, alt });
    });
    }

    // ── Kategoriyalar ro'yxati
    lazy.set(P(lang, '/kategoriya/'), () => {
      const p = '/kategoriya/', url = SITE + P(lang, p);
      const alt = Object.fromEntries(I.LANGS.map(l => [l, P(l, p)]));
      const title = ui.listTitle(total);
      const description = ui.listDesc(cats.length, total);
      const crumbs = `${homeCrumb(lang)} › ${esc(ui.crumbCats)}`;
      const body = `<h1>${esc(ui.listH1)}</h1>
<p class="lead">${esc(description)}</p>
${cats.map(c => `<h2><i class="fa-solid ${c.icon}" style="color:var(--brand);font-size:17px;margin-right:6px" aria-hidden="true"></i><a href="${P(lang, `/kategoriya/${c.slug}/`)}">${esc(I.catName(c.id, c.name, lang))}</a> <span class="h">${esc(ui.count(c.items.length))}</span></h2>
<p class="lead">${esc(I.catIntro(c.id, c.intro, lang))} ${c.items.slice(0, 8).map(i => `<a href="${rHref(lang, i)}">${esc(i.n)}</a>`).join(', ')}…</p>`).join('\n')}`;
      const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: title, description, inLanguage: lang,
        isPartOf: { '@id': `${SITE}/#website` } };
      return layout({ title, description, canonical: url, body, jsonld, active: 'kategoriyalar', crumbs, lang, alt });
    });
  }

  // ── Resurs sahifasi (so'ralganda chiziladi)
  function renderResource(lang, slug) {
    const r = RES.get(slug); if (!r) return null;
    const { c, i, k } = r, ui = I.UI[lang];
    const u = safeUrl(i.u), h = host(u), d = I.desc(i.d, lang) || i.n;
    const name = I.catName(c.id, c.name, lang);
    const p = `/r/${slug}/`, url = SITE + P(lang, p);
    const alt = Object.fromEntries(I.LANGS.map(l => [l, P(l, p)]));
    const tags = mainTags(i.t, lang);
    const has = x => (i.t || []).includes(x);
    const price = has('bepul') ? I.TAGS.bepul[lang] : has('pullik') ? I.TAGS.pullik[lang] : '';
    const type = [has('web') && I.TAGS.web[lang], has('mobil') && I.TAGS.mobil[lang]].filter(Boolean).join(', ');
    const g = guidesOf(i);
    // O'xshashlar: shu bo'limda ro'yxatda yonma-yon turganlar (odatda mavzusi yaqin) — 12 ta
    const near = [];
    for (let s = 1; near.length < 12 && s < c.items.length; s++) {
      if (c.items[k + s]) near.push(c.items[k + s]);
      if (near.length < 12 && c.items[k - s]) near.push(c.items[k - s]);
    }
    const title = ui.resTitle(i.n, cut(d, 70));
    const description = cut(ui.resDesc(i.n, d.replace(/[.!]+$/, ''), name), 300);
    const crumbs = `${homeCrumb(lang)} › <a href="${P(lang, `/kategoriya/${c.slug}/`)}">${esc(name)}</a> › ${esc(i.n)}`;
    const fact = (icon, label, val) => val ? `<div class="fact card"><i class="fa-solid ${icon}" aria-hidden="true"></i><div><small>${esc(label)}</small><span>${val}</span></div></div>` : '';
    const body = `<div class="rp-hero card">
<img class="rp-logo" src="${favicon(h, 128)}" alt="${esc(i.n)}" width="72" height="72">
<div>
<h1>${esc(i.n)}</h1>
<p class="lead">${esc(d)}</p>
${tags.length ? `<div class="rp-tags">${tags.map(t => `<span class="rp-tag${t.k === 'bepul' ? ' ok' : ''}">${esc(t.label)}</span>`).join('')}</div>` : ''}
<div class="rp-btns"><a class="rp-go" href="${esc(u)}" target="_blank" rel="noopener">${esc(ui.visit)}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
<a class="g-act" href="${P(lang, '/')}?url=${encodeURIComponent(catSlug(c.id))}&amp;q=${encodeURIComponent(i.n)}"><i class="fa-solid fa-border-all" aria-hidden="true"></i>${esc(ui.openCatalog)}</a>
<button class="g-act" type="button" data-share><i class="fa-solid fa-share-nodes" aria-hidden="true"></i>${esc(ui.share)}</button></div>
</div>
</div>
<div class="facts rp-facts">
${fact(c.icon, ui.category, `<a href="${P(lang, `/kategoriya/${c.slug}/`)}">${esc(name)}</a>`)}
${fact('fa-globe', ui.address, `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(h)}</a>`)}
${fact('fa-tag', ui.price, esc(price))}
${fact('fa-mobile-screen-button', ui.type, esc(type))}
</div>
${g.length ? `<h2><i class="fa-solid fa-book-open" style="color:var(--brand);font-size:18px;margin-right:8px" aria-hidden="true"></i>${esc(ui.guidesFor(i.n))}${esc(ui.guideNote)}</h2>
<ul class="rel">${g.map(t0 => { const t = gTitle(t0, lang); return `<li><a class="card" href="${P(lang, `/qanday/${t.slug}/`)}"><span>${esc(t.meta.title)}${t.meta.duration ? `<small>${esc(t.meta.duration)}</small>` : ''}</span><i class="fa-solid fa-arrow-right ar" aria-hidden="true"></i></a></li>`; }).join('')}</ul>` : ''}
${near.length ? `<h2>${esc(ui.similar(name))}</h2>
<ul class="res">
${near.map(x => card(x, lang)).join('\n')}
</ul>
<p style="margin:14px 0 0"><a class="g-act" href="${P(lang, `/kategoriya/${c.slug}/`)}"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i>${esc(ui.allInCat(name, c.items.length))}</a></p>` : ''}
<h2>${esc(ui.otherCats)}</h2>
<ul class="cats">${CATLINKS[lang]}</ul>
<p class="note" style="margin-top:24px"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>${esc(ui.external)}</span></p>
<script>(function(){var b=document.querySelector('[data-share]');if(!b)return;b.addEventListener('click',function(){var u=location.href.split('#')[0];
if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){});return}
(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){var t=document.getElementById('sgToast');if(!t)return;t.lastElementChild.textContent=${JSON.stringify(ui.copied)};t.hidden=false;setTimeout(function(){t.hidden=true},2500)}).catch(function(){prompt('',u)})})})();</script>`;
    const jsonld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebPage', '@id': url + '#page', url, name: title, description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` },
        about: { '@type': 'Thing', name: i.n, url: u, description: d } },
      breadcrumbLd([['eLink', SITE + P(lang, '/')], [name, SITE + P(lang, `/kategoriya/${c.slug}/`)], [i.n, url]]),
    ] };
    // Tavsifi hali tarjima qilinmagan ruscha/inglizcha sahifa — Google'ga ko'rsatilmaydi (o'zbekcha nusxa bilan takror bo'lmasin)
    const robots = I.hasDesc(i.d, lang) ? undefined : 'noindex, follow';
    return layout({ title, description, canonical: url, body, jsonld, robots, active: 'cat:' + c.id, crumbs, lang, alt });
  }

  // So'ralgan sahifa: tayyor sahifalar yoki resurs sahifasi (oxirgi ~150 tasi xotirada saqlanadi)
  const cache = new Map();
  const api = {
    post: null,   // server.js beradi: tayyor JS/CSS manzillari va prefetch teglarini qo'yadi
    has: p => pages.has(p) || lazy.has(p) || !!matchRes(p) || hasGuide(p),
    get(p) {
      if (pages.has(p)) return pages.get(p);
      if (hasGuide(p)) return guidePages.get(p.replace(/\?.*$/, '')) || null;
      if (cache.has(p)) { const v = cache.get(p); cache.delete(p); cache.set(p, v); return v; }
      const m = lazy.has(p) ? null : matchRes(p);
      if (!lazy.has(p) && !m) return null;
      let html = lazy.has(p) ? lazy.get(p)() : renderResource(m.lang, m.slug); if (!html) return null;
      if (api.post) html = api.post(html);
      if (api.post) cache.set(p, html); if (cache.size > 150) cache.delete(cache.keys().next().value);
      return html;
    },
  };
  function hasGuide(p) {
    const m = /^\/(ru|en)\/qanday\//.exec(p);
    if (!m) return false;
    buildGuides(m[1]);
    return guidePages.has(p);
  }
  function matchRes(p) {
    const m = /^(?:\/(ru|en))?\/r\/([a-z0-9-]+)\/$/.exec(p);
    return m && RES.has(m[2]) ? { lang: m[1] || 'uz', slug: m[2] } : null;
  }

  // Bosh sahifa uchun ko'rinadigan kategoriya havolalari (index.html dagi <!--SEO_CATEGORIES--> o'rniga)
  const homeBlock = lang => `<style>
.seo-cats{padding:40px 16px 96px;font-size:13px;color:#64748b}
.seo-cats h2{font-size:15px;font-weight:900;color:#334155;margin:0 0 10px}
.seo-cats ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.seo-cats a{display:inline-block;border:1px solid #e2e8f0;border-radius:999px;padding:4px 12px;color:inherit;text-decoration:none}
.seo-cats a:hover{color:#7c3aed;border-color:#a78bfa}
.seo-more>summary{cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#7c3aed;padding:6px 12px;border:1px solid #ddd6fe;border-radius:999px;list-style:none;margin-bottom:12px}.seo-more>summary::-webkit-details-marker{display:none}.seo-more>summary::after{content:"▾"}.seo-more[open]>summary::after{content:"▴"}.dark .seo-more>summary{color:#c4b5fd;border-color:#4c1d95}
.seo-cats{padding:16px 16px 96px}
.dark .seo-cats{color:#94a3b8}.dark .seo-cats h2{color:#e2e8f0}.dark .seo-cats a{border-color:#334155}
</style>
<section class="seo-cats" aria-labelledby="seoCatsTitle">
<details class="seo-more"><summary>${esc(I.UI[lang].allGuides)} · ${esc(I.UI[lang].allCats)}</summary>
${TASKS[lang].published.length ? `<h2>${esc(I.UI[lang].guides)}</h2>
<ul style="margin-bottom:24px">${TASKS[lang].published.map(t => `<li><a href="${P(lang, `/qanday/${t.slug}/`)}">${esc(t.meta.title)}</a></li>`).join('')}<li><a href="${P(lang, '/qanday/')}">${esc(I.UI[lang].allGuides)} →</a></li></ul>` : ''}
<h2 id="seoCatsTitle">${esc(I.UI[lang].allCats)}</h2>
<ul>${cats.map(c => `<li><a href="${P(lang, `/kategoriya/${c.slug}/`)}">${esc(I.catName(c.id, c.name, lang))} (${c.items.length})</a></li>`).join('')}</ul>
</details>
</section>`;

  const today = new Date().toISOString().slice(0, 10);
  const url = (loc, freq, pr, mod = today) => `  <url><loc>${SITE}${loc}</loc><lastmod>${mod}</lastmod><changefreq>${freq}</changefreq><priority>${pr}</priority></url>`;
  const sm = [];
  for (const lang of I.LANGS) {
    sm.push(url(P(lang, '/'), 'daily', lang === 'uz' ? '1.0' : '0.9'));
    sm.push(url(P(lang, '/kategoriya/'), 'weekly', '0.9'));
    cats.forEach(c => sm.push(url(P(lang, `/kategoriya/${c.slug}/`), 'weekly', '0.8')));
  }
  for (const lang of I.LANGS) if (TASKS[lang].published.length) {
    sm.push(url(P(lang, '/qanday/'), 'weekly', '0.9'), url(P(lang, '/qanday/kalkulyator/'), 'monthly', '0.7'));
    TASKS[lang].published.forEach(t => sm.push(url(P(lang, `/qanday/${t.slug}/`), 'monthly', '0.9', /^\d{4}-\d{2}-\d{2}$/.test(t.meta.checked || '') ? t.meta.checked : today)));
  }
  for (const lang of I.LANGS) for (const [s, r] of RES) if (I.hasDesc(r.i.d, lang)) sm.push(url(P(lang, `/r/${s}/`), 'monthly', '0.6'));
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm.join('\n')}\n</urlset>\n`;

  return Object.assign(api, { pages, sitemap, homeBlocks: Object.fromEntries(I.LANGS.map(l => [l, homeBlock(l)])),
    homeBlock: homeBlock('uz'), guidesJson: tasks.json, guidesJsonAll: tasks.jsonAll,
    guidesJsonL: Object.fromEntries(I.LANGS.map(l => [l, TASKS[l].json])),
    cats, guideTasks: tasks.published.concat(tasks.drafts), guideTasksL: Object.fromEntries(I.LANGS.map(l => [l, TASKS[l].published.concat(TASKS[l].drafts)])), resSlug: i => slugOf.get(i),
    stats: { categories: cats.length, resources: total, resourcePages: RES.size, tasks: tasks.published.length, drafts: tasks.drafts.length } });
}

module.exports = { META, SPECIAL_SLUG, catSlug, build, pageCss: () => ({ body: PAGE_CSS_FULL(), hash: PAGE_CSS_HASH }) };
