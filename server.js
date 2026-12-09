require('dotenv').config();
const http  = require('http');
const https = require('https');
const fs    = require('fs');
const path  = require('path');
const url   = require('url');
const zlib  = require('zlib');

const CONFIG = {
  PORT: process.env.PORT || 3000,

  SUPABASE_URL:  process.env.SUPABASE_URL  || 'https://XXXX.supabase.co',
  SUPABASE_KEY:  process.env.SUPABASE_KEY  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.XXXX',

  TG_BOT_TOKEN:  process.env.TG_BOT_TOKEN  || '1234567890:AAXXXX',
  TG_CHAT_ID:    process.env.TG_CHAT_ID    || '-100XXXXXXXX',

  STATIC_DIR:    process.env.STATIC_DIR    || path.join(__dirname, 'public'),

  CANONICAL_HOST: process.env.CANONICAL_HOST || 'elink.uz',
};

// ─── SEO sahifalari (seo.js): kategoriya sahifalari, sitemap, bosh sahifadagi havolalar ───
// Sahifalar server tinglay boshlagandan keyin, bir marta quriladi (pastdagi "Ishga tushish" qismi).
// Avval ikki marta qurilardi — Lixev Free tarifida xotira yetmay jarayon "Killed" bo'lardi.
let SEO = null;
let INDEX_HTML = null;   // bosh sahifa, kategoriya havolalari qo'yilgan holda
let INDEX_LANG = {};     // /ru/ va /en/ — katalog ilovasi shu tilda (i18n.js tarjimoni bilan)
let I18N_JS = {};        // { ru: { body, hash }, en: ... } — /i18n-ru.js
let SEO_CSS = null;      // /seo.css — statik sahifalar uslubi
const I18N = require('./i18n');

// ─── Tez yuklanish (assets.js): katalog, JS va CSS xotirada kichraytirilgan, brotli bilan siqilgan ───
const ASSETS = require('./assets');

// ─── eLink yordamchi (assistant.js): qo'llanmalar va katalog bo'yicha qidiruv, AI'siz ───
const ASSIST = require('./assistant');
let ASSIST_INDEX = null;
let ASSIST_L = {};   // ruscha / inglizcha yordamchi indekslari
// Sahifalar bir marta siqiladi va xotirada saqlanadi (har so'rovda qayta siqilmaydi)
const _htmlZ = new Map();   // matn → { br, gz }
function sendHtml(req, res, status, body, cache) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': cache || 'public, max-age=300, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Accept-Encoding',
  };
  const ae = String(req.headers['accept-encoding'] || '');
  const br = /\bbr\b/.test(ae), gz = /\bgzip\b/.test(ae);
  if (!br && !gz) { res.writeHead(status, headers); res.end(req.method === 'HEAD' ? undefined : buf); return; }
  const key = typeof body === 'string' ? body : buf.toString('latin1');
  let z = _htmlZ.get(key);
  if (!z) {
    z = {};
    if (_htmlZ.size > 150) _htmlZ.delete(_htmlZ.keys().next().value);
    _htmlZ.set(key, z);
  }
  // 5-daraja: 9 dan ~10 marta tez, hajmi deyarli bir xil — Lixev Free (0.1 CPU) da robotlar ko'p sahifa so'raganda server qulamasin
  if (br) { z.br = z.br || zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }); headers['Content-Encoding'] = 'br'; }
  else    { z.gz = z.gz || zlib.gzipSync(buf, { level: 6 }); headers['Content-Encoding'] = 'gzip'; }
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : (br ? z.br : z.gz));
}

// Mavjud bo'lmagan sahifa: ilova ochiladi, lekin Google uchun 404 (aks holda "soft 404" va dublikatlar)
function sendNotFound(req, res) {
  if (INDEX_HTML) return sendHtml(req, res, 404, INDEX_HTML, 'no-cache');
  fs.readFile(path.join(CONFIG.STATIC_DIR, 'index.html'), (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    sendHtml(req, res, 404, data, 'no-cache');
  });
}
// ───────────────────────────────────────────────────────────────

// MIME types — kengaytmalarni to'ldirish mumkin
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.webp': 'image/webp',
  '.woff2':'font/woff2',
  '.woff': 'font/woff',
  '.txt':  'text/plain; charset=utf-8',
  '.xml':  'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// ─── Yordamchi: JSON body o'qish ───────────────────────────────
const MAX_BODY = 512 * 1024;   // 512 KB: ulashilgan ro'yxat uchun yetarli, katta so'rovlarni to'xtatadi
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { req.destroy(); return resolve({ __tooLarge: true }); }
      data += chunk;
    });
    req.on('end',  () => { try { resolve(JSON.parse(data || '{}')); } catch(e) { resolve({}); } });
    req.on('error', reject);
  });
}

// ─── Mijoz IP manzili (eng o'ngdagi proxy yozgan qiymat — mijoz uni soxtalashtira olmaydi) ───
function clientIp(req) {
  // Cloudflare tunnel orqali (MyServer): haqiqiy IP shu sarlavhada — uni Cloudflare o'zi yozadi.
  // Faqat TRUST_CF_IP=1 bo'lgan serverda ishonamiz (to'g'ridan-to'g'ri ochiq serverda soxtalashtirish mumkin).
  if (process.env.TRUST_CF_IP === '1' && req.headers['cf-connecting-ip']) return String(req.headers['cf-connecting-ip']).trim();
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : (req.socket.remoteAddress || '');
}

// IP bo'yicha oddiy cheklovchi: windowMs ichida max ta so'rov
function makeLimiter(max, windowMs) {
  const map = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of map) if (now > v.reset) map.delete(k); }, windowMs).unref();
  return ip => {
    const now = Date.now();
    const e = map.get(ip) || { count: 0, reset: now + windowMs };
    if (now > e.reset) { e.count = 0; e.reset = now + windowMs; }
    e.count++; map.set(ip, e);
    return e.count <= max;
  };
}

