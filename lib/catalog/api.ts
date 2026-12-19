// Brauzerdan serverga so'rovlar (asl core.js / render.js). Bazaga faqat server boradi:
//   foydalanuvchi amallari — Server Actions (lib/actions/public.ts), fon hisoblagichlari — /api/track,
//   hamma uchun bir xil ma'lumot (kliklar) — CDN keshidagi /api/clicks.
// Admin o'zgarishlari (site_resources / deleted_resources) server katalogida — brauzer qayta qo'llamaydi.
import type { Item } from '@/lib/types';
import { loadUserData, saveUserData, submitReport, submitSuggestion } from '@/lib/actions/public';

/** Fon hisoblagichi (javob kerak bo'lmasa — sahifadan chiqib ketsa ham yetib boradi) */
export function track(ev: Record<string, unknown>, keepalive = true) {
  return fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive, body: JSON.stringify(ev) });
}

export async function loadUserDataRemote(userId: string): Promise<{ customApps: Item[]; favorites: string[]; updated_at?: string } | null> {
  try {
    const r = await loadUserData(userId);
    return r ? { customApps: r.customApps as Item[], favorites: r.favorites } : null;
  } catch (e) { console.warn('[sync] load error:', (e as Error).message); return null; }
}

let _syncTimer: ReturnType<typeof setTimeout> | null = null;
/** Shaxsiy ro'yxat va saqlanganlarni bazaga yozish (900 ms kechiktirib, ketma-ket o'zgarishlar bitta so'rov) */
export function saveUserDataRemote(get: () => { userId: string; customApps: Item[]; favorites: string[] }) {
  if (_syncTimer) clearTimeout(_syncTimer);
  _syncTimer = setTimeout(async () => {
    const { userId, customApps, favorites } = get();
    try {
      await saveUserData(userId, customApps, favorites);
    } catch (e) { console.warn('[sync] save error:', (e as Error).message); }
  }, 900);
}

/** Global kliklar (hamma uchun bir xil — CDN keshidan) */
export async function fetchClicks(): Promise<{ name: string; count: number }[]> {
  const r = await fetch('/api/clicks');
  const rows = r.ok ? await r.json() : [];
  return Array.isArray(rows) ? rows : [];
}

export async function supaIncrement(name: string): Promise<number | null> {
  try {
    const res = await track({ e: 'click', name }, false);
    if (!res.ok) return null;
    const val = await res.json();
    return typeof val === 'number' ? val : null;
  } catch (e) { return null; }
}

/** Muammo bildirish / resurs taklifi — bazaga va admin Telegram chatiga (bitta Server Action) */
export const postReport = (b: { name: string; url: string; reason: string }) => submitReport(b);
export const postSuggestion = (b: { name: string; url: string; desc?: string; contact?: string; plan?: string; existing?: boolean }) => submitSuggestion(b);
