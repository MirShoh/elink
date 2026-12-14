// Elink Community: jonli test saytga qarshi testlar (himoya, ruxsatlar, CSRF, XSS, cheklovlar).
// Ishga tushirish:  node --test tests/community/live.e2e.mjs
//   CM_BASE      — default https://test-community.elink.uz  (production'ga QARSHI ISHLATILMAYDI: test faqat test- host'larda)
//   CM_TOKENS    — fayl: "ali=<token>\nvali=<token>" (scripts/27.22-community-e2e-users.sh setup mod bilan yaratiladi).
//                  Bo'lmasa — faqat mehmon testlari.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = (process.env.CM_BASE || 'https://test-community.elink.uz').replace(/\/$/, '');
if (!/^https:\/\/test-/.test(BASE)) throw new Error('Jonli testlar faqat test- saytlarda ishlaydi');
const COOKIE = 'elink_sid_ctest';
const tok = Object.fromEntries((process.env.CM_TOKENS && fs.existsSync(process.env.CM_TOKENS) ? fs.readFileSync(process.env.CM_TOKENS, 'utf8') : '')
  .split('\n').filter(Boolean).map(l => l.trim().split('=')));
const users = !!(tok.ali && tok.vali);

const get = (path, who, opts = {}) => fetch(BASE + path, { redirect: 'manual', ...opts, headers: { ...(who ? { cookie: `${COOKIE}=${tok[who]}` } : {}), ...(opts.headers || {}) } });

// Server Action identifikatorlari sahifa skriptlaridan nomi bilan olinadi. Next amalni faqat u ishlatiladigan
// sahifaga yuborilganda bajaradi — shuning uchun har amal topilgan sahifasi bilan saqlanadi.
let ACT = null;
async function actions() {
  if (ACT) return ACT;
  ACT = {};
  const pages = ['/', '/yangi/', '/kashf/', '/u/shohjahon_mirakov/', '/bildirishnomalar/'];
  const feed = await get('/?tab=yangi').then(r => r.text());
  const p = feed.match(/href="(\/p\/\d+\/)"/);
  if (p) pages.push(p[1]);
  if (users) pages.push('/u/e2e_vali/', '/moderatsiya/');
  for (const page of pages) {
    const html = await get(page, users ? 'ali' : null).then(r => r.text());
    for (const [, src] of html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)) {
      const js = await fetch(new URL(src, BASE)).then(r => r.text());
      for (const [, id, name] of js.matchAll(/createServerReference\)\("([0-9a-f]{40,})",\w+\.callServer,void 0,\w+\.findSourceMapURL,"(\w+)"\)/g))
        if (!ACT[name]) ACT[name] = { id, page };
    }
  }
  return ACT;
}
/** Server Action chaqirish (brauzer yuboradigan so'rovning o'zi) → { status, data } */
async function call(name, args, who = null, origin = BASE) {
  const a = (await actions())[name];
  assert.ok(a, `server action topilmadi: ${name}`);
  const r = await fetch(BASE + a.page, {
    method: 'POST', redirect: 'manual',
    headers: { 'next-action': a.id, 'content-type': 'text/plain;charset=UTF-8', accept: 'text/x-component', origin, ...(who ? { cookie: `${COOKIE}=${tok[who]}` } : {}) },
    body: JSON.stringify(args),
  });
  const text = await r.text();
  let data = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^[0-9a-f]+:(\{.*\})$/);
    if (m) { try { const j = JSON.parse(m[1]); if ('ok' in j) data = j; } catch { /* boshqa qator */ } }
  }
  return { status: r.status, data, text };
}

// ── Mehmon (kirmagan) ──

test('xavfsizlik sarlavhalari va noindex', async () => {
  const r = await get('/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('strict-transport-security') || '', /max-age=\d+/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const html = await r.text();
  assert.ok(/noindex/.test(r.headers.get('x-robots-tag') || '') || /<meta name="robots" content="[^"]*noindex/.test(html), 'test sayt indekslanmaydi');
});

test('/api/auth/me — mehmon, keshlanmaydi', async () => {
  const r = await get('/api/auth/me');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control') || '', /no-store/);
  assert.equal((await r.json()).user, null);
});

test('marshrutlar: slash, 404, moderatsiya yopiq', async () => {
  assert.ok([301, 308].includes((await get('/kashf')).status), 'slashsiz manzil yo\'naltiriladi');
  assert.equal((await get('/moderatsiya/')).status, 404);
  assert.equal((await get('/u/hech_kim_yoq_zz/')).status, 404);
  assert.equal((await get('/p/999999999/')).status, 404);
  assert.equal((await get('/bildirishnomalar/')).status, 200);
  assert.equal((await fetch('https://test.elink.uz/cm/uz/', { redirect: 'manual' })).status, 404, 'katalog saytida /cm/ ochilmaydi');
});

test('qidiruv: filtrni buzishga urinish xato bermaydi', async () => {
  for (const q of ['a),or(id.gt.0', '%25', "'; drop table cm_users; --", '*', 'k'.repeat(500)]) {
    const r = await get('/qidiruv/?q=' + encodeURIComponent(q));
    assert.equal(r.status, 200, q);
  }
});

