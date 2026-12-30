// /catalog-data/uz.js?v=<hash> — katalog ilovasi uchun katalog (lib/server/catalog-asset.ts)
import { catalogAsset, assetByHash } from '@/lib/server/catalog-asset';
import { isLang } from '@/lib/i18n/core';

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = /^(uz|ru|en)\.js$/.exec((await params).file);
  if (!m || !isLang(m[1])) return new Response('Not found', { status: 404 });
  const v = new URL(req.url).searchParams.get('v') || '';
  const exact = v ? await assetByHash(m[1], v) : null;
  const a = exact || await catalogAsset(m[1]);
  return new Response(a.body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      // ?v= mos kelsa — fayl o'zgarmaydi, bir yil keshlanadi
      // s-maxage — Vercel CDN ham saqlaydi (har sahifa ochilishida funksiya chaqirilmaydi)
      'Cache-Control': exact || a.hash === v ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'public, max-age=300, s-maxage=300',
    },
  });
}
