// Manzillar (asl server.js dagi marshrutlash bilan bir xil):
//   www.elink.uz/*            → 301 https://elink.uz/*
//   /, /category/..., /r/..., /how-to/...  → o'zbekcha (ichkarida /uz/... sahifalari)
//   /ru/..., /en/...          → ruscha / inglizcha;  /ru → /ru/
//   /category/x             → 301 /category/x/  (SEO sahifalari doim "/" bilan)
//   Eski o'zbekcha manzillar (2026-12-19 gacha) → 301 inglizchasiga: /kategoriya/ai-chatbotlar/ → /category/ai-chatbots/,
//   /qanday/... → /how-to/... (kalkulyator → calculator, royxat → checklist), /shartlar/ → /terms/
//   /share-<id>               → ulashilgan ro'yxat (katalog ilovasi)
//   /pentester.html           → admin panel
//   /game/<nom>/              → o'yinlar (hozircha /game/infarkt/)
//   /taqdimot/                → loyiha taqdimoti (public/taqdimot/index.html)
import { NextResponse, type NextRequest } from 'next/server';
import { LEGACY_SLUG } from '@/lib/catalog-meta';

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

/** Eski o'zbekcha manzil → yangi inglizcha manzil (yoki null). Har doim "/" bilan tugaydi */
export function legacyPath(p: string): string | null {
  const m = /^(\/(?:ru|en))?\/(kategoriya|qanday|shartlar)(\/.*)?$/.exec(p);
  if (!m) return null;
  const pre = m[1] || '';
  let rest = m[3] || '/';
  if (m[2] === 'kategoriya') rest = rest.replace(/^\/([^/]+)/, (_, s: string) => '/' + (LEGACY_SLUG[s] || s));
  if (m[2] === 'qanday') rest = rest.replace(/^\/kalkulyator(?=\/|$)/, '/calculator').replace(/\/royxat(?=\/|$)/, '/checklist');
  const base = { kategoriya: '/category', qanday: '/how-to', shartlar: '/terms' }[m[2]];
  const out = pre + base + rest;
  return out.endsWith('/') ? out : out + '/';
}

export function proxy(req: NextRequest) {
  const p = req.nextUrl.pathname;

  // www.elink.uz va boshqa nomlar → https://elink.uz (bitta asosiy manzil, Google uchun dublikat yo'q)
  const reqHost = String(req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().split(':')[0].toLowerCase();
  if (reqHost === 'www.' + CANONICAL_HOST) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${p}${req.nextUrl.search}`, { status: 301, headers: { 'Cache-Control': 'public, max-age=86400' } });
  }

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
  const old = legacyPath(p);
  if (old) return redirect(req, old);
  if (/^(\/(ru|en))?\/(category|r|how-to|terms|sponsor|advertise|planner|game)(\/|$)/.test(p) && !p.endsWith('/')) return redirect(req, p + '/');

  // Hikoya-o'yin: sahifa oldindan yig'ilgan, shuning uchun ochiq-yopiqligi shu yerda (lib/server/infarkt.ts infarktOn bilan bir xil shart)
  if (p === '/game/infarkt/' && process.env.NODE_ENV === 'production' && process.env.INFARKT !== '1') return rewrite(req, '/uz/game/yopiq/', 'uz');
  // O'yinning birinchi kundagi manzili (2026-12-24)
  if (/^\/infarkt\/?$/.test(p)) return redirect(req, '/game/infarkt/');

  const pl = /^\/(ru|en)\//.exec(p);
  if (pl) return rewrite(req, p, pl[1]);
  return rewrite(req, '/uz' + (p.endsWith('/') ? p : p + '/'), 'uz');
}

export const config = {
  matcher: ['/((?!api/|_next/|favicon\\.ico$).*)'],
};
