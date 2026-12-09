// Sahifalarni build paytida oldindan tayyorlash faqat baza ulangan bo'lsa.
// Serverda image Docker ichida quriladi va u yerda baza yo'q: oldindan tayyorlangan sahifalar asl data.js bilan
// (admin qo'shgan/o'chirgan resurslarsiz, ko'rishlar sonisiz) chizilib, bir kungacha shunday qolardi, brauzer esa
// /catalog-data/ dan bazali katalogni olib boshqa son chizardi (React #418 xatosi, sahifa "sakrashi").
// Bo'sh ro'yxat = sahifa birinchi so'rovda bazadan chiziladi va keshlanadi (ISR), keyingilari keshdan.
import 'server-only';
import { supabaseConfigured } from './supabase';

export async function prebuildParams<T>(list: () => T[] | Promise<T[]>): Promise<T[]> {
  return supabaseConfigured() ? await list() : [];
}
