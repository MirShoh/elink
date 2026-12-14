// Manzillar (asl server.js dagi marshrutlash bilan bir xil):
//   www.elink.uz/*            → 301 https://elink.uz/*
//   /, /kategoriya/..., /r/..., /qanday/...  → o'zbekcha (ichkarida /uz/... sahifalari)
//   /ru/..., /en/...          → ruscha / inglizcha;  /ru → /ru/
//   /kategoriya/x             → 301 /kategoriya/x/  (SEO sahifalari doim "/" bilan)
//   /share-<id>               → ulashilgan ro'yxat (katalog ilovasi)
//   /pentester.html           → admin panel
//   /taqdimot/                → loyiha taqdimoti (public/taqdimot/index.html)
//   community.elink.uz/*      → Elink Community (ichkarida /cm/<til>/...)
import { NextResponse, type NextRequest } from 'next/server';

const CANONICAL_HOST = process.env.CANONICAL_HOST || 'elink.uz';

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

  // Elink Community (community.elink.uz, test-community.elink.uz): o'z sahifalari ichkarida /cm/<til>/...;
  // kirish sahifasi (/kirish/) umumiy — pastdagi oddiy qoida bilan. Boshqa hostlarda /cm/ yopiq.
  if (/^(test-)?community\./.test(reqHost)) {
    if (/\.[a-zA-Z0-9]+$/.test(p)) return NextResponse.next();
    const m = /^\/(ru|en)(\/.*)?$/.exec(p);
    const lang = m ? m[1] : 'uz';
    const rest = m ? (m[2] || '/') : p;
    if (!/^\/kirish(\/|$)/.test(rest)) {
      if (!p.endsWith('/')) return redirect(req, p + '/');
      return rewrite(req, `/cm/${lang}${rest}`, lang);
    }
  } else if (/^\/cm(\/|$)/.test(p)) return new NextResponse('Not found', { status: 404 });

  // /taqdimot → loyiha taqdimoti: public/taqdimot/ dagi mustaqil sahifa (animatsiyali slaydlar).
  // "/" bilan tugashi shart, aks holda ichidagi img/... havolalari /img/ ga ketib qoladi.
  if (p === '/taqdimot') return redirect(req, '/taqdimot/');
  if (p === '/taqdimot/') return NextResponse.rewrite(new URL('/taqdimot/index.html', req.url));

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
  if (/^(\/(ru|en))?\/(kategoriya|r|qanday|kirish)(\/|$)/.test(p) && !p.endsWith('/')) return redirect(req, p + '/');

  const pl = /^\/(ru|en)\//.exec(p);
  if (pl) return rewrite(req, p, pl[1]);
  return rewrite(req, '/uz' + (p.endsWith('/') ? p : p + '/'), 'uz');
}

export const config = {
  matcher: ['/((?!api/|_next/|favicon\\.ico$).*)'],
};
