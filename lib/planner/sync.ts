'use client';
// Ishlarni akkaunt bilan tenglash (brauzer tomoni). Asosiy nusxa — brauzerda: sahifa kutmaydi, internetsiz ham ishlaydi.
// Kirmagan odamda bu fayl hech narsa yubormaydi.
import { merge, outbox, scan, type Lists, type Meta, type Obj, type Row } from './sync-core';
import { PLANNER_EVENT, PLANNER_HABITS, PLANNER_KEY, PLANNER_REMOTE, PLANNER_SYNC } from './use-today';

export type SyncState = { on: boolean; login: string; user: string | null; st: 'ok' | 'busy' | 'wait' | 'full' };
let state: SyncState = { on: false, login: '', user: null, st: 'ok' };
const subs = new Set<() => void>();
export const getState = () => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; subs.forEach(f => f()); };

const arr = (k: string): Obj[] => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const lists = (): Lists => ({ task: arr(PLANNER_KEY), habit: arr(PLANNER_HABITS) });
const readMeta = (): Meta | null => { try { const m = JSON.parse(localStorage.getItem(PLANNER_SYNC) || 'null'); return m && typeof m.user === 'number' && m.m ? m : null; } catch { return null; } };
const writeMeta = (m: Meta) => localStorage.setItem(PLANNER_SYNC, JSON.stringify(m));
const putLists = (l: Lists) => { localStorage.setItem(PLANNER_KEY, JSON.stringify(l.task)); localStorage.setItem(PLANNER_HABITS, JSON.stringify(l.habit)); };
const tell = () => { window.dispatchEvent(new Event(PLANNER_REMOTE)); window.dispatchEvent(new Event(PLANNER_EVENT)); };
const lost = (k: string) => { try { return !Array.isArray(JSON.parse(localStorage.getItem(k) || 'x')); } catch { return true; } };

/** Brauzerdagi o'zgarishlarni belgilab qo'yadi (tarmoqsiz). true — yuborish kerak */
function note(): boolean {
  const m = readMeta();
  if (!m) return false;
  // Ro'yxatning o'zi yo'qolgan yoki buzilgan bo'lsa, bu "hammasi o'chirildi" degani emas: akkauntdan qaytadan olinadi
  for (const [k, key] of [['task', PLANNER_KEY], ['habit', PLANNER_HABITS]] as const) {
    const ids = lost(key) ? Object.keys(m.m).filter(id => m.m[id].k === k && !m.m[id].d) : [];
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
  busy = (navigator.locks ? navigator.locks.request('el-planner-sync', go).then(() => {}) : go()).finally(() => { busy = null; if (again) { again = false; later(300); } });
  return busy;
}

async function exchange() {
  for (let i = 0; i < 30; i++) {
    note();
    let m = readMeta();
    if (!m || m.out) return;
    const sent: Row[] = outbox(m, lists()), user = m.user;
    if (sent.length) set({ st: 'busy' });
    const body = JSON.stringify({ user, since: m.rev, items: sent });
    const r = await fetch('/api/planner/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 50_000, cache: 'no-store' });
    if (r.status === 401) { m = readMeta(); if (m) { m.out = 1; writeMeta(m); } set({ user: null, st: 'ok' }); return; }
    if (r.status === 409) { void check(); return; }
    if (!r.ok) throw new Error('sync ' + r.status);
    const d = await r.json() as { rev: number; skipped: string[]; items: Row[]; bad: string[] };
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

/** Kim kirganini so'raydi. Birinchi kirishda shu brauzerdagi ishlar akkauntga qo'shiladi */
export async function check() {
  const r = await fetch('/api/planner/me', { cache: 'no-store' }).then(x => x.ok ? x.json() : null).catch(() => null) as { on: boolean; login: string; user: { id: number; name: string } | null } | null;
  let m = readMeta();
  if (!r) { if (m && !m.out) set({ on: true, user: m.name, st: 'wait' }); return; }   // internet yo'q: brauzerdagi nusxa bilan ishlayveradi
  if (!r.on) return set({ on: false, user: null });
  if (!r.user) { if (m && !m.out) { m.out = 1; writeMeta(m); } return set({ on: true, login: r.login, user: null, st: 'ok' }); }
  if (m && m.user !== r.user.id) {             // shu brauzerda oldin boshqa odam kirgan: uning ishlari yangi akkauntga qo'shilib ketmasin
    note(); localStorage.setItem('el_planner_was_' + m.user, JSON.stringify({ lists: lists(), meta: readMeta() }));
    localStorage.removeItem(PLANNER_SYNC); putLists({ task: [], habit: [] }); m = null;
    try {                                      // o'zi avval shu yerda bo'lgan bo'lsa, yuborilmay qolgan ishlari qaytadi
      const was = JSON.parse(localStorage.getItem('el_planner_was_' + r.user.id) || 'null');
      if (was?.meta?.m) { putLists(was.lists); m = was.meta as Meta; localStorage.removeItem('el_planner_was_' + r.user.id); }
    } catch { /* buzilgan nusxa */ }
    tell();
  }
  const next: Meta = m ? { ...m, name: r.user.name } : { user: r.user.id, name: r.user.name, rev: 0, m: {} };
  delete next.out;
  writeMeta(next);
  set({ on: true, login: r.login, user: r.user.name });
  await run();
}

/** Chiqish. keep=false — ishlar shu brauzerdan o'chadi (avval hammasi saqlangani tekshiriladi). false — saqlab bo'lmadi */
export async function leave(keep: boolean): Promise<boolean> {
  await run();
  const dirty = note(), m = readMeta();
  if (!keep) {
    if (dirty) return false;
    localStorage.removeItem(PLANNER_SYNC); putLists({ task: [], habit: [] }); tell();
  } else if (m) { m.out = 1; writeMeta(m); }
  const f = document.createElement('form'), i = document.createElement('input');
  f.method = 'post'; f.action = state.login + '/api/auth/logout'; i.type = 'hidden'; i.name = 'next'; i.value = location.origin + location.pathname;
  f.append(i); document.body.append(f); f.submit();
  return true;
}

let started = false;
/** page — planner sahifasi: kim kirgani so'raladi va ochiq turganda har daqiqada yangilanadi. Boshqa sahifalarda faqat yuborilmagani yuboriladi */
export function start(page: boolean) {
  if (page) void check();
  if (started) return;
  started = true;
  const fresh = (ms: number) => { const m = readMeta(); return !m || !!m.out || Date.now() - (m.t || 0) < ms; };
  window.addEventListener(PLANNER_EVENT, () => { if (note()) later(700); });
  window.addEventListener('online', () => { fails = 0; if (readMeta()) void run(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden ? note() : page && !fresh(15_000)) void run(); });
  if (page) setInterval(() => { if (!document.hidden && !fresh(55_000)) void run(); }, 60_000);
  else if (note() || !fresh(300_000)) void run();
}
