import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepHead } from '../lib/head-keep.ts';
test('bayram va mavzu belgilari sahifa qayta chizilsa ham qaytadi, aylanib qolmaydi', () => {
  const set = new Set(['shrift']); let cb, on = true, runs = 0; const ls = { dark: true };
  const d = { get className() { return [...set].join(' '); }, classList: { add: c => set.add(c) } };
  class MO { constructor(f) { cb = () => on && f([], this); } observe() { on = true; } disconnect() { on = false; } }
  new Function('document', 'MutationObserver', 'run', keepHead('run();'))({ documentElement: d }, MO, () => { runs++; set.add('sale'); if (ls.dark) set.add('dark'); });
  assert.equal(d.className, 'shrift sale dark');
  set.clear(); set.add('shrift'); cb();                         // React qayta chizdi
  assert.equal(d.className, 'shrift sale dark'); assert.equal(runs, 2);
  ls.dark = false; set.delete('dark'); cb();                    // odam rejimni o'zgartirdi
  assert.equal(d.className, 'shrift sale'); assert.equal(runs, 2);
});