// ─── Admin token: parol to'g'ri bo'lsa 12 soatlik imzolangan token beriladi ───
const crypto = require('crypto');
const ADMIN_TTL_MS = 12 * 60 * 60 * 1000;
function adminSecret() {
  const p = process.env.ADMIN_PASS || '';
  return p ? crypto.createHash('sha256').update('elink-admin-token:' + p).digest() : null;
}
function signAdminToken() {
  const exp = Date.now() + ADMIN_TTL_MS;
  const sig = crypto.createHmac('sha256', adminSecret()).update(String(exp)).digest('hex');
  return `admin-ok-${exp}.${sig}`;   // "admin-ok-" prefiksi admin paneldagi tekshiruv uchun saqlangan
}
function isAdmin(req) {
  const secret = adminSecret();
  const tok = String(req.headers['x-admin-token'] || '');
  const m = tok.match(/^admin-ok-(\d+)\.([a-f0-9]{64})$/);
  if (!secret || !m || Number(m[1]) < Date.now()) return false;
  const want = crypto.createHmac('sha256', secret).update(m[1]).digest();
  return crypto.timingSafeEqual(want, Buffer.from(m[2], 'hex'));
}
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// ─── Ommaviy (parolsiz) Supabase so'rovlari: faqat sayt o'zi ishlatadiganlari ───
// Qolgan hammasi (o'chirish, o'zgartirish, boshqalarning ma'lumotini o'qish) faqat admin token bilan.
const PUBLIC_RPC = new Set([
  'upsert_user_data', 'get_top_clicks', 'increment_click', 'increment_list_views',
  'upsert_visit', 'get_online_count', 'get_site_stats', 'increment_list_item_click', 'increment_list_saves',
]);
const VISIT_BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|phantom|selenium|puppeteer|playwright|facebookexternalhit|^$/i;
const PUBLIC_READ_RPC = new Set(['get_top_clicks', 'get_online_count', 'get_site_stats']);
const str = (v, max) => (v == null ? '' : String(v)).slice(0, max);
const PUBLIC_INSERT = {
  reports:      b => ({ site_name: str(b.site_name, 200), site_url: str(b.site_url, 500), reason: str(b.reason, 1000),
                        created_at: new Date().toISOString() }),
  suggestions:  b => ({ name: str(b.name, 200), url: str(b.url, 500), description: str(b.description, 1000),
                        contact: str(b.contact, 200), created_at: new Date().toISOString(), status: 'pending' }),
  shared_lists: b => /^[A-Za-z0-9_-]{4,32}$/.test(b.id || '') && typeof b.data === 'string' && b.data.length <= 400000
                        ? { id: b.id, data: b.data, views: 0 } : null,
};
// Ommaviy so'rovni tekshiradi; ruxsat bo'lsa { path, method, body, prefer } qaytaradi, aks holda null
function publicSupabaseRequest(supaPath, method, body) {
  const u = new url.URL(supaPath, 'http://x');
  const m = u.pathname.match(/^\/rest\/v1\/(rpc\/)?([a-z_]+)$/);
  if (!m) return null;
  const [, isRpc, name] = m;
  const q = u.searchParams;
  // Faqat o'qiydigan funksiyalarni GET bilan ham chaqirish mumkin (sayt get_top_clicks ni shunday chaqiradi)
  if (method === 'GET' && isRpc) {
    return PUBLIC_READ_RPC.has(name) ? { path: supaPath, method, body: undefined } : null;
  }
  if (method === 'GET' && !isRpc) {
    switch (name) {
      case 'deleted_resources': case 'site_resources': case 'clicks':
        return { path: supaPath, method, body: undefined };
      case 'user_data':        // faqat o'z yozuvi
        return /^eq\.[\w-]{3,64}$/.test(q.get('user_id') || '') ? { path: supaPath, method, body: undefined } : null;
      case 'shared_lists':     // faqat aniq ro'yxat(lar) id bo'yicha
        return /^(eq\.[\w-]{4,32}|in\.\([\w-]{4,32}(,[\w-]{4,32}){0,49}\))$/.test(q.get('id') || '')
          ? { path: supaPath, method, body: undefined } : null;
      default: return null;
    }
  }
  if (method === 'POST' && isRpc) {
    if (!PUBLIC_RPC.has(name) || [...q.keys()].length) return null;
    return { path: supaPath, method, body: body && typeof body === 'object' && !Array.isArray(body) ? body : {} };
  }
  if (method === 'POST' && !isRpc && PUBLIC_INSERT[name] && ![...q.keys()].length) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    const row = PUBLIC_INSERT[name](body);
    return row ? { path: supaPath, method, body: row, prefer: 'return=minimal' } : null;
  }
  return null;
}

