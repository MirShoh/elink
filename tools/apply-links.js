#!/usr/bin/env node
// tekshiruv/taklif.json dagi takliflarni data.js ga qo'llaydi:
//   ochirish  — resurs olib tashlanadi
//   yangilash — havola yangi manzilga almashtiriladi (utm_* va shu kabi kuzatuv parametrlari olib tashlanadi)
// node tools/apply-links.js          — nima o'zgarishini ko'rsatadi
// node tools/apply-links.js --yoz    — data.js ni qayta shifrlab yozadi
'use strict';
const fs = require('fs');
const path = require('path');

const KEY = 'elink_uz_2026_secure';
const FILE = path.join(__dirname, '..', 'data.js');
const PLAN = path.join(__dirname, '..', 'tekshiruv', 'taklif.json');

const xor = buf => { for (let i = 0; i < buf.length; i++) buf[i] ^= KEY.charCodeAt(i % KEY.length); return buf; };
const decode = src => xor(Buffer.from(src.match(/^const _D="([^"]+)";\s*$/)[1], 'base64')).toString('utf8');
const encode = json => 'const _D="' + xor(Buffer.from(json, 'utf8')).toString('base64') + '";';

function clean(u) {
  try {
    const x = new URL(u);
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|yclid|_ga|si$|ref$|ref_src$)/i.test(k)) x.searchParams.delete(k);
    return x.href;
  } catch { return u; }
}

const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
const del = new Set(plan.ochirish.map(r => r.url));
const upd = new Map(plan.yangilash.map(r => [r.url, clean(r.yangi)]));

const data = JSON.parse(decode(fs.readFileSync(FILE, 'utf8')));
let removed = 0, updated = 0;
const before = data.reduce((n, c) => n + (c.items || []).length, 0);
for (const c of data) {
  if (!Array.isArray(c.items)) continue;
  c.items = c.items.filter(i => { if (del.has(i.u)) { removed++; return false; } return true; });
  for (const i of c.items) if (upd.has(i.u) && upd.get(i.u) !== i.u) { i.u = upd.get(i.u); updated++; }
}
const after = data.reduce((n, c) => n + (c.items || []).length, 0);
console.log(`O'chirildi: ${removed} (taklif: ${del.size}) | Havolasi yangilandi: ${updated} (taklif: ${upd.size}) | ${before} → ${after}`);

if (!process.argv.includes('--yoz')) { console.log("Fayl o'zgarmadi. Yozish uchun: --yoz"); process.exit(0); }
const out = encode(JSON.stringify(data));
if (JSON.stringify(JSON.parse(decode(out))) !== JSON.stringify(data)) throw new Error('Qayta ochishda farq — yozilmadi');
fs.writeFileSync(FILE, out);
console.log('data.js yozildi.');
