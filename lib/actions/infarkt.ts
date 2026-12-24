'use server';
// Hikoya-o'yin natijalari — faqat admin sessiyasi bilan
import { requireAdmin } from '@/lib/server/admin-session';
import { deleteInfarkt, infarktOn, listInfarkt } from '@/lib/server/infarkt';

export async function infarktList() { await requireAdmin(); if (!infarktOn()) return []; return (await listInfarkt()).map(({ javoblar: _, ...r }) => r); }
export async function infarktDelete(id: string) {
  await requireAdmin();
  if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) throw new Error("Noto'g'ri ID");
  await deleteInfarkt(id);
}
