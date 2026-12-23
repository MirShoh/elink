// "Kun tartibim" (planner) mantig'i — sof funksiyalar: sana hisoblari, tez yozilgan matnni tushunish, takrorlanish, guruhlash.
// Brauzer ham, server ham, sinov ham shu faylni ishlatadi (React va xotiradan mustaqil).

import type { Lang } from '@/lib/i18n/core';
import { dayMonth, MONS, pt, WDS } from './i18n';

export type Status = 'new' | 'doing' | 'done';
export type Repeat = 'day' | 'work' | 'week' | 'month';
export type Task = {
  id: string;
  title: string;
  /** YYYY-MM-DD; yo'q — muddatsiz */
  date?: string;
  /** HH:MM */
  time?: string;
  imp?: boolean;
  st: Status;
  rep?: Repeat;
  /** Oylik takrorlanishda asl kun (31-sana qisqa oyda siljib qolmasin) */
  repDay?: number;
  proj?: string;
  note?: string;
  link?: { n: string; u: string };
  /** Muddatdan necha daqiqa oldin eslatish */
  remind?: number;
  doneAt?: string;
  /** Takroriy ish bajarilganda yaratilgan keyingi nusxa (bekor qilinsa o'chirish uchun) */
  nextId?: string;
  demo?: boolean;
};

const p2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const toDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
/** 0 = dushanba … 6 = yakshanba */
export const wday = (s: string) => (toDate(s).getDay() + 6) % 7;
export const weekStart = (s: string) => addDays(s, -wday(s));
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

const WD = WDS.uz, MON = MONS.uz;   // tez yozilgan matn (o'zbekcha) uchun
export const REPEATS: Record<Repeat, string> = { day: 'Har kuni', work: 'Har ish kuni', week: 'Har hafta', month: 'Har oy' };

export const dayLabel = (s: string, today: string, lang: Lang = 'uz') => {
  const n = daysBetween(today, s);
  if (n === 0) return pt(lang, 'Bugun');
  if (n === 1) return pt(lang, 'Ertaga');
  if (n === -1) return pt(lang, 'Kecha');
  const d = toDate(s);
  const base = dayMonth(d, lang);
  return n > 1 && n < 7 ? `${WDS[lang][wday(s)]}, ${base}` : d.getFullYear() === toDate(today).getFullYear() ? base : `${base} ${d.getFullYear()}`;
};

export const monthDay = (y: number, m: number, day: number) => ymd(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));

/** Takroriy ishning keyingi sanasi: albatta bugundan keyin (o'tkazib yuborilgan kunlar uchun uyum hosil bo'lmaydi) */
export function nextDate(t: Pick<Task, 'date' | 'rep' | 'repDay'>, today: string): string {
  const from = t.date && t.date > today ? t.date : today;
  if (t.rep === 'day') return addDays(from, 1);
  if (t.rep === 'work') { let d = addDays(from, 1); while (wday(d) > 4) d = addDays(d, 1); return d; }
  if (t.rep === 'week') { let d = t.date || today; do d = addDays(d, 7); while (d <= today); return d; }
  const base = toDate(t.date || today), day = t.repDay || base.getDate();
  let i = 1, d = monthDay(base.getFullYear(), base.getMonth() + i, day);
  while (d <= today) d = monthDay(base.getFullYear(), base.getMonth() + ++i, day);
  return d;
}

export type Parsed = Pick<Task, 'title' | 'date' | 'time' | 'imp' | 'rep' | 'repDay' | 'proj'>;

// So'z chegarasi: o'zbekcha tutuq belgilari ham harf hisoblanadi
const L = "(?<![\\p{L}\\p{N}'])", R = "(?![\\p{L}\\p{N}'])";
const SUF = "(?:gacha|ga|da|dan|ning)?";
const re = (s: string) => new RegExp(L + s + R, 'iu');
const WDR = WD.map(w => w.toLowerCase()).join('|');
const MONR = MON.join('|');

