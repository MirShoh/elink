'use client';
// Saqlanganlarni akkaunt bilan tenglash (brauzer tomoni). Asosiy nusxa brauzerda qoladi: sahifa kutmaydi, internetsiz ham ishlaydi.
// Kirmagan odamda hech narsa yuborilmaydi. Usul "Kun tartibim" bilan bir xil (lib/planner/sync.ts).
import { merge, outbox, scan, type Lists, type Meta, type Row } from '../planner/sync-core';
import { KEYS, KINDS, pack, unpack, type SavedKind } from './saved-core';

const META = 'el_saved_sync_v1', SEEN = 'el_acc_seen', WAS = 'el_saved_was_', OWN = 'el_saved_own';
/** Shu oynada saqlanganlar o'zgardi / akkauntdan yangisi keldi */
export const SAVED_EVENT = 'el-saved', SAVED_REMOTE = 'el-saved-remote';

export type AccState = { login: string; user: string | null; st: 'ok' | 'busy' | 'wait' | 'full'; /** saytda akkaunt ishlamaydi */ off?: boolean };
/** Server chizgan sahifa bilan bir xil boshlang'ich holat */
export const GUEST: AccState = { login: '', user: null, st: 'ok' };
let state = GUEST;
const subs = new Set<() => void>();
export const getState = () => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (p: Partial<AccState>) => { state = { ...state, ...p }; subs.forEach(f => f()); };

type M = Meta<SavedKind>;
const read = (k: string): unknown[] | null => { try { const v = JSON.parse(localStorage.getItem(k) || 'x'); return Array.isArray(v) ? v : null; } catch { return null; } };
const lists = (): Lists<SavedKind> => pack(Object.fromEntries(KINDS.map(k => [k, read(KEYS[k]) || []])) as Record<SavedKind, unknown[]>);
const putLists = (l: Lists<SavedKind>) => { const r = unpack(l); KINDS.forEach(k => localStorage.setItem(KEYS[k], JSON.stringify(r[k]))); };
const EMPTY = (): Lists<SavedKind> => ({ fav: [], app: [], dir: [], col: [] });
const readMeta = (): M | null => { try { const m = JSON.parse(localStorage.getItem(META) || 'null'); return m && typeof m.user === 'number' && m.m ? m : null; } catch { return null; } };
// Kirgan odam birinchi chizishdayoq ma'lum: yopiq bo'lim bir lahza ham ko'rinmasin
if (typeof window !== 'undefined') { const m = readMeta(); if (m && !m.out) state = { ...GUEST, user: m.name }; }
const writeMeta = (m: M) => localStorage.setItem(META, JSON.stringify(m));
const tell = () => window.dispatchEvent(new Event(SAVED_REMOTE));

/** Brauzerdagi o'zgarishlarni belgilab qo'yadi (tarmoqsiz). true — yuborish kerak */
function note(): boolean {
  const m = readMeta();
  if (!m) return false;
  // Ro'yxatning o'zi yo'qolgan yoki buzilgan bo'lsa, bu "hammasi o'chirildi" degani emas: akkauntdan qaytadan olinadi
  for (const k of KINDS) {
    const ids = read(KEYS[k]) ? [] : Object.keys(m.m).filter(id => m.m[id].k === k && !m.m[id].d);
    if (ids.length) { ids.forEach(id => delete m.m[id]); m.rev = 0; }
  }
  const dirty = scan(m, lists(), Date.now());
  writeMeta(m);
  return dirty && !m.out;
}

let busy: Promise<void> | null = null, again = false, timer = 0, fails = 0;
const later = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => void run(), ms); };

export function run(): Promise<void> {
  if (busy) { again = true; return busy; }
  const go = () => exchange().catch(() => { fails++; set({ st: 'wait' }); later(Math.min(300_000, 5_000 * 2 ** fails)); });
  busy = (navigator.locks ? navigator.locks.request('el-saved-sync', go).then(() => {}) : go()).finally(() => { busy = null; if (again) { again = false; later(300); } });
  return busy;
}