// ─── Yordamchi: tashqi HTTPS so'rov ───────────────────────────
// O'z serverimizdagi baza (MyServer): SUPABASE_URL=http://rest:3000 va SUPABASE_PATH_STRIP=/rest/v1 bo'lsa,
// so'rov ichki tarmoq orqali PostgREST'ga boradi (u /rest/v1 prefiksisiz ishlaydi). Sozlama bo'lmasa, avvalgidek Supabase.
const PATH_STRIP = process.env.SUPABASE_PATH_STRIP || '';
function httpsRequest(reqUrl, options, postData) {
  return new Promise((resolve, reject) => {
    const parsed = new url.URL(reqUrl);
    let reqPath = parsed.pathname + parsed.search;
    if (PATH_STRIP && CONFIG.SUPABASE_URL && reqUrl.startsWith(CONFIG.SUPABASE_URL + PATH_STRIP)) reqPath = reqPath.slice(PATH_STRIP.length);
    const opts = {
      hostname: parsed.hostname,
      port:     parsed.port || undefined,
      path:     reqPath,
      method:   options.method || 'GET',
      headers:  options.headers || {},
      timeout:  15000,
    };
    const req = (parsed.protocol === 'http:' ? http : https).request(opts, res => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end',  () => resolve({ status: res.statusCode, body }));
    });
    req.on('timeout', () => req.destroy(new Error('upstream timeout')));
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

// ─── Handler: /.netlify/functions/supabase ─────────────────────
async function handleSupabase(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405); res.end('Method Not Allowed'); return;
  }

  const payload = await readBody(req);
  if (payload.__tooLarge) { res.writeHead(413); res.end(JSON.stringify({ error: 'Too large' })); return; }
  let { path: supaPath, method = 'GET', body, prefer } = payload;
  method = String(method).toUpperCase();

  if (!supaPath || typeof supaPath !== 'string') {
    res.writeHead(400); res.end(JSON.stringify({ error: 'path required' })); return;
  }

  // PATH INJECTION oldini olish: faqat /rest/v1/ yoki /auth/v1/ yo'llarga ruxsat
  const ALLOWED_PREFIXES = ['/rest/v1/', '/auth/v1/'];
  if (!ALLOWED_PREFIXES.some(p => supaPath.startsWith(p)) || /\.\.|[\r\n]/.test(supaPath)) {
    res.writeHead(403); res.end(JSON.stringify({ error: 'Forbidden path' })); return;
  }

  // Admin token bo'lmasa — faqat sayt ishlatadigan xavfsiz so'rovlar
  if (!isAdmin(req)) {
    const allowed = publicSupabaseRequest(supaPath, method, body);
    if (!allowed) {
      console.warn('[supabase] blocked', method, supaPath.slice(0, 160));
      res.writeHead(403,{ 'Content-Type': 'application/json', ...corsHeaders(req) });
      res.end(JSON.stringify({ error: 'Forbidden' })); return;
    }
    ({ path: supaPath, body } = allowed);
    prefer = allowed.prefer;
    // Botlar tashrif sifatida sanalmaydi (brauzer tomoni ham tekshiradi — bu ikkinchi himoya)
    if (['/rest/v1/rpc/upsert_visit', '/rest/v1/rpc/increment_list_item_click', '/rest/v1/rpc/increment_list_saves'].includes(supaPath) && VISIT_BOT_RE.test(String(req.headers['user-agent'] || ''))) {
      res.writeHead(204, corsHeaders(req)); res.end(); return;
    }
  }

  const targetUrl = CONFIG.SUPABASE_URL + supaPath;
  const headers = {
    'apikey':        CONFIG.SUPABASE_KEY,
    'Authorization': 'Bearer ' + CONFIG.SUPABASE_KEY,
    'Content-Type':  'application/json',
    'Prefer':        prefer || 'return=representation',
  };

  try {
    const postData = (method !== 'GET' && body) ? JSON.stringify(body) : undefined;
    if (postData) headers['Content-Length'] = Buffer.byteLength(postData);

    // Faqat ruxsat etilgan HTTP metodlarga yo'l qo'yish
    const ALLOWED_METHODS = new Set(['GET','POST','PATCH','PUT','DELETE']);
    if (!ALLOWED_METHODS.has(method.toUpperCase())) {
      res.writeHead(405); res.end(JSON.stringify({ error: 'Method not allowed' })); return;
    }

    const result = await httpsRequest(targetUrl, { method: method.toUpperCase(), headers }, postData);
    // Admin resurslarni o'zgartirdi — server katalogi ham yangilansin (aks holda sahifa eski son bilan ochilardi)
    if (method !== 'GET' && result.status < 300 && /^\/rest\/v1\/(site_resources|deleted_resources)(\?|$)/.test(supaPath)) scheduleCatalogRefresh('admin');

    res.writeHead(result.status, {
      'Content-Type': 'application/json',
      ...corsHeaders(req),
    });
    res.end(result.body);
  } catch (e) {
    console.error('[supabase proxy error]', e.message);
    res.writeHead(502, corsHeaders(req));
    res.end(JSON.stringify({ error: e.message }));
  }
}

// ─── Handler: /.netlify/functions/telegram ────────────────────
// IP bo'yicha 60 soniyada max 5 ta xabar
const _tgRateCheck = makeLimiter(5, 60_000);
const tgEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Xabar matnini serverning o'zi tuzadi: faqat ikki turdagi xabar (muammo / taklif), maydonlar HTML-escape qilinadi.
// Shunda begona odam admin chatga ixtiyoriy matn yoki havola-belgilash yubora olmaydi.
function buildTelegramText(p) {
  const time = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });
  const f = (v, max) => tgEsc(String(v == null ? '' : v).slice(0, max).trim());
  if (p.type === 'report') {
    if (!p.name && !p.url) return null;
    return `⚠️ <b>Muammo bildirish</b>\n\n🌐 Sayt: <b>${f(p.name, 200)}</b>\n🔗 ${f(p.url, 500)}\n❗ Sabab: ${f(p.reason, 1000)}\n⏰ ${time}`;
  }
  if (p.type === 'suggest') {
    if (!p.name || !p.url) return null;
    return `💡 <b>Yangi resurs taklifi</b>\n\n📌 Nomi: <b>${f(p.name, 200)}</b>\n🔗 ${f(p.url, 500)}` +
      (p.desc ? `\n📝 ${f(p.desc, 1000)}` : '') + (p.contact ? `\n👤 ${f(p.contact, 200)}` : '') + `\n⏰ ${time}`;
  }
  // Eski render.js (brauzer keshida 1 kungacha qolishi mumkin): faqat shu ikki turdagi matn, hammasi escape,
  // faqat <b> qaytariladi
  const t = String(p.text || '').slice(0, 2000);
  if (!/^(⚠️ <b>Muammo bildirish<\/b>|💡 <b>Yangi resurs taklifi<\/b>)/.test(t)) return null;
  return tgEsc(t).replace(/&lt;(\/?)b&gt;/g, '<$1b>');
}

async function handleTelegram(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405); res.end('Method Not Allowed'); return;
  }

  if (!_tgRateCheck(clientIp(req))) {
    res.writeHead(429, { 'Content-Type': 'application/json', ...corsHeaders(req) });
    res.end(JSON.stringify({ error: 'Too many requests' })); return;
  }

  const payload = await readBody(req);
  const text = buildTelegramText(payload || {});
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json', ...corsHeaders(req) });
    res.end(JSON.stringify({ error: 'Bad message' })); return;
  }

  try {
    const tgUrl    = `https://api.telegram.org/bot${CONFIG.TG_BOT_TOKEN}/sendMessage`;
    const tgBody   = JSON.stringify({ chat_id: CONFIG.TG_CHAT_ID, text, parse_mode: 'HTML' });
    const tgHeaders = {
      'Content-Type':   'application/json',
      'Content-Length': Buffer.byteLength(tgBody),
    };
    const result = await httpsRequest(tgUrl, { method: 'POST', headers: tgHeaders }, tgBody);

    res.writeHead(result.status, {
      'Content-Type': 'application/json',
      ...corsHeaders(req),
    });
    res.end(result.body);
  } catch (e) {
    console.error('[telegram proxy error]', e.message);
    res.writeHead(502, corsHeaders(req));
    res.end(JSON.stringify({ error: e.message }));
  }
}

