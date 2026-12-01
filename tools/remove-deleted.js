#!/usr/bin/env node
// Admin paneldan o'chirilgan resurslarni (deleted_resources) data.js dan butunlay olib tashlaydi.
//   node tools/remove-deleted.js          — nimalar olib tashlanishini ko'rsatadi (fayl o'zgarmaydi)
//   node tools/remove-deleted.js --yoz    — data.js ni qayta shifrlab yozadi
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const KEY = 'elink_uz_2026_secure';   // core.js, seo.js va assets.js dagi kalit bilan bir xil
const FILE = path.join(__dirname, '..', 'data.js');

const xor = buf => { for (let i = 0; i < buf.length; i++) buf[i] ^= KEY.charCodeAt(i % KEY.length); return buf; };
function decode(src) {
  const m = src.match(/^const _D="([^"]+)";\s*$/);
  if (!m) throw new Error("data.js kutilgan ko'rinishda emas (const _D=\"...\";)");
  return xor(Buffer.from(m[1], 'base64')).toString('utf8');
}
const encode = json => 'const _D="' + xor(Buffer.from(json, 'utf8')).toString('base64') + '";';

function fetchDeleted() {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ path: '/rest/v1/deleted_resources?select=name', method: 'GET' });
    const req = https.request('https://elink.uz/api/supabase', { method: 'POST', timeout: 15000,
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://elink.uz', 'Content-Length': Buffer.byteLength(body) } }, res => {
      let s = ''; res.on('data', c => s += c);
      res.on('end', () => { try { const rows = JSON.parse(s); if (!Array.isArray(rows)) throw new Error(s.slice(0, 200)); resolve(rows.map(r => String(r.name || ''))); } catch (e) { reject(e); } });
    });
    req.on('error', reject); req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end(body);
  });
}

(async () => {
  const src = fs.readFileSync(FILE, 'utf8');
  const raw = decode(src);
  const data = JSON.parse(raw);
  const names = await fetchDeleted();
  const gone = new Set(names.map(n => n.toLowerCase()).filter(Boolean));
  const removed = [];
  for (const c of data) {
    if (!Array.isArray(c.items)) continue;
    c.items = c.items.filter(i => { const hit = gone.has(String(i && i.n || '').toLowerCase()); if (hit) removed.push(`${c.id}: ${i.n}`); return !hit; });
  }
  const before = JSON.parse(raw).reduce((n, c) => n + (c.items || []).length, 0);
  const after = data.reduce((n, c) => n + (c.items || []).length, 0);
  console.log(`O'chirilganlar ro'yxatida: ${gone.size} ta nom | data.js da topildi: ${removed.length} ta | ${before} → ${after}`);
  removed.forEach(r => console.log('  - ' + r));
  const notFound = [...gone].filter(n => !removed.some(r => r.toLowerCase().endsWith(': ' + n)));
  if (notFound.length) console.log(`Ro'yxatda bor, lekin data.js da yo'q: ${notFound.length} ta`);

  if (!process.argv.includes('--yoz')) { console.log('\nFayl o\'zgarmadi. Yozish uchun: node tools/remove-deleted.js --yoz'); return; }
  const out = encode(JSON.stringify(data));
  if (JSON.stringify(JSON.parse(decode(out))) !== JSON.stringify(data)) throw new Error('Qayta ochishda farq chiqdi — yozilmadi');
  fs.writeFileSync(FILE, out);
  console.log(`\ndata.js yozildi: ${src.length} → ${out.length} bayt`);
})().catch(e => { console.error('Xato:', e.message); process.exit(1); });
