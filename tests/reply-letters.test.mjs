// Javob xatlari: node --test tests/reply-letters.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLetter, gmailUrl, guessKind, guessLang, parseContact } from '../lib/reply-letters.ts';
const price = { fast: '$3.99', featured: '$9.99' };
test('kontakt turi', () => {
  assert.equal(parseContact(' hi@site.com ').type, 'email');
  assert.equal(parseContact('@ali_vali').href, 'https://t.me/ali_vali');
  assert.equal(parseContact('+998 90 123 45 67').href, 'tel:+998901234567');
  for (const x of ['', null, 'salom', 'a@b.uz?bcc=x@y.uz', 'a@b.uz,c@d.uz']) assert.equal(parseContact(x), null, String(x));
});
test('til taxmini', () => {
  const g = (description, url, contact) => guessLang({ name: 'X', description, url, contact });
  assert.equal(g("Tender narxi uchun sayt", 'https://a.uz', 'a@gmail.com'), 'uz');
  assert.equal(g('Бесплатное приложение для изучения слов', 'https://play.google.com/x', 'info@vemuno.com'), 'ru');
  assert.equal(g("Baliqqa yo‘l ochish uchun o‘yin", 'https://iluckyv.com/', 'dev@iluckyv.com'), 'en');
  assert.equal(g("Rasm uchun bepul sayt", 'https://foo.com/', 'ali@gmail.com'), 'uz');
  assert.equal(g('Free math worksheets', 'https://printabletoolkit.com/', 'hi@printabletoolkit.com'), 'en');
  assert.equal(g('Chop etish xizmati', 'https://usmonprint.uz/', '+998914631113'), 'uz');
});
test('xat turi', () => {
  const live = { inCatalog: true, sponsored: false };
  assert.equal(guessKind({ status: 'approved', plan: 'free' }, live), 'added');
  assert.equal(guessKind({ status: 'approved', plan: 'featured' }, live), 'pay');
  assert.equal(guessKind({ status: 'approved', plan: 'featured' }, { ...live, sponsored: true }), 'added');
  assert.equal(guessKind({ status: 'rejected', plan: 'fast' }, live), 'rejected');
});
test("hamma tur va til: nom bor, bo'sh joy qolmagan, Gmail havolasi uzun emas", () => {
  for (const lang of ['uz', 'ru', 'en']) for (const kind of ['added', 'pay', 'rejected']) for (const promo of [true, false]) {
    const l = buildLetter({ kind, lang, name: 'Printable Toolkit', slug: 'printable-toolkit', plan: 'featured', promo, price });
    assert.ok(l.subject.includes('Printable Toolkit') && l.body.includes('Printable Toolkit'));
    assert.equal(l.subject.endsWith(' 🎉'), kind === 'added');
    assert.equal(new URL(gmailUrl('a@b.com', l.subject, l.body)).searchParams.get('su'), l.subject);
    assert.ok(!/undefined|null|\$\{/.test(l.subject + l.body));
    assert.equal(l.body.includes('$3.99'), kind === 'added' && promo);
    // eLink'ni eslatish iltimosi faqat "qo'shildi" xatida va doim ixtiyoriy (Google: havola almashish bo'lmasin)
    assert.equal(/ixtiyoriy, joylashuv|никак не влияет|does not affect your listing/.test(l.body), kind === 'added');
    const u = gmailUrl('a@b.com', l.subject, l.body);
    assert.ok(u.length < 8000, `${lang} ${kind} ${u.length}`);
    assert.equal(new URL(u).searchParams.get('body'), l.body);
  }
  assert.ok(buildLetter({ kind: 'added', lang: 'en', name: 'A', slug: null, promo: false, price }).body.includes('https://elink.uz/en/'));
});

test('homiylik eslatmasi: 3 tilda sana, kod, narx bor; tugagan va tugamagan matni farq qiladi', async () => {
  const { renewalLetter } = await import('../lib/reply-letters.ts');
  for (const lang of ['uz', 'ru', 'en']) {
    const a = { lang, name: 'Demo', until: '2027-01-19', home: true, price: 'NARX', page: 'https://elink.uz/sponsor/', code: 'ABCD-EFGH' };
    const x = renewalLetter({ ...a, ended: false }), y = renewalLetter({ ...a, ended: true });
    for (const t of ['Demo', '19.01.2027', 'NARX', 'https://elink.uz/sponsor/?c=ABCD-EFGH']) assert.ok(x.body.includes(t), lang + ' ' + t);
    assert.notEqual(x.subject, y.subject); assert.ok(!/undefined|null/.test(x.body + y.body));
  }
});
