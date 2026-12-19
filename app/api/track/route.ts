// POST /api/track { e, ... } — hisoblagichlar (fon so'rovi, navigator.sendBeacon / keepalive bilan ham ishlaydi):
//   { e:'click', name }                      → resurs/qo'llanma ochildi; javob: yangi son
//   { e:'list_view', id }                    → ulashilgan ro'yxat ochildi
//   { e:'list_item', id, idx, src }          → ro'yxatdagi resurs bosildi
//   { e:'list_save', id }                    → ro'yxat saqlandi
//   { e:'sp_view', names }                   → homiy resurslar sahifada ko'rsatildi (hisobot uchun; faqat hozir homiy bo'lganlar)
import { clientIp, makeLimiter, readBody } from '@/lib/server/http';
import { rpc } from '@/lib/server/db';
import { getCatalog } from '@/lib/server/catalog';
import { isSponsored } from '@/lib/sponsored';

export const dynamic = 'force-dynamic';

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|phantom|selenium|puppeteer|playwright|facebookexternalhit|^$/i;
const LIST_ID = /^[A-Za-z0-9_-]{4,32}$/;
const rate = makeLimiter(120, 60_000);

export async function POST(req: Request) {
  const b = await readBody(req);
  if (!rate(clientIp(req))) return new Response(null, { status: 429 });
  const bot = BOT_RE.test(req.headers.get('user-agent') || '');
  const id = String(b.id || '');
  let out: unknown = null;
  switch (b.e) {
    case 'click': {
      const name = String(b.name || '').trim().slice(0, 200);
      // Botlar (qidiruv robotlari, headless brauzerlar) bosishlar sonini shishirmasin
      if (name && !bot) out = await rpc('increment_click', { p_name: name });
      break;
    }
    case 'list_view':
      if (LIST_ID.test(id) && !bot) await rpc('increment_list_views', { p_id: id });
      break;
    case 'list_item':
      if (LIST_ID.test(id) && !bot) await rpc('increment_list_item_click', { p_id: id, p_idx: Number(b.idx) | 0, p_src: b.src === 'saved' ? 'saved' : 'link' });
      break;
    case 'list_save':
      if (LIST_ID.test(id) && !bot) await rpc('increment_list_saves', { p_id: id });
      break;
    case 'sp_view': {
      const want = new Set((Array.isArray(b.names) ? b.names : []).slice(0, 12).map((n: unknown) => String(n || '').trim().slice(0, 200)).filter(Boolean));
      if (!want.size || bot) break;
      const names = new Set<string>();
      for (const c of (await getCatalog()).data) for (const i of c.items || []) if (want.has(i.n) && isSponsored(i)) names.add(i.n);
      if (names.size) await rpc('increment_sponsor_views', { p_names: [...names] });
      break;
    }
    default:
      return new Response(null, { status: 400 });
  }
  return Response.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
