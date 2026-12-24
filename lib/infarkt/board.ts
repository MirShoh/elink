// Reyting: kim nechanchi. Har talabaning birinchi tugatgan urinishi hisoblanadi (javoblarni bilib olib qayta o'ynagani emas).
export type BoardRow = { id: string; ism: string; familiya: string; yonalish: string; bosqich?: string; kurs?: number; done: boolean; ball: number; foiz: number; yurak: number; kechikish: number; created_at: string };
export type Place = { n: number; name: string; yon: string; kurs: string; foiz: number; delay: number; me?: boolean };
export type Dir = { n: number; name: string; foiz: number; count: number; me?: boolean };
export type Board = { total: number; top: Place[]; me: Place | null; dirs: Dir[] };

export const kursText = (b?: string, k?: number) => k ? (b === "Magistratura" ? "magistratura " : "") + k + "\u2011kurs" : "";
const key = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’'`´]/g, "").replace(/\s+/g, " ").trim();
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const who = (r: BoardRow) => [r.ism, r.familiya, r.bosqich || "", r.kurs || "", r.yonalish].map(x => key(String(x))).join("|");

export type Ranked = { all: Place[]; dirs: Dir[]; at: Map<string, number>; dirAt: Map<string, number> };
/** Umumiy hisob: hamma uchun bitta, qatorlar o'zgarganda qayta qilinadi */
export function rank(rows: BoardRow[]): Ranked {
  const done = rows.filter(r => r.done).sort((a, b) => a.created_at.localeCompare(b.created_at)), first = new Map<string, BoardRow>();
  for (const r of done) if (!first.has(who(r))) first.set(who(r), r);
  const list = [...first.values()].sort((a, b) => b.ball - a.ball || a.kechikish - b.kechikish || b.yurak - a.yurak || a.created_at.localeCompare(b.created_at));
  // Ochiq ro'yxat: familiyaning faqat bosh harfi
  const all: Place[] = list.map((r, i) => ({ n: i + 1, name: `${cap(r.ism)} ${cap(r.familiya).charAt(0)}.`, yon: cap(r.yonalish), kurs: kursText(r.bosqich, r.kurs), foiz: r.foiz, delay: r.kechikish }));
  const g = new Map<string, { name: string; sum: number; count: number }>();
  for (const r of list) { const k = key(r.yonalish), d = g.get(k) || { name: cap(r.yonalish), sum: 0, count: 0 }; d.sum += r.foiz; d.count++; g.set(k, d); }
  const ds = [...g.entries()].map(([k, d]) => ({ k, name: d.name, foiz: Math.round(d.sum / d.count), count: d.count })).sort((a, b) => b.foiz - a.foiz || b.count - a.count);
  const pos = new Map(list.map((r, i) => [who(r), i])), dpos = new Map(ds.map((d, i) => [d.k, i]));
  return { all, dirs: ds.map(({ k: _, ...d }, i) => ({ n: i + 1, ...d })), at: new Map(done.map(r => [r.id, pos.get(who(r))!])), dirAt: new Map(done.map(r => [r.id, dpos.get(key(r.yonalish))!])) };
}
export function view(r: Ranked, id: string): Board {
  const i = r.at.get(id), j = r.dirAt.get(id), mark = <T,>(l: T[], x?: number) => l.map((v, n) => n === x ? { ...v, me: true } : v);
  return { total: r.all.length, top: mark(r.all.slice(0, 10), i), me: i == null ? null : { ...r.all[i], me: true }, dirs: mark(r.dirs, j).filter((d, n) => n < 10 || n === j) };
}
export const buildBoard = (rows: BoardRow[], id: string) => view(rank(rows), id);
