'use client';
// Homiy resurs ko'rsatilganini hisoblash (homiylar hisoboti uchun). Bir brauzerda bir resurs kuniga bir marta sanaladi
// (localStorage), so'rovlar 1,5 s ichida bittaga yig'iladi. Server faqat hozir homiy bo'lgan nomlarni yozadi.
const KEY = 'lh_spv';
let queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function today() { return new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10); } // Toshkent sanasi

export function countSponsorViews(names: string[]) {
  if (typeof window === 'undefined' || !names.length) return;
  let seen: { d: string; n: string[] } = { d: '', n: [] };
  try { seen = JSON.parse(localStorage.getItem(KEY) || '') || seen; } catch { /* */ }
  if (seen.d !== today()) seen = { d: today(), n: [] };
  const fresh = names.filter(n => n && !seen.n.includes(n) && !queue.has(n));
  if (!fresh.length) return;
  fresh.forEach(n => queue.add(n));
  seen.n = [...seen.n, ...fresh].slice(-200);
  try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* */ }
  if (timer) return;
  timer = setTimeout(() => {
    const body = JSON.stringify({ e: 'sp_view', names: [...queue].slice(0, 12) });
    queue = new Set(); timer = null;
    try {
      if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' })))
        fetch('/api/track', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
    } catch { /* */ }
  }, 1500);
}
