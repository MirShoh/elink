// Kim kirgan: sahifalar keshlanadi (Cloudflare 2 daqiqa), shaxsiy holat esa shu yerdan olinadi — hech qachon keshlanmaydi.
import { authCfg, currentUser, providersOn } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await currentUser();
  return Response.json({ user, providers: providersOn(), tgBot: authCfg().tgBot }, { headers: { 'Cache-Control': 'private, no-store' } });
}
