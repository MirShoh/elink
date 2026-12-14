// Oldingi bosqichlardagi tekshiruv fayllari (URL kaliti, login funksiyalari) — node --test ichida
import { test } from 'node:test';
test('resurs kaliti (lib/community/url.check.mjs)', async () => { await import('../../lib/community/url.check.mjs'); });
test('login funksiyalari (lib/auth/core.check.mjs)', async () => { await import('../../lib/auth/core.check.mjs'); });