test('mehmon server amallarini bajara olmaydi', async () => {
  assert.equal((await call('cmToggleLike', [1])).data?.error, 'eAuth');
  assert.equal((await call('cmToggleSave', [1])).data?.error, 'eAuth');
  assert.equal((await call('cmToggleFollow', [1])).data?.error, 'eAuth');
  assert.equal((await call('cmReport', [{ post: 1 }, 'spam spam'])).data?.error, 'eAuth');
  assert.equal((await call('modPost', [1, 'approve', ''])).data?.error, 'mNoAccess');
  assert.equal((await call('modUser', [1, 'ban', ''])).data?.error, 'mNoAccess');
});

test('CSRF: boshqa saytdan (Origin) kelgan so\'rov rad etiladi', async () => {
  const r = await call('cmToggleLike', [1], users ? 'vali' : null, 'https://evil.example');
  assert.ok(r.status >= 400 || r.data === null, `status ${r.status}`);
  assert.ok(!r.data?.ok);
});

// ── Kirgan foydalanuvchilar (vaqtinchalik e2e akkauntlar) ──

const postId = async () => {
  const html = await get('/u/e2e_vali/', 'ali').then(r => r.text());
  const m = html.match(/href="\/p\/(\d+)\/"/);
  assert.ok(m, 'e2e_vali posti topilmadi');
  return Number(m[1]);
};

test('oddiy foydalanuvchi moderator amallarini bajara olmaydi', { skip: !users }, async () => {
  const id = await postId();
  assert.equal((await call('modPost', [id, 'hide', ''], 'vali')).data?.error, 'mNoAccess');
  assert.equal((await call('modUser', [1, 'ban', ''], 'vali')).data?.error, 'mNoAccess');
  assert.equal((await call('modReport', [1, 'dismiss', ''], 'vali')).data?.error, 'mNoAccess');
  assert.equal((await get('/moderatsiya/', 'vali')).status, 404);
  assert.equal((await get('/moderatsiya/', 'ali')).status, 200, 'moderatorga ochiladi');
});

test('like: yoqish va qaytarish, son to\'g\'ri', { skip: !users }, async () => {
  const id = await postId();
  const a = (await call('cmToggleLike', [id], 'ali')).data;
  assert.equal(a?.ok, true); assert.equal(a.on, true);
  const b = (await call('cmToggleLike', [id], 'ali')).data;
  assert.equal(b?.on, false); assert.equal(b.count, a.count - 1);
  assert.equal((await call('cmToggleLike', [-5], 'ali')).data?.ok, false, 'noto\'g\'ri id');
});

test('XSS: izohdagi HTML sahifada matn bo\'lib chiqadi', { skip: !users }, async () => {
  const id = await postId();
  const evil = '<script>alert("zz")</script><img src=x onerror=alert(1)>';
  assert.equal((await call('cmAddComment', [id, evil, null], 'ali')).data?.ok, true);
  const html = await get(`/p/${id}/`, 'ali').then(r => r.text());
  assert.ok(!html.includes('<script>alert("zz")'), 'xom <script> yo\'q');
  assert.ok(!html.includes('<img src=x onerror'), 'xom <img onerror> yo\'q');
  assert.ok(html.includes('&lt;script&gt;'), 'qochirilgan matn bor');
});

test('cheklovlar: uzun izoh, qisqa sabab, o\'ziga shikoyat', { skip: !users }, async () => {
  const id = await postId();
  assert.equal((await call('cmAddComment', [id, 'x'.repeat(1001), null], 'ali')).data?.error, 'eComment');
  assert.equal((await call('cmAddComment', [id, '   ', null], 'ali')).data?.error, 'eComment');
  assert.equal((await call('cmReport', [{ post: id }, 'ab'], 'ali')).data?.error, 'eReason');
  assert.equal((await call('cmReport', [{ post: id, user: 1 }, 'ikki nishon'], 'ali')).data?.error, 'eServer');
  const meId = (await get('/api/auth/me', 'ali').then(r => r.json())).user.id;
  assert.equal((await call('cmReport', [{ user: meId }, 'o\'zimga'], 'ali')).data?.error, 'eServer');
  assert.equal((await call('cmToggleFollow', [meId], 'ali')).data?.ok, false, 'o\'ziga obuna');
});

test('rate limit: 10 daqiqada 20 tadan ortiq izoh yo\'q', { skip: !users }, async () => {
  const id = await postId();
  let blocked = false;
  for (let i = 0; i < 22 && !blocked; i++) {
    const r = (await call('cmAddComment', [id, `limit ${i}`, null], 'vali')).data;
    if (r?.error === 'eLimit') blocked = true;
    else assert.equal(r?.ok, true, `izoh ${i}`);
  }
  assert.ok(blocked, '21-izoh bloklanishi kerak edi');
});

test('ban: moderator ban qilsa — sessiya darhol tugaydi; moderator o\'zini ban qila olmaydi', { skip: !users }, async () => {
  const vali = (await get('/api/auth/me', 'vali').then(r => r.json())).user;
  const ali = (await get('/api/auth/me', 'ali').then(r => r.json())).user;
  assert.ok(vali && ali);
  assert.equal((await call('modUser', [ali.id, 'ban', ''], 'ali')).data?.error, 'mBad');
  assert.equal((await call('modUser', [vali.id, 'ban', 'e2e'], 'ali')).data?.ok, true);
  assert.equal((await get('/api/auth/me', 'vali').then(r => r.json())).user, null);
  assert.equal((await call('cmToggleLike', [await postId()], 'vali')).data?.error, 'eAuth');
});
