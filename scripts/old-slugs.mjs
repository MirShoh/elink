// Nomi o'zgargan resurslarning eski manzillari → yangisi (lib/old-slugs.json). Katalogda nomlar o'zgartirilgach qayta ishga tushiriladi:
//   node scripts/old-slugs.mjs [jonli-sluglar.txt]
// git tarixidagi har bir data.js dan slug hisoblanadi; eski slug hozir yo'q, lekin o'sha SAYT (URL) katalogda bor bo'lsa — yozib qo'yiladi.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { slugify, host } from '../lib/catalog-meta.ts';

function decode(src) {
  const m = /_D\s*=\s*"([^"]+)"/.exec(src);
  if (!m) return null;
  const b = Buffer.from(m[1], 'base64'), kb = Buffer.from(KEY);
  for (let i = 0; i < b.length; i++) b[i] ^= kb[i % kb.length];
  return JSON.parse(b.toString('utf8'));
}
const KEY = /DATA_KEY = '([^']+)'/.exec(fs.readFileSync('lib/server/catalog.ts', 'utf8'))[1];
const url = u => String(u || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#]$/, '').replace(/\/+$/, '');
// lib/server/seo-data.ts dagi qoida bilan bir xil
function slugs(data) {
  const res = new Map();
  for (const c of data) for (const i of c.items || []) {
    const h = host(i.u);
    let s = slugify(i.n) || slugify(h) || 'resurs';
    if (s.length > 60) s = s.slice(0, 60).replace(/-+$/, '');
    if (res.has(s)) { const s2 = `${s}-${slugify(h)}`.slice(0, 80); s = s2; let n = 2; while (res.has(s)) s = `${s2}-${n++}`; }
    res.set(s, i);
  }
  return res;
}
const cur = slugs(decode(fs.readFileSync('data.js', 'utf8')));
const live = process.argv[2] ? new Set(fs.readFileSync(process.argv[2], 'utf8').split(/\s+/).filter(Boolean)) : new Set(cur.keys());
const byUrl = new Map();
for (const [s, i] of cur) { const k = url(i.u); if (k && !byUrl.has(k)) byUrl.set(k, s); }
const old = {};
for (const h of execFileSync('git', ['log', '--since=2026-11-20', '--format=%h', '--', 'data.js'], { encoding: 'utf8' }).split(/\s+/).filter(Boolean)) {
  const d = decode(execFileSync('git', ['show', `${h}:data.js`], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  if (!d) { console.error('o\'qilmadi', h); continue; }
  for (const [s, i] of slugs(d)) {
    if (cur.has(s) || live.has(s) || s in old) continue;
    const suf = '-' + slugify(host(i.u)), base = s.endsWith(suf) ? s.slice(0, -suf.length) : '';
    const to = byUrl.get(url(i.u)) || (cur.has(base) && host(cur.get(base).u) === host(i.u) ? base : '');
    if (to) old[s] = to;
  }
}
const out = Object.fromEntries(Object.entries(old).sort(([a], [b]) => (a < b ? -1 : 1)));
fs.writeFileSync('lib/old-slugs.json', JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, 'ta eski manzil');
