// Supabase (yoki o'z serverimizdagi PostgREST) bilan ishlash — faqat serverda, kalit brauzerga chiqmaydi.
// SUPABASE_URL=http://rest:3000 va SUPABASE_PATH_STRIP=/rest/v1 bo'lsa, so'rov ichki tarmoqdagi PostgREST'ga
// /rest/v1 prefiksisiz boradi (asl server.js → httpsRequest bilan bir xil).
import 'server-only';

export const SUPABASE_URL = process.env.SUPABASE_URL || 'https://XXXX.supabase.co';
export const SUPABASE_KEY = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.XXXX';
const PATH_STRIP = process.env.SUPABASE_PATH_STRIP || '';

export const supabaseConfigured = () => !!SUPABASE_URL && !!SUPABASE_KEY && !/XXXX/i.test(SUPABASE_URL);

/** /rest/v1/... yo'lini to'liq manzilga aylantiradi (PATH_STRIP hisobga olinadi) */
export function supabaseUrl(supaPath: string) {
  const p = PATH_STRIP && supaPath.startsWith(PATH_STRIP) ? supaPath.slice(PATH_STRIP.length) : supaPath;
  return SUPABASE_URL + p;
}

export type UpstreamResult = { status: number; body: string };

type ReqOpts = {
  method?: string; body?: string; prefer?: string;
  /** Next Data Cache: shu teglar bilan keshlanadi va revalidateTag/updateTag bilan yangilanadi (faqat GET) */
  tags?: string[];
  /** Data Cache muddati (soniya); tags bilan yoki alohida */
  revalidate?: number;
};

/** Xom so'rov: holat kodi va javob matni. 15 soniya kutadi. Standart — keshsiz. */
export async function supabaseRequest(supaPath: string, { method = 'GET', body, prefer, tags, revalidate }: ReqOpts = {}): Promise<UpstreamResult> {
  const cached = method === 'GET' && (tags || revalidate != null);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new Error('upstream timeout')), 15000);
  try {
    const r = await fetch(supabaseUrl(supaPath), {
      method,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        Prefer: prefer || 'return=representation',
      },
      body: method !== 'GET' && body ? body : undefined,
      signal: ctl.signal,
      ...(cached ? { next: { tags, revalidate: revalidate ?? false } } : { cache: 'no-store' as const }),
    });
    return { status: r.status, body: await r.text() };
  } finally { clearTimeout(timer); }
}

/** JSON o'qish, 6 soniyadan ko'p kutmaydi; xato bo'lsa null */
export async function supabaseGet<T>(supaPath: string, timeoutMs = 6000, cache: Pick<ReqOpts, 'tags' | 'revalidate'> = {}): Promise<T | null> {
  try {
    const r = await Promise.race([
      supabaseRequest(supaPath, cache),
      new Promise<null>(res => setTimeout(() => res(null), timeoutMs)),
    ]);
    if (!r || r.status >= 300) return null;
    return JSON.parse(r.body) as T;
  } catch (e) {
    console.warn('[supabase] ' + supaPath.split('?')[0] + ' olinmadi:', (e as Error).message);
    return null;
  }
}

/** RPC chaqiruvi: natija (JSON) yoki xato bo'lsa null */
export async function rpc<T = unknown>(name: string, args: Record<string, unknown> = {}): Promise<T | null> {
  if (!supabaseConfigured()) return null;
  try {
    const r = await supabaseRequest('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(args) });
    if (r.status >= 300) return null;
    return (r.body ? JSON.parse(r.body) : null) as T;
  } catch (e) { console.warn('[rpc] ' + name + ':', (e as Error).message); return null; }
}

/** Jadvalga yozish (return=minimal): muvaffaqiyatli bo'lsa true */
export async function insertRow(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  try {
    const r = await supabaseRequest('/rest/v1/' + table, { method: 'POST', body: JSON.stringify(row), prefer: 'return=minimal' });
    return r.status < 300;
  } catch (e) { console.warn('[insert] ' + table + ':', (e as Error).message); return false; }
}
