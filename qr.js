// QR kod: /qr.svg?u=<havola> → SVG rasm (qo'llanmalar, chop etiladigan ro'yxat va katalog kartalari uchun)
'use strict';
const QRCode = require('qrcode');

const cache = new Map();   // bir xil havola qayta-qayta yasalmasin (eng ko'pi 500 ta)

function svgFor(text) {
  if (cache.has(text)) return cache.get(text);
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = modules.size, q = 2;   // atrofida 2 katak oq hoshiya
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(x, y)) d += `M${x + q} ${y + q}h1v1h-1z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges">` +
    `<rect width="100%" height="100%" fill="#fff"/><path fill="#0f172a" d="${d}"/></svg>`;
  if (cache.size >= 500) cache.delete(cache.keys().next().value);
  cache.set(text, svg);
  return svg;
}

// Faqat http(s) havolalar, 500 belgigacha — boshqa narsa uchun 400
function handleQr(req, res, query) {
  const u = String(new URLSearchParams(query || '').get('u') || '');
  if (u.length > 500 || !/^https?:\/\/[^\s<>"]+$/i.test(u)) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bad url'); return;
  }
  const svg = svgFor(u);
  res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=604800, immutable',
    'X-Content-Type-Options': 'nosniff' });
  res.end(req.method === 'HEAD' ? undefined : svg);
}

module.exports = { handleQr, svgFor };
