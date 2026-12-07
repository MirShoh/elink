// Tez yuklanish uchun statik fayllarni server ishga tushganda xotirada tayyorlash:
//  • data.js  — shifrlangan katalog (_D) ochiladi va oddiy `window.DATA=[...]` qilib beriladi:
//               shifrlangan matn deyarli siqilmaydi (306 KB), oddiy JSON brotli bilan ~100 KB.
//               Diskdagi data.js o'zgarmaydi — uni yangilash tartibi avvalgidek.
//  • JS fayllar — terser bilan kichraytiriladi (xato bo'lsa — asl holicha).
//  • Hammasi brotli va gzip bilan oldindan siqiladi; havolaga ?v=<hash> qo'shiladi va brauzer
//    faylni 1 yil keshda saqlaydi (fayl o'zgarsa hash o'zgaradi — eski kesh ishlatilmaydi).
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const DATA_KEY = 'elink_uz_2026_secure';
const JS_FILES = ['core.js', 'render.js', 'builder.js', 'yordam.js', 'widgets.min.js', 'pentester.js'];
const CSS_FILES = ['style.min.css', 'widgets-style.min.css', 'tailwind.css'];

const assets = new Map();   // '/name' → { body, br, gz, hash, type }

function decodeData(src, exclude, siteRes) {
  const m = src.match(/_D\s*=\s*"([^"]+)"/);
  if (!m) throw new Error('_D topilmadi');
  const b = Buffer.from(m[1], 'base64');
  for (let i = 0; i < b.length; i++) b[i] ^= DATA_KEY.charCodeAt(i % DATA_KEY.length);
  const data = JSON.parse(b.toString('utf8'));
  if (!Array.isArray(data) || !data.length) throw new Error("bo'sh katalog");
  // Admin paneldan qo'shilgan resurslar avval, keyin o'chirilganlar — brauzerdagi tartib bilan bir xil
  if (siteRes) require('./catalog-merge').applySiteResources(data, siteRes);
  if (exclude && exclude.size) data.forEach(c => { if (Array.isArray(c.items)) c.items = c.items.filter(i => !exclude.has(String(i && i.n || '').toLowerCase())); });
  // Bo'lim manzili uchun slug (?bolim=otmlar) — brauzer shu bilan URL yozadi va o'qiydi
  try { const S = require('./seo'); data.forEach(c => { if (c && S.META[c.id]) c.sl = S.META[c.id][0]; }); } catch (e) {}
  // "</script" ichkarida bo'lsa ham xavfsiz bo'lishi uchun "<" ni qochiramiz
  return 'window.DATA=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
}

// Brauzerga boradigan katalogni aralashtirish: har bir ko'rinadigan ASCII belgi boshqasiga almashtiriladi
// (almashtirish jadvali katalog mazmunidan kelib chiqadi — katalog o'zgarsa jadval ham o'zgaradi).
// Oddiy harf almashtirish bo'lgani uchun brotli/gzip avvalgidek yaxshi siqadi (XOR shifri siqilmasdi).
// Bu haqiqiy shifr emas — faqat "data.js ni ochib ro'yxatni ko'chirib olish"ni qiyinlashtiradi.
function _perm(seed) {
  const p = []; let s = seed >>> 0 || 1;
  for (let i = 0; i < 95; i++) p[i] = i;
  const n = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
  for (let i = 94; i > 0; i--) { const j = n() % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
  return p;
}
function scrambleData(plain) {
  const m = /^window\.DATA=([\s\S]*);$/.exec(plain);
  if (!m) throw new Error('window.DATA kutilgan edi');
  const json = m[1];
  const seed = crypto.createHash('sha1').update(json).digest().readUInt32LE(0);
  const p = _perm(seed);
  const enc = json.replace(/[ -~]/g, c => String.fromCharCode(32 + p[c.charCodeAt(0) - 32]));
  // Brauzerdagi ochuvchi: xuddi shu jadvalni quradi va teskarisini qo'llaydi
  const dec = 'function(e,s){var p=[],q=[],i,j,t;for(i=0;i<95;i++)p[i]=i;function n(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s}'
    + 'for(i=94;i>0;i--){j=n()%(i+1);t=p[i];p[i]=p[j];p[j]=t}for(i=0;i<95;i++)q[p[i]]=32+i;'
    + 'var l=e.length,a=new Uint16Array(l),o=[];for(i=0;i<l;i++){t=e.charCodeAt(i);a[i]=t>31&&t<127?q[t-32]:t}'
    + 'for(i=0;i<l;i+=8192)o.push(String.fromCharCode.apply(null,a.subarray(i,i+8192)));return JSON.parse(o.join(""))}';
  return 'window.DATA=(' + dec + ')(' + JSON.stringify(enc).replace(/</g, '\\u003c') + ',' + (seed >>> 0 || 1) + ');';
}

function put(name, text, type) {
  const body = Buffer.from(text);
  assets.set('/' + name, {
    body, type,
    hash: crypto.createHash('sha1').update(body).digest('hex').slice(0, 10),
    // 11-daraja eng kichik fayl beradi, lekin ko'p xotira va vaqt oladi — katalog uchun 10, qolganlari uchun 9
    br: zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: body.length > 200000 ? 10 : 9,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: body.length } }),
    gz: zlib.gzipSync(body, { level: 9 }),
  });
}

