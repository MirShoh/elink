import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { SALE_HEAD, saleAt } from '../lib/sale.ts';

test('muddat Toshkent vaqti bilan', () => {
  assert.equal(saleAt('2026-12-29T18:59:59Z'), false);
  assert.equal(saleAt('2026-12-29T19:00:00Z'), true);
  assert.equal(saleAt('2027-01-05T18:59:59Z'), true);
  assert.equal(saleAt('2027-01-05T19:00:00Z'), false);
  assert.equal(saleAt(null), false);
});

const run = (at, hostname, closed) => {
  const c = [];
  vm.runInNewContext(SALE_HEAD, { Date: { now: () => Date.parse(at) }, location: { hostname }, localStorage: { getItem: () => closed ? '1' : null }, document: { documentElement: { classList: { add: x => c.push(x) } } } });
  return c.join(' ');
};
test('<head> skripti', () => {
  assert.equal(run('2026-12-29T12:00:00Z', 'elink.uz'), '');
  assert.equal(run('2026-12-29T12:00:00Z', 'www.elink.uz'), '');
  assert.equal(run('2026-12-29T12:00:00Z', 'test.elink.uz'), 'sale sale-bar');
  assert.equal(run('2026-12-30T12:00:00Z', 'elink.uz'), 'sale sale-bar');
  assert.equal(run('2026-12-30T12:00:00Z', 'elink.uz', true), 'sale');
  assert.equal(run('2027-01-02T12:00:00Z', 'elink.uz'), 'sale sale-ny sale-bar');
  assert.equal(run('2027-01-05T19:00:00Z', 'elink.uz'), '');
  assert.equal(run('2027-01-05T19:00:00Z', 'test.elink.uz'), '');
});
