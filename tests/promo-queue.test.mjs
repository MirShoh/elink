import test from 'node:test';
import assert from 'node:assert/strict';
import { visited, isDue, COMMUNITY, ADVERTISE, GAP_MS } from '../lib/promo-queue.ts';

const now = 1e12, get = o => k => o[k] ?? null, on = { lh_onboarded: '1' }, both = { ...on, el_cm_promo: '1' };
test("bir kunda necha marta yangilansa ham bitta kun sanaladi", () => {
  let s = visited(null, 'a'); s = visited(s, 'a'); assert.equal(s.days, 1);
  assert.equal(visited(s, 'b').days, 2);
});
test('birinchi kuni hech narsa chiqmaydi, ikkinchi kuni faqat Community', () => {
  assert.equal(isDue(COMMUNITY, { days: 1, day: 'a', last: 0 }, get(on), now), false);
  const s = { days: 2, day: 'b', last: 0 };
  assert.equal(isDue(COMMUNITY, s, get(on), now), true);
  assert.equal(isDue(ADVERTISE, s, get(on), now), false);
  assert.equal(isDue(COMMUNITY, s, get({}), now), false);
});
test('reklama Community dan 7 kun keyin, har biri bir marta', () => {
  const s = { days: 5, day: 'c', last: now - GAP_MS + 1 };
  assert.equal(isDue(ADVERTISE, s, get(both), now), false);
  assert.equal(isDue(ADVERTISE, { ...s, last: now - GAP_MS }, get(both), now), true);
  assert.equal(isDue(COMMUNITY, { ...s, last: 0 }, get(both), now), false);
  assert.equal(isDue(ADVERTISE, { ...s, last: 0 }, get({ ...both, el_ad_promo: '1' }), now), false);
});
