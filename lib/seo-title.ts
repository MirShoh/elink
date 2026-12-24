// Google'dagi sarlavha va tavsif (sof funksiyalar — test: node --test tests/seo-title.test.mjs)
const MAX = 65;

/** So'z chegarasida qisqartirish: oxirida osilib qolgan bog'lovchi va tinish belgisi qolmaydi, davomi borligi "…" bilan ko'rinadi */
function short(s: string, max: number) {
  if (s.length <= max) return s;
  let t = s.slice(0, max).replace(/\s+\S*$/, '');
  for (let p = ''; p !== t;) { p = t; t = t.replace(/[\s,.:;(«"“–—-]+$/, '').replace(/\s+(va|yoki|hamda|uchun|bilan|и|или|для|с|в|на|к|от|по|and|or|for|of|the|a|an|to|with|in|on)$/i, ''); }
  return t + '…';
}

/** Resurs sahifasi sarlavhasi: "Nom — tavsif | eLink". Sig'masa avval sayt nomi olib tashlanadi, keyin tavsif tugallangan joyida
 *  (nuqta, qavs, ikki nuqta) kesiladi, bo'lmasa "…" bilan tugaydi. Gap o'rtasida "| eLink" bilan uzilib qolmaydi. */
export function resourceTitle(name: string, desc: string, max = MAX) {
  const d = desc.replace(/\s+/g, ' ').trim().replace(/[.!…]+$/, '');
  const full = !d || d === name ? name : `${name} — ${d}`;
  for (const end of [' | eLink.uz', ' | eLink', '']) if ((full + end).length <= max) return full + end;
  const room = max - name.length - 3;
  if (room < 20) return name.length + 8 <= max ? `${name} | eLink` : short(name, max - 1);
  const parts = [...d.matchAll(/(?:\. |; | \(| — |: )/g)].map(m => d.slice(0, m.index)).filter(p => p.length >= 18 && p.length <= room);
  const best = parts.pop();
  if (best) { const t = `${name} — ${best}`; return (t + ' | eLink').length <= max ? t + ' | eLink' : t; }
  return `${name} — ${short(d, room - 1)}`;
}

/** Matnning boshidan to'liq gaplar (max belgigacha); natija juda qisqa yoki birinchi gapning o'zi uzun bo'lsa — so'z chegarasida "…" */
export function firstSentences(text: string, max = 165) {
  const all = text.replace(/\s+/g, ' ').trim().match(/.+?[.!?](?=\s[A-ZА-ЯЁЎҚҒҲ«"“]|$)/gu) || [text];
  let out = '';
  for (const s of all) { const t = (out + ' ' + s.trim()).trim(); if (t.length > max) break; out = t; }
  return out.length >= 90 ? out : short(all.join('').replace(/\s+/g, ' ').trim(), max - 1);
}
