// Login funksiyalari sinovi: node lib/auth/core.check.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyTelegram, readGoogleIdToken, safeReturn, originAllowed, newToken, isToken, sha256hex, pkceChallenge, nameSlug } from './core.ts';

// Telegram: to'g'ri imzo qabul qilinadi, o'zgartirilgani / eskisi / boshqa bot tokeni bilan — yo'q
const BOT = '123456:TEST-token';
const now = 1_800_000_000;
function signTg(d, token = BOT) {
  const check = Object.keys(d).sort().map(k => `${k}=${d[k]}`).join('\n');
  return crypto.createHmac('sha256', crypto.createHash('sha256').update(token).digest()).update(check).digest('hex');
}
const tg = { id: '42', first_name: 'Ali', last_name: 'Valiyev', username: 'ali_v', photo_url: 'https://t.me/i/userpic/a.jpg', auth_date: String(now - 60) };
const ok = verifyTelegram({ ...tg, hash: signTg(tg), qaytish: '/x' }, BOT, now);
assert.deepEqual(ok, { id: '42', name: 'Ali Valiyev', username: 'ali_v', photo: 'https://t.me/i/userpic/a.jpg' });
assert.equal(verifyTelegram({ ...tg, id: '43', hash: signTg(tg) }, BOT, now), null, 'boshqa id');
assert.equal(verifyTelegram({ ...tg, hash: signTg(tg, 'boshqa:bot') }, BOT, now), null, 'boshqa bot');
const old = { ...tg, auth_date: String(now - 7200) };
assert.equal(verifyTelegram({ ...old, hash: signTg(old) }, BOT, now), null, 'eski imzo');
assert.equal(verifyTelegram({ ...tg, hash: signTg(tg) }, '', now), null, 'token yo\'q');

// Google id_token
const CID = 'abc.apps.googleusercontent.com';
const jwt = p => ['e30', Buffer.from(JSON.stringify(p)).toString('base64url'), 'sig'].join('.');
const gp = { iss: 'https://accounts.google.com', aud: CID, exp: now + 600, sub: '1234567890', email: 'a@b.uz', email_verified: true, name: 'Ali', picture: 'https://lh3.googleusercontent.com/a' };
assert.equal(readGoogleIdToken(jwt(gp), CID, now)?.sub, '1234567890');
assert.equal(readGoogleIdToken(jwt({ ...gp, aud: 'boshqa' }), CID, now), null, 'boshqa client');
assert.equal(readGoogleIdToken(jwt({ ...gp, exp: now - 1 }), CID, now), null, 'muddati o\'tgan');
assert.equal(readGoogleIdToken(jwt({ ...gp, email_verified: false }), CID, now), null, 'email tasdiqlanmagan');
assert.equal(readGoogleIdToken(jwt({ ...gp, iss: 'evil.com' }), CID, now), null, 'boshqa iss');
assert.equal(readGoogleIdToken('xx', CID, now), null);

// Qaytish manzili
const H = ['elink.uz', 'community.elink.uz'];
assert.equal(safeReturn('https://community.elink.uz/feed', H), 'https://community.elink.uz/feed');
assert.equal(safeReturn('/r/telegram/', H), '/r/telegram/');
for (const bad of ['https://evil.com/', '//evil.com', '/\\evil.com', 'http://elink.uz/', 'https://elink.uz.evil.com/', 'javascript:alert(1)', 'https://u:p@elink.uz/'])
  assert.equal(safeReturn(bad, H), '/', bad);

// Origin
assert.ok(originAllowed('https://elink.uz', H));
assert.ok(!originAllowed('https://evil.com', H));
assert.ok(!originAllowed(null, H));
assert.ok(!originAllowed('http://elink.uz', H));

// Token
const t = newToken();
assert.ok(isToken(t) && !isToken(t + 'x') && !isToken('a b'));
assert.match(sha256hex(t), /^[0-9a-f]{64}$/);
assert.equal(pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');   // RFC 7636 namunasi

assert.equal(nameSlug('Shohjahon Mirakov'), 'shohjahon_mirakov');
assert.equal(nameSlug('Шохжахон Ўроқов'), 'shoxjaxon_oroqov');
assert.equal(nameSlug("G'ayrat O'ktam"), 'gayrat_oktam');
assert.equal(nameSlug('😀'), 'user');
assert.ok(/^[a-z0-9_]{3,20}$/.test(nameSlug('A very very long name indeed here')));

console.log('auth core: OK');

// Pochta bilan kirish
import { normEmail, emailCodeHash } from './core.ts';
assert.equal(normEmail('  Ali.Valiyev@Gmail.COM '), 'ali.valiyev@gmail.com');
assert.equal(normEmail('a@b.uz'), 'a@b.uz');
assert.equal(normEmail('kun.uz'), '');
assert.equal(normEmail('a@b'), '');
assert.equal(normEmail('a b@c.uz'), '');
assert.equal(normEmail('x'.repeat(250) + '@a.uz'), '');
assert.equal(normEmail('<script>@a.uz'), '');
assert.notEqual(emailCodeHash('a@b.uz', '123456', 'k'), emailCodeHash('a@b.uz', '123457', 'k'));
assert.notEqual(emailCodeHash('a@b.uz', '123456', 'k1'), emailCodeHash('a@b.uz', '123456', 'k2'));
assert.match(emailCodeHash('a@b.uz', '123456', 'k'), /^[0-9a-f]{64}$/);
