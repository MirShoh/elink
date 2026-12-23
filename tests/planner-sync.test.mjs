// "Kun tartibim" tenglashtirish mantig'i: node --test tests/planner-sync.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mark, merge, outbox, places, scan } from '../lib/planner/sync-core.ts';

/** Bazadagi pl_sync ning xotiradagi nusxasi */
const server = () => { let rev = 0; const db = new Map(); return { db, sync(since, items, now) {
  for (const it of items) { const e = db.get(it.id), at = Math.min(it.at, now); if (!e || at > e.at) db.set(it.id, { ...structuredClone(it), at, rev: ++rev }); }
  return { rev: Math.max(since, rev), items: [...db.values()].filter(x => x.rev > since || items.some(i => i.id === x.id)).sort((a, b) => a.rev - b.rev).map(x => structuredClone(x)) }; } }; };
const device = () => ({ meta: { user: 1, name: '', rev: 0, m: {} }, lists: { task: [], habit: [] } });
const sync = (d, s, now, skew = 0) => { for (let i = 0; i < 20; i++) { const dirty = scan(d.meta, d.lists, now + skew); const out = outbox(d.meta, d.lists, 5); const r = s.sync(d.meta.rev, out, now); d.lists = merge(d.meta, d.lists, out, r.items) || d.lists; d.meta.rev = r.rev; if (!dirty) return; } };
const T = (id, title = id) => ({ id, title });

test('tartib: faqat surilgan ish yangi raqam oladi', () => {
  const p = { a: 1, b: 2, c: 3, d: 4 };
  assert.deepEqual(places(['a', 'd', 'b', 'c'], id => p[id]), [1, 1.5, 2, 3]);
  assert.deepEqual(places(['n', 'a', 'b'], id => p[id]), [0, 1, 2]);
  assert.deepEqual(places(['x', 'y'], () => undefined), [0, 1]);
});
test('iz kalitlar tartibiga bog\'liq emas', () => assert.equal(mark({ a: 1, b: { c: 2, d: undefined } }), mark({ b: { c: 2 }, a: 1 })));
test('birinchi kirish: ikki qurilmadagi ishlar qo\'shiladi, hech narsa yo\'qolmaydi', () => {
  const s = server(), a = device(), b = device(); a.lists.task = [T('a1'), T('a2')]; b.lists.task = [T('b1')]; b.lists.habit = [{ id: 'h1', text: 'x', days: [] }];
  sync(a, s, 100); sync(b, s, 200); sync(a, s, 300);
  assert.deepEqual(a.lists.task.map(x => x.id).sort(), ['a1', 'a2', 'b1']); assert.deepEqual(a.lists, b.lists);
});
test('bir ish ikki joyda o\'zgarsa keyingisi qoladi; internetsiz qilingani ham', () => {
  const s = server(), a = device(), b = device(); a.lists.task = [T('x', 'bosh')]; sync(a, s, 100); sync(b, s, 110);
  a.lists.task = [T('x', 'A')]; scan(a.meta, a.lists, 200);      // A internetsiz, 200 da
  b.lists.task = [T('x', 'B')]; sync(b, s, 300);                  // B keyinroq
  sync(a, s, 400); sync(b, s, 410); assert.equal(a.lists.task[0].title, 'B'); assert.deepEqual(a.lists, b.lists);
});
test('o\'chirish boshqa qurilmaga boradi, qaytarish ham', () => {
  const s = server(), a = device(), b = device(); a.lists.task = [T('x'), T('y')]; sync(a, s, 100); sync(b, s, 110);
  const prev = a.lists.task; a.lists.task = [prev[1]]; sync(a, s, 200); sync(b, s, 210); assert.deepEqual(b.lists.task.map(x => x.id), ['y']);
  a.lists.task = prev; sync(a, s, 300); sync(b, s, 310); assert.deepEqual(b.lists.task.map(x => x.id), ['x', 'y']);
});
test('javob kutilayotganda qilingan o\'zgarish yo\'qolmaydi', () => {
  const s = server(), a = device(); a.lists.task = [T('x', '1')]; scan(a.meta, a.lists, 100); const out = outbox(a.meta, a.lists), r = s.sync(0, out, 100);
  a.lists.task = [T('x', '2')]; scan(a.meta, a.lists, 101); a.lists = merge(a.meta, a.lists, out, r.items) || a.lists;
  assert.equal(a.lists.task[0].title, '2'); a.meta.rev = r.rev; sync(a, s, 200); assert.equal(s.db.get('x').data.title, '2');
});
test('tasodifiy 300 stsenariy: uch qurilma oxirida bir xil, soati noto\'g\'ri bo\'lsa ham', () => {
  let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let c = 0; c < 300; c++) {
    const s = server(), ds = [device(), device(), device()], skew = [0, -500, 900]; let now = 1000, n = 0;
    for (let i = 0; i < 40; i++) {
      now += 1 + rnd(50); const w = rnd(3), d = ds[w], t = [...d.lists.task], op = rnd(6);
      if (op <= 1 || !t.length) t.splice(rnd(t.length + 1), 0, T('t' + n++)); else { const j = rnd(t.length); if (op === 2) t[j] = T(t[j].id, 'v' + i); else if (op === 3) t.splice(j, 1); else t.splice(rnd(t.length), 0, ...t.splice(j, 1)); }
      d.lists = { ...d.lists, task: t }; scan(d.meta, d.lists, now + skew[w]); if (rnd(3) === 0) sync(d, s, ++now, skew[w]);
    }
    for (let k = 0; k < 2; k++) ds.forEach((d, w) => sync(d, s, now += 2000, skew[w]));
    assert.deepEqual(ds[0].lists, ds[1].lists); assert.deepEqual(ds[1].lists, ds[2].lists);
    assert.deepEqual(new Set(ds[0].lists.task.map(x => x.id)), new Set([...s.db.values()].filter(x => !x.del).map(x => x.id)));
  }
});
