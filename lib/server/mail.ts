// Xat yuborish: Resend API (RESEND_API_KEY, MAIL_FROM = "Elink <noreply@elink.uz>"). Faqat server.
import 'server-only';
import { authCfg } from './auth';

export async function sendMail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const c = authCfg();
  if (!c.mailKey || !c.mailFrom) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + c.mailKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: c.mailFrom, to: [to], subject, html, text }),
    });
    if (!r.ok) console.warn('[mail] resend:', r.status, (await r.text().catch(() => '')).slice(0, 200));
    return r.ok;
  } catch (e) { console.warn('[mail] resend:', (e as Error).message); return false; }
}

const T = {
  uz: { s: 'Elink kirish kodi', h: 'Elink Community ga kirish kodingiz:', n: "Kod 10 daqiqa amal qiladi. Agar siz so'ramagan bo'lsangiz, bu xatni e'tiborsiz qoldiring." },
  ru: { s: 'Код входа Elink', h: 'Ваш код для входа в Elink Community:', n: 'Код действует 10 минут. Если вы его не запрашивали, просто проигнорируйте письмо.' },
  en: { s: 'Your Elink sign-in code', h: 'Your Elink Community sign-in code:', n: "The code is valid for 10 minutes. If you didn't request it, just ignore this email." },
};

export function codeMail(code: string, lang: 'uz' | 'ru' | 'en') {
  const t = T[lang] || T.uz;
  const html = `<!doctype html><html><body style="margin:0;background:#f1f0fb;font-family:Arial,Helvetica,sans-serif;color:#17142b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:linear-gradient(135deg,#5b3df5,#b14bf4);background-color:#6246ea;padding:22px 28px;color:#fff;font-size:20px;font-weight:bold">elink <span style="font-weight:normal;opacity:.8">community</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:15px">${t.h}</p>
<p style="margin:0 0 18px;font-size:34px;font-weight:bold;letter-spacing:8px;color:#5b3df5">${code}</p>
<p style="margin:0;font-size:13px;color:#8a85a3">${t.n}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: `${t.s}: ${code}`, html, text: `${t.h} ${code}\n\n${t.n}` };
}