// ─── Handler: check-admin ──────────────────────────────────────
const _adminRateCheck = makeLimiter(10, 10 * 60_000);
async function handleCheckAdmin(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405); res.end('Method Not Allowed'); return;
  }
  // Parol tanlashni (brute force) sekinlatish: IP bo'yicha 10 daqiqada 10 urinish
  if (!_adminRateCheck(clientIp(req))) {
    res.writeHead(429, { 'Content-Type': 'application/json', ...corsHeaders(req) });
    res.end(JSON.stringify({ ok: false, error: "Juda ko'p urinish, 10 daqiqadan keyin qayta urining" })); return;
  }
  const payload = await readBody(req);
  const ok = !!process.env.ADMIN_PASS && typeof payload.password === 'string' && safeEqual(payload.password, process.env.ADMIN_PASS);
  res.writeHead(ok ? 200 : 401, {
    'Content-Type': 'application/json',
    ...corsHeaders(req),
  });
  // XAVFSIZLIK: supaUrl va supaKey klientga HECH QACHON yuborilmaydi.
  // Admin paneli barcha Supabase so'rovlarini /api/supabase proxy orqali, X-Admin-Token sarlavhasi bilan yuboradi.
  res.end(JSON.stringify({
    ok,
    token: ok ? signAdminToken() : null,
    error: ok ? null : "Parol noto'g'ri",
  }));
}

// ─── POST /api/translate { text } — faqat admin: o'zbekcha tavsifni ruscha va inglizchaga o'giradi ───
// Avval bizning tayyor lug'at (i18n/ru.json, en.json) qaraladi; yo'q bo'lsa — Google Translate (bepul manzil).
// Natija admin panelda ko'rinadi, admin uni tuzatib saqlashi mumkin (site_resources.description_ru/_en).
async function googleTr(text, to) {
  const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=uz&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(u, { signal: ctl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    const out = (j && j[0] || []).map(p => p && p[0] || '').join('').trim();
    return out || null;
  } catch { return null; } finally { clearTimeout(t); }
}
async function handleTranslate(req, res) {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsHeaders(req) }); res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') return send(405, { error: 'POST kerak' });
  if (!isAdmin(req)) return send(403, { error: "Ruxsat yo'q" });
  const body = await readBody(req);
  const text = typeof body.text === 'string' ? body.text.replace(/\s+/g, ' ').trim() : '';
  if (!text || text.length > 1000) return send(400, { error: 'Matn 1–1000 belgi bo\'lishi kerak' });
  const out = {}, src = {};
  for (const l of ['ru', 'en']) {
    const d = I18N.DESC[l] && I18N.DESC[l][text];
    if (d) { out[l] = d; src[l] = 'dict'; continue; }
    out[l] = await googleTr(text, l); src[l] = out[l] ? 'auto' : null;
  }
  send(200, { ...out, src });
}

// ─── CORS helper ──────────────────────────────────────────────
const ALLOWED_ORIGINS = new Set([
  'https://elink.uz',
  'https://www.elink.uz',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);
function corsHeaders(req) {
  const origin = req.headers['origin'] || '';
  const allowedOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://elink.uz';
  return {
    'Access-Control-Allow-Origin':  allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Token',
    'Vary': 'Origin',
  };
}
const GZIP_TYPES = new Set([
  'text/html; charset=utf-8',
  'application/javascript; charset=utf-8',
  'text/css; charset=utf-8',
  'application/json; charset=utf-8',
  'image/svg+xml',
  'text/plain; charset=utf-8',
  'application/manifest+json',
]);

// In-memory gzip cache: { etag → gzipBuffer }
const _gzCache = new Map();

function sendCompressed(req, res, data, headers) {
  const mime = headers['Content-Type'] || '';
  const ae   = req.headers['accept-encoding'] || '';
  if (!GZIP_TYPES.has(mime) || data.length < 512 || !ae.includes('gzip')) {
    res.writeHead(200, headers);
    res.end(data);
    return;
  }
  const etag = headers['ETag'];
  const enc  = /\bbr\b/.test(ae) ? 'br' : 'gzip';
  const ck   = etag ? enc + etag : null;
  if (ck && _gzCache.has(ck)) {
    res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Vary': 'Accept-Encoding' });
    res.end(_gzCache.get(ck));
    return;
  }
  const done = (err, z) => {
    if (err) { res.writeHead(200, headers); res.end(data); return; }
    if (ck) { if (_gzCache.size > 300) _gzCache.delete(_gzCache.keys().next().value); _gzCache.set(ck, z); }
    res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Vary': 'Accept-Encoding' });
    res.end(z);
  };
  if (enc === 'br') zlib.brotliCompress(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }, done);
  else zlib.gzip(data, { level: 6 }, done);
}

// ─── Handler: statik fayllar ──────────────────────────────────
const PRIVATE_FILES = new Set(['server.js', 'catalog-merge.js', 'seo.js', 'seo-shell.js', 'i18n.js', 'qanday.js', 'qanday-check.js', 'assistant.js', 'qr.js', 'assets.js', 'package.json',
  'package-lock.json', 'ecosystem.config.js', 'tailwind.config.js', 'input.css', '.env', '.gitignore']);

// GET /api/yordam?q=...  — yordamchi uchun mos qo'llanmalar, kategoriyalar va resurslar
const _yordamRate = makeLimiter(40, 60_000);
const _qrRate = makeLimiter(60, 60_000);
const QR = require('./qr');
const _missRate = makeLimiter(10, 60 * 60_000);
const _searchMissRate = makeLimiter(30, 60 * 60_000);

