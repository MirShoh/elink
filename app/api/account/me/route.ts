// Kim kirgan (sahifalar keshlanadi, shaxsiy holat faqat shu yerdan). Hech qachon keshlanmaydi.
import { accountsOn, loginUrl, plannerUser } from '@/lib/server/planner-user';
import { ACCOUNT_WAYS } from '@/lib/nav-menu';

export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  if (!accountsOn() || !ACCOUNT_WAYS.length) return Response.json({ on: false }, { headers: H });
  const user = await plannerUser();
  if (user === undefined) return Response.json({ on: true, error: 'busy' }, { status: 503, headers: H });
  return Response.json({ on: true, user, login: loginUrl() }, { headers: H });
}
