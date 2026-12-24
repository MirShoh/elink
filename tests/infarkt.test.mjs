// Hikoya-o'yin hisobi: node --test tests/infarkt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBoard } from '../lib/infarkt/board.ts';
import { cleanAnswers, DAY, DIRS, dirOk, evaluate, findDirs, RETRY, TEST } from '../lib/infarkt/story.ts';
const good = s => s.opts.findIndex(o => o.ok);
const best = () => ({ pre: TEST.map(() => 2), post: TEST.map(q => q.a), log: Object.fromEntries([...DAY, ...RETRY].map(s => [s.id, [good(s)]])), prom: [0] });
test("har sahnada to'g'ri javob bor", () => { for (const s of [...DAY, ...RETRY]) assert.ok(good(s) >= 0, s.id); });
test("eng yaxshi yo'l: 100%, kechikishsiz", () => { const r = evaluate(cleanAnswers(best())); assert.deepEqual([r.pct, r.delay, r.end, r.done, r.pre], [100, 0, 0, true, 0]); assert.ok(r.hp > 90); });
test('xato tanlov: ball yo\'q, vaqt ketadi, keyingi tanlovlar hisobga olinmaydi', () => { const a = best(); a.log.call = [0, 2, 1]; const r = evaluate(cleanAnswers(a)); assert.deepEqual([r.delay, r.end, r.done, r.total], [10, 1, true, r.max - 1]); });
test("tugamagan yoki soxta javoblar", () => {
  assert.equal(evaluate(cleanAnswers(null)).done, false);
  const a = best(); delete a.log.call; assert.equal(evaluate(cleanAnswers(a)).done, false);
  const c = cleanAnswers({ pre: ['x', 99, -1], log: { call: [1, 1, 50, 'a'], d1: [0, 1], boshqa: [1], __proto__: [1] }, prom: [9, 1, 1] });
  assert.deepEqual([c.pre[0], c.pre[1], c.log.call, c.log.d1, Object.keys(c.log).length, c.prom], [null, null, [1], [0], 2, [1]]);
});
test('reyting: tartib, birinchi urinish, familiya yashirin', () => {
  const r = (id, ism, ball, kechikish, t, yonalish = 'Tarix', done = true) => ({ id, ism, familiya: 'karimov', yonalish, done, ball, foiz: ball * 4, yurak: 50, kechikish, created_at: t });
  const b = buildBoard([r('a', 'Ali', 20, 9, '1'), r('b', 'Vali', 20, 2, '2', "Iqtisod"), r('c', 'ali', 22, 0, '3', 'tarix'), r('d', 'Soli', 22, 0, '4', 'Tarix', false), r('e', 'Gʻani', 10, 0, '5', 'iqtisod')], 'c');
  assert.deepEqual([b.total, b.top.map(x => x.name), b.me.n, b.me.foiz], [3, ['Vali K.', 'Ali K.', 'Gʻani K.'], 2, 80]);
  assert.deepEqual(b.dirs.map(d => [d.name, d.foiz, d.count, !!d.me]), [['Tarix', 80, 1, true], ['Iqtisod', 60, 2, false]]);
  assert.equal(buildBoard([], 'x').me, null); assert.ok(!JSON.stringify(b).includes('arimov'));
});
test("yo'nalishlar: son, qidiruv, bosqichga mosligi", () => {
  assert.deepEqual([DIRS.Bakalavriat.length, DIRS.Magistratura.length], [20, 10]);
  assert.deepEqual(findDirs('Bakalavriat', "o'zbek filo"), ['Filologiya va tillarni oʻqitish (oʻzbek)']);
  assert.equal(findDirs('Magistratura', 'ingliz ').length, 1); assert.equal(findDirs('Bakalavriat', 'zzz').length, 0);
  assert.ok(!dirOk('Magistratura', 'Kimyo') && !dirOk('constructor', 'x') && dirOk('Bakalavriat', 'Kimyo'));
});
test("hammasi xato: eng ko'p yo'qotish, baribir tugaydi", () => {
  const a = best(); for (const s of [...DAY, ...RETRY]) a.log[s.id] = [s.opts.reduce((m, o, i) => !o.ok && (m < 0 || (o.min || 0) > (s.opts[m].min || 0)) ? i : m, -1)];
  const r = evaluate(cleanAnswers(a)); assert.deepEqual([r.done, r.day, r.sos, r.end, r.delay], [true, 0, 0, 2, 24]);
});