// Natija topilmagan so'rovni admin panelga yozish (reports jadvali, site_name: "Qidiruv" yoki "Yordamchi")
function logMiss(source, q, lang) {
  if (!CONFIG.SUPABASE_URL || /XXXX/i.test(CONFIG.SUPABASE_URL)) return;
  const body = JSON.stringify({ site_name: source, site_url: 'https://elink.uz/' + (lang === 'ru' || lang === 'en' ? lang + '/' : ''),
    reason: 'Topilmadi: ' + q, created_at: new Date().toISOString() });
  httpsRequest(CONFIG.SUPABASE_URL + '/rest/v1/reports', { method: 'POST', headers: {
    'apikey': CONFIG.SUPABASE_KEY, 'Authorization': 'Bearer ' + CONFIG.SUPABASE_KEY, 'Content-Type': 'application/json',
    'Prefer': 'return=minimal', 'Content-Length': Buffer.byteLength(body) } }, body)
    .catch(e => console.warn('[' + source + '] so\'rov yozilmadi:', e.message));
}

// POST /api/miss  { q, lang } — katalog qidiruvida hech narsa topilmadi
async function handleMiss(req, res) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req) };
  if (req.method !== 'POST') { res.writeHead(405, headers); res.end('{}'); return; }
  const b = await readBody(req).catch(() => ({}));
  const q = String((b && b.q) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const lang = String((b && b.lang) || 'uz');
  res.writeHead(204, headers); res.end();
  if (q.length >= 2 && /[\p{L}\p{N}]/u.test(q) && _searchMissRate(clientIp(req))) logMiss('Qidiruv', q, lang);
}
function handleYordam(req, res) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req) };
  if (req.method !== 'GET') { res.writeHead(405, headers); res.end('{}'); return; }
  const ip = clientIp(req);
  if (!_yordamRate(ip)) { res.writeHead(429, headers); res.end(JSON.stringify({ error: 'Too many requests' })); return; }
  const params = new url.URL(req.url, 'http://x').searchParams;
  const q = String(params.get('q') || '').slice(0, 200).trim();
  if (!ASSIST_INDEX || !q) { res.writeHead(200, headers); res.end(JSON.stringify({ guides: [], resources: [], categories: [] })); return; }
  const lang = /^(ru|en)$/.test(params.get('lang') || '') ? params.get('lang') : null;
  // Ruscha/inglizcha indeks birinchi savolda quriladi (xotira tejaladi — ko'p tashrif o'zbekcha)
  if (lang && !ASSIST_L[lang] && SEO) {
    try {
      const cats = SEO.cats.map(c => Object.assign({}, c, { name: I18N.catName(c.id, c.name, lang), intro: I18N.catIntro(c.id, c.intro, lang),
        items: c.items.map(i => Object.assign({}, i, { d: I18N.desc(i.d, lang) })) }));
      ASSIST_L[lang] = ASSIST.buildIndex({ cats, tasks: SEO.guideTasksL[lang], staticDir: CONFIG.STATIC_DIR, lang, prefix: '/' + lang });
    } catch (e) { console.error('[yordam] ' + lang + ' indeksi yaratilmadi:', e.message); }
  }
  const result = ASSIST.search((lang && ASSIST_L[lang]) || ASSIST_INDEX, q, { drafts: params.get('qoralama') === '1', lang: lang || 'uz' });
  res.writeHead(200, headers);
  res.end(JSON.stringify(result));
  // Javobi topilmagan savollar admin panelga (shikoyatlar ro'yxatiga) — yangi qo'llanma mavzulari uchun
  if (!result.guides.length && !result.resources.length && !result.categories.length && !(result.answers || []).length && q.length >= 3 && _missRate(ip)) {
    logMiss('Yordamchi', q, lang);
  }
}

