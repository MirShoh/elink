#!/usr/bin/env node
// Katalogdagi barcha saytlarni tekshirish: node tools/link-check.js [chiqish_papkasi]
// Natija: tekshiruv/natija.json va tekshiruv/natija.csv (Excel'da ochiladi).
// Holatlar:
//   ishlaydi      — sayt javob berdi (2xx/3xx)
//   himoyalangan  — 401/403/429/503: sayt bor, lekin robotlarni to'sadi (odatda ishlaydi)
//   yonaltirildi  — boshqa domenga yo'naltirildi (domen sotilgan/ko'chgan bo'lishi mumkin) — qo'lda ko'ring
//   ochilmadi     — 404/410, domen topilmadi, ulanish rad etildi, SSL xato — katalogdan olib tashlashga nomzod
//   javobsiz      — vaqt tugadi / 5xx — keyinroq qayta tekshirish kerak
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'tekshiruv'));
const CONCURRENCY = +process.env.CONC || 32, TIMEOUT = +process.env.TIMEOUT || 15000, MAX_REDIRECTS = 6;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// data.js ni ochish (XOR + base64) — lib/server/catalog.ts dagi bilan bir xil
const data = (() => { const b = Buffer.from(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8').match(/_D\s*=\s*"([^"]+)"/)[1], 'base64');
  const K = 'elink_uz_2026_secure'; for (let i = 0; i < b.length; i++) b[i] ^= K.charCodeAt(i % K.length); return JSON.parse(b.toString('utf8')); })();
const items = [];
for (const c of data) for (const i of (c.items || [])) items.push({ cat: String(c.title || c.id).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim(), name: i.n, url: i.u });

const base = h => String(h || '').toLowerCase().replace(/^www\./, '').split('.').slice(-2).join('.');

function fetchOnce(url) {
  return new Promise(resolve => {
    let u;
    try { u = new URL(url); } catch { return resolve({ err: 'BAD_URL' }); }
    const lib = u.protocol === 'http:' ? http : https;
    const req = lib.request(u, { method: 'GET', timeout: TIMEOUT, headers: {
      'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'uz,ru;q=0.9,en;q=0.8' } }, res => {
      res.destroy();   // faqat sarlavhalar kerak
      resolve({ status: res.statusCode, location: res.headers.location });
    });
    req.on('timeout', () => req.destroy(Object.assign(new Error('TIMEOUT'), { code: 'TIMEOUT' })));
    req.on('error', e => resolve({ err: e.code || e.message }));
    req.end();
  });
}

async function check(url) {
  let cur = url, hops = 0, r;
  while (true) {
    r = await fetchOnce(cur);
    if (r.err || !(r.status >= 300 && r.status < 400 && r.location) || hops >= MAX_REDIRECTS) break;
    try { cur = new URL(r.location, cur).href; } catch { break; }
    hops++;
  }
  return { ...r, final: cur, hops };
}

function classify(item, r) {
  const DEAD_ERR = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID',
    'DEPTH_ZERO_SELF_SIGNED_CERT', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'SELF_SIGNED_CERT_IN_CHAIN', 'BAD_URL', 'EPROTO'];
  if (r.err) {
    // Sertifikat zanjiri to'liq emas yoki sarlavha juda katta — Node rad etadi, brauzer esa odatda ochadi
    if (/UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT/.test(r.err)) return ['himoyalangan', r.err + ' (brauzerda ochilishi mumkin)'];
    if (/^HPE_/.test(r.err)) return ['himoyalangan', r.err];
    if (r.err === 'TIMEOUT' || r.err === 'ECONNRESET' || r.err === 'ETIMEDOUT' || r.err === 'EHOSTUNREACH') return ['javobsiz', r.err];
    if (DEAD_ERR.includes(r.err) || /CERT|SSL|TLS/i.test(r.err)) return ['ochilmadi', r.err];
    return ['javobsiz', r.err];
  }
  const s = r.status;
  let fromHost = '', toHost = '';
  try { fromHost = new URL(item.url).hostname; toHost = new URL(r.final).hostname; } catch {}
  if (s === 404 || s === 410) return ['ochilmadi', 'HTTP ' + s];
  if ([400, 401, 402, 403, 405, 417, 418, 429, 503, 999].includes(s)) return ['himoyalangan', 'HTTP ' + s];
  if (s >= 500) return ['javobsiz', 'HTTP ' + s];
  if (s >= 200 && s < 400) {
    if (toHost && base(fromHost) !== base(toHost)) return ['yonaltirildi', '→ ' + toHost];
    return ['ishlaydi', 'HTTP ' + s];
  }
  return ['javobsiz', 'HTTP ' + s];
}

// Admin paneldan o'chirilganlar (saytda ko'rinmaydi) — tekshirilmaydi
function fetchDeleted() {
  return new Promise(resolve => {
    const body = JSON.stringify({ path: '/rest/v1/deleted_resources?select=name', method: 'GET' });
    const req = https.request('https://elink.uz/api/supabase', { method: 'POST', timeout: TIMEOUT,
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://elink.uz', 'Content-Length': Buffer.byteLength(body) } }, res => {
      let s = ''; res.on('data', c => s += c);
      res.on('end', () => { try { resolve(new Set(JSON.parse(s).map(r => String(r.name || '').toLowerCase()))); } catch { resolve(new Set()); } });
    });
    req.on('error', () => resolve(new Set())); req.on('timeout', () => req.destroy());
    req.end(body);
  });
}

async function main() {
  const onlyFile = process.env.ONLY;   // qayta tekshirish: faqat shu JSON dagi URL lar
  const deleted = await fetchDeleted();
  let list = items.filter(i => !deleted.has(String(i.name).toLowerCase()));
  console.log(`Tekshiriladi: ${list.length} ta (o'chirilgan ${items.length - list.length} ta tashlab ketildi)`);
  if (onlyFile) { const only = new Set(JSON.parse(fs.readFileSync(onlyFile, "utf8"))); list = list.filter(i => only.has(i.url)); }
  const results = new Array(list.length);
  let next = 0, done = 0;
  const t0 = Date.now();
  async function worker() {
    while (next < list.length) {
      const k = next++, it = list[k];
      const r = await check(it.url);
      const [state, why] = classify(it, r);
      results[k] = { ...it, state, why, final: r.final };
      if (++done % 200 === 0) console.log(`${done}/${list.length} (${Math.round((Date.now() - t0) / 1000)}s)`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  fs.mkdirSync(OUT, { recursive: true });
  const name = onlyFile ? 'qayta' : 'natija';
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(results, null, 1));
  const csv = ['Holat;Sabab;Kategoriya;Nomi;Havola;Yakuniy manzil']
    .concat(results.map(r => [r.state, r.why, r.cat, r.name, r.url, r.final].map(v => '"' + String(v || '').replace(/"/g, '""') + '"').join(';')));
  fs.writeFileSync(path.join(OUT, name + '.csv'), '﻿' + csv.join('\r\n'));
  const count = {};
  results.forEach(r => { count[r.state] = (count[r.state] || 0) + 1; });
  console.log('Tayyor:', results.length, 'ta,', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(count));
}
main();
