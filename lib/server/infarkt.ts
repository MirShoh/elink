// Hikoya-o'yin natijalari: infarkt_results jadvali (docs/infarkt/jadval.sql).
// Lokalda baza ulanmagan bo'lsa — .data/infarkt.json faylida (faqat dev; serverda bazasiz saqlanmaydi).
import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type BoardRow, rank, type Ranked } from '@/lib/infarkt/board';
import { dbConfigured, dbRequest } from './db';

export type InfarktRow = {
  id: string; ism: string; familiya: string; yonalish: string; bosqich: string; kurs: number; done: boolean;
  ball: number; foiz: number; pre: number; post: number; kun: number; sos: number; yurak: number; kechikish: number;
  vada: string; javoblar: unknown; created_at: string; updated_at: string;
};
/** Lokalda ochiq; serverda faqat INFARKT=1 bo'lsa (yig'ma test va asosiy saytga bir xil chiqadi) */
export const infarktOn = () => process.env.NODE_ENV !== 'production' || process.env.INFARKT === '1';

const T = '/rest/v1/infarkt_results';
const DEV_FILE = path.join(process.cwd(), '.data', 'infarkt.json');
const useFile = () => process.env.NODE_ENV !== 'production' && !dbConfigured();

const readDev = async (): Promise<InfarktRow[]> => { try { return JSON.parse(await readFile(DEV_FILE, 'utf8')); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; } };
let queue: Promise<unknown> = Promise.resolve();
/** Bir vaqtdagi yozuvlar bir-birini o'chirib yubormasin */
function editDev(fn: (rows: InfarktRow[]) => InfarktRow[]) {
  const job = queue.then(async () => {
    const rows = fn(await readDev());
    await mkdir(path.dirname(DEV_FILE), { recursive: true });
    await writeFile(DEV_FILE + '.tmp', JSON.stringify(rows, null, 1));
    await rename(DEV_FILE + '.tmp', DEV_FILE);
  });
  queue = job.catch(() => {});
  return job;
}

/** Boshlagan yozuv tugatganini almashtirmaydi */
export async function saveInfarkt(row: Omit<InfarktRow, 'created_at' | 'updated_at'>): Promise<boolean> {
  const now = new Date().toISOString();
  try {
    if (useFile()) {
      await editDev(rows => {
        const old = rows.find(r => r.id === row.id);
        if (old && !row.done) return rows;
        return [...rows.filter(r => r.id !== row.id), { ...row, created_at: old?.created_at || now, updated_at: now }];
      });
      if (row.done) remember(row, now);
      return true;
    }
    if (!dbConfigured()) return false;
    const r = await dbRequest(T + '?on_conflict=id', { method: 'POST', body: JSON.stringify({ ...row, updated_at: now }), prefer: `return=minimal,resolution=${row.done ? 'merge' : 'ignore'}-duplicates` });
    if (r.status < 300 && row.done) remember(row, now);
    return r.status < 300;
  } catch (e) { console.warn('[infarkt] saqlanmadi:', (e as Error).message); return false; }
}

export async function listInfarkt(cols = '*'): Promise<InfarktRow[]> {
  if (useFile()) return (await readDev()).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const out: InfarktRow[] = [];
  for (let off = 0; ; off += 1000) {
    const r = await dbRequest(`${T}?select=${cols}&order=created_at.asc,id&limit=1000&offset=${off}`);
    if (r.status >= 300) throw new Error("Natijalar o'qilmadi (" + r.status + ')');
    const page = JSON.parse(r.body) as InfarktRow[];
    out.push(...page);
    if (page.length < 1000) return out.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  }
}
// ── Reyting xotirada ── Yuzlab talaba birdan tugatsa ham baza 10 soniyada bir martadan ko'p o'qilmaydi:
// yangi natija darhol xotiradagi ro'yxatga qo'shiladi (talaba o'z o'rnini kutmaydi), eski ro'yxat esa orqa fonda yangilanadi.
const TTL = 10_000;
let base: { at: number; rows: BoardRow[] } | null = null, loading: Promise<void> | null = null, ranked: Ranked | null = null;
const fresh = new Map<string, { at: number; row: BoardRow }>();

function remember(row: Omit<InfarktRow, 'created_at' | 'updated_at'>, now: string) {
  const { javoblar: _, ...r } = row;
  fresh.set(row.id, { at: Date.now(), row: { ...r, created_at: base?.rows.find(x => x.id === row.id)?.created_at || now } });
  ranked = null;
}
function load() {
  return loading ||= (async () => {
    const at = Date.now();
    try {
      const rows = await listInfarkt('id,ism,familiya,yonalish,bosqich,kurs,done,ball,foiz,yurak,kechikish,created_at') as BoardRow[];
      base = { at, rows }; ranked = null;
      for (const [id, f] of fresh) if (f.at < at) fresh.delete(id);
    } finally { loading = null; }
  })();
}
export async function boardRank(): Promise<Ranked> {
  if (!base) await load();
  else if (Date.now() - base.at > TTL) load().catch(e => console.warn('[infarkt] reyting yangilanmadi:', (e as Error).message));
  return ranked ||= rank([...base!.rows.filter(r => !fresh.has(r.id)), ...[...fresh.values()].map(f => f.row)]);
}
export async function deleteInfarkt(id: string) { await removeRow(id); fresh.delete(id); base = null; ranked = null; }
async function removeRow(id: string) {
  if (useFile()) return editDev(rows => rows.filter(r => r.id !== id));
  const r = await dbRequest(`${T}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', prefer: 'return=minimal' });
  if (r.status >= 300) throw new Error("O'chirilmadi (" + r.status + ')');
}
