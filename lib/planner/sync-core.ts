// Tenglashtirish mantig'i — sof funksiyalar (sinovi: tests/planner-sync.test.mjs).
// Brauzerdagi ro'yxatlar o'zgarishi bilan solishtirib topiladi: har bir ishning oxirgi ma'lum holati (meta.m) izi bilan taqqoslanadi.
export type Kind = 'task' | 'habit';
/** c — o'zgargan vaqti, p — tartibi, h — mazmun izi, x — hali yuborilmagan, d — o'chirilgan */
export type Mark<K extends string = Kind> = { c: number; p: number; k: K; h: string; x?: 1; d?: 1 };
export type Meta<K extends string = Kind> = { user: number; name: string; rev: number; t?: number; out?: 1; m: Record<string, Mark<K>> };
export type Row<K extends string = Kind> = { id: string; kind: K; data: Record<string, unknown>; pos: number; at: number; del: boolean };
export type Obj = { id: string } & Record<string, unknown>;
/** Turlar ro'yxatlarning kalitlaridan olinadi: planner'da task va habit, saqlanganlarda fav, app, dir, col (lib/account/saved-core.ts) */
export type Lists<K extends string = Kind> = Record<K, Obj[]>;
const kinds = <K extends string>(l: Lists<K>) => Object.keys(l) as K[];
const every = <K extends string>(l: Lists<K>) => new Map(kinds(l).flatMap(k => l[k]).map(x => [x.id, x]));

const stable = (v: unknown): string => Array.isArray(v) ? '[' + v.map(stable).join() + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => (v as Obj)[k] !== undefined).map(k => k + ':' + stable((v as Obj)[k])).join() + '}' : JSON.stringify(v) ?? 'null';
export const mark = (v: unknown) => { const s = stable(v); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

/** Tartib raqamlari: faqat joyi o'zgargan ishlarga yangi raqam beriladi (eng uzun o'suvchi qator joyida qoladi) */
export function places(ids: string[], pos: (id: string) => number | undefined): number[] {
  const p = ids.map(pos), tail: number[] = [], prev: number[] = [];
  p.forEach((v, i) => {
    if (v === undefined) return;
    let lo = 0, hi = tail.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (p[tail[mid]]! < v) lo = mid + 1; else hi = mid; }
    prev[i] = lo ? tail[lo - 1] : -1; tail[lo] = i;
  });
  const keep = new Set<number>();
  for (let i = tail.length ? tail[tail.length - 1] : -1; i >= 0; i = prev[i]) keep.add(i);
  const out = p.map((v, i) => keep.has(i) ? v! : NaN);
  for (let i = 0; i < out.length; i++) {
    if (!Number.isNaN(out[i])) continue;
    let j = i; while (j < out.length && Number.isNaN(out[j])) j++;
    const n = j - i, a = i ? out[i - 1] : undefined, b = j < out.length ? out[j] : undefined;
    for (let q = 0; q < n; q++) out[i + q] = a !== undefined && b !== undefined ? a + (b - a) * (q + 1) / (n + 1) : a !== undefined ? a + q + 1 : b !== undefined ? b - n + q : q;
    i = j - 1;
  }
  // Sonlar juda yaqinlashib qolsa (yuzlab surishdan keyin) — qaytadan 0,1,2…
  return out.some((v, i) => i > 0 && !(v > out[i - 1])) ? out.map((_, i) => i) : out;
}

/** Brauzerdagi o'zgarishlarni topib meta'ga belgilaydi. true — yuboriladigan narsa bor */
export function scan<K extends string>(meta: Meta<K>, lists: Lists<K>, now: number): boolean {
  const seen = new Set<string>();
  for (const k of kinds(lists)) {
    const items = lists[k].filter(x => x && typeof x.id === 'string' && !seen.has(x.id) && !!seen.add(x.id));
    const ps = places(items.map(x => x.id), id => meta.m[id] && !meta.m[id].d ? meta.m[id].p : undefined);
    items.forEach((x, i) => {
      const e = meta.m[x.id], h = mark(x);
      if (!e || e.d || e.h !== h || e.p !== ps[i]) meta.m[x.id] = { c: Math.max(now, (e?.c || 0) + 1), p: ps[i], k, h, x: 1 };
    });
  }
  for (const id in meta.m) { const e = meta.m[id]; if (!e.d && !seen.has(id)) meta.m[id] = { ...e, c: Math.max(now, e.c + 1), h: '', d: 1, x: 1 }; }
  return Object.values(meta.m).some(e => e.x);
}

/** Yuboriladigan yozuvlar (ko'pi bilan n ta) */
export function outbox<K extends string>(meta: Meta<K>, lists: Lists<K>, n = 200): Row<K>[] {
  const by = every(lists);
  return (Object.entries(meta.m) as [string, Mark<K>][]).filter(([, e]) => e.x).slice(0, n).map(([id, e]) => ({ id, kind: e.k, data: e.d ? {} : by.get(id) || {}, pos: e.p, at: e.c, del: !!e.d }));
}

/** Server javobi: yuborilganlar belgidan chiqadi, boshqa qurilmadagi o'zgarishlar qo'shiladi. Yangi ro'yxatlar yoki null (o'zgarish yo'q) */
export function merge<K extends string>(meta: Meta<K>, lists: Lists<K>, sent: Row<K>[], rows: Row<K>[]): Lists<K> | null {
  for (const s of sent) { const e = meta.m[s.id]; if (e && e.x && e.c === s.at) { if (e.d) delete meta.m[s.id]; else delete e.x; } }
  const by = every(lists);
  let changed = false;
  for (const r of rows) {
    const e = meta.m[r.id];
    if (e?.x && e.c >= r.at) continue;            // shu yerdagi o'zgarish yangiroq, u hali yuboriladi
    if (r.del) { if (by.delete(r.id)) changed = true; delete meta.m[r.id]; continue; }
    const data = { ...r.data, id: r.id } as Obj, h = mark(data);
    if (!e || e.d || e.h !== h || e.p !== r.pos) changed = true;
    by.set(r.id, data); meta.m[r.id] = { c: r.at, p: r.pos, k: r.kind, h };
  }
  if (!changed) return null;
  const pick = (k: K) => [...by.values()].filter(x => meta.m[x.id]?.k === k).sort((a, b) => meta.m[a.id].p - meta.m[b.id].p || (a.id < b.id ? -1 : 1));
  return Object.fromEntries(kinds(lists).map(k => [k, pick(k)])) as Lists<K>;
}
