// Manzillar (asl server.js dagi marshrutlash bilan bir xil):
//   www.elink.uz/*            → 301 https://elink.uz/*
//   /, /kategoriya/..., /r/..., /qanday/...  → o'zbekcha (ichkarida /uz/... sahifalari)
//   /ru/..., /en/...          → ruscha / inglizcha;  /ru → /ru/
//   /kategoriya/x             → 301 /kategoriya/x/  (SEO sahifalari doim "/" bilan)
//   /share-<id>               → ulashilgan ro'yxat (katalog ilovasi)
//   /pentester.html           → admin panel
//   /taqdimot                 → 302 loyiha taqdimoti (claude.ai artifact)
import { NextResponse, type NextRequest } from 'next/server';

const CANONICAL_HOST = process.env.CANONICAL_HOST || 'elink.uz';
const PRESENTATION_URL = 'https://claude.ai/artifact/4MeDYe7EFVFzZ1RX5xC1AG';

function rewrite(req: NextRequest, pathname: string, lang?: string) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  const headers = new Headers(req.headers);
  if (lang) headers.set('x-elink-lang', lang);
  return NextResponse.rewrite(url, { request: { headers } });
}
function redirect(req: NextRequest, pathname: string) {
  // NextURL ni emas, oddiy URL ni ishlatamiz: trailingSlash sozlamasi oxirgi "/" ni o'zgartirmasin
  return NextResponse.redirect(new URL(pathname + req.nextUrl.search, req.url), 301);
}

export function proxy(req: NextRequest) {
  const p = req.nextUrl.pathname;

  // www.elink.uz va boshqa nomlar → https://elink.uz (bitta asosiy manzil, Google uchun dublikat yo'q)
  const reqHost = String(req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().split(':')[0].toLowerCase();
  if (reqHost === 'www.' + CANONICAL_HOST) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${p}${req.nextUrl.search}`, { status: 301, headers: { 'Cache-Control': 'public, max-age=86400' } });
  }

  // /taqdimot → loyiha taqdimoti (Claude artifact, animatsiyali). claude.ai iframe'ga ruxsat bermaydi,
  // shuning uchun yo'naltiramiz. 302 + no-store: havola keyin almashsa, brauzer eskisini eslab qolmaydi.
  if (p === '/taqdimot' || p === '/taqdimot/') {
    return NextResponse.redirect(PRESENTATION_URL, { status: 302, headers: { 'Cache-Control': 'no-store' } });
  }

  if (p === '/index.html') return rewrite(req, '/uz/', 'uz');
  if (p === '/pentester.html') return rewrite(req, '/pentester/');
  if (p === '/pentester' || p === '/pentester/') return NextResponse.next();   // admin — til prefiksisiz
  const sh = /^\/share-([a-zA-Z0-9_-]+)$/.exec(p);
  if (sh) return rewrite(req, `/uz/share/${sh[1]}/`, 'uz');

  // Fayllar (rasmlar, sitemap.xml, qr.svg, qanday.json ...) — o'zgarishsiz
  if (/\.[a-zA-Z0-9]+$/.test(p)) return NextResponse.next();

  // /uz/... ichki manzil — tashqariga ko'rinmaydi
  if (/^\/uz(\/|$)/.test(p)) return redirect(req, p.replace(/^\/uz/, '') || '/');

  const lm = /^\/(ru|en)(\/?)$/.exec(p);
  if (lm) {
    if (!lm[2]) return redirect(req, `/${lm[1]}/`);
    return rewrite(req, p, lm[1]);
  }
  if (/^(\/(ru|en))?\/(kategoriya|r|qanday)(\/|$)/.test(p) && !p.endsWith('/')) return redirect(req, p + '/');

  const pl = /^\/(ru|en)\//.exec(p);
  if (pl) return rewrite(req, p, pl[1]);
  return rewrite(req, '/uz' + (p.endsWith('/') ? p : p + '/'), 'uz');
}

export const config = {
  matcher: ['/((?!api/|_next/|favicon\\.ico$).*)'],
};
