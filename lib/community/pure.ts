// Elink Community: sof funksiyalar (baza yoki tarmoqsiz) — testlar `node --test` bilan to'g'ridan-to'g'ri o'qiydi.
// Bu yerda faqat oddiy TypeScript: enum/namespace yo'q, import yo'q (Node type stripping bilan ishlashi uchun).

/** "Siz uchun" reytingi: yangi va faol postlar tepada; obuna bo'lingan muallif ×1.6, o'z bo'limingiz ×1.3 */
export function feedScore(p: { like_count: number; comment_count: number; published_at: string | null; created_at: string }, now: number, followed: boolean, sameCategory: boolean): number {
  const h = Math.max(0, (now - Date.parse(p.published_at || p.created_at)) / 3600_000);
  let s = (1 + 2 * p.like_count + 3 * p.comment_count) / Math.pow(h + 2, 1.3);
  if (followed) s *= 1.6;
  if (sameCategory) s *= 1.3;
  return s;
}

/** Qidiruv so'zi: PostgREST filtrini buzadigan belgilar (% * , ( ) . " ' \ :) bo'sh joyga, 60 belgigacha */
export function cleanQuery(q: unknown): string {
  return String(q || '').replace(/[%*,()."'\\:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

/** Post/izoh matni: Windows qatorlari, 3+ bo'sh qator → 2, chetlari kesiladi (uzunlikni chaqiruvchi tekshiradi) */
export function cleanText(s: unknown): string {
  return String(s || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Moderator izohi / shikoyat sababi: bitta qator, 500 belgigacha */
export function cleanNote(s: unknown): string {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 500);
}

/** Teglar: vergul yoki qator bilan; # olib tashlanadi, kichik harf, bo'sh joy → "-", faqat harf/raqam/_/-/' (o'zbekcha tutuq: ʻ ʼ ‘ ’ → '); 8 tagacha, takrorsiz */
export function parseTags(s: unknown): string[] {
  const out: string[] = [];
  for (const t of String(s || '').split(/[,\n]/)) {
    const x = t.trim().replace(/^#+/, '').toLowerCase().replace(/[\u2018\u2019\u02bb\u02bc`]/g, "'").replace(/\s+/g, '-').slice(0, 24);
    if (x && /^[\p{L}\p{N}_-][\p{L}\p{N}_'-]*$/u.test(x) && !out.includes(x)) out.push(x);
    if (out.length >= 8) break;
  }
  return out;
}

/** Musbat butun son (id) */
export const okId = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;
