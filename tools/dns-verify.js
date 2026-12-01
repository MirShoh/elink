#!/usr/bin/env node
// "Domen topilmadi" chiqqan saytlarni ochiq DNS (Google, Cloudflare — DNS-over-HTTPS) orqali qayta tekshiradi.
// Mahalliy DNS / provayder bloklagan saytlar o'lik deb hisoblanmasin.
// node tools/dns-verify.js  → tekshiruv/dns.json  { host: 'mavjud' | 'yoq' | 'nomalum' }
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const DIR = path.join(__dirname, '..', 'tekshiruv');

const rows = JSON.parse(fs.readFileSync(path.join(DIR, 'natija.json'), 'utf8'));
let again = []; try { again = JSON.parse(fs.readFileSync(path.join(DIR, 'qayta.json'), 'utf8')); } catch {}
const re = new Map(again.map(r => [r.url, r]));
const hosts = new Set();
for (const r0 of rows) {
  const r = re.get(r0.url) || r0;
  if (r.state === 'ochilmadi' || r.state === 'javobsiz') { try { hosts.add(new URL(r.url).hostname); } catch {} }
}

function doh(url) {
  return new Promise(resolve => {
    const req = https.get(url, { headers: { accept: 'application/dns-json' }, timeout: 12000 }, res => {
      let s = ''; res.on('data', c => s += c); res.on('end', () => { try { resolve(JSON.parse(s)); } catch { resolve(null); } });
    });
    req.on('error', () => resolve(null)); req.on('timeout', () => req.destroy());
  });
}
// Status 0 = javob bor (NOERROR), 3 = NXDOMAIN (domen yo'q)
async function lookup(h) {
  const answers = await Promise.all([
    doh('https://dns.google/resolve?type=A&name=' + encodeURIComponent(h)),
    doh('https://cloudflare-dns.com/dns-query?type=A&name=' + encodeURIComponent(h)),
  ]);
  if (answers.some(a => a && a.Status === 0 && (a.Answer || []).length)) return 'mavjud';
  if (answers.some(a => a && a.Status === 3)) return 'yoq';
  if (answers.some(a => a && a.Status === 0)) return 'yoq';   // domen bor, lekin hech qanday manzil yo'q
  return 'nomalum';
}

(async () => {
  const list = [...hosts], out = {};
  for (let i = 0; i < list.length; i += 10) {
    await Promise.all(list.slice(i, i + 10).map(async h => { out[h] = await lookup(h); }));
  }
  // Domen yo'q bo'lsa — "www." li yoki "www." siz varianti ishlaydimi (havola noto'g'ri yozilgan bo'lishi mumkin)
  const alt = {};
  for (const h of list.filter(h => out[h] === 'yoq')) {
    const a = h.startsWith('www.') ? h.slice(4) : 'www.' + h;
    if (await lookup(a) === 'mavjud') alt[h] = a;
  }
  fs.writeFileSync(path.join(DIR, 'dns.json'), JSON.stringify(out, null, 1));
  fs.writeFileSync(path.join(DIR, 'dns-alt.json'), JSON.stringify(alt, null, 1));
  console.log('Muqobil manzili ishlaydigan:', Object.keys(alt).length, JSON.stringify(alt));
  const c = {}; Object.values(out).forEach(v => c[v] = (c[v] || 0) + 1);
  console.log(list.length, 'ta domen:', JSON.stringify(c));
})();
