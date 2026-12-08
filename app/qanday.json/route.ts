// GET /qanday.json — qo'llanmalar ro'yxati katalog ilovasi uchun (menyu va resurs kartalaridagi "Qo'llanma" belgisi).
// ?lang=ru|en — shu tildagi ro'yxat; ?qoralama=1 — qoralamalar bilan (o'zbekcha, tekshiruv uchun)
import { getGuideList } from '@/lib/server/guides';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = req.url;
  const all = /[?&]qoralama=1/.test(u);
  const gl = (/[?&]lang=(ru|en)(&|$)/.exec(u) || [])[1] as 'ru' | 'en' | undefined;
  const list = all ? await getGuideList('uz', { drafts: true }) : await getGuideList(gl || 'uz');
  return new Response(JSON.stringify(list), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': all ? 'no-cache' : 'public, max-age=300, stale-while-revalidate=86400' },
  });
}
