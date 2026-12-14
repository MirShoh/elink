// Chiqish (faqat POST va faqat *.elink.uz sahifasidan — CSRF himoyasi). Sessiya bazadan o'chadi.
import { authCfg, dropSession } from '@/lib/server/auth';
import { go, returnUrl } from '@/lib/server/auth-route';
import { originAllowed } from '@/lib/auth/core';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!originAllowed(req.headers.get('origin'), authCfg().hosts)) return new Response('Forbidden', { status: 403 });
  const form = await req.formData().catch(() => null);
  await dropSession();
  return go(returnUrl(form?.get('qaytish')));
}
