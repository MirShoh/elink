// Saqlanganlar, shaxsiy ro'yxat, papkalar va o'z tavsiyalari <-> tenglashtiriladigan yozuvlar. Sof funksiyalar (sinovi: tests/account-sync.test.mjs).
// Birlashtirishning o'zi "Kun tartibim" bilan bitta: lib/planner/sync-core.ts.
import { mark, type Lists, type Obj } from '../planner/sync-core.ts';

export type SavedKind = 'fav' | 'app' | 'dir' | 'col';
/** Brauzer xotirasidagi kalitlar */
export const KEYS: Record<SavedKind, string> = { fav: 'lh_favs', app: 'lh_custom_apps', dir: 'lh_folders', col: 'lh_collections' };
export const KINDS = Object.keys(KEYS) as SavedKind[];

const P: Record<SavedKind, string> = { fav: 'v_', app: 'a_', dir: 'd_', col: 'c_' };
/** Yozuvni ajratadigan nomi: resursda nomi, papka va tavsiyada id. Ikki qurilmada bir xil resurs — bitta yozuv */
const nameOf = (k: SavedKind, x: unknown): unknown => k === 'fav' ? x : x && typeof x === 'object' ? (x as Record<string, unknown>)[k === 'app' ? 'n' : 'id'] : null;

export function pack(raw: Record<SavedKind, unknown[]>): Lists<SavedKind> {
  const one = (k: SavedKind) => raw[k].flatMap((x): Obj[] => { const n = nameOf(k, x); return typeof n === 'string' && n ? [{ id: P[k] + mark(n), x }] : []; });
  return { fav: one('fav'), app: one('app'), dir: one('dir'), col: one('col') };
}
/** Teskarisi. Buzilgan yozuv tashlab ketiladi */
export function unpack(l: Lists<SavedKind>): Record<SavedKind, unknown[]> {
  const one = (k: SavedKind) => l[k].map(o => o.x).filter(x => typeof nameOf(k, x) === 'string');
  return { fav: one('fav'), app: one('app'), dir: one('dir'), col: one('col') };
}
