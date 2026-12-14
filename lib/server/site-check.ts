// Tashqi saytni xavfsiz tekshirish: ichki tarmoq manzillari yopiq (SSRF himoyasi), ko'pi bilan 4 ta yo'naltirish,
// 7 s, 120 KB HTML. Sarlavha va tavsif olinadi. Admin takliflari va Community post yuborishda ishlatiladi.
import 'server-only';
import { lookup } from 'dns/promises';
import { isIP } from 'net';

const privateIp = (ip: string) => /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd]|fe80:|::ffff:(10|127|192\.168|169\.254)\.)/i.test(ip);
export async function publicUrl(u: string): Promise<URL | null> {
  let x: URL;
  try { x = new URL(u); } catch { return null; }
  if (!/^https?:$/.test(x.protocol) || !x.hostname.includes('.') || x.username || x.password) return null;
  try {
    const addrs = isIP(x.hostname) ? [{ address: x.hostname }] : await lookup(x.hostname, { all: true });
    if (!addrs.length || addrs.some(a => privateIp(a.address))) return null;
  } catch { return null; }
  return x;
}
const unent = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export type SiteCheck = { ok: boolean; status: number; title: string; desc: string; final: string };
export async function checkOne(url: string): Promise<SiteCheck> {
  const bad = { ok: false, status: 0, title: '', desc: '', final: '' };
  let cur = url;
  for (let hop = 0; hop < 4; hop++) {
    const x = await publicUrl(cur);
    if (!x) return bad;
    let r: Response;
    try {
      r = await fetch(x, { redirect: 'manual', signal: AbortSignal.timeout(7000), cache: 'no-store',
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; eLinkBot/1.0; +https://elink.uz)', accept: 'text/html,*/*' } });
    } catch { return bad; }
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, x).toString(); continue; }
    let title = '', desc = '';
    if ((r.headers.get('content-type') || '').includes('html') && r.body) {
      const reader = r.body.getReader(); let html = ''; const dec = new TextDecoder();
      while (html.length < 120_000) { const { done, value } = await reader.read(); if (done) break; html += dec.decode(value, { stream: true }); }
      reader.cancel().catch(() => {});
      title = unent((html.match(/<title[^>]*>([^<]{1,200})/i) || [])[1] || '');
      desc = unent((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})/i) || html.match(/<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i) || [])[1] || '');
    } else r.body?.cancel().catch(() => {});
    return { ok: r.status < 400, status: r.status, title, desc, final: x.toString() };
  }
  return bad;
}

