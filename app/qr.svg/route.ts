// QR kod: /qr.svg?u=<havola> → SVG rasm (qo'llanmalar, chop etiladigan ro'yxat va katalog kartalari uchun)
import QRCode from 'qrcode';
import { clientIp, makeLimiter } from '@/lib/server/http';

const rate = makeLimiter(60, 60_000);
const cache = new Map<string, string>();   // bir xil havola qayta-qayta yasalmasin (eng ko'pi 500 ta)

function svgFor(text: string) {
  const hit = cache.get(text);
  if (hit) return hit;
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = modules.size, q = 2;   // atrofida 2 katak oq hoshiya
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(x, y)) d += `M${x + q} ${y + q}h1v1h-1z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges">` +
    `<rect width="100%" height="100%" fill="#fff"/><path fill="#0f172a" d="${d}"/></svg>`;
  if (cache.size >= 500) cache.delete(cache.keys().next().value!);
  cache.set(text, svg);
  return svg;
}

// Faqat http(s) havolalar, 500 belgigacha — boshqa narsa uchun 400
export async function GET(req: Request) {
  if (!rate(clientIp(req))) return new Response(null, { status: 429 });
  const u = String(new URL(req.url).searchParams.get('u') || '');
  if (u.length > 500 || !/^https?:\/\/[^\s<>"]+$/i.test(u)) {
    return new Response('Bad url', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return new Response(svgFor(u), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=604800, immutable' } });
}