function handleStatic(req, res) {
  let filePath;
  try {
    filePath = decodeURIComponent(url.parse(req.url).pathname || '/');
  } catch(e) { filePath = '/'; }

  // Bosh sahifa (kategoriya havolalari bilan). Boshqa kengaytmasiz yo'llar — ilovada yo'q sahifa → 404
  if (filePath === '/' || filePath === '/index.html') {
    if (INDEX_HTML) return sendHtml(req, res, 200, INDEX_HTML, 'public, no-cache');
    filePath = '/index.html';
  } else if (!path.extname(filePath)) {
    return sendNotFound(req, res);
  }

  const absPath = path.join(CONFIG.STATIC_DIR, filePath);
  if (!absPath.startsWith(CONFIG.STATIC_DIR)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  // Server kodi, sozlamalar va manba fayllari brauzerga berilmaydi
  if (PRIVATE_FILES.has(path.basename(filePath).toLowerCase()) || /\.(md|conf|lock|log)$/i.test(filePath) ||
      /^\/(node_modules|qanday|i18n|tools|tekshiruv)\//i.test(filePath)) {
    return sendNotFound(req, res);
  }

  // Admin panel: data.js / pentester.js havolalari ?v=hash bilan, sahifaning o'zi keshlanmaydi — aks holda brauzer
  // (va Cloudflare) eski katalogni soatlab ko'rsatib, yangi kategoriyalar (masalan OTMlar) ro'yxatda chiqmasdi
  if (filePath === '/pentester.html') {
    return fs.readFile(absPath, 'utf8', (err, html) => {
      if (err) return sendNotFound(req, res);
      sendHtml(req, res, 200, ASSETS.rewriteHtml(html), 'no-store');
    });
  }

  // Tayyorlangan (kichraytirilgan, siqilgan) fayllar — data.js, JS, CSS
  if (ASSETS.serve(req, res, filePath, url.parse(req.url).query)) return;

  // WebP auto-serving: PNG/JPG so'rovida browser WebP qabul qilsa, .webp faylini yuboradi
  const ext = path.extname(absPath).toLowerCase();   // ← oldin e'lon qilish (serveOriginal ichida ham ishlatiladi)
  const imageExts = new Set(['.png', '.jpg', '.jpeg']);
  const acceptsWebP = (req.headers['accept'] || '').includes('image/webp');
  if (imageExts.has(ext) && acceptsWebP) {
    const webpPath = absPath.replace(/\.(png|jpe?g)$/i, '.webp');
    if (require('fs').existsSync(webpPath)) {
      fs.readFile(webpPath, (werr, wdata) => {
        if (!werr) {
          const wstat = fs.statSync(webpPath, { throwIfNoEntry: false });
          const wetag = wstat ? `"${wstat.size}-${wstat.mtimeMs.toString(36)}"` : null;
          if (wetag && req.headers['if-none-match'] === wetag) {
            res.writeHead(304); res.end(); return;
          }
          const wheaders = {
            'Content-Type': 'image/webp',
            'Cache-Control': 'public, max-age=2592000, stale-while-revalidate=604800',
            'X-Content-Type-Options': 'nosniff',
            'Vary': 'Accept',
          };
          if (wetag) wheaders['ETag'] = wetag;
          sendCompressed(req, res, wdata, wheaders);
          return;
        }
        // WebP yo'q, davom etadi
        serveOriginal();
      });
      return;
    }
  }
  serveOriginal();
  function serveOriginal() {

  fs.readFile(absPath, (err, data) => {
    if (err) return sendNotFound(req, res);

    const mime = MIME[ext] || 'application/octet-stream';

    let cache;
    if (filePath === '/index.html') {
      cache = 'public, no-cache';
    } else if (filePath === '/data.js') {
      cache = 'public, max-age=3600, stale-while-revalidate=86400';
    } else if (['/core.js','/render.js','/builder.js','/widgets.js'].includes(filePath)) {
      cache = 'public, max-age=86400, stale-while-revalidate=604800';
    } else if (ext === '.css') {
      cache = 'public, max-age=2592000, stale-while-revalidate=604800';
    } else if (['.png','.jpg','.jpeg','.webp','.svg','.ico'].includes(ext)) {
      cache = 'public, max-age=2592000, stale-while-revalidate=604800';
    } else if (['.woff2','.woff'].includes(ext)) {
      cache = 'public, max-age=31536000, immutable';
    } else {
      cache = 'public, max-age=86400, stale-while-revalidate=604800';
    }

    // ETag: fayl hajmi + mtime (tez hisoblanadi)
    const stat = fs.statSync(absPath, { throwIfNoEntry: false });
    const etag  = stat ? `"${stat.size}-${stat.mtimeMs.toString(36)}"` : null;

    // 304 Not Modified
    if (etag && req.headers['if-none-match'] === etag) {
      res.writeHead(304); res.end(); return;
    }

    const headers = {
      'Content-Type':             mime,
      'Cache-Control':            cache,
      'X-Content-Type-Options':   'nosniff',
      'Connection':               'keep-alive',
    };
    if (etag) headers['ETag'] = etag;
    // WebP/font fayllar uchun Vary headeri
    if (['.png','.jpg','.jpeg'].includes(ext)) headers['Vary'] = 'Accept';

    sendCompressed(req, res, data, headers);
  });
  } // end serveOriginal
}

// ─── Asosiy server ─────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const reqPath = url.parse(req.url).pathname;

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req));
    res.end(); return;
  }

  // www.elink.uz va boshqa nomlar → https://elink.uz (bitta asosiy manzil, Google uchun dublikat yo'q)
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().split(':')[0].toLowerCase();
  if (reqHost === 'www.' + CONFIG.CANONICAL_HOST) {
    res.writeHead(301, { Location: `https://${CONFIG.CANONICAL_HOST}${req.url}`, 'Cache-Control': 'public, max-age=86400' });
    res.end(); return;
  }

  if (SEO && (req.method === 'GET' || req.method === 'HEAD')) {
    // Qo'llanmalar ro'yxati katalog ilovasi uchun (?qoralama=1 — qoralamalar bilan, tekshiruv uchun)
    if (reqPath === '/api/yordam') return handleYordam(req, res);
    if (reqPath === '/qr.svg') {
      if (!_qrRate(clientIp(req))) { res.writeHead(429); res.end(); return; }
      return QR.handleQr(req, res, url.parse(req.url).query);
    }
    if (reqPath === '/qanday.json') {
      const all = /[?&]qoralama=1/.test(req.url);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': all ? 'no-cache' : 'public, max-age=300, stale-while-revalidate=86400' });
      const gl = (/[?&]lang=(ru|en)(&|$)/.exec(req.url) || [])[1];
      res.end(req.method === 'HEAD' ? undefined : (all ? SEO.guidesJsonAll : gl ? SEO.guidesJsonL[gl] : SEO.guidesJson)); return;
    }
    if (reqPath === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
      res.end(req.method === 'HEAD' ? undefined : SEO.sitemap); return;
    }
    // Katalog ilovasi ruscha / inglizcha
    const lm = /^\/(ru|en)(\/?)$/.exec(reqPath);
    if (lm && INDEX_LANG[lm[1]]) {
      if (!lm[2]) { res.writeHead(301, { Location: '/' + lm[1] + '/' + (url.parse(req.url).search || '') }); res.end(); return; }
      return sendHtml(req, res, 200, INDEX_LANG[lm[1]], 'public, no-cache');
    }
    if (reqPath === '/seo.css') {
      const c = SEO_CSS || (SEO_CSS = { body: Buffer.from(require('./seo').pageCss().body), hash: require('./seo').pageCss().hash });
      return sendCompressed(req, res, c.body, { 'Content-Type': 'text/css; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': /[?&]v=/.test(req.url) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600', 'ETag': '"seo-' + c.hash + '"' });
    }
    const im = /^\/i18n-(ru|en)\.js$/.exec(reqPath);
    if (im && I18N_JS[im[1]]) {
      const versioned = /[?&]v=/.test(req.url);
      return sendCompressed(req, res, I18N_JS[im[1]].body, { 'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300', 'X-Content-Type-Options': 'nosniff',
        'ETag': '"i18n-' + I18N_JS[im[1]].hash + '"' });
    }
    if (/^(\/(ru|en))?\/(kategoriya|r|qanday)(\/|$)/.test(reqPath)) {
      const slashed = reqPath.endsWith('/') ? reqPath : reqPath + '/';
      // /qanday/?qoralama=1 — qoralamalar bilan ro'yxat (tekshiruv uchun, noindex)
      if (slashed === '/qanday/' && reqPath === slashed && /[?&]qoralama=1/.test(req.url) && SEO.pages.has('/qanday/?qoralama')) {
        return sendHtml(req, res, 200, SEO.pages.get('/qanday/?qoralama'), 'no-cache');
      }
      if (SEO.has(slashed)) {
        if (slashed !== reqPath) {
          const qs = url.parse(req.url).search || '';
          res.writeHead(301, { Location: slashed + qs }); res.end(); return;
        }
        const html = SEO.get(slashed);
        if (html) return sendHtml(req, res, 200, html);
      }
      return sendNotFound(req, res);
    }
  }

  if (reqPath === '/api/miss') {
    await handleMiss(req, res);
} else if (reqPath === '/api/supabase' || reqPath === '/.netlify/functions/supabase') {
    await handleSupabase(req, res);
} else if (reqPath === '/api/telegram' || reqPath === '/.netlify/functions/telegram') {
    await handleTelegram(req, res);
} else if (reqPath === '/api/check-admin' || reqPath === '/.netlify/functions/check-admin') {
    await handleCheckAdmin(req, res);
} else if (reqPath === '/api/translate') {
    await handleTranslate(req, res);
} else if (/^\/share-[a-zA-Z0-9_-]+$/.test(reqPath)) {
    // Share URL-lar → index.html (SPA routing). Tayyor INDEX_HTML: JS/CSS havolalarida ?v=hash bor — aks holda
    // brauzer eski builder.js ni keshdan ko'rsatib qolardi (ulashilgan ro'yxat oynasi eski dizaynda chiqardi)
    if (INDEX_HTML) return sendHtml(req, res, 200, INDEX_HTML, 'no-cache');
    fs.readFile(path.join(CONFIG.STATIC_DIR, 'index.html'), (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, {
        'Content-Type':           'text/html; charset=utf-8',
        'Cache-Control':          'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(data);
    });
} else {
    handleStatic(req, res);
}
});

server.keepAliveTimeout = 65000;   // 65s — nginx/LB dan yuqori
server.headersTimeout   = 70000;
server.maxHeadersCount  = 100;

// Admin paneldan o'chirilgan resurslar (deleted_resources) — sahifalar va katalog sanoqlari ilovadagi bilan bir xil bo'lsin
function fetchDeleted() {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_KEY || /XXXX/i.test(CONFIG.SUPABASE_URL)) return Promise.resolve(new Set());
  const req = httpsRequest(CONFIG.SUPABASE_URL + '/rest/v1/deleted_resources?select=name', { method: 'GET', headers: {
    'apikey': CONFIG.SUPABASE_KEY, 'Authorization': 'Bearer ' + CONFIG.SUPABASE_KEY } })
    .then(r => { const rows = JSON.parse(r.body); return new Set((Array.isArray(rows) ? rows : []).map(x => String(x.name || '').toLowerCase()).filter(Boolean)); });
  const timeout = new Promise(res => setTimeout(() => res(new Set()), 6000));
  return Promise.race([req, timeout]).catch(e => { console.warn('[deleted] olinmadi:', e.message); return new Set(); });
}

