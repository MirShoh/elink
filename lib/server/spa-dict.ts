// Katalog ilovasi lug'ati tanlangan til uchun (asl i18n.js → clientScript() dagi payload: U, R, C)
import 'server-only';
import fs from 'fs';
import path from 'path';
import { PREFIX, norm, type Lang } from '@/lib/i18n/core';
import type { SpaDict } from '@/lib/i18n/spa';

type SpaJson = { ui: Record<string, [string, string]>; re: [string, string, string][]; cats?: Record<string, Record<string, string>> };
let SPA: SpaJson | null = null;
function spa(): SpaJson {
  if (SPA) return SPA;
  try { SPA = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'i18n', 'spa.json'), 'utf8')); }
  catch { SPA = { ui: {}, re: [] }; }
  SPA!.ui = SPA!.ui || {}; SPA!.re = SPA!.re || [];
  return SPA!;
}

const CACHE = new Map<Lang, SpaDict | null>();
/** uz uchun null (tarjima kerak emas) */
export function spaDict(lang: Lang): SpaDict | null {
  if (lang === 'uz') return null;
  if (CACHE.has(lang)) return CACHE.get(lang)!;
  const S = spa(), k = lang === 'ru' ? 0 : 1;
  const U: Record<string, string> = {};
  for (const [uz, tr] of Object.entries(S.ui)) if (tr && tr[k]) U[norm(uz)] = tr[k];
  const R = S.re.filter(r => r && r[0] && r[k + 1]).map(r => [r[0], r[k + 1]] as [string, string]);
  const d: SpaDict = { L: lang, P: PREFIX[lang], U, R };
  CACHE.set(lang, d);
  return d;
}

/** spa.json → cats: kategoriya nomlarining qo'shimcha tarjimalari (masalan my_apps) */
export function spaCats(lang: Lang): Record<string, string> {
  if (lang === 'uz') return {};
  return (spa().cats || {})[lang] || {};
}
