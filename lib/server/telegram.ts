// Admin chatga xabar (muammo / taklif). Matnni server tuzadi, maydonlar HTML-escape — begona matn yuborib bo'lmaydi.
import 'server-only';
import { usdAt } from '@/lib/listing-plans';

const TG_BOT_TOKEN = process.env.TG_BOT_TOKEN || '';
const TG_CHAT_ID = process.env.TG_CHAT_ID || '';

const esc = (s: unknown) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f = (v: unknown, max: number) => esc(String(v == null ? '' : v).slice(0, max).trim());
const now = () => new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });

export const reportText = (p: { name: string; url: string; reason: string }) =>
  `⚠️ <b>Muammo bildirish</b>\n\n🌐 Sayt: <b>${f(p.name, 200)}</b>\n🔗 ${f(p.url, 500)}\n❗ Sabab: ${f(p.reason, 1000)}\n⏰ ${now()}`;

const PLAN_LINE: Record<string, string> = { fast: '⬆️ <b>Bo\'lim tepasi 30 kun</b> — {p}, 24 soatda ko\'rib chiqing (to\'lov uchun bog\'laning)', featured: '🏠 <b>Bosh sahifa 30 kun + ✓ belgi</b> — {p}, 12 soatda ko\'rib chiqing (to\'lov uchun bog\'laning)' };
export const suggestText = (p: { name: string; url: string; desc?: string; contact?: string; plan?: string; existing?: boolean; admin?: string }) =>
  (p.plan && PLAN_LINE[p.plan] ? `💰 ${PLAN_LINE[p.plan].replace('{p}', () => '$' + usdAt(p.plan || '', new Date().toISOString()))}\n` : '') +
  (p.existing ? `♻️ <b>Katalogda bor resurs — homiylik so'rovi</b> (admin → Takliflar → "Homiy qilish")` : `💡 <b>Yangi resurs taklifi</b>`) +
  `\n\n📌 Nomi: <b>${f(p.name, 200)}</b>\n🔗 ${f(p.url, 500)}` +
  (p.desc ? `\n📝 ${f(p.desc, 1000)}` : '') + (p.contact ? `\n${/@.+\./.test(p.contact) && !p.contact.startsWith('@') ? '✉️ Email' : p.contact.startsWith('@') ? '✈️ Telegram' : '📞 Telefon'}: ${f(p.contact, 200)}` : '') + `\n⏰ ${now()}` +
  (p.admin ? `\n\n🛠 <a href="${f(p.admin, 300)}">Admin panelda ko'rib chiqish →</a>` : '');

/** Xato bo'lsa jim o'tadi (asosiy amal — bazaga yozish — allaqachon bajarilgan) */
export async function sendTelegram(text: string) {
  if (!TG_BOT_TOKEN || !TG_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(8000), cache: 'no-store',
    });
  } catch (e) { console.error('[telegram]', (e as Error).message); }
}
