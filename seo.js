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
:root{--bg:#f6f7fb;--card:#fff;--text:#0f172a;--muted:#475569;--soft:#64748b;--line:#e5e7eb;--brand:#7c3aed;--brand-2:#c026d3;
--brand-soft:#f3efff;--brand-ink:#5b21b6;--ok:#059669;--ok-soft:#ecfdf5;--warn:#b45309;--warn-soft:#fffbeb;--warn-line:#fde68a;
--shadow:0 1px 2px rgba(15,23,42,.04),0 4px 16px rgba(15,23,42,.06);--r:16px}
@media (prefers-color-scheme:dark){:root{--bg:#0b1020;--card:#121a2e;--text:#e8ecf4;--muted:#b6c0d2;--soft:#8a96ab;--line:#22304a;
--brand:#a78bfa;--brand-2:#e879f9;--brand-soft:#1f1a3d;--brand-ink:#d9ccff;--ok:#34d399;--ok-soft:#0f2a22;--warn:#fbbf24;
--warn-soft:#2a210c;--warn-line:#5c4510;--shadow:0 1px 2px rgba(0,0,0,.3)}}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:80px}
body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased}
a{color:var(--brand)}img{max-width:100%}
.wrap,main,footer{max-width:1080px;margin:0 auto;padding:0 16px}
header.top{position:sticky;top:0;z-index:20;background:var(--bg);background:color-mix(in srgb,var(--bg) 85%,transparent);backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;gap:20px;height:60px}
.logo{font-weight:900;font-size:20px;letter-spacing:-.02em;text-decoration:none;color:var(--text)}.logo b{background:linear-gradient(90deg,var(--brand),var(--brand-2));-webkit-background-clip:text;background-clip:text;color:transparent}
header.top nav{display:flex;gap:4px;margin-left:auto}header.top nav a{color:var(--muted);text-decoration:none;font-size:14px;font-weight:600;padding:8px 10px;border-radius:10px}
header.top nav a:hover,header.top nav a[aria-current]{color:var(--text);background:var(--card)}
.btn{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(90deg,var(--brand),var(--brand-2));color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:9px 14px;font-size:14px;white-space:nowrap}
@media (max-width:640px){header.top nav a.hide-sm{display:none}header.top .wrap{gap:8px}header.top nav{margin-left:auto}}
main{padding-top:20px}
nav.crumbs{font-size:13px;color:var(--soft);margin:0 0 12px}nav.crumbs a{color:var(--soft);text-decoration:none}nav.crumbs a:hover{color:var(--brand)}
h1{font-size:clamp(28px,4.2vw,40px);line-height:1.15;letter-spacing:-.02em;margin:6px 0 12px}
h2{font-size:22px;line-height:1.3;letter-spacing:-.01em;margin:40px 0 14px}
.lead{color:var(--muted);max-width:720px;margin:0 0 20px;font-size:17px}
.h{font-size:12px;color:var(--soft)}.tags{font-size:11px;color:var(--brand)}
ul.res{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
ul.res li{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:var(--shadow)}
ul.res a{font-weight:700;text-decoration:none;color:var(--text)}ul.res a:hover{color:var(--brand)}
ul.res p{margin:4px 0 6px;font-size:14px;color:var(--muted)}
ul.cats{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}
ul.cats a{display:inline-block;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:14px;text-decoration:none;color:var(--muted)}
ul.cats a:hover{border-color:var(--brand);color:var(--brand)}
footer{color:var(--soft);font-size:13px;padding-top:40px;padding-bottom:48px}footer a{color:var(--soft)}
.draft{display:flex;gap:8px;align-items:center;background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn-line);border-radius:12px;padding:10px 14px;font-size:14px;font-weight:700;margin:0 0 16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow)}

