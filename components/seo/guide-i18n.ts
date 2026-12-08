// Qo'llanma sahifalari (qanday) uchun tarjimon — asl i18n.js → localizeGuide bilan bir xil qoida:
// i18n/guides-ui.json dagi o'zbekcha matnlar (uzunidan boshlab) satr ichida almashtiriladi, sanalar va /qanday/ manzillari
// shu tilga o'giriladi. Server va brauzer komponentlari uchun umumiy.
import raw from '@/i18n/guides-ui.json';
import { PREFIX, type Lang } from '@/lib/i18n/core';

type Pair = [string, string];
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const MONTH_RE = new RegExp('(\\d{1,2})-(' + UZ_MONTHS.join('|') + '), (\\d{4})', 'g');
const UI = (raw as unknown as { ui: Record<string, [string, string]> }).ui;
const MONTHS = (raw as unknown as { months: [string[], string[]] }).months;

function mkPairs(k: 0 | 1): Pair[] {
  const list: Pair[] = [];
  for (const [uz, tr] of Object.entries(UI)) {
    const t = tr[k];
    list.push([uz, t]);
    if (uz.includes("'")) list.push([uz.replace(/'/g, '&#39;'), t.replace(/'/g, '&#39;')]);   // esc() dan o'tgan
  }
  return list.sort((a, b) => b[0].length - a[0].length);
}
const PAIRS: Record<'ru' | 'en', Pair[]> = { ru: mkPairs(0), en: mkPairs(1) };

// Teg ichidagi kalitlar (">Ulashish<", "<small>Narxi</small>", "></i>Ha</button>" ...) — matn tugunining o'zi bo'yicha aniq moslik
const HEAD = /^(?:><\/i>|><\/span>|>|<small>|<span>|<b>|alt="|aria-label="|["'])/;
const TAIL = /(?:<\/button>|<\/h2>|<\/small>|<\/span>|<\/b>|<em>|<|["'])$/;
const EXACT: Record<'ru' | 'en', Record<string, string>> = { ru: {}, en: {} };
for (const [uz, tr] of Object.entries(UI)) {
  if (!HEAD.test(uz) && !TAIL.test(uz)) continue;
  const core = uz.replace(HEAD, '').replace(TAIL, '');
  EXACT.ru[core] = tr[0].replace(HEAD, '').replace(TAIL, '');
  EXACT.en[core] = tr[1].replace(HEAD, '').replace(TAIL, '');
}

/** Asl localizeGuide: satr (yoki HTML bo'lagi) ichidagi barcha mos matnlar almashtiriladi */
export function Ls(lang: Lang, s: string): string {
  if (lang === 'uz' || !s) return s;
  let out = String(s);
  for (const [a, b] of PAIRS[lang]) if (out.includes(a)) out = out.split(a).join(b);
  out = out.replace(MONTH_RE, (_, d, m, y) => {
    const mn = MONTHS[lang === 'ru' ? 0 : 1][UZ_MONTHS.indexOf(m)];
    return lang === 'ru' ? `${d} ${mn} ${y}` : `${mn} ${d}, ${y}`;
  });
  const P = PREFIX[lang];
  return out.replace(/(["'(])\/qanday\//g, `$1${P}/qanday/`).replace(/elink\.uz\/qanday\//g, `elink.uz${P}/qanday/`)
    .replace(/id="gCat" href="\/"/g, `id="gCat" href="${P}/"`).replace(/'\/\?q='/g, `'${P}/?q='`)
    .replace(/"inLanguage":"uz"/g, `"inLanguage":"${lang}"`).replace(/<html lang="uz">/, `<html lang="${lang}">`);
}

/** Butun matn tuguni (teglar orasidagi matn): avval tegli kalit bo'yicha aniq moslik, bo'lmasa Ls */
export function Lx(lang: Lang, s: string): string {
  if (lang === 'uz') return s;
  const e = EXACT[lang][s];
  return e != null ? e : Ls(lang, s);
}

/** Asl sahifadagi JS satri ('...' ichida, apostrof \' bilan yozilgan) — asl almashtirish natijasi aynan takrorlanadi */
export function Ljs(lang: Lang, s: string): string {
  if (lang === 'uz') return s;
  return Ls(lang, s.replace(/'/g, "\\'")).replace(/\\'/g, "'");
}