async function exchange() {
  for (let i = 0; i < 60; i++) {
    note();
    let m = readMeta();
    if (!m || m.out) return;
    const sent: Row<SavedKind>[] = outbox(m, lists(), 100), user = m.user;
    if (sent.length) set({ st: 'busy' });
    const body = JSON.stringify({ user, since: m.rev, items: sent });
    const r = await fetch('/api/account/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 50_000, cache: 'no-store' });
    if (r.status === 401) { m = readMeta(); if (m) { m.out = 1; writeMeta(m); } set({ user: null, st: 'ok' }); return; }
    if (r.status === 409) { void check(); return; }
    if (!r.ok) throw new Error('saved ' + r.status);
    const d = await r.json() as { rev: number; skipped: string[]; items: Row<SavedKind>[]; bad: string[] };
    note();                                    // javob kelguncha qilingan o'zgarishlar yo'qolmasin
    m = readMeta();
    if (!m || m.user !== user) return;
    const no = new Set([...d.skipped, ...d.bad]);
    const next = merge(m, lists(), sent.filter(s => !no.has(s.id)), d.items);
    m.rev = d.rev; m.t = Date.now();
    if (next) putLists(next);                 // avval ro'yxat: xotira to'lib yozilmasa, belgilar ham o'zgarmaydi
    writeMeta(m);
    if (next) tell();
    fails = 0;
    if (no.size) { set({ st: 'full' }); return; }
    if (!Object.values(m.m).some(e => e.x)) { set({ st: 'ok' }); return; }
  }
}

/** Kim kirganini so'raydi. Birinchi kirishda shu brauzerdagi saqlanganlar akkauntga qo'shiladi. true — kirgan */
export async function check(): Promise<boolean> {
  const r = await fetch('/api/account/me', { cache: 'no-store' }).then(x => x.ok ? x.json() : null).catch(() => null) as { on: boolean; login: string; user: { id: number; name: string } | null } | null;
  let m = readMeta();
  if (!r) { if (m && !m.out) set({ user: m.name, st: 'wait' }); return false; }   // internet yo'q: brauzerdagi nusxa bilan ishlayveradi
  if (!r.on) { set({ user: null, off: true }); return false; }
  localStorage.setItem(SEEN, String(Date.now()));
  if (!r.user) { if (m && !m.out) { m.out = 1; writeMeta(m); } set({ login: r.login, user: null, st: 'ok' }); return false; }
  if (m && m.user !== r.user.id) {             // shu brauzerda oldin boshqa odam kirgan: uning ro'yxati yangi akkauntga qo'shilib ketmasin
    note(); localStorage.setItem(WAS + m.user, JSON.stringify({ lists: lists(), meta: readMeta() }));
    localStorage.removeItem(META); putLists(EMPTY()); m = null;
    try {                                      // o'zi avval shu yerda bo'lgan bo'lsa, yuborilmay qolganlari qaytadi
      const was = JSON.parse(localStorage.getItem(WAS + r.user.id) || 'null');
      if (was?.meta?.m) { putLists(was.lists); m = was.meta as M; localStorage.removeItem(WAS + r.user.id); }
    } catch { /* buzilgan nusxa */ }
    tell();
  }
  const next: M = m ? { ...m, name: r.user.name } : { user: r.user.id, name: r.user.name, rev: 0, m: {} };
  delete next.out;
  localStorage.setItem(OWN, '1');
  writeMeta(next);
  set({ login: r.login, user: r.user.name });
  await run();
  return true;
}

/** Chiqishdan oldin hammasi akkauntga yetib borganmi */
export const saved = async () => { await run(); return !note(); };
/** Chiqishga tayyorlash. keep=false — ro'yxatlar shu brauzerdan o'chadi */
export function forget(keep: boolean) {
  const m = readMeta();
  localStorage.setItem(SEEN, String(Date.now()));
  if (!keep) { localStorage.removeItem(META); putLists(EMPTY()); tell(); }
  else if (m) { m.out = 1; writeMeta(m); }
}
/** Bu brauzerda akkaunt ishlatilgan: eski, brauzer kaliti bo'yicha nusxa (user_data) endi ro'yxatga qo'shilmaydi */
export const hadAccount = () => { try { return localStorage.getItem(OWN) === '1'; } catch { return false; } };

let started = false;
/** Har sahifada bir marta. Mehmondan kim kirgani 10 daqiqada bir so'raladi (Community'da kirgan bo'lishi mumkin) */
export function start() {
  if (started) return;
  started = true;
  const m = readMeta(), live = () => { const x = readMeta(); return !!x && !x.out; };
  const fresh = (ms: number) => Date.now() - (readMeta()?.t || 0) < ms;
  if (m && !m.out) set({ user: m.name });
  let back = false; try { back = sessionStorage.getItem('el_acc_go') === '1'; sessionStorage.removeItem('el_acc_go'); } catch { /* */ }
  if (back || (m && !m.out) || Date.now() - Number(localStorage.getItem(SEEN) || 0) > 600_000) void check().then(ok => { if (ok && back) window.dispatchEvent(new Event('el-acc-in')); });
  window.addEventListener(SAVED_EVENT, () => { if (note()) later(700); });
  window.addEventListener('online', () => { fails = 0; if (live()) void run(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden ? note() : live() && !fresh(15_000)) void run(); });
}
