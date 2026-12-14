// Elink Community: sof mantiq testlari. Ishga tushirish: npm test  (Node 24, .ts fayllarni o'zi o'qiydi)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanQuery, cleanText, cleanNote, parseTags, feedScore, okId } from '../../lib/community/pure.ts';
import { ct, ago, T } from '../../lib/community/texts.ts';

test('qidiruv: PostgREST filtrini buzadigan belgilar olib tashlanadi', () => {
  assert.equal(cleanQuery('kun.uz'), 'kun uz');
  assert.equal(cleanQuery('a),or(id.gt.0'), 'a or id gt 0');
  assert.equal(cleanQuery('%*\'"\\:'), '');
  assert.equal(cleanQuery('  Uzum   market '), 'Uzum market');
  assert.equal(cleanQuery('x'.repeat(100)).length, 60);
  assert.equal(cleanQuery(null), '');
  assert.equal(cleanQuery({ toString: () => 'ok' }), 'ok');
});

test('matn: qatorlar normallashadi', () => {
  assert.equal(cleanText('a\r\nb'), 'a\nb');
  assert.equal(cleanText('a\n\n\n\n\nb'), 'a\n\nb');
  assert.equal(cleanText('  salom  '), 'salom');
  assert.equal(cleanText(undefined), '');
  assert.equal(cleanText('<script>alert(1)</script>'), '<script>alert(1)</script>', 'HTML saqlanadi — React chiqarishda o\'zi qochiradi');
});

test('moderator izohi: bitta qator, 500 belgi', () => {
  assert.equal(cleanNote(' spam \n reklama '), 'spam reklama');
  assert.equal(cleanNote('x'.repeat(900)).length, 500);
});

test('teglar', () => {
  assert.deepEqual(parseTags('#Ta\'lim, davlat xizmati, #ta\u2019lim, O\u02bbqish'), ["ta'lim", 'davlat-xizmati', "o'qish"], 'o\'zbekcha tutuq belgilari');
  assert.deepEqual(parseTags("'abc"), [], 'tutuq bilan boshlanmaydi');
  assert.deepEqual(parseTags('#Talim, davlat xizmati, #talim'), ['talim', 'davlat-xizmati']);
  assert.deepEqual(parseTags('a,b,c,d,e,f,g,h,i,j'), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
  assert.deepEqual(parseTags('<b>, ok'), ['ok']);
  assert.deepEqual(parseTags('Новости'), ['новости']);
  assert.equal(parseTags('x'.repeat(40))[0].length, 24);
});

test('id tekshiruvi', () => {
  for (const ok of [1, 42]) assert.ok(okId(ok));
  for (const bad of [0, -1, 1.5, '1', NaN, null, undefined]) assert.ok(!okId(bad), String(bad));
});

test('"Siz uchun" reytingi', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  const p = (h, like = 0, com = 0) => ({ like_count: like, comment_count: com, published_at: new Date(now - h * 3600_000).toISOString(), created_at: '' });
  assert.ok(feedScore(p(1), now, false, false) > feedScore(p(24), now, false, false), 'yangisi tepada');
  assert.ok(feedScore(p(5, 0, 2), now, false, false) > feedScore(p(5, 2, 0), now, false, false), 'izoh likedan og\'irroq');
  const base = feedScore(p(3), now, false, false);
  assert.ok(Math.abs(feedScore(p(3), now, true, false) / base - 1.6) < 1e-9);
  assert.ok(Math.abs(feedScore(p(3), now, true, true) / base - 1.6 * 1.3) < 1e-9);
  assert.ok(feedScore(p(-5), now, false, false) <= feedScore(p(0), now, false, false), 'kelajakdagi sana bonus bermaydi');
  assert.ok(Number.isFinite(feedScore({ like_count: 0, comment_count: 0, published_at: null, created_at: new Date(now).toISOString() }, now, false, false)));
});

test('matnlar: har kalit uch tilda, bo\'sh emas, {n} hamma tilda bir xil', () => {
  const keys = Object.keys(T);
  assert.ok(keys.length > 100);
  for (const k of keys) {
    const v = T[k];
    assert.equal(v.length, 3, k);
    v.forEach((s, i) => assert.ok(typeof s === 'string' && s.trim(), `${k}[${i}] bo'sh`));
    const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.equal(ph(v[1]), ph(v[0]), `${k}: ru o'rinbosarlari`);
    assert.equal(ph(v[2]), ph(v[0]), `${k}: en o'rinbosarlari`);
    if (/[А-Яа-яЁё]/.test(v[2])) assert.fail(`${k}: inglizcha matnda kirill harfi`);
  }
  assert.equal(ct('ru', 'navFeed'), 'Лента');
  assert.equal(ct('xx', 'navFeed'), 'Lenta', 'noma\'lum til → o\'zbekcha');
});

test('"qancha oldin"', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  assert.equal(ago('uz', new Date(now - 20_000).toISOString(), now), ct('uz', 'now'));
  assert.equal(ago('uz', new Date(now - 5 * 60_000).toISOString(), now), `5 ${ct('uz', 'minAgo')}`);
  assert.equal(ago('en', new Date(now - 3 * 3600_000).toISOString(), now), `3 ${ct('en', 'hAgo')}`);
  assert.equal(ago('ru', new Date(now - 2 * 86400_000).toISOString(), now), `2 ${ct('ru', 'dAgo')}`);
  assert.equal(ago('uz', null, now), '');
  assert.equal(ago('uz', 'emas', now), '');
});
