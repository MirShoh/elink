#!/usr/bin/env node
// Katalogdagi resurs tavsiflarini rus va ingliz tiliga tarjima qiladi (Google Translate, bepul gtx manzili).
//   node tools/translate-catalog.js          — faqat hali tarjima qilinmaganlarini (yangi resurslar)
//   node tools/translate-catalog.js --hammasi — hammasini qaytadan
// Natija: i18n/ru.json va i18n/en.json → { "d": { "o'zbekcha tavsif": "tarjima" } }.
// Server shu fayllardan /ru/ va /en/ sahifalarini quradi. Qo'lda tuzatilgan tarjimalar saqlanib qoladi
// (faqat yo'q kalitlar to'ldiriladi).
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const KEY = 'elink_uz_2026_secure';
const LANGS = ['ru', 'en'];
const BATCH = 40, PAUSE = 1500;   // sekin: Google tez so'rovlarni vaqtincha bloklaydi

const src = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8').match(/_D\s*=\s*"([^"]+)"/)[1];
const b = Buffer.from(src, 'base64'); for (let i = 0; i < b.length; i++) b[i] ^= KEY.charCodeAt(i % KEY.length);
const data = JSON.parse(b.toString('utf8'));
const texts = [...new Set(data.flatMap(c => (c.items || []).map(i => String(i.d || '').replace(/\s+/g, ' ').trim())).filter(Boolean))];

function translate(lines, tl, tries = 0) {
  const body = 'q=' + encodeURIComponent(lines.join('\n'));
  return new Promise((resolve, reject) => {
    const req = https.request({ host: 'translate.googleapis.com', path: `/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t`, method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'Content-Length': Buffer.byteLength(body), 'User-Agent': 'Mozilla/5.0' }, timeout: 30000 },
    res => { let s = ''; res.setEncoding('utf8'); res.on('data', c => s += c); res.on('end', () => {
      if (res.statusCode !== 200) return reject(Object.assign(new Error('HTTP ' + res.statusCode), { blocked: res.statusCode === 429 || res.statusCode === 302 }));
      try { const j = JSON.parse(s); resolve(j[0].map(x => x[0] || '').join('').split('\n').map(x => x.trim())); } catch (e) { reject(e); }
    }); });
    req.on('timeout', () => req.destroy(new Error('TIMEOUT'))); req.on('error', reject); req.end(body);
  }).catch(e => !e.blocked && tries < 3 ? new Promise(r => setTimeout(r, 3000 * (tries + 1))).then(() => translate(lines, tl, tries + 1)) : Promise.reject(e));
}

(async () => {
  fs.mkdirSync(path.join(ROOT, 'i18n'), { recursive: true });
  for (const tl of LANGS) {
    const file = path.join(ROOT, 'i18n', tl + '.json');
    const cur = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    cur.d = process.argv.includes('--hammasi') ? {} : (cur.d || {});
    const todo = texts.filter(t => !cur.d[t]);
    console.log(`${tl}: ${todo.length} ta tarjima qilinadi (${texts.length} dan)`);
    const batches = []; for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
    let done = 0, failed = 0;
    const save = () => fs.writeFileSync(file, JSON.stringify(cur, null, 1));
    let blocked = false;
    while (batches.length && !blocked) {
      const part = batches.shift();
      try {
        let out = await translate(part, tl);
        if (out.length !== part.length) { out = []; for (const t of part) { out.push((await translate([t], tl)).join(' ')); await new Promise(r => setTimeout(r, PAUSE)); } }
        part.forEach((t, k) => { if (out[k]) cur.d[t] = out[k]; });
      } catch (e) {
        failed += part.length; console.warn('  xato:', e.message);
        if (e.blocked) { blocked = true; console.warn("  Google so'rovlarni vaqtincha chekladi — keyinroq qayta ishga tushiring, tayyorlari saqlandi."); }
      }
      done += part.length; if (done % 400 < BATCH) { save(); console.log(`  ${tl}: ${done}/${todo.length}`); }
      await new Promise(r => setTimeout(r, PAUSE));
    }
    save();
    save();
    if (blocked) { process.exitCode = 2; break; }
    console.log(`${tl}: tayyor${failed ? `, ${failed} tasi o'tmadi (qayta ishga tushiring)` : ''}`);
  }
})();