// Admin paneldan qo'shilgan / o'zgartirilgan resurslar (site_resources) — data.js va sahifalarga oldindan qo'shiladi,
// shunda sahifa ochilganda resurslar soni bir xil ko'rinadi va katalog keyin qayta chizilmaydi
function fetchSiteResources() {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_KEY || /XXXX/i.test(CONFIG.SUPABASE_URL)) return Promise.resolve(null);
  const req = httpsRequest(CONFIG.SUPABASE_URL + '/rest/v1/site_resources?select=*', { method: 'GET', headers: {
    'apikey': CONFIG.SUPABASE_KEY, 'Authorization': 'Bearer ' + CONFIG.SUPABASE_KEY } })
    .then(r => { const rows = JSON.parse(r.body); return Array.isArray(rows) ? rows : null; });
  const timeout = new Promise(res => setTimeout(() => res(null), 6000));
  return Promise.race([req, timeout]).catch(e => { console.warn('[site_resources] olinmadi:', e.message); return null; });
}
// Qo'llanmalar ro'yxati sahifaga o'rnatiladi — katalog ularni alohida so'rovsiz, birinchi chizishdayoq ko'rsatadi
const inlineGuides = (html, json) => json ? html.replace(/(<script src="\/?data\.js)/, `<script>window.__QJSON=${json.replace(/</g, '\\u003c')};</script>\n$1`) : html;

// Bosh sahifaning ruscha / inglizcha nusxasi: til, sarlavha, canonical/hreflang, tarjimon skripti
const HOME_META = {
  ru: { title: 'eLink — каталог онлайн-ресурсов Узбекистана | elink.uz',
    desc: 'eLink.uz — 3000+ онлайн-ресурсов в одном месте: госуслуги (my.gov.uz), банки и платежи, образование, AI-инструменты, узбекские стартапы и приложения. Находите быстро!' },
  en: { title: 'eLink — catalog of online resources for Uzbekistan | elink.uz',
    desc: 'eLink.uz — 3000+ online resources in one place: Uzbek government services (my.gov.uz), banks and payments, education, AI tools, local startups and apps. Find it fast!' },
};
function langIndex(raw, lang, homeBlock, hash) {
  const m = HOME_META[lang], site = 'https://elink.uz', url = site + '/' + lang + '/';
  const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return raw.replace('<!--SEO_CATEGORIES-->', homeBlock)
    .replace(/<html lang="uz" xml:lang="uz"/, `<html lang="${lang}" xml:lang="${lang}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${attr(m.title)}</title>`)
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g, (_, a) => a + attr(m.desc) + '"')
    .replace(/(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"/g, (_, a) => a + attr(m.title) + '"')
    .replace(/(<link rel="canonical" href=")[^"]*"/, '$1' + url + '"')
    .replace(/(<meta (?:property|name)="(?:og:url|twitter:url)" content=")[^"]*"/g, '$1' + url + '"')
    .replace(/<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${I18N.LOCALE[lang]}">`)
    .replace(/<meta name="(?:language|content-language|DC\.language)" content="[^"]*">\n?/g, '')
    .replace(/(src|href)="images\//g, '$1="/images/')
    .split('data-lang="uz" class="on"').join('data-lang="uz"').split(`data-lang="${lang}"`).join(`data-lang="${lang}" class="on"`)
    .replace(/(<script src="\/?data\.js[^"]*" defer><\/script>)/, `$1\n<script src="/i18n-${lang}.js?v=${hash}" defer></script>`);
}

// ─── Ishga tushish ───
// 1) Darhol tinglaymiz — platforma tekshiruvi kutib qolmaydi; bu soniyalarda bosh sahifa diskdagi index.html dan beriladi.
// 2) Fonda: o'chirilgan resurslar → sahifalar (bir marta) → yordamchi indeksi → siqilgan fayllar.
server.listen(CONFIG.PORT, () => {
  console.log(`✅ eLink proxy server ishga tushdi → http://localhost:${CONFIG.PORT}`);
  console.log(`   Statik fayllar: ${CONFIG.STATIC_DIR}`);
  console.log(`   Supabase proxy: /.netlify/functions/supabase → ${CONFIG.SUPABASE_URL}`);
});

let SITE_RES = null, RES_SIG = null;
const resSig = (exclude, siteRes) => JSON.stringify([[...(exclude || [])].sort(), siteRes || null]);

// Katalog, SEO sahifalar, /ru/ /en/ va data.js ni tayyorlash. Ishga tushishda (full) va admin paneldan resurs
// qo'shilgan / o'zgartirilgan / o'chirilganda (faqat data.js qayta yig'iladi). Yangi nusxalar tayyor bo'lgach
// bir zumda almashtiriladi — shu orada sahifalar eskisidan beriladi.
async function buildAll(exclude, siteRes, full) {
  SITE_RES = siteRes; RES_SIG = resSig(exclude, siteRes);
  let seo = null, idx = null, assist = null;
  const lang = {}, i18n = {};
  try {
    seo = require('./seo').build(CONFIG.STATIC_DIR, { exclude, siteRes });
    const raw = fs.readFileSync(path.join(CONFIG.STATIC_DIR, 'index.html'), 'utf8');
    idx = inlineGuides(raw.replace('<!--SEO_CATEGORIES-->', seo.homeBlock), seo.guidesJson);
    I18N.loadSpa(CONFIG.STATIC_DIR);
    for (const l of ['ru', 'en']) {
      const body = Buffer.from(I18N.clientScript(l));
      i18n[l] = { body, hash: require('crypto').createHash('sha1').update(body).digest('hex').slice(0, 10) };
      lang[l] = inlineGuides(langIndex(raw, l, seo.homeBlocks[l], i18n[l].hash), seo.guidesJsonL[l]);
    }
    console.log(`   SEO: ${seo.stats.categories} kategoriya sahifasi, ${seo.stats.resources} resurs, ` +
      `${seo.stats.tasks} ta qo'llanma (+${seo.stats.drafts} qoralama)` + (exclude.size ? `, o'chirilgan: ${exclude.size}` : ''));
  } catch (e) { console.error('[seo] sahifalar yaratilmadi:', e.message); seo = null; }
  try {
    if (seo) assist = ASSIST.buildIndex({ cats: seo.cats, tasks: seo.guideTasks, staticDir: CONFIG.STATIC_DIR });
  } catch (e) { console.error('[yordam] indeks yaratilmadi:', e.message); }
  try {
    if (full) await ASSETS.build(CONFIG.STATIC_DIR, { exclude, siteRes });
    else ASSETS.buildData(CONFIG.STATIC_DIR, { exclude, siteRes });
  } catch (e) { console.error('[assets] tayyorlanmadi, asl fayllar beriladi:', e.message); }
  if (seo) {
    const pre = ASSETS.prefetchTags();
    seo.post = html => ASSETS.rewriteHtml(html).replace('</head>', pre + '</head>');
    for (const [k, html] of seo.pages) seo.pages.set(k, seo.post(html));
    INDEX_HTML = Buffer.from(ASSETS.rewriteHtml(idx));
    for (const l of Object.keys(lang)) { I18N_JS[l] = i18n[l]; INDEX_LANG[l] = Buffer.from(ASSETS.rewriteHtml(lang[l])); }
    SEO = seo;
    if (assist) ASSIST_INDEX = assist;
  }
}

// Admin resurslari o'zgarganini tekshirib, o'zgargan bo'lsa qayta tayyorlash (bir vaqtda faqat bittasi)
let _rebuilding = false, _rebuildAgain = false, _rebuildTimer = null;
async function refreshCatalog(reason) {
  if (_rebuilding) { _rebuildAgain = true; return; }
  _rebuilding = true;
  try {
    const [exclude, siteRes] = await Promise.all([fetchDeleted(), fetchSiteResources()]);
    if (siteRes && resSig(exclude, siteRes) !== RES_SIG) {
      const t = Date.now();
      await buildAll(exclude, siteRes, false);
      console.log(`[katalog] yangilandi (${reason}), ${Date.now() - t} ms`);
    }
  } catch (e) { console.error('[katalog] yangilanmadi:', e.message); }
  _rebuilding = false;
  if (_rebuildAgain) { _rebuildAgain = false; refreshCatalog(reason); }
}
// Admin paneldan yozilgandan 2 soniya keyin (bir nechta o'zgarish birga), va har 5 daqiqada (boshqa yo'l bilan
// kiritilgan o'zgarishlar uchun) — sahifa ochilganda resurslar soni darhol to'g'ri chiqadi
function scheduleCatalogRefresh(reason) {
  clearTimeout(_rebuildTimer);
  _rebuildTimer = setTimeout(() => refreshCatalog(reason), 2000);
}

Promise.all([fetchDeleted(), fetchSiteResources()])
  .then(([exclude, siteRes]) => buildAll(exclude, siteRes, true))
  .then(() => {
    const m = process.memoryUsage();
    console.log(`   Tayyor. Xotira: ${Math.round(m.rss / 1048576)} MB`);
    setInterval(() => refreshCatalog('5 daqiqalik tekshiruv'), 5 * 60 * 1000).unref();
  })
  .catch(e => console.error('[assets] tayyorlanmadi, asl fayllar beriladi:', e.message));

server.on('error', err => {
  console.error('❌ Server xatosi:', err.message);
  process.exit(1);
});