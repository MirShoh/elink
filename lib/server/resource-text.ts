// Resurs sahifasidagi qo'shimcha matn (2026-12-22): i18n/resurs/<slug>.json — bir faylda uch til.
// i18n/ papka serverga allaqachon ko'chiriladi (Dockerfile, next.config outputFileTracingIncludes), shuning uchun shu yerda.
// Fayl tuzilishi:
//   { "checked": "YYYY-MM-DD", "alts": ["click", "uzum-bank"],
//     "uz": { "about": "2–3 gap: bu nima", "for": ["kimga kerak", ...], "can": ["nima qilish mumkin", ...], "tip": "ixtiyoriy maslahat" },
//     "ru": { ... }, "en": { ... } }
// Til bloki bo'lmasa — o'sha tilda matn ko'rsatilmaydi. Faqat aniq, tekshirilgan ma'lumot yoziladi (narx va raqamlarsiz).
import 'server-only';
import fs from 'fs';
import path from 'path';
import type { Lang } from '@/lib/i18n/core';

/** title — Google'dagi sarlavha (ixtiyoriy, 65 belgigacha); bo'lmasa nom va tavsifdan yasaladi */
export type ResourceTextLang = { title?: string; about: string; for: string[]; can: string[]; tip?: string };
export type ResourceText = { checked?: string; alts?: string[] } & Partial<Record<Lang, ResourceTextLang>>;

const DIR = path.join(process.cwd(), 'i18n', 'resurs');
const cache = new Map<string, ResourceText | null>();

const ok = (x: unknown): x is ResourceTextLang => {
  const v = x as ResourceTextLang;
  return !!v && typeof v.about === 'string' && Array.isArray(v.for) && Array.isArray(v.can);
};

export function getResourceText(slug: string): ResourceText | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  if (cache.has(slug)) return cache.get(slug) ?? null;
  let v: ResourceText | null = null;
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(DIR, slug + '.json'), 'utf8')) as ResourceText;
    v = { checked: raw.checked, alts: Array.isArray(raw.alts) ? raw.alts.map(String) : [] };
    for (const l of ['uz', 'ru', 'en'] as Lang[]) if (ok(raw[l])) v[l] = raw[l];
  } catch { v = null; }
  cache.set(slug, v);
  return v;
}
