#!/usr/bin/env node
// Tekshiruv natijalaridan jadval: node tools/link-report.js
// Kirish: tekshiruv/natija.json (+ tekshiruv/qayta.json — qayta tekshiruv natijasi ustun turadi)
// Chiqish: tekshiruv/jadval.html (brauzerda ko'rish) va tekshiruv/jadval.csv (Excel)
//          tekshiruv/taklif.json — tasdiqlangach data.js ga qo'llash uchun (tools/apply-links.js)
'use strict';
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'tekshiruv');

const first = JSON.parse(fs.readFileSync(path.join(DIR, 'natija.json'), 'utf8'));
let again = [];
try { again = JSON.parse(fs.readFileSync(path.join(DIR, 'qayta.json'), 'utf8')); } catch {}
const re = new Map(again.map(r => [r.url, r]));
const rows = first.map(r => {
  const q = re.get(r.url);
  return q ? { ...q, firstWhy: r.why, rechecked: true } : r;
});

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Yo'naltirish kirish sahifasiga yoki umumiy portalga bo'lsa — havolani almashtirmaymiz
const NOT_A_MOVE = /(^|\.)(accounts\.google\.com|login\.|auth\.|signin\.|sso\.|id\.)/i;
const PARKED = /expireddomains|hugedomains|sedo\.|dan\.com|afternic|bodis|parkingcrew|above\.com|domainmarket|undeveloped|squadhelp|atom\.com/i;

// Ochiq DNS (Google/Cloudflare) natijasi: mahalliy tarmoqda bloklanganlar o'lik hisoblanmaydi
let dns = {}, alt = {};
try { dns = JSON.parse(fs.readFileSync(path.join(DIR, 'dns.json'), 'utf8')); } catch {}
try { alt = JSON.parse(fs.readFileSync(path.join(DIR, 'dns-alt.json'), 'utf8')); } catch {}
const hn = u => { try { return new URL(u).hostname; } catch { return ''; } };

// Qo'lda aniqlangan yangi manzillar (sayt boshqa domenga ko'chgan, eski domen o'chgan) — tekshirilgan: 200
const MOVED = {
  'xalqbank.uz': 'https://xb.uz/', 'howtojoinjava.com': 'https://howtodoinjava.com/', 'check.io': 'https://checkio.org/',
  'sonner.emilkowalski.pl': 'https://sonner.emilkowal.ski/', 'vaul.emilkowalski.pl': 'https://vaul.emilkowal.ski/', 'beego.vip': 'https://beego.wiki/',
};

const plan = { ochirish: [], yangilash: [], qolda: [], bloklangan: [], tegmaslik: [] };
for (const r of rows) {
  const fh = host(r.final), oh = host(r.url), h = hn(r.url), d = dns[h];
  if (MOVED[h.replace(/^www\./, '')] && r.state !== 'ishlaydi') {
    plan.yangilash.push({ ...r, sabab: `Sayt yangi domenga ko'chgan: ${h} → ${host(MOVED[h.replace(/^www\./, '')])}`, yangi: MOVED[h.replace(/^www\./, '')] });
    continue;
  }
  if (r.state === 'yonaltirildi') {
    if (PARKED.test(fh)) plan.ochirish.push({ ...r, sabab: 'Domen sotuvga qo\'yilgan / bo\'sh (' + fh + ')' });
    else if (NOT_A_MOVE.test(fh)) plan.tegmaslik.push({ ...r, sabab: 'Kirish sahifasiga yo\'naltiradi — havola to\'g\'ri' });
    else plan.yangilash.push({ ...r, sabab: `${oh} → ${fh}`, yangi: r.final });
    continue;
  }
  if (r.state !== 'ochilmadi' && r.state !== 'javobsiz') continue;
  const dnsErr = /ENOTFOUND|EAI_AGAIN/.test(r.why);
  if (alt[h]) {                                   // "www." bilan yoki "www." siz ishlaydi — havolani tuzatamiz
    const u = new URL(r.url); u.hostname = alt[h];
    plan.yangilash.push({ ...r, sabab: `Havola xato yozilgan: ${h} → ${alt[h]}`, yangi: u.href });
  } else if (d === 'yoq') {
    plan.ochirish.push({ ...r, sabab: 'Domen mavjud emas (ochiq DNS da ham topilmadi)' });
  } else if (d === 'mavjud' && (dnsErr || /TIMEOUT|ECONNRESET|ETIMEDOUT|ALTNAME|EPROTO|ECONNREFUSED/.test(r.why))) {
    plan.bloklangan.push({ ...r, sabab: 'Domen bor, lekin bu tarmoqda ochilmadi (' + r.why + ') — O\'zbekistonda bloklangan bo\'lishi mumkin' });
  } else if (/HTTP 40[4]|HTTP 410/.test(r.why)) {
    plan.qolda.push({ ...r, sabab: 'Sahifa topilmadi (' + r.why + ') — sayt bosh sahifasini tekshiring' });
  } else if (/CERT_HAS_EXPIRED|SELF_SIGNED/.test(r.why)) {
    plan.ochirish.push({ ...r, sabab: 'SSL sertifikat muddati o\'tgan / soxta — sayt qarovsiz' });
  } else {
    plan.qolda.push({ ...r, sabab: (r.state === 'javobsiz' ? 'Ikki marta javob bermadi' : 'Ochilmadi') + ' (' + r.why + ')' });
  }
}

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TITLES = {
  ochirish: ['O\'chirish taklif qilinadi', 'Sayt yopilgan, domen yo\'q yoki sotuvga qo\'yilgan'],
  yangilash: ['Havolani yangilash', 'Sayt ko\'chgan — eski havola yangi manzilga yo\'naltiradi'],
  qolda: ['Qo\'lda ko\'rish kerak', 'Sahifa topilmadi yoki ikki marta javob bermadi'],
  bloklangan: ['Bloklangan bo\'lishi mumkin — tegmaslik', 'Domen mavjud (Google/Cloudflare DNS), lekin O\'zbekiston tarmog\'ida ochilmadi'],
};
const section = k => {
  const list = plan[k].sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name));
  return `<section id="${k}"><h2>${TITLES[k][0]} <span>${list.length}</span></h2><p>${TITLES[k][1]}</p>
<table><thead><tr><th>#</th><th>Bo'lim</th><th>Nomi</th><th>Hozirgi havola</th>${k === 'yangilash' ? '<th>Yangi havola</th>' : '<th>Sabab</th>'}</tr></thead><tbody>
${list.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.cat)}</td><td><b>${esc(r.name)}</b></td><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a></td>${
    k === 'yangilash' ? `<td><a href="${esc(r.yangi)}" target="_blank" rel="noopener">${esc(r.yangi)}</a></td>` : `<td>${esc(r.sabab)}</td>`}</tr>`).join('\n')}
