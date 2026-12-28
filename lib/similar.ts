// Mazmunan o'xshash resurslar: nom va tavsifdagi (uz/ru/en) umumiy, kam uchraydigan so'zlar bo'yicha (TF-IDF + kosinus). Tashqi xizmat yo'q.
import { words } from './suggest-section';
export type SimDoc = { cat: string; name: string; text: string; tags?: string[] };

// Og'irliklar i18n/resurs dagi qo'lda tanlangan muqobillar bilan tanlangan (12 tada topilishi: eski usul 31%, bu 39%).
// cat — o'z bo'limi, near/span — ro'yxatda yonma-yon turgani (katalog mavzu bo'yicha terilgan), min — bundan past ko'rsatilmaydi
export const W = { cat: 0.2, near: 0.05, span: 10, min: 0.12, few: 4 };
// Bitta tushuncha uch tilda uch marta uchraydi (sifat/качество/quality) — kam umumiy so'zga tayangan o'xshashlik pasaytiriladi
const few = (n: number) => n / (n + W.few);
/** (hujjat raqami, nechta) → eng o'xshashlari raqamlari, kuchlisi birinchi */
export function similarIndex(docs: SimDoc[]) {
  const vec = docs.map(d => {
    const v = new Map<string, number>();
    for (const w of words(d.text)) v.set(w, Math.min(2, (v.get(w) || 0) + 1));
    return v;
  });
  const df = new Map<string, number>(), post = new Map<string, number[]>();
  vec.forEach((v, i) => { for (const w of v.keys()) { df.set(w, (df.get(w) || 0) + 1); let p = post.get(w); if (!p) post.set(w, p = []); p.push(i); } });
  const N = docs.length, idf = (w: string) => Math.log(N / df.get(w)!);
  const len = vec.map(v => Math.sqrt([...v].reduce((a, [w, c]) => a + (c * idf(w)) ** 2, 0)) || 1);
  return (k: number, n: number): number[] => {
    const s = new Map<number, number>(), hit = new Map<number, number>();
    for (const [w, c] of vec[k]) {
      if (df.get(w)! > N / 8) continue;   // deyarli hamma joyda uchraydigan so'z o'xshashlik bildirmaydi
      const x = idf(w) ** 2 * c;
      for (const i of post.get(w)!) if (i !== k) { s.set(i, (s.get(i) || 0) + x * vec[i].get(w)!); hit.set(i, (hit.get(i) || 0) + 1); }
    }
    for (let i = Math.max(0, k - 12); i < Math.min(N, k + 13); i++) if (i !== k && docs[i].cat === docs[k].cat && !s.has(i)) s.set(i, 0);
    return [...s].map(([i, v]) => [i, v / (len[i] * len[k]) * few(hit.get(i) || 0) + (docs[i].cat === docs[k].cat ? W.cat + W.near * Math.exp(-Math.abs(i - k) / W.span) : 0)] as const)
      .filter(x => x[1] >= W.min && docs[x[0]].name.toLowerCase() !== docs[k].name.toLowerCase())
      .sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, n).map(x => x[0]);
  };
}
