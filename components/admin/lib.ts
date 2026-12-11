// Admin panel yordamchilari (asl pentester.js): baza so'rovi (Server Action), sana, domen, emoji tozalash
'use client';
import { adminLogout, adminRequest } from '@/lib/actions/admin';

export function logout() {
  // Eski versiyalar brauzerda saqlagan token va kalitlar ham tozalanadi
  ['adm_token', 'adm_url', 'adm_key', 'adm_pass'].forEach(k => localStorage.removeItem(k));
  sessionStorage.removeItem('adm_authed');
  adminLogout().catch(() => {}).finally(() => location.reload());
}

/** Sayt yangi versiyaga o'tgan (eski sahifa eski Server Action'ni chaqirdi): foydalanuvchiga aytib, sahifani yangilash.
 *  Bir sahifada bir marta so'raladi; "Bekor" bosilsa — kiritilgan ma'lumotni nusxalab olish imkoni qoladi. */
let staleAsked = false;
export function staleCheck(e: unknown): boolean {
  const m = String((e as Error)?.message || e || '');
  if (!/was not found on the server|failed-to-find-server-action/i.test(m)) return false;
  if (!staleAsked) {
    staleAsked = true;
    if (confirm("Sayt yangi versiyaga o'tdi, shu sabab saqlab bo'lmadi.\n\nSahifani yangilaymizmi? (Oynadagi kiritilgan ma'lumotlar saqlanmaydi — kerak bo'lsa, avval nusxalab oling va \"Bekor qilish\" bosing.)")) location.reload();
  }
  return true;
}
export const STALE_MSG = "Sayt yangilangan — sahifani yangilang (F5) va qaytadan saqlang";

/** Baza so'rovi — faqat serverda (Server Action, httpOnly cookie sessiya bilan): kalit brauzerga chiqmaydi */
export async function supa(path: string, method = 'GET', body: unknown = null, prefer: string | null = null): Promise<any> {
  let r: Awaited<ReturnType<typeof adminRequest>>;
  try { r = await adminRequest(path, method, body, prefer); }
  catch (e) { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; }
  // Sessiya tugagan (12 soat) — qayta kirish kerak
  if (r.status === 401) {
    logout();
    throw new Error('Sessiya tugadi, qayta kiring');
  }
  if (r.status === 204) return null;
  return r.data;
}

/** Manzil kaliti: domen + yo'l (katalogda bormi tekshiruvi uchun) */
export const urlKey = (u: string) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, ''); } catch { return ''; } };

export function getDomain(url: string) {
  try { return new URL(url).hostname.replace('www.', ''); } catch { return ''; }
}
export function stripEmoji(s: string) {
  return (s || '').replace(/[\u{1F000}-\u{1FFFF}]|[☀-⟿]|[︀-﻿]/gu, '').trim();
}
export function fmtDate(d: string) {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('uz', { day: '2-digit', month: '2-digit', year: '2-digit' })
    + ' ' + dt.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' });
}
/** Muammo ochiqmi: bazada yangi xabar status='pending' bilan yoziladi; hal qilinmagan hammasi — ochiq */
export const repOpen = (r: { status?: string | null }) => r.status !== 'resolved';

export const daysSince = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? Math.floor((Date.now() - Date.parse(d + 'T00:00:00Z')) / 864e5) : null;

// Topilmagan so'rovlar (reports: site_name = Qidiruv / Yordamchi)
export const missText = (r: any) => (r.reason || '').replace(/^Topilmadi:\s*/i, '').trim();
export const missKey = (q: string) => q.toLowerCase().replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-zа-яё0-9ўқғҳ]+/gi, ' ').trim();
export const missLang = (r: any) => /\/ru\/?$/.test(r.site_url || '') ? 'RU' : /\/en\/?$/.test(r.site_url || '') ? 'EN' : 'UZ';

// Toshkent sanasi YYYY-MM-DD (offsetDays kun oldin)
export function tashkentDay(offsetDays = 0) {
  const t = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tashkent' });
  const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

// CSV faylni yuklab berish (Excel o'qishi uchun BOM bilan)
export function downloadCsv(lines: string[], name: string) {
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const csvQ = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';

// Rasm yuklanmasa: zaxira manzil (bir marta) yoki yashirish
export const imgFallback = (fav: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (fav && img.dataset.fb !== '1') { img.dataset.fb = '1'; img.src = fav; } else img.style.display = 'none';
};
export const imgHide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none'; };