/* ── Qo'llanma sahifasi ── */
.chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--brand-ink);background:var(--brand-soft);border-radius:999px;padding:4px 10px;text-decoration:none}
.g-head{max-width:820px}
.answer{display:flex;gap:14px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--brand);border-radius:var(--r);padding:16px 18px;margin:16px 0 18px;box-shadow:var(--shadow);font-size:16.5px}
.answer .ic{flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--brand-soft);font-size:18px}
.answer b{display:block;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--brand-ink);margin-bottom:2px}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:0 0 8px}
.fact{display:flex;gap:12px;align-items:flex-start;padding:14px 16px}
.fact .ic{flex:none;font-size:20px;line-height:1.2}.fact small{display:block;font-size:12px;font-weight:700;color:var(--soft);text-transform:uppercase;letter-spacing:.05em}
.fact span{font-weight:600;font-size:15px;line-height:1.4}
.checked{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--ok);background:var(--ok-soft);border-radius:999px;padding:4px 10px;font-weight:600;margin-top:8px}
.g-layout{display:grid;grid-template-columns:220px minmax(0,1fr);gap:40px;margin-top:28px;align-items:start}
.g-layout>*{min-width:0}.toc{position:sticky;top:84px;font-size:14px;min-width:0}
.toc b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--soft);margin-bottom:8px}
.toc ol{list-style:none;margin:0;padding:0;border-left:2px solid var(--line)}
.toc a{display:block;padding:6px 0 6px 14px;margin-left:-2px;border-left:2px solid transparent;color:var(--muted);text-decoration:none;line-height:1.35}
.toc a:hover,.toc a.on{color:var(--brand);border-left-color:var(--brand)}
@media (max-width:860px){.g-layout{grid-template-columns:minmax(0,1fr);gap:8px;margin-top:20px}.toc{position:static}.facts{gap:6px}.fact{padding:10px 14px}
.toc ol{display:flex;gap:6px;overflow-x:auto;border:0;padding-bottom:4px;scrollbar-width:none}
.toc a{white-space:nowrap;border:1px solid var(--line);border-radius:999px;padding:6px 12px;margin:0;background:var(--card)}
.toc a.on{border-color:var(--brand)}}
.guide{max-width:760px;min-width:0}
.guide section{margin:0 0 36px}.guide h2{display:flex;align-items:center;gap:10px;margin:0 0 14px}
.guide h2 .ic{width:34px;height:34px;flex:none;border-radius:10px;display:grid;place-items:center;background:var(--brand-soft);font-size:17px}
.guide p{margin:0 0 12px}.guide ul,.guide ol{padding-left:22px}.guide li{margin:6px 0}
.guide table{border-collapse:separate;border-spacing:0;width:100%;font-size:15px;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.guide th,.guide td{padding:10px 14px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
.guide tr:last-child td{border-bottom:0}.guide th{font-size:13px;color:var(--soft);background:var(--bg)}
a.go{display:inline-flex;align-items:center;gap:6px;margin:6px 0 2px;background:var(--brand);color:#fff;font-weight:700;font-size:14px;border-radius:10px;padding:7px 12px;text-decoration:none}
a.go:hover{filter:brightness(1.08)}a.go::after{content:"↗";font-weight:400}
/* qadamlar */
ol.steps{list-style:none;padding:0;margin:0;counter-reset:s}
ol.steps li{position:relative;padding:0 0 22px 52px;margin:0;counter-increment:s}
ol.steps li::before{content:counter(s);position:absolute;left:0;top:0;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;
font-weight:800;font-size:15px;color:#fff;background:linear-gradient(135deg,var(--brand),var(--brand-2))}
ol.steps li::after{content:"";position:absolute;left:16px;top:38px;bottom:4px;width:2px;background:var(--line)}
ol.steps li:last-child::after{display:none}ol.steps li:last-child{padding-bottom:0}
ol.steps .st{padding-top:5px}ol.steps .st p{margin:0 0 4px}
/* kerakli narsalar */
.need{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.need label{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;cursor:pointer;transition:border-color .15s}
.need input{appearance:none;flex:none;width:22px;height:22px;margin:1px 0 0;border:2px solid var(--line);border-radius:7px;background:var(--card);cursor:pointer;display:grid;place-items:center}
.need input:checked{background:var(--ok);border-color:var(--ok)}.need input:checked::after{content:"✓";color:#fff;font-size:14px;font-weight:900}
.need label:has(input:checked){border-color:var(--ok)}.need label:has(input:checked) .tx{color:var(--soft);text-decoration:line-through}
.need-progress{font-size:13px;color:var(--soft);margin:8px 0 0}
/* xatolar */
.warns{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.warns li{margin:0;display:flex;gap:12px;background:var(--warn-soft);border:1px solid var(--warn-line);border-radius:14px;padding:12px 14px}
.warns li::before{content:"⚠️";flex:none}.warns strong{color:var(--warn)}
/* savollar */
details.faq{padding:0;margin:0 0 10px;overflow:hidden}
details.faq summary{cursor:pointer;list-style:none;padding:14px 46px 14px 16px;font-weight:700;position:relative}
details.faq summary::-webkit-details-marker{display:none}
details.faq summary::after{content:"+";position:absolute;right:16px;top:10px;font-size:22px;font-weight:400;color:var(--brand);transition:transform .2s}
details.faq[open] summary::after{transform:rotate(45deg)}
details.faq .a{padding:0 16px 14px;color:var(--muted)}details.faq .a p:last-child{margin:0}
/* pastki qism */
.after{max-width:760px;margin-left:260px}@media (max-width:860px){.after{margin-left:0}}
.src{padding:16px 18px;margin:0 0 14px}.src b{display:block;font-size:13px;color:var(--soft);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px}
.src ul{margin:0;padding-left:18px}.src li{margin:4px 0}
.note{font-size:13px;color:var(--soft);margin:0 0 18px}
.fb{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:16px 18px;margin:0 0 8px}
.fb span{font-weight:700;margin-right:auto}
.fb button{font:inherit;font-size:14px;cursor:pointer;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:999px;padding:7px 14px}
.fb button:hover{border-color:var(--brand)}
.rel{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.rel a{display:block;height:100%;padding:14px 16px;text-decoration:none;color:var(--text);font-weight:700}.rel a:hover{border-color:var(--brand)}
.rel small{display:block;font-weight:500;color:var(--soft);font-size:13px;margin-top:4px}

/* ── Qo'llanmalar ro'yxati ── */
.hub-hero{padding:20px 0 6px}.hub-hero .lead{margin-bottom:8px}
.cluster{margin:34px 0 0}.cluster h2{display:flex;align-items:center;gap:10px;margin:0 0 14px}
.cluster h2 .ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--brand-soft);font-size:18px}
ul.tasks{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
ul.tasks a{display:flex;flex-direction:column;gap:6px;height:100%;padding:16px 18px;text-decoration:none;color:var(--text);transition:border-color .15s,transform .15s}
ul.tasks a:hover{border-color:var(--brand);transform:translateY(-1px)}
ul.tasks strong{font-size:16.5px;line-height:1.35}ul.tasks p{margin:0;font-size:14px;color:var(--muted)}
ul.tasks .meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:6px}
ul.tasks .meta span{font-size:12px;color:var(--soft);background:var(--bg);border-radius:999px;padding:2px 8px}
ul.tasks .meta .dr{color:var(--warn);background:var(--warn-soft)}`;

function layout({ title, description, canonical, body, jsonld, robots, active }) {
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
<header class="top"><div class="wrap"><a class="logo" href="/">e<b>Link</b>.uz</a>
<nav aria-label="Asosiy bo'limlar"><a class="hide-sm" href="/kategoriya/"${active === 'kategoriya' ? ' aria-current="page"' : ''}>Kategoriyalar</a><a href="/qanday/"${active === 'qanday' ? ' aria-current="page"' : ''}>Qanday qilinadi?</a></nav>
<a class="btn" href="/">Katalog</a></div></header>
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
    pages.set(`/kategoriya/${c.slug}/`, layout({ title, description, canonical: url, body, jsonld, active: "kategoriya" }));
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
    pages.set('/kategoriya/', layout({ title, description, canonical: url, body, jsonld, active: "kategoriya" }));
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

  return { pages, sitemap, homeBlock, guidesJson: tasks.json, guidesJsonAll: tasks.jsonAll,
    stats: { categories: cats.length, resources: total, tasks: tasks.published.length, drafts: tasks.drafts.length } };
}

module.exports = { build };
