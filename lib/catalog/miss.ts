// Hech narsa topilmagan qidiruvlar admin panelga ("Topilmagan qidiruvlar") — yangi resurs qo'shish uchun
import type { StoreApi } from 'zustand/vanilla';
import type { CatalogState } from './store';
import { SEARCH } from './search';

let _missT: ReturnType<typeof setTimeout> | null = null;
const _missSent = new Set<string>();
export function logMiss(store: StoreApi<CatalogState>, q: string) {
  q = String(q || '').replace(/\s+/g, ' ').trim();
  if (q.length < 2 || q.length > 120) return;
  if (_missT) clearTimeout(_missT);
  _missT = setTimeout(() => {
    const s = store.getState();
    if (s.query.trim() !== q) return;   // foydalanuvchi hali yozyapti
    const k = q.toLowerCase(); if (_missSent.has(k)) return;
    // Bo'lim ichida topilmasa — butun katalogda bormi? Bor bo'lsa, bu "topilmagan" emas
    if (s.data.some(c => c.id !== 'my_apps' && (c.items || []).some(i => SEARCH.score(i, c, q) > 0))) return;
    _missSent.add(k);
    fetch('/api/miss', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q, lang: s.lang || 'uz' }) }).catch(() => {});
  }, 1800);
}