// Faqat katalog (data.js) — admin resurslari o'zgarganda server shuni qayta tayyorlaydi (boshqa fayllar o'zgarmaydi)
function buildData(staticDir, { exclude, siteRes } = {}) {
  let data = null;
  try { data = fs.readFileSync(path.join(staticDir, 'data.js'), 'utf8'); } catch { return; }
  // DATA_MERGED: admin o'zgarishlari (site_resources, deleted_resources) server tomonida allaqachon qo'shilgan —
  // brauzer ularni qayta qo'llamaydi, shuning uchun sahifa ochilgandan keyin katalog va resurslar soni o'zgarmaydi
  const mark = Array.isArray(siteRes) ? 'window.DATA_MERGED=1;' : '';
  try { put('data.js', scrambleData(decodeData(data, exclude, siteRes)) + mark, 'application/javascript; charset=utf-8'); }
  catch (e) { console.error('[assets] data.js ochilmadi, asl holicha beriladi:', e.message); }
}

async function build(staticDir, { exclude, siteRes } = {}) {
  // JS ni kichraytirish (terser) ko'p xotira oladi — Lixev Free tarifida jarayon "Killed" bo'ldi.
  // Shuning uchun faqat ASSETS_MINIFY=1 muhit o'zgaruvchisi bo'lsa yoqiladi; brotli baribir yaxshi siqadi.
  let terser = null;
  // Endi o'z serverimizda xotira yetarli — sukut bo'yicha yoqilgan (o'chirish: ASSETS_MINIFY=0)
  if (process.env.ASSETS_MINIFY !== '0') {
    try { terser = require('terser'); } catch { console.warn('[assets] terser yo\'q — JS kichraytirilmaydi'); }
  }
  const read = f => { try { return fs.readFileSync(path.join(staticDir, f), 'utf8'); } catch { return null; } };

  buildData(staticDir, { exclude, siteRes });
  for (const f of JS_FILES) {
    const src = read(f); if (src == null) continue;
    let out = src;
    if (terser && !f.endsWith('.min.js')) {
      try { out = (await terser.minify(src, { compress: { passes: 1 }, mangle: true, format: { comments: false } })).code || src; }
      catch (e) { console.warn(`[assets] ${f} kichraytirilmadi:`, e.message); out = src; }
    }
    put(f, out, 'application/javascript; charset=utf-8');
  }
  for (const f of CSS_FILES) { const src = read(f); if (src != null) put(f, src, 'text/css; charset=utf-8'); }

  const kb = n => (n / 1024).toFixed(0) + ' KB';
  const d = assets.get('/data.js');
  console.log(`   Assets: ${assets.size} ta fayl tayyor` + (d ? `, katalog ${kb(d.br.length)} (brotli)` : ''));
  return assets;
}

// HTML ichidagi havolalarni ?v=<hash> li variantga almashtirish: "core.js?v=2026..." → "/core.js?v=ab12cd34ef"
function rewriteHtml(html) {
  let out = String(html);
  for (const [p, a] of assets) {
    const name = p.slice(1).replace(/\./g, '\\.');
    out = out.replace(new RegExp(`(["'(])/?${name}(\\?v=[\\w.-]*)?(["')])`, 'g'), `$1/${p.slice(1)}?v=${a.hash}$3`);
  }
  return out;
}

// Qo'llanma va kategoriya sahifalarida katalog fayllarini brauzer bo'sh vaqtida oldindan yuklab qo'yadi:
// "Barchasi" yoki boshqa bo'limga o'tilganda katalog keshdan darhol ochiladi.
const PREFETCH = ['data.js', 'core.js', 'render.js', 'tailwind.css', 'style.min.css', 'widgets-style.min.css'];
function prefetchTags() {
  return PREFETCH.filter(n => assets.has('/' + n))
    .map(n => `<link rel="prefetch" href="/${n}?v=${assets.get('/' + n).hash}">`).join('');
}

// Xotiradagi faylni berish. Topilmasa false (oddiy statik berish davom etadi).
function serve(req, res, pathname, query) {
  const a = assets.get(pathname);
  if (!a) return false;
  const v = new URLSearchParams(query || '').get('v');
  const etag = `"${a.hash}"`;
  const headers = {
    'Content-Type': a.type,
    // To'g'ri hash bilan so'ralsa — 1 yil o'zgarmas; hashsiz yoki eski hash bilan — qisqa kesh
    'Cache-Control': v === a.hash ? 'public, max-age=31536000, immutable' : 'public, max-age=300, stale-while-revalidate=86400',
    'ETag': etag, 'Vary': 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff',
  };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return true; }
  const ae = String(req.headers['accept-encoding'] || '');
  let body = a.body;
  if (/\bbr\b/.test(ae)) { body = a.br; headers['Content-Encoding'] = 'br'; }
  else if (/\bgzip\b/.test(ae)) { body = a.gz; headers['Content-Encoding'] = 'gzip'; }
  headers['Content-Length'] = body.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}

module.exports = { build, buildData, rewriteHtml, prefetchTags, serve, assets, decodeData, scrambleData };
