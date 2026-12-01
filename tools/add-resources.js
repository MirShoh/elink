#!/usr/bin/env node
// Yangi resurslarni data.js ga qo'shadi.
//   node tools/add-resources.js fayl.json          — nima qo'shilishini ko'rsatadi
//   node tools/add-resources.js fayl.json --yoz    — data.js ni qayta shifrlab yozadi
// fayl.json: [{ "cat": "startups_uz", "n": "Nomi", "u": "https://...", "d": "Tavsif", "t": ["uz","web"] }, ...]
// Katalogda shu sayt (domen) yoki shu nom bo'lsa — qo'shilmaydi.
'use strict';
const fs = require('fs');
const path = require('path');

const KEY = 'elink_uz_2026_secure';
const FILE = path.join(__dirname, '..', 'data.js');
const xor = buf => { for (let i = 0; i < buf.length; i++) buf[i] ^= KEY.charCodeAt(i % KEY.length); return buf; };
const decode = src => xor(Buffer.from(src.match(/^const _D="([^"]+)";\s*$/)[1], 'base64')).toString('utf8');
const encode = json => 'const _D="' + xor(Buffer.from(json, 'utf8')).toString('base64') + '";';
const host = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

const input = process.argv[2];
if (!input) { console.error('Foydalanish: node tools/add-resources.js fayl.json [--yoz]'); process.exit(1); }
const items = JSON.parse(fs.readFileSync(input, 'utf8'));
const data = JSON.parse(decode(fs.readFileSync(FILE, 'utf8')));

const hosts = new Set(), names = new Set();
data.forEach(c => (c.items || []).forEach(i => { hosts.add(host(i.u)); names.add(String(i.n).toLowerCase()); }));
const byId = new Map(data.map(c => [c.id, c]));

let added = 0; const skipped = [];
for (const it of items) {
  const c = byId.get(it.cat);
  if (!c) { skipped.push(`${it.n}: "${it.cat}" bo'limi yo'q`); continue; }
  if (!/^https?:\/\//.test(it.u || '') || !it.n || !it.d) { skipped.push(`${it.n}: maydonlar to'liq emas`); continue; }
  if (hosts.has(host(it.u)) || names.has(it.n.toLowerCase())) { skipped.push(`${it.n}: katalogda bor`); continue; }
  c.items.push({ n: it.n, u: it.u, d: it.d, t: Array.isArray(it.t) && it.t.length ? it.t : ['uz', 'web'] });
  hosts.add(host(it.u)); names.add(it.n.toLowerCase()); added++;
}
const total = data.reduce((n, c) => n + (c.items || []).length, 0);
console.log(`Qo'shiladi: ${added} | o'tkazib yuborildi: ${skipped.length} | jami: ${total}`);
skipped.forEach(s => console.log('  - ' + s));
if (!process.argv.includes('--yoz')) { console.log("Fayl o'zgarmadi. Yozish uchun: --yoz"); process.exit(0); }
const out = encode(JSON.stringify(data));
if (JSON.stringify(JSON.parse(decode(out))) !== JSON.stringify(data)) throw new Error('Qayta ochishda farq — yozilmadi');
fs.writeFileSync(FILE, out);
console.log('data.js yozildi.');
