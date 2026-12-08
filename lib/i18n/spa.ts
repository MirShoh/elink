// Katalog ilovasi tarjimoni. Asl i18n.js → clientScript() dagi tr()/pl() ning aynan o'zi, faqat DOM ni
// kuzatish o'rniga komponentlar matnni t("o'zbekcha matn") bilan oladi.
// Lug'at: i18n/spa.json → { "o'zbekcha matn": ["ruscha", "inglizcha"] } va "re" — raqamli/andoza qatorlar.
import type { Lang } from './core';

export type SpaDict = {
  L: Lang;
  /** Til prefiksi: '' | '/ru' | '/en' */
  P: string;
  /** o'zbekcha (normallashtirilgan) → tarjima */
  U: Record<string, string>;
  /** [regex manbasi, almashtirish] */
  R: [string, string][];
};

const N = (s: unknown) => String(s || '').replace(/\s+/g, ' ').trim();

// "ресурс|ресурса|ресурсов" — songa qarab kerakli shakl (ruscha ko'plik)
function pl(L: Lang, v: string, num: unknown) {
  if (v.indexOf('|') < 0) return v;
  const f = v.split('|');
  const n = Math.abs(parseInt(String(num).replace(/\D/g, ''), 10)) || 0;
  const k = L !== 'ru' ? (n === 1 ? 0 : 1) : (n % 10 === 1 && n % 100 !== 11 ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2));
  return f[Math.min(k, f.length - 1)];
}

export type Translator = ((s: string) => string) & {
  /** Tarjima topilmasa null (asl tr()) */
  raw: (s: string) => string | null;
  lang: Lang;
  prefix: string;
};

export function makeTranslator(dict: SpaDict | null): Translator {
  if (!dict || dict.L === 'uz') {
    const id = ((s: string) => s) as Translator;
    id.raw = () => null;
    id.lang = 'uz';
    id.prefix = '';
    return id;
  }
  const X = dict;
  const RE = X.R.map(r => [new RegExp('^' + r[0] + '$'), r[1]] as const);
  function tr(s: string): string | null {
    const n = N(s);
    if (!n) return null;
    const t = X.U[n];
    if (t) return pl(X.L, t, 1);
    // Andoza: "$1" ichidagi qism ham lug'atda bo'lsa tarjima qilinadi
    for (let i = 0; i < RE.length; i++) {
      const r = RE[i][0].exec(n);
      if (r) return RE[i][1].replace(/\$(\d)/g, (_, k) => { const g = r[+k] || ''; return X.U[N(g)] ? pl(X.L, X.U[N(g)], 1) : g; });
    }
    let m = /^([^\w\s]*\s*)([\d][\d\s.,]*\+?)\s+(.+)$/.exec(n);
    if (m && X.U[m[3]]) return m[1] + m[2].trim() + ' ' + pl(X.L, X.U[m[3]], m[2]);
    m = /^(.+?)\s*\((\d+)(?: ta)?\)$/.exec(n);
    if (m) { const a = X.U[m[1]]; if (a || / ta\)$/.test(n)) return (a ? pl(X.L, a, 1) : m[1]) + ' (' + m[2] + ')'; }
    m = /^(\d[\d\s]*) ta$/.exec(n);
    if (m) return m[1];
    return null;
  }
  const t = ((s: string) => {
    if (s == null) return s;
    const r = tr(s);
    if (r === null || r === N(s)) return s;
    // chetdagi bo'shliqlar saqlanadi (asl txt() kabi)
    const w = /^(\s*)[\s\S]*?(\s*)$/.exec(s);
    return (w ? w[1] : '') + r + (w ? w[2] : '');
  }) as Translator;
  t.raw = tr;
  t.lang = X.L;
  t.prefix = X.P;
  return t;
}

/** Ichki havolalarni til manziliga o'giradi (asl tarjimon el() dagi qoida): "/?url=x" → "/ru/?url=x" */
export function localHref(prefix: string, h: string) {
  if (!prefix || !h) return h;
  if (h === '/' || /^\/(\?|kategoriya\/|r\/|qanday\/)/.test(h)) return prefix + h;
  if (/^https?:\/\/(www\.)?elink\.uz\/?$/.test(h)) return prefix + '/';
  return h;
}
