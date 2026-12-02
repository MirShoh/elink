#!/usr/bin/env node
// Qo'lda/AI bilan tarjima qilingan qismlarni i18n/ru.json va i18n/en.json ga qo'shadi.
//   node tools/merge-translations.js <papka>
// Papkada inN.json (o'zbekcha matnlar massivi) va outN.json ([ruscha, inglizcha] massivi) juftlari bo'ladi.
'use strict';
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Foydalanish: node tools/merge-translations.js <papka>'); process.exit(1); }
const ROOT = path.join(__dirname, '..');
const load = l => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', l + '.json'), 'utf8')); } catch { return {}; } };
const ru = load('ru'), en = load('en'); ru.d = ru.d || {}; en.d = en.d || {};
let added = 0;
for (const f of fs.readdirSync(dir).filter(f => /^in\d+\.json$/.test(f))) {
  const out = path.join(dir, f.replace('in', 'out'));
  if (!fs.existsSync(out)) { console.log(`${f}: tarjimasi yo'q, o'tkazildi`); continue; }
  const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), b = JSON.parse(fs.readFileSync(out, 'utf8'));
  if (a.length !== b.length) { console.log(`${f}: soni mos emas (${a.length} / ${b.length}), o'tkazildi`); continue; }
  a.forEach((t, k) => { const [r, e] = b[k] || []; if (r) ru.d[t] = r; if (e) en.d[t] = e; if (r || e) added++; });
}
fs.mkdirSync(path.join(ROOT, 'i18n'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'i18n', 'ru.json'), JSON.stringify(ru, null, 1));
fs.writeFileSync(path.join(ROOT, 'i18n', 'en.json'), JSON.stringify(en, null, 1));
console.log(`Qo'shildi: ${added} | ru: ${Object.keys(ru.d).length} | en: ${Object.keys(en.d).length}`);
