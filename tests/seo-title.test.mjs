// Sarlavha va tavsif qoidalari: node --test tests/seo-title.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { firstSentences, resourceTitle } from '../lib/seo-title.ts';
test("sig'sa — to'liq, sayt nomi bilan", () => {
  assert.equal(resourceTitle('Keybr', "Tez yozish trenajyori"), 'Keybr — Tez yozish trenajyori | eLink.uz');
  assert.equal(resourceTitle('eMaktab', 'Электронный дневник и система цифрового образования'), 'eMaktab — Электронный дневник и система цифрового образования');
});
test("sig'masa — osilib qolgan bog'lovchi va kesilgan gapdan keyin sayt nomi yo'q", () => {
  const t = resourceTitle('Google Fonts', 'Библиотека 1000+ бесплатных, красивых и открытых веб-шрифтов');
  assert.equal(t, 'Google Fonts — Библиотека 1000+ бесплатных, красивых и открытых…');
  assert.equal(resourceTitle('BugMeNot', 'Service of shared logins and passwords for bypassing mandatory sign-ups'), 'BugMeNot — Service of shared logins and passwords for bypassing…');
  assert.equal(resourceTitle('X', "Video qo'ng'iroq va xabar ilovasi. O'zbekistonda keng tarqalgan va bepul"), "X — Video qo'ng'iroq va xabar ilovasi | eLink");
});
test('har doim 65 belgidan oshmaydi', () => {
  for (const n of ['A', 'Toshkent axborot texnologiyalari universiteti', 'x '.repeat(60).trim()]) for (const d of ['', 'a', 'soz '.repeat(40), 'uzunsoz'.repeat(20)])
    assert.ok(resourceTitle(n, d).length <= 65, resourceTitle(n, d));
});
test("tavsif to'liq gap bilan tugaydi", () => {
  const a = 'Birinchi gap my.gov.uz haqida va u yetarlicha uzun yozilgan matn. ', b = 'Ikkinchi gap ham bor, u ham foydali.';
  assert.equal(firstSentences(a + b + ' ' + 'Uchinchi juda uzun '.repeat(20) + '.'), a + b);
  const q = firstSentences('Qisqa gap. ' + 'Ikkinchisi juda uzun '.repeat(20) + '.');
  assert.ok(q.startsWith('Qisqa gap. Ikkinchisi') && q.endsWith('…') && q.length > 90 && q.length <= 165, q);
});
