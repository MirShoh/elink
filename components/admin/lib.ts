// Admin panel yordamchilari (asl pentester.js): baza so'rovi (Server Action), sana, domen, emoji tozalash
'use client';
import { idQuery } from '@/lib/catalog-match';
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
export const urlKey = (u: string) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '') + idQuery(x.hostname, x.search); } catch { return ''; } };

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

// Spamga o'xshash so'rov: sabab matni yoki '' (oddiy so'rov). Faqat taxmin — admin o'zi ko'rib o'chiradi.
const JUNK_WORDS = new Set(['test', 'tests', 'testing', 'asd', 'asdf', 'asdasd', 'qwe', 'qwerty', 'zxc', 'йцукен', 'фыва', 'aaa', 'xxx', 'lol', 'hello', 'hi', 'salom', 'привет', 'ok']);
export function missJunk(q: string): string {
  const s = q.trim();
  const k = missKey(s);
  const letters = (k.match(/[a-zа-яёўқғҳ]/gi) || []).length;
  if (s.replace(/\s/g, '').length < 2) return 'Juda qisqa';
  if (!letters) return 'Faqat raqam yoki belgi';
  if (s.length > 90) return 'Juda uzun';
  if (/(.)\1{4,}/i.test(k.replace(/\s/g, ''))) return 'Takror harflar';
  if (JUNK_WORDS.has(k)) return 'Sinov / salomlashish';
  if (/<\s*script|select\s.+from|union\s+select|\.\.\/|\$\{|<\?php/i.test(s)) return 'Hujum urinishi';
  // Klaviaturani bosib chiqqandek: 7+ harfli lotin so'zda unli yo'q yoki 5 ta undosh ketma-ket
  if (k.split(' ').some(w => /^[a-z]{7,}$/.test(w) && (!/[aeiouy]/.test(w) || /[bcdfghjklmnpqrstvwxz]{6,}/.test(w)))) return "Ma'nosiz harflar";
  return '';
}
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

// ── Haqiqiy Excel (.xlsx) fayl: kutubxonasiz, siqilmagan ZIP ichida bitta varaq (matn va sonlar) ──
const _crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const _crc = (b: Uint8Array) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = _crcT[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function _zip(files: [string, string][]): Blob {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], cen: Uint8Array[] = [];
  let off = 0;
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), crc = _crc(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), nm, data); cen.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + data.length;
  }
  const cenLen = cen.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cenLen, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const _x = (s: unknown) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const _col = (i: number) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
/** rows[0] — sarlavha (qalin). Sonlar son sifatida, qolgani matn. */
export function downloadXlsx(rows: unknown[][], name: string, sheet = 'Sheet1', widths: number[] = []) {
  const sd = rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => {
    const ref = _col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
    return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${_x(v)}</t></is></c>`;
  }).join('') + '</row>').join('');
  const cols = widths.length ? '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : '';
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const blob = _zip([
    ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', X + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${_x(sheet.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>'],
    ['xl/worksheets/sheet1.xml', X + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${sd}</sheetData></worksheet>`],
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
