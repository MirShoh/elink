// Saqlanganlarni akkaunt bilan tenglash: node --test tests/account-sync.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, outbox, scan } from '../lib/planner/sync-core.ts';
import { pack, unpack } from '../lib/account/saved-core.ts';

/** Bazadagi el_saved_sync ning xotiradagi nusxasi */
const server = () => { let rev = 0; const db = new Map(); return { db, sync(since, items, now) {
  for (const it of items) { const e = db.get(it.id), at = Math.min(it.at, now); if (!e || at > e.at) db.set(it.id, { ...structuredClone(it), at, rev: ++rev }); }
  return { rev: Math.max(since, rev), items: [...db.values()].filter(x => x.rev > since || items.some(i => i.id === x.id)).sort((a, b) => a.rev - b.rev).map(x => structuredClone(x)) }; } }; };
const none = () => ({ fav: [], app: [], dir: [], col: [] });
const device = raw => ({ meta: { user: 1, name: '', rev: 0, m: {} }, raw: { ...none(), ...raw } });
const sync = (d, s, now) => { for (let i = 0; i < 20; i++) {
  let l = pack(d.raw); const dirty = scan(d.meta, l, now), out = outbox(d.meta, l, 3), r = s.sync(d.meta.rev, out, now), n = merge(d.meta, l, out, r.items);
  if (n) d.raw = unpack(n); d.meta.rev = r.rev; if (!dirty) return; } };

test('brauzer ro\'yxati yozuvga aylanib, o\'zgarmay qaytadi', () => {
  const raw = { fav: ['Payme', "O'zbek ' nom", 'Яндекс'], app: [{ n: 'Sayt', u: 'https://a.uz', f: 'f1', fn: 'Ish' }], dir: [{ id: 'f1', name: 'Ish', ts: 1 }], col: [{ id: 'uc_1', title: 'T', items: ['Payme'] }] };
  assert.deepEqual(unpack(pack(raw)), raw);
  for (const o of Object.values(pack(raw)).flat()) assert.match(o.id, /^[a-z]_[a-z0-9]{2,30}$/);
});
test('buzilgan yozuvlar sahifani buzmaydi', () => {
  assert.deepEqual(unpack(pack({ ...none(), fav: [null, 3, '', 'A'], app: [null, 'x', { u: 'y' }, { n: 'B' }] })), { ...none(), fav: ['A'], app: [{ n: 'B' }] });
});
test('birinchi kirish: telefon va kompyuterdagilar qo\'shiladi, bir xil resurs ikki marta chiqmaydi', () => {
  const s = server(), tel = device({ fav: ['A', 'B'], app: [{ n: 'X', u: 'https://x.uz' }] }), pc = device({ fav: ['B', 'C'], dir: [{ id: 'f9', name: 'P', ts: 5 }] });
  sync(tel, s, 100); sync(pc, s, 200); sync(tel, s, 300);
  assert.deepEqual([...tel.raw.fav].sort(), ['A', 'B', 'C']); assert.deepEqual(tel.raw, pc.raw); assert.equal(tel.raw.dir[0].name, 'P');
});
test('saqlangandan olib tashlangani boshqa qurilmada ham yo\'qoladi va qaytib kelmaydi', () => {
  const s = server(), a = device({ fav: ['A', 'B'] }), b = device(); sync(a, s, 100); sync(b, s, 110);
  a.raw.fav = ['B']; sync(a, s, 200); sync(b, s, 210); sync(a, s, 220); assert.deepEqual(b.raw.fav, ['B']); assert.deepEqual(a.raw.fav, ['B']);
  b.raw.fav = ['B', 'A']; sync(b, s, 300); sync(a, s, 310); assert.deepEqual([...a.raw.fav].sort(), ['A', 'B']);
});
test('papka nomi o\'zgarsa ichidagi resurslar bilan birga yangilanadi', () => {
  const s = server(), a = device({ app: [{ n: 'X', f: 'f1', fn: 'Eski' }], dir: [{ id: 'f1', name: 'Eski', ts: 1 }] }), b = device(); sync(a, s, 100); sync(b, s, 110);
  b.raw = { ...b.raw, app: [{ n: 'X', f: 'f1', fn: 'Yangi' }], dir: [{ id: 'f1', name: 'Yangi', ts: 1 }] }; sync(b, s, 200); sync(a, s, 210);
  assert.equal(a.raw.dir[0].name, 'Yangi'); assert.equal(a.raw.app[0].fn, 'Yangi'); assert.equal(a.raw.app.length, 1);
});
test('tasodifiy 200 stsenariy: uch qurilma oxirida bir xil', () => {
  let seed = 11; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let c = 0; c < 200; c++) {
    const s = server(), ds = [device(), device(), device()]; let now = 1000;
    for (let i = 0; i < 30; i++) { now += 1 + rnd(40); const d = ds[rnd(3)], n = 'R' + rnd(8), f = d.raw.fav; d.raw = { ...d.raw, fav: f.includes(n) ? f.filter(x => x !== n) : [...f, n] }; scan(d.meta, pack(d.raw), now); if (!rnd(3)) sync(d, s, ++now); }
    for (let k = 0; k < 3; k++) ds.forEach(d => sync(d, s, now += 100));
    assert.deepEqual(ds[0].raw, ds[1].raw); assert.deepEqual(ds[1].raw, ds[2].raw);
  }
});
