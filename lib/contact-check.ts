// Taklif formasidagi kontakt: email, Telegram (@username yoki t.me/...) yoki telefon. Brauzerda ham, serverda ham bir xil.
export type ContactKind = 'email' | 'tg' | 'phone';
// Bitta tekis tur (loyihada strict o'chiq — birlashma turlari torayib ishlamaydi)
export type ContactCheck = { ok: boolean; empty: boolean; kind?: ContactKind; value: string };

export function checkContact(raw: string): ContactCheck {
  const s = String(raw || '').trim();
  if (!s) return { ok: false, empty: true, value: '' };
  if (s.length > 120) return { ok: false, empty: false, value: '' };
  if (s.includes('@') && !s.startsWith('@')) {
    return /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i.test(s) ? { ok: true, empty: false, kind: 'email', value: s.toLowerCase() } : { ok: false, empty: false, value: '' };
  }
  const tg = /^(?:@|(?:https?:\/\/)?(?:t\.me|telegram\.me)\/)?([a-z][a-z0-9_]{4,31})$/i.exec(s);
  // Telegram faqat @ yoki t.me/ bilan (oddiy so'z — masalan "salom" — kontakt emas)
  if (tg && (s.startsWith('@') || /t(elegram)?\.me\//i.test(s))) return { ok: true, empty: false, kind: 'tg', value: '@' + tg[1] };
  if (/^\+?[\d\s()-]+$/.test(s)) {
    let d = s.replace(/\D/g, '');
    if (d.length === 9) d = '998' + d; // O'zbekiston raqami kodsiz yozilsa
    if (d.length >= 10 && d.length <= 15) return { ok: true, empty: false, kind: 'phone', value: '+' + d };
  }
  return { ok: false, empty: false, value: '' };
}
