import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newsState } from '../lib/account/news.ts';
const at = s => Date.parse(s + '+05:00');
test('yangilik oynasi: faqat 1-yanvar 00:00 dan, akkaunt yoqilgach', () => {
  assert.equal(newsState(at('2026-12-31T23:59:59'), true, false), 'off');
  assert.equal(newsState(at('2027-01-01T00:00:00'), true, false), 'show');
  assert.equal(newsState(at('2026-12-31T23:59:59'), false, false), 'off');
  assert.equal(newsState(at('2027-01-01T00:01:00'), false, false), 'ask');
  assert.equal(newsState(at('2027-01-01T03:00:00'), false, false), 'off');
  assert.equal(newsState(at('2027-01-22T00:00:00'), true, false), 'off');
  assert.equal(newsState(at('2026-12-30T12:00:00'), true, true), 'show');
});
