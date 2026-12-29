// Katalog Elink Community uchun (community.elink.uz alohida ilova, katalogni shu yerdan oladi).
// GET  — bo'limlar va saytlar (nom, manzil, tavsif + ru/en tarjimasi, logo, tekshirilgan). ETag bilan: o'zgarmagan bo'lsa 304.
// POST — katalog keshini yangilash (community moderatori resurs qo'shganda). Faqat keshni tozalaydi,
//        hech narsa yozmaydi; 30 soniyada ko'pi bilan bir marta.
// Maxfiylik: serverda CATALOG_API_KEY bo'lsa, faqat shu kalitni "x-catalog-key" sarlavhasida yuborgan so'rov javob oladi
// (community serverlari). Boshqalarga 404 — butun katalogni bitta so'rov bilan ko'chirib bo'lmaydi. Kalit yo'q bo'lsa — ochiq (lokal dev).
import { SITE } from '@/lib/catalog-meta';
import { showVerified } from '@/lib/verified';
import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG, getCatalog } from '@/lib/server/catalog';
import { norm } from '@/lib/i18n/core';

export const dynamic = 'force-dynamic';
const SKIP = new Set(['my_apps', 'favorites']);

function allowed(req: Request) {
  const key = process.env.CATALOG_API_KEY || '';
  if (!key) return true;
  const got = Buffer.from(req.headers.get('x-catalog-key') || '');
  const want = Buffer.from(key);
  return got.length === want.length && timingSafeEqual(got, want);
}
const hidden = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

export async function GET(req: Request) {
  if (!allowed(req)) return hidden();
  const st = await getCatalog();
  const etag = `"${st.version}"`;
  const h = { 'Cache-Control': 'private, no-cache', ETag: etag, 'X-Robots-Tag': 'noindex' };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
  const cats = st.data.filter(c => c && Array.isArray(c.items) && !SKIP.has(c.id)).map(c => ({
    id: c.id, title: c.title, icon: c.icon,
    items: c.items.filter(i => i && i.n && i.u).map(i => {
      const d = i.d ? String(i.d) : '';
      const k = norm(d);
      const logo = String(i.logoUrl || i.logo_url || i.l || '');
      return {
        n: i.n, u: i.u,
        ...(d ? { d } : {}),
        ...(d && st.desc.ru[k] ? { dr: st.desc.ru[k] } : {}),
        ...(d && st.desc.en[k] ? { de: st.desc.en[k] } : {}),
        ...(/^(https?:\/\/|\/)/.test(logo) ? { l: logo[0] === '/' ? SITE + logo : logo } : {}),
        ...(showVerified(st.data, i) ? { v: 1 } : {}),
      };
    }),
  }));
  return Response.json({ v: 1, version: st.version, cats }, { headers: h });
}

let lastRefresh = 0;
export async function POST(req: Request) {
  if (!allowed(req)) return hidden();
  if (Date.now() - lastRefresh < 30_000) return Response.json({ ok: true, skipped: true });
  lastRefresh = Date.now();
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ ok: true });
}