</tbody></table></section>`;
};
const total = rows.length, ok = rows.filter(r => r.state === 'ishlaydi').length, prot = rows.filter(r => r.state === 'himoyalangan').length + plan.tegmaslik.length;
const html = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>eLink — katalog havolalari tekshiruvi</title><style>
body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;padding:24px;background:#f6f7fb;color:#0f172a}
h1{margin:0 0 4px;font-size:24px}.sub{color:#64748b;margin:0 0 18px}
.kpi{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 22px}.kpi a{flex:1;min-width:150px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;text-decoration:none;color:inherit}
.kpi b{display:block;font-size:24px}.kpi small{color:#64748b}.red b{color:#dc2626}.blue b{color:#2563eb}.amber b{color:#d97706}.green b{color:#059669}
section{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;margin:0 0 18px;overflow-x:auto}
h2{margin:0;font-size:18px}h2 span{font-size:13px;background:#eef2ff;color:#4338ca;border-radius:99px;padding:2px 9px;vertical-align:middle}section>p{margin:4px 0 12px;color:#64748b}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{text-align:left;padding:7px 9px;border-bottom:1px solid #f1f5f9;vertical-align:top}th{background:#f8fafc;color:#475569;font-size:12px}
td a{color:#2563eb;word-break:break-all}tr:hover td{background:#fafafa}
</style></head><body>
<h1>Katalog havolalari tekshiruvi</h1><p class="sub">${new Date().toISOString().slice(0, 10)} · ${total} ta resurs (admin panelda o'chirilganlar hisobga olinmagan) · shubhalilar ikki marta tekshirildi</p>
<div class="kpi"><a class="green"><b>${ok}</b><small>Ishlaydi</small></a><a class="green"><b>${prot}</b><small>Ishlaydi, robotlarni to'sadi</small></a>
<a class="red" href="#ochirish"><b>${plan.ochirish.length}</b><small>O'chirish taklifi</small></a><a class="blue" href="#yangilash"><b>${plan.yangilash.length}</b><small>Havolani yangilash</small></a>
<a class="amber" href="#qolda"><b>${plan.qolda.length}</b><small>Qo'lda ko'rish</small></a><a href="#bloklangan"><b>${plan.bloklangan.length}</b><small>Bloklangan bo'lishi mumkin</small></a></div>
${section('ochirish')}${section('yangilash')}${section('qolda')}${section('bloklangan')}
</body></html>`;
fs.writeFileSync(path.join(DIR, 'jadval.html'), html);

const csv = ['Taklif;Bo\'lim;Nomi;Hozirgi havola;Yangi havola;Sabab'];
for (const k of ['ochirish', 'yangilash', 'qolda', 'bloklangan']) for (const r of plan[k])
  csv.push([TITLES[k][0], r.cat, r.name, r.url, r.yangi || '', r.sabab].map(v => '"' + String(v || '').replace(/"/g, '""') + '"').join(';'));
fs.writeFileSync(path.join(DIR, 'jadval.csv'), '﻿' + csv.join('\r\n'));
fs.writeFileSync(path.join(DIR, 'taklif.json'), JSON.stringify({
  ochirish: plan.ochirish.map(r => ({ cat: r.cat, name: r.name, url: r.url })),
  yangilash: plan.yangilash.map(r => ({ cat: r.cat, name: r.name, url: r.url, yangi: r.yangi })),
}, null, 1));
console.log(JSON.stringify({ jami: total, ishlaydi: ok, himoyalangan: prot, ochirish: plan.ochirish.length, yangilash: plan.yangilash.length, qolda: plan.qolda.length, bloklangan: plan.bloklangan.length }));
