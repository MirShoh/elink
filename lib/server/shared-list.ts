// Ulashilgan ro'yxatni o'sha havolada yangilash (2026-12-17): tahrir kaliti va statistikani yangi o'rinlarga ko'chirish.
// Kliklar resursning ro'yxatdagi o'rni (idx) bo'yicha yoziladi, shuning uchun yangilashda eski o'rin → yangi o'rin
// jadvali (map) tuziladi: resurs nomi bo'yicha, topilmasa havolasi bo'yicha. Map'da yo'q (olib tashlangan) resurs
// kliklari o'chadi; ko'rishlar va saqlashlar o'zgarmaydi (bazadagi shared_list_update funksiyasi, skript 32.1).
import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { rpc } from './db';

export const newEditKey = () => randomBytes(24).toString('base64url');
export const hashEditKey = (key: string) => createHash('sha256').update('elink-share:' + key).digest('hex');
export function sameHash(a: string, b: string) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

type ListItem = { n?: unknown; u?: unknown };
const MAX_ITEMS = 500;

function parseItems(raw: string): ListItem[] | null {
  try {
    const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return d && Array.isArray(d.items) ? d.items : null;
  } catch { return null; }
}
const nameKey = (i: ListItem) => String(i?.n ?? '').trim().toLowerCase();
const urlKey = (i: ListItem) => {
  try { const x = new URL(String(i?.u ?? '')); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, ''); } catch { return ''; }
};

/** Eski ro'yxatdagi har resursning o'rni → yangi ro'yxatdagi o'rni (bir resurs faqat bir marta) */
export function buildIndexMap(oldItems: ListItem[], newItems: ListItem[]): Record<string, number> {
  const byName = new Map<string, number>(), byUrl = new Map<string, number>();
  newItems.forEach((it, i) => {
    const n = nameKey(it), u = urlKey(it);
    if (n && !byName.has(n)) byName.set(n, i);
    if (u && !byUrl.has(u)) byUrl.set(u, i);
  });
  const used = new Set<number>();
  const map: Record<string, number> = {};
  oldItems.forEach((it, i) => {
    let j = byName.get(nameKey(it));
    if (j === undefined || used.has(j)) j = byUrl.get(urlKey(it));
    if (j === undefined || used.has(j)) return;
    used.add(j);
    map[String(i)] = j;
  });
  return map;
}

/** Yangi ma'lumotni tekshirib yozadi (kirish huquqi chaqiruvchida tekshirilgan) */
export async function writeSharedList(id: string, oldData: string, newData: string): Promise<{ ok: boolean; error?: string }> {
  if (typeof newData !== 'string' || newData.length > 400_000) return { ok: false, error: 'bad' };
  const items = parseItems(newData);
  if (!items || !items.length || items.length > MAX_ITEMS || items.some(i => !nameKey(i))) return { ok: false, error: 'bad' };
  const map = buildIndexMap(parseItems(oldData) || [], items);
  const r = await rpc<boolean>('shared_list_update', { p_id: id, p_data: newData, p_map: map });
  return r === true ? { ok: true } : { ok: false, error: 'upstream' };
}
