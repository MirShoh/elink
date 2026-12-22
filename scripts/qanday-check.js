#!/usr/bin/env node
// "Qanday qilinadi?" qo'llanmalarini tekshirish: node scripts/qanday-check.js (repo ildizidan)
// Xatolar (exit 1) — sahifa buziladi yoki noto'g'ri chiqadi; ogohlantirishlar — ko'rib chiqish kerak.
// Deploy'dan oldin GitHub Actions'da ishlaydi (.github/workflows/deploy.yml).
'use strict';
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

// Sarlavha qismi (frontmatter) — lib/server/guides.ts → parseFrontmatter bilan bir xil
function parseFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  let listKey = null;
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { meta[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === '') { meta[k] = []; listKey = k; continue; }
    listKey = null;
    if (/^\[.*\]$/.test(v)) meta[k] = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    else if (v === 'true' || v === 'false') meta[k] = v === 'true';
    else meta[k] = v.replace(/^["']|["']$/g, '');
  }
  return { meta, body: m[2] };
}


const DIR = path.join(__dirname, '..', 'qanday');
const CLUSTERS = ['Shaxsiy hujjatlar', 'Raqamli kirish', 'Soliq va biznes', "Ta'lim", "Moliya va to'lovlar", 'Transport',
  'Ish va pensiya', "Sog'liq", 'Xorij va migratsiya', 'Ijtimoiy yordam', 'Tanlovlar'];
const STALE_DAYS = 180;

const files = fs.readdirSync(DIR).filter(f => f.endsWith('.md') && !f.startsWith('_'));
const slugs = new Set(files.map(f => f.replace(/\.md$/, '')));
let errors = 0, warnings = 0;

for (const f of files) {
  const slug = f.replace(/\.md$/, '');
  const { meta: m, body } = parseFrontmatter(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const err = [], warn = [];

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) err.push('fayl nomi faqat kichik lotin harflari, raqam va "-" dan iborat bo\'lishi kerak');
  for (const k of ['title', 'description', 'short', 'cluster', 'checked']) if (!m[k]) err.push(`"${k}" yo'q`);
  if (m.cluster && !CLUSTERS.includes(m.cluster)) err.push(`noma'lum bo'lim "${m.cluster}" (lib/server/guides.ts CLUSTER_ICONS ga ham qo'shing)`);
  if (typeof m.draft !== 'boolean') warn.push('"draft: true/false" ko\'rsatilmagan');

  if (m.checked) {
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.test(m.checked) ? new Date(m.checked + 'T00:00:00Z') : null;
    if (!d || isNaN(d)) err.push(`"checked" sanasi YYYY-MM-DD ko'rinishida emas: ${m.checked}`);
    else {
      const days = Math.floor((Date.now() - d) / 864e5);
      if (days < -1) err.push(`"checked" kelajakdagi sana: ${m.checked}`);
      else if (days > STALE_DAYS) warn.push(`${days} kundan beri tekshirilmagan (checked: ${m.checked})`);
    }
  }
  if (m.description && (m.description.length < 70 || m.description.length > 200)) warn.push(`description uzunligi ${m.description.length} (tavsiya 120–170)`);

  const sources = (m.sources || []).map(s => s.split('|').map(x => x.trim()));
  if (!sources.length) err.push('rasmiy manba (sources) yo\'q');
  sources.forEach(([n, u]) => { if (!n || !/^https:\/\//.test(u || '')) err.push(`manba noto'g'ri: "${n} | ${u}"`); });
  (m.related || []).forEach(r => { if (!slugs.has(r)) err.push(`related: "${r}" degan qo'llanma yo'q`); });

  // Bo'limlar: qadamlar va savollar bo'lishi shart (Google HowTo / FAQ uchun)
  const tokens = marked.lexer(body);
  const h2 = tokens.filter(t => t.type === 'heading' && t.depth === 2).map(t => t.text.toLowerCase());
  if (!h2.some(t => t.startsWith('qadamma-qadam'))) err.push('"## Qadamma-qadam" bo\'limi yo\'q');
  if (!h2.some(t => t.startsWith('tez-tez'))) warn.push('"## Tez-tez beriladigan savollar" bo\'limi yo\'q');
  let sec = '', steps = 0;
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) sec = t.text.toLowerCase();
    else if (sec.startsWith('qadamma-qadam') && t.type === 'list' && t.ordered) steps += t.items.length;
  }
  if (h2.some(t => t.startsWith('qadamma-qadam')) && steps < 3) err.push(`qadamlar soni ${steps} — raqamli ro'yxat kamida 3 band bo'lsin`);

  // [[Nom|https://...]] tugmalari va ichki /how-to/... havolalari
  for (const [, name, link] of body.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
    if (link && !/^https?:\/\//.test(link.trim())) err.push(`tugma havolasi noto'g'ri: [[${name}|${link}]]`);
  }
  for (const [, s] of body.matchAll(/\]\(\/how-to\/([a-z0-9-]+)\/?\)/g)) if (!slugs.has(s)) err.push(`ichki havola: /how-to/${s}/ yo'q`);

  if (err.length || warn.length) {
    console.log(`\n${slug}`);
    err.forEach(e => console.log('  ✖ ' + e));
    warn.forEach(w => console.log('  ⚠ ' + w));
  }
  errors += err.length; warnings += warn.length;
}

console.log(`\n${files.length} ta qo'llanma: ${errors} ta xato, ${warnings} ta ogohlantirish`);
process.exit(errors ? 1 : 0);