/** "Hisobot ertaga 15:00 #Moliya !" → sarlavha, sana, vaqt, loyiha, muhimlik. Tushunilmagan so'zlar sarlavhada qoladi */
export function parseQuick(src: string, now = new Date()): Parsed {
  let s = ' ' + src.replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  const today = ymd(now);
  const out: Parsed = { title: '' };
  const take = (r: RegExp, fn: (m: RegExpExecArray) => boolean | void) => {
    const m = r.exec(s);
    if (!m || fn(m) === false) return false;
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return true;
  };
  const onWday = (i: number) => { const n = (i - wday(today) + 7) % 7; return addDays(today, n); };

  take(/(?<=\s)#([\p{L}\p{N}'_-]{1,30})/u, m => { out.proj = m[1].replace(/_/g, ' '); });
  take(/(?<=\s)!+(?=\s)|!+(?=\s*$)/u, () => { out.imp = true; });

  // Takrorlanish
  take(re('har ish kuni(?:da)?'), () => { out.rep = 'work'; out.date = wday(today) > 4 ? onWday(0) : today; })
    || take(re('har kuni'), () => { out.rep = 'day'; out.date = today; })
    || take(re(`har (?:hafta )?(${WDR})(?: kuni)?${SUF}`), m => { out.rep = 'week'; out.date = onWday(WD.findIndex(w => w.toLowerCase() === m[1].toLowerCase())); })
    || take(re("har oy(?:ning|da)? (\\d{1,2})(?:-?(?:sanasi|kuni|si)?(?:da|gacha)?)"), m => {
      const d = +m[1]; if (d < 1 || d > 31) return false;
      out.rep = 'month'; out.repDay = d;
      const x = monthDay(now.getFullYear(), now.getMonth(), d);
      out.date = x >= today ? x : monthDay(now.getFullYear(), now.getMonth() + 1, d);
    })
    || take(re('har hafta'), () => { out.rep = 'week'; out.date = today; })
    || take(re('har oy(?:da)?'), () => { out.rep = 'month'; out.date = today; out.repDay = now.getDate(); });

  // "2 soatdan keyin", "30 daqiqadan keyin"
  take(re('(\\d{1,3}) (soat|daqiqa|minut)dan (?:keyin|so\'ng)'), m => {
    const d = new Date(now.getTime() + +m[1] * (m[2].toLowerCase() === 'soat' ? 60 : 1) * 60000);
    out.date = ymd(d); out.time = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  });

  // Sana
  if (!out.date) {
    take(re(`bugun${SUF}`), () => { out.date = today; })
      || take(re(`ertaga(?:gacha)?`), () => { out.date = addDays(today, 1); })
      || take(re(`indin(?:ga|gacha)?`), () => { out.date = addDays(today, 2); })
      || take(re('(\\d{1,2}) kundan (?:keyin|so\'ng)'), m => { out.date = addDays(today, +m[1]); })
      || take(re(`(\\d{1,2})[- ]?(${MONR})${SUF}`), m => {
        const d = +m[1], mo = MON.indexOf(m[2].toLowerCase());
        if (d < 1 || d > new Date(now.getFullYear(), mo + 1, 0).getDate()) return false;
        const x = monthDay(now.getFullYear(), mo, d);
        out.date = x >= today ? x : monthDay(now.getFullYear() + 1, mo, d);
      })
      || take(re(`(\\d{1,2})\\.(\\d{2})(?:\\.(\\d{4}))?${SUF}`), m => {
        const d = +m[1], mo = +m[2] - 1, y = m[3] ? +m[3] : now.getFullYear();
        if (mo < 0 || mo > 11 || d < 1 || d > new Date(y, mo + 1, 0).getDate()) return false;
        const x = monthDay(y, mo, d);
        out.date = m[3] || x >= today ? x : monthDay(y + 1, mo, d);
      })
      || take(re(`(?:keyingi|kelasi) (${WDR})(?: kuni)?${SUF}`), m => { out.date = addDays(weekStart(today), 7 + WD.findIndex(w => w.toLowerCase() === m[1].toLowerCase())); })
      || take(re(`(${WDR})(?: kuni)?${SUF}`), m => { out.date = onWday(WD.findIndex(w => w.toLowerCase() === m[1].toLowerCase())); });
  }

  // Vaqt
  if (!out.time) {
    const set = (h: number, mi: number) => { if (h > 23 || mi > 59) return false; out.time = `${p2(h)}:${p2(mi)}`; };
    take(re('(?:soat )?(\\d{1,2}):(\\d{2})(?:[- ]?(?:gacha|da|ga|dan))?'), m => set(+m[1], +m[2]))
      || take(re('soat (\\d{1,2})(?:[- ]?(?:gacha|da|ga|dan))?'), m => set(+m[1], 0));
    // Faqat vaqt yozilsa: bugun, vaqti o'tgan bo'lsa — ertaga
    if (out.time && !out.date) {
      const cur = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
      out.date = out.time > cur ? today : addDays(today, 1);
    }
  }

  const t = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,.;:–—-]+|[\s,;:–—-]+$/g, '').trim();
  out.title = t ? t[0].toUpperCase() + t.slice(1) : '';
  return out;
}

export const byTime = (a: Task, b: Task) =>
  (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '99').localeCompare(b.time || '99') || Number(!!b.imp) - Number(!!a.imp) || a.title.localeCompare(b.title);

/** Muddati o'tganmi: kuni o'tgan yoki bugungi vaqti o'tgan */
export const isLate = (t: Task, today: string, clock: string) =>
  t.st !== 'done' && !!t.date && (t.date < today || (t.date === today && !!t.time && t.time < clock));

export function groupToday(tasks: Task[], today: string) {
  const open = tasks.filter(t => t.st !== 'done').sort(byTime);
  return {
    late: open.filter(t => t.date && t.date < today),
    top: open.filter(t => t.date === today && t.imp),
    rest: open.filter(t => t.date === today && !t.imp),
    undated: open.filter(t => !t.date),
    done: tasks.filter(t => t.st === 'done' && t.doneAt === today),
  };
}

/** Holatni o'zgartirish; takroriy ish bajarilsa — keyingisi qo'shiladi, bekor qilinsa — o'sha nusxa olib tashlanadi */
export function setStatus(tasks: Task[], id: string, st: Status, today: string, newId: string): Task[] {
  const t = tasks.find(x => x.id === id);
  if (!t || t.st === st) return tasks;
  if (st === 'done') {
    const next = t.rep ? { ...t, id: newId, st: 'new' as Status, date: nextDate(t, today), doneAt: undefined, nextId: undefined } : null;
    const list = tasks.map(x => x.id === id ? { ...x, st, doneAt: today, nextId: next?.id } : x);
    return next ? [...list, next] : list;
  }
  return tasks.filter(x => !(t.nextId && x.id === t.nextId && x.st !== 'done'))
    .map(x => x.id === id ? { ...x, st, doneAt: undefined, nextId: undefined } : x);
}
