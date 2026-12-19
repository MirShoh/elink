// Taklif formasidagi havolani tekshirish (brauzerda ham, serverda ham bir xil qoida).
// Qabul qilinadi: http(s) manzil, haqiqiy domen (nuqta + kamida 2 harfli zona), bo'sh joysiz; protokol bo'lmasa https:// qo'shiladi.
// Rad etiladi: localhost, IP manzil, ichki nomlar, juda uzun havola.
export type UrlCheck = { ok: true; url: string; host: string } | { ok: false; reason: 'empty' | 'format' | 'local' };

export function checkUrl(raw: string): UrlCheck {
  let s = String(raw || '').trim();
  if (!s) return { ok: false, reason: 'empty' };
  if (/\s/.test(s) || s.length > 500) return { ok: false, reason: 'format' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  let u: URL;
  try { u = new URL(s); } catch { return { ok: false, reason: 'format' }; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, reason: 'format' };
  if (u.username || u.password) return { ok: false, reason: 'format' };
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return { ok: false, reason: 'local' };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return { ok: false, reason: 'local' };
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,24}|xn--[a-z0-9-]{2,59})$/.test(host)) return { ok: false, reason: 'format' };
  return { ok: true, url: u.toString(), host: host.replace(/^www\./, '') };
}
