'use client';
// "Kun tartibim"dan bugungi qolgan ishlar — menyudagi son va bosh sahifadagi qator uchun. Faqat shu brauzer xotirasidan o'qiydi.
import { useEffect, useState } from 'react';
import { dayLabel, isLate, parseQuick, setStatus, ymd, type Task } from './core';
import { guess } from './cats';
import { parseIntl } from './parse-intl';
import type { Lang } from '@/lib/i18n/core';

export const parseBy = (text: string, now: Date, lang: Lang) => lang === 'uz' ? parseQuick(text, now) : parseIntl(text, now, lang);

export const PLANNER_KEY = 'el_planner_v1', PLANNER_HABITS = 'el_planner_habits_v1';
/** Akkaunt bilan tenglash holati (faqat kirgan odamda bor) va "boshqa qurilmadan yangi ish keldi" hodisasi */
export const PLANNER_SYNC = 'el_planner_sync_v1', PLANNER_REMOTE = 'el-planner-remote';
/** Reja o'zgarganda shu oynaning o'zidagi menyu sonini yangilash ("storage" hodisasi faqat boshqa tablarga boradi) */
export const PLANNER_EVENT = 'el-planner';

export type Today = { left: number; late: number; done: number; list: { id: string; title: string; time?: string; late: boolean }[] };
const NONE: Today = { left: 0, late: 0, done: 0, list: [] };

function readToday(): Today {
  try {
    const all = JSON.parse(localStorage.getItem(PLANNER_KEY) || '[]') as Task[];
    if (!Array.isArray(all)) return NONE;
    const d = new Date(), today = ymd(d), clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const open = all.filter(t => t.st !== 'done' && t.date && t.date <= today), late = open.filter(t => isLate(t, today, clock));
    // Tartib: vaqti kelayotganlar (vaqti bo'yicha), keyin vaqtsizlar, oxirida kechikkanlar — ularning soni alohida yoziladi
    const rank = (t: Task) => late.includes(t) ? 2 : t.time ? 0 : 1;
    const list = [...open].sort((a, b) => rank(a) - rank(b) || (a.time || '').localeCompare(b.time || '')).slice(0, 6)
      .map(t => ({ id: t.id, title: t.title, time: t.date === today ? t.time : undefined, late: late.includes(t) }));
    return { left: open.length, late: late.length, done: all.filter(t => t.st === 'done' && t.date === today).length, list };
  } catch { return NONE; }
}

const readAll = (): Task[] => { try { const a = JSON.parse(localStorage.getItem(PLANNER_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const write = (a: Task[]) => { try { localStorage.setItem(PLANNER_KEY, JSON.stringify(a)); window.dispatchEvent(new Event(PLANNER_EVENT)); return true; } catch { return false; } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Bosh sahifadan tez qo'shish: "Hisobot 18:00", "ertaga dori olish". Qaytaradi: qaysi kunga yozilgani ("Bugun, 18:00") */
export function quickAdd(text: string, lang: Lang = 'uz'): string | null {
  const p = parseBy(text, new Date(), lang), title = (p.title || text).trim(), today = ymd(new Date());
  if (!title) return null;
  const t: Task = { id: uid(), st: 'new', title, proj: guess(title, lang) || 'Ish', date: p.date || today, time: p.time, rep: p.rep, repDay: p.repDay };
  return write([t, ...readAll()]) ? dayLabel(t.date!, today, lang) + (t.time ? ', ' + t.time : '') : null;
}
/** Bajarildi. Qaytaradi: bekor qilish funksiyasi */
export function quickDone(id: string): () => void {
  const prev = readAll();
  write(setStatus(prev, id, 'done', ymd(new Date()), uid()));
  return () => { write(prev); };
}

export function useToday(): Today {
  const [v, setV] = useState(NONE);   // server bilan bir xil: avval bo'sh
  useEffect(() => {
    const f = () => setV(readToday());
    f();
    const tm = setInterval(f, 60_000);
    try { if (localStorage.getItem(PLANNER_SYNC)) void import('./sync').then(m => m.start(false)); } catch { /* xotira yopiq */ }
    window.addEventListener('storage', f); window.addEventListener(PLANNER_EVENT, f); window.addEventListener('pageshow', f);
    return () => { clearInterval(tm); window.removeEventListener('storage', f); window.removeEventListener(PLANNER_EVENT, f); window.removeEventListener('pageshow', f); };
  }, []);
  return v;
}
