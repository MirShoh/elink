import test from 'node:test';
import assert from 'node:assert/strict';
import { salyutPhase, untilCount } from '../lib/salyut.ts';

const at = s => Date.parse(s);
test('faqat yangi yil kechasi, Toshkent vaqti bilan', () => {
  assert.equal(salyutPhase(at('2026-12-31T12:59:59Z')), 'off');
  assert.equal(salyutPhase(at('2026-12-31T13:00:00Z')), 'eve');
  assert.equal(salyutPhase(at('2026-12-31T18:59:59Z')), 'eve');
  assert.equal(salyutPhase(at('2026-12-31T19:00:00Z')), 'new');
  assert.equal(salyutPhase(at('2027-01-01T01:00:00Z')), 'off');
});
test("sanoq yarim tundan 10 soniya oldin", () => {
  assert.equal(untilCount(at('2026-12-31T18:59:49Z')), 1000);
  assert.equal(untilCount(at('2026-12-31T18:59:50Z')), null);
});
