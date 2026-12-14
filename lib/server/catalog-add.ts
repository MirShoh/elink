// Katalogga bitta resurs qo'shish ("Takliflar" bo'limiga): o'zbekcha tavsif + ruscha/inglizcha tarjima.
// Ikki joydan ishlatiladi: admin paneldagi taklifni tasdiqlash va Community moderatsiyasi. Chaqiruvchi ruxsatni o'zi tekshiradi.
import { updateTag } from 'next/cache';
import { dbRequest } from '@/lib/server/db';
import { CATALOG_TAG, getCatalog } from '@/lib/server/catalog';
import { checkOne, publicUrl } from '@/lib/server/site-check';

/** Matn tilini Google o'zi aniqlaydi (sl=auto); javob: tarjima va aniqlangan til */
async function googleAuto(text: string, to: string): Promise<{ t: string; src: string } | null> {
  const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        const t = ((j && j[0]) || []).map((p: unknown[]) => (p && p[0]) || '').join('').trim();
        if (t) return { t, src: String((j && j[2]) || '') };
      }
    } catch { /* qayta urinamiz */ }
    await new Promise(r => setTimeout(r, 1500));
  }
  return null;
}

export const cleanSuggUrl = (u: string) => {
  try { const x = new URL(u.trim()); [...x.searchParams.keys()].forEach(k => { if (/^(utm_|ref$|referral|fbclid|gclid)/i.test(k)) x.searchParams.delete(k); }); x.hash = ''; return x.toString(); }
  catch { return u.trim(); }
};
/** Katalog uslubidagi qisqa tavsif: "Education: ..." kabi yorliqsiz, birinchi gap, ko'pi bilan ~170 belgi */
function shortDesc(s: string) {
  const t = String(s || '').replace(/\s+/g, ' ').trim().replace(/^[\p{L} /&-]{2,40}:\s+/u, '');
  // Gaplar 40 belgiga yetguncha qo'shiladi (katalogdagidek qisqa tavsif)
  let out = '';
  for (const g of t.match(/[^.!?。]+[.!?。]*/g) || []) { if (out.length >= 40) break; out = (out + ' ' + g.trim()).trim(); }
  if (out.length > 170) out = out.slice(0, 170).replace(/\s+\S*$/, '') + '…';
  return out;
}
const CYR = /[А-Яа-яЁё]/;

export type SuggApprove = { ok: true; name: string; d: string } | { ok: false; error: string };

export async function addSuggestedResource(input: { name: string; url: string; description: string | null }): Promise<SuggApprove> {
  const name = String(input.name || '').replace(/\s+/g, ' ').trim();
  const url = cleanSuggUrl(String(input.url || ''));
  if (name.length < 2) return { ok: false, error: "Nomi yo'q" };
  if (!(await publicUrl(url))) return { ok: false, error: "Havola noto'g'ri yoki ochilmaydi" };
  // Bir xil nom katalogdagi boshqa resursni almashtirib yuborardi — shuning uchun to'xtatiladi
  const st = await getCatalog();
  const low = name.toLowerCase();
  const same = st.data.some(c => (c.items || []).some(i => String(i.n || '').toLowerCase() === low || cleanSuggUrl(i.u || '') === url));
  if (same) return { ok: false, error: 'Shu nom yoki havola katalogda bor' };

  // Tavsif: taklifdagisi, bo'lmasa saytning o'z tavsifi yoki sarlavhasi
  let src = shortDesc(input.description || '');
  if (src.length < 8) { const c = await checkOne(url); src = shortDesc(c.desc || c.title); }
  if (src.length < 8) return { ok: false, error: "Tavsif yo'q — \"Katalogga qo'shish\" orqali qo'lda yozing" };

  const [uz, ru, en] = await Promise.all(['uz', 'ru', 'en'].map(l => googleAuto(src, l)));
  const fix = (x: { t: string; src: string } | null, l: string) => x && (x.src === l ? src : x.t);
  const d = fix(uz, 'uz'), dRu = fix(ru, 'ru'), dEn = fix(en, 'en');
  if (!d || !dRu || !dEn || CYR.test(d) || !CYR.test(dRu) || CYR.test(dEn))
    return { ok: false, error: "Tarjima bo'lmadi (Google javob bermadi), birozdan keyin qayta bosing" };

  const now = new Date();
  const until = new Date(now.getTime() + 14 * 86400_000).toISOString().slice(0, 10);
  const android = /^https:\/\/play\.google\.com\//.test(url) ? url : null;
  const ios = /^https:\/\/apps\.apple\.com\//.test(url) ? url : null;
  const row = {
    name, url, description: d, description_ru: dRu, description_en: dEn, category_id: 'suggested',
    tags: android ? ['android'] : ios ? ['ios'] : ['web'], android, ios, verified: false, is_active: true,
    news: "Katalogga yangi qo'shildi", news_ru: 'Новое в каталоге', news_en: 'New in the catalog',
    news_until: until, news_at: now.toISOString(), created_at: now.toISOString(), updated_at: now.toISOString(),
  };
  const ins = await dbRequest('/rest/v1/site_resources', { method: 'POST', body: JSON.stringify(row), prefer: 'return=minimal' });
  if (ins.status >= 300) return { ok: false, error: 'Baza xatosi: ' + ins.body.slice(0, 160) };
  await dbRequest(`/rest/v1/deleted_resources?name=ilike.${encodeURIComponent(name.replace(/[*%_]/g, ''))}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => null);
  updateTag(CATALOG_TAG);
  return { ok: true, name, d };
}
