'use client';
// "Kun tartibim" — ePlanner tuzilishi: kunlik odatlar, kun natijasi, tepada ish qo'shish, Ro'yxat/Doska, holat va tur filtri, Fokus taymeri.
// Ishlar ushlab suriladi (telefonda bosib turib). Tartib — massivdagi tartib. Hammasi brauzerda (el_planner_*); kirgan odamda akkaunt bilan tenglashadi (sync.ts).
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { addDays, dayLabel, isLate, REPEATS, setStatus, toDate, wday, ymd, type Repeat, type Task } from '@/lib/planner/core';
import { DatePick, LangCtx, TimeField, useL } from './pickers';
import { CATS, guess } from '@/lib/planner/cats';
import { dayMonth, lowDay, pt, WDS } from '@/lib/planner/i18n';
import type { Lang } from '@/lib/i18n/core';
import { parseBy, PLANNER_EVENT, PLANNER_HABITS, PLANNER_KEY, PLANNER_REMOTE } from '@/lib/planner/use-today';
import { check, getState, start, subscribe, type SyncState } from '@/lib/planner/sync';
import { leave } from '@/lib/account/leave';
import { ACCOUNT_WAYS } from '@/lib/nav-menu';
import Login from './Login';
import Remind, { getPrefs } from './Remind';
import Tour, { TOUR_KEY } from './Tour';
import Gate from '@/components/account/Gate';
import { useLocked } from '@/lib/account/gate';
import { PREFIX } from '@/lib/i18n/core';

const KEY = PLANNER_KEY, KEY_H = PLANNER_HABITS, KEY_V = 'el_planner_view';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const p2 = (n: number) => String(n).padStart(2, '0');

type St = 'new' | 'doing' | 'done';
/** Surib tashlanadigan joy: doska ustuni yoki ro'yxatdagi kun guruhi */
type Drop = St | 'today' | 'next';
type Habit = { id: string; text: string; days: string[] };   // days — bajarilgan kunlar
const COLS: [St, string, string][] = [['new', 'Qilinadigan', "Yangi ishlar shu yerda turadi"], ['doing', 'Jarayonda', 'Boshlagan ishingizni shu yerga suring'], ['done', 'Bajarilgan', 'Tugagan ishni shu yerga suring']];
const stOf = (t: Task): St => t.st === 'done' || t.st === 'doing' ? t.st : 'new';

const catOf = (t: Task) => t.proj && CATS[t.proj] ? t.proj : 'Boshqa';

/** Necha kundan beri ketma-ket (bugun hali qilinmagan bo'lsa, kechagacha) */
const streak = (h: Habit, today: string) => { let d = h.days.includes(today) ? today : addDays(today, -1), n = 0; while (h.days.includes(d)) { n++; d = addDays(d, -1); } return n; };

/** Katalogdagi saytni ishga biriktirish. Qidiruvga faqat shu maydonga yozilgan so'z yuboriladi */
function LinkPicker({ value, onChange }: { value?: Task['link']; onChange: (v?: Task['link']) => void }) {
  const { L } = useL();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ n: string; u: string }[] | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    const ac = new AbortController();
    const tm = setTimeout(() => {
      fetch('/api/yordam?q=' + encodeURIComponent(q.trim()), { signal: ac.signal }).then(r => r.json())
        .then(d => setRes((d.resources || []).slice(0, 4).map((x: { n: string; u: string }) => ({ n: x.n, u: x.u }))))
        .catch(e => { if (e?.name !== 'AbortError') setRes([]); });
    }, 300);
    return () => { clearTimeout(tm); ac.abort(); };
  }, [q]);
  if (value) return <div className="pl-chips"><button type="button" aria-pressed onClick={() => onChange(undefined)}>{L('{n} — olib tashlash', { n: value.n })}</button></div>;
  return <>
    <input id="plLink" className="pl-in" value={q} onChange={e => setQ(e.target.value)} placeholder={L('Sayt nomini yozing: soliq, my.gov.uz')} autoComplete="off" maxLength={60} />
    {res ? <div className="pl-chips">{res.length ? res.map(r => <button key={r.u} type="button" onClick={() => onChange(r)}>{r.n}</button>) : <p>{L('Bunday sayt topilmadi')}</p>}</div> : null}
  </>;
}

/** Bitta shakl: tepada yangi ish uchun, oynada o'zgartirish uchun. "ertaga 15:00" deb yozilsa, kun va vaqt o'zi tanlanadi */
function TaskForm({ task, today, now, onSave, onDelete }: { task?: Task; today: string; now: Date; onSave: (t: Task, st: St) => void; onDelete?: () => void }) {
  const { lang, L } = useL();
  const [title, setTitle] = useState(task?.title || '');
  const [m, setM] = useState<{ cat?: string; date?: string; time?: string; rep?: Repeat | '' }>(task ? { cat: catOf(task), date: task.date || '', time: task.time || '', rep: task.rep || '' } : {});
  const [link, setLink] = useState(task?.link);
  const [pick, setPick] = useState<'' | 'date' | 'time'>('');   // ochiq turgan tanlash paneli
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {   // boshqa joy bosilsa yoki Esc — panel yopiladi (Esc oynaning o'zini yopmaydi)
    if (!pick) return;
    const out = (e: PointerEvent) => {
      const el = e.target as Element, box = el.closest?.('[data-pick]');
      if (!box || !form.current?.contains(box)) { setPick(''); if (!task && !title.trim() && !form.current?.contains(el)) setOn(false); }
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setPick(''); } };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc, true); };
  }, [pick, task, title]);
  const [on, setOn] = useState(!!task);            // yangi ish: tur/kun/vaqt faqat yozish boshlanganda ko'rinadi
  const [st, setSt] = useState<St>(task ? stOf(task) : 'new');
  const p = useMemo(() => task ? null : parseBy(title, now, lang), [task, title, now, lang]);
  const cat = m.cat ?? guess(title, lang) ?? 'Ish', time = m.time ?? p?.time ?? '', rep = m.rep ?? p?.rep ?? '';
  const date = m.date || (m.date === undefined ? p?.date || today : '') || (time || rep ? today : '');   // yangi ish — bugunga; vaqt yoki takror tanlansa ham kun kerak
  const save = () => {
    const name = (p?.title || title).trim();
    if (!name) return;
    onSave({ ...(task || { id: uid(), st: 'new' as const }), title: name, proj: cat, date: date || undefined, time: time || undefined, rep: rep || undefined, link,
      repDay: rep === 'month' ? (task?.date === date && task.repDay) || (m.date === undefined && p?.repDay) || toDate(date).getDate() : undefined }, st);
    if (!task) { setTitle(''); setM({}); setPick(''); }
  };
  const id = task ? 'e' : 'n';
  return (
    <form ref={form} className="pl-form" onSubmit={e => { e.preventDefault(); save(); }} onFocus={() => setOn(true)} onBlur={e => { if (!task && !pick && !title.trim() && !e.currentTarget.contains(e.relatedTarget)) setOn(false); }}>
      <div className="top"><input className="pl-title" value={title} onChange={e => setTitle(e.target.value)} aria-label={L('Ish nomi')} placeholder={L('Nima ish qilishingiz kerak?')} maxLength={160} autoComplete="off" enterKeyHint="done" required />
        {!task ? <button type="submit" className="pl-btn main"><i className="fa-solid fa-plus" aria-hidden="true" /><span>{L("Qo'shish")}</span></button> : null}</div>
      {task ? <div className="seg" role="group" aria-label={L('Holati')}>{COLS.map(([k, n]) => <button key={k} type="button" aria-pressed={st === k} onClick={() => setSt(k)}>{L(n)}</button>)}</div> : null}
      {on ? <div className="pl-opts">
        <label htmlFor={id + 'c'}><span>{L('Turi')}</span><span className="sel"><i className={'fa-solid ' + CATS[cat].icon} aria-hidden="true" /><select id={id + 'c'} value={cat} onChange={e => setM({ ...m, cat: e.target.value })}>{Object.keys(CATS).map(c => <option key={c} value={c}>{L(c)}</option>)}</select></span></label>
        <div className="fld" data-pick><span id={id + 'dl'}>{L('Kuni')}</span><button type="button" aria-labelledby={id + 'dl ' + id + 'd'} id={id + 'd'} aria-expanded={pick === 'date'} onClick={() => setPick(pick === 'date' ? '' : 'date')}><i className="fa-solid fa-calendar-day" aria-hidden="true" /><b>{date ? dayLabel(date, today, lang) : L('Kunsiz')}</b><i className="fa-solid fa-chevron-down" aria-hidden="true" /></button>
          {pick === 'date' ? <DatePick value={date} today={today} onPick={v => { setM(v ? { ...m, date: v } : { ...m, date: '', time: '', rep: '' }); setPick(''); }} /> : null}</div>
        <div className="fld" data-pick><span id={id + 'tl'}>{L('Vaqti')}</span><TimeField id={id + 't'} labelId={id + 'tl'} value={time} from={date === today ? `${p2(now.getHours())}:${p2(now.getMinutes())}` : '09:00'} open={pick === 'time'} setOpen={v => setPick(v ? 'time' : '')} onPick={v => setM(x => ({ ...x, time: v }))} /></div>
        <label htmlFor={id + 'r'}><span>{L('Takrorlash')}</span><span className="sel"><i className="fa-solid fa-rotate" aria-hidden="true" /><select id={id + 'r'} value={rep} onChange={e => setM({ ...m, rep: e.target.value as Repeat | '' })}><option value="">{L('Bir marta')}</option>{(Object.keys(REPEATS) as Repeat[]).map(r => <option key={r} value={r}>{L(REPEATS[r])}</option>)}</select></span></label>
      </div> : null}
      {task ? <>
        <label className="lnk" htmlFor="plLink">{L('Shu ish uchun kerakli sayt')}</label><LinkPicker value={link} onChange={setLink} />
        <div className="pl-end"><button type="button" className="pl-btn del" onClick={onDelete}>{L("O'chirish")}</button><button type="submit" className="pl-btn main">{L('Saqlash')}</button></div>
      </> : null}
    </form>
  );
}

function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const { L } = useL();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="pl-dlg" aria-label={label} onClose={onClose} onMouseDown={e => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="in"><header><h2>{label}</h2><button type="button" aria-label={L('Yopish')} onClick={() => ref.current?.close()}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></header>{children}</div>
    </dialog>
  );
}

const remindLink = (s: SyncState, lang: Lang) => `${s.login}${PREFIX[lang]}/login/?next=${encodeURIComponent(location.origin + location.pathname)}`;

/** Akkaunt oynasi (faqat umumiy akkaunt yoqilmagan saytda): holat va chiqish */
function Account({ s, onClose }: { s: SyncState; onClose: () => void }) {
  const { L, lang } = useL();
  const [err, setErr] = useState(false), [wait, setWait] = useState(false), [wipe, setWipe] = useState(false);
  const out = async () => { setWait(true); setErr(false); if (!(await leave(s.login, wipe))) { setErr(true); setWait(false); } };
  const bad = s.st === 'wait' || s.st === 'full';
  return (
    <Dialog label={L('Akkaunt')} onClose={onClose}>
      <div className="pl-ac">
        <div className="me"><span className="av" aria-hidden="true">{(s.user || '?').trim().slice(0, 1).toUpperCase()}</span>
          <div><b>{s.user}</b><p className={bad ? 'bad' : ''}><i className={'fa-solid ' + (bad ? 'fa-triangle-exclamation' : 'fa-circle-check')} aria-hidden="true" />{bad ? syncText(s, L) : L('Ishlaringiz saqlangan')}</p></div></div>
        <Remind link={remindLink(s, lang)} />
        <label className="ck"><input type="checkbox" checked={wipe} onChange={e => setWipe(e.target.checked)} /><span><b>{L("Chiqqanda ishlarni bu qurilmadan o'chirish")}</b><small>{L("Umumiy kompyuter uchun. Akkauntingizda saqlanib qoladi.")}</small></span></label>
        {err ? <p className="late" role="alert">{L("Aloqa yo'q, oxirgi o'zgarishlar hali saqlanmadi. Keyinroq urinib ko'ring.")}</p> : null}
        <button type="button" className="pl-btn" disabled={wait} onClick={() => void out()}><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{L('Akkauntdan chiqish')}</button>
      </div>
    </Dialog>
  );
}
const syncText = (s: SyncState, L: (uz: string) => string) => !s.on ? L('Reja hozircha faqat shu brauzerda saqlanadi.') : !s.user ? L("Reja faqat shu brauzerda. Kirsangiz, telefon va kompyuterda bir xil ko'rinadi.")
  : s.st === 'wait' ? L("Aloqa yo'q. O'zgarishlar shu brauzerda turibdi, keyin o'zi yuboriladi.") : s.st === 'full' ? L("Ishlar soni juda ko'p, ba'zilari akkauntga saqlanmadi.") : L('Reja akkauntingizda saqlanadi.');
const OFF: SyncState = getState();

export default function Planner({ lang }: { lang: Lang }) {
  return <LangCtx.Provider value={lang}><Board /></LangCtx.Provider>;
}

// Akkaunt yoqilgan saytda kirish umumiy (tepadagi tugma), bu yerda faqat eslatma sozlamasi qoladi
const SHARED = ACCOUNT_WAYS.length > 0;
const NOSUB = () => () => { };

function Board() {
  const { lang, L } = useL(), lock = useLocked(), known = useSyncExternalStore(NOSUB, () => true, () => false);
  const sync = useSyncExternalStore(subscribe, getState, () => OFF), [acc, setAcc] = useState(false);
  const signedIn = useCallback(async () => {
    await check();
    // Birinchi kirish: eslatma sozlamasi darhol ko'rinadi (o'chiq turadi, odam o'zi yoqadi). Keyingi safar oyna yopiladi
    const p = await getPrefs();
    if (!p || p.set || !p.tg) { setAcc(false); setPick(false); }
  }, []);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [view, setView] = useState<'list' | 'board'>('list');
  const [showDone, setShowDone] = useState(false);
  const [filter, setFilter] = useState<'all' | St>('all');
  const [cat, setCat] = useState('');
  const [edit, setEdit] = useState<Task | null>(null);
  const [newHabit, setNewHabit] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [drag, setDrag] = useState<{ t: Task; x: number; y: number; w: number; col: Drop | null; at: string | null; after: boolean } | null>(null);
  // Fokus: end — tugash vaqti (yurayotganda), left — qolgan soniya (to'xtaganda)
  const [fo, setFo] = useState<{ open: boolean; len: number; end: number; left: number }>({ open: false, len: 25, end: 0, left: 1500 });
  const [tick, setTick] = useState(0);
  const box = useRef<HTMLDivElement>(null), audio = useRef<AudioContext | null>(null);
  const dragging = useRef(false), skipClick = useRef(false), stop = useRef<(() => void) | null>(null);

  const today = ymd(now), clock = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
  const get = <T,>(k: string): T[] => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const load = () => { setTasks(get<Task>(KEY)); setHabits(get<Habit>(KEY_H)); };
  useEffect(() => {
    load();
    try { if (localStorage.getItem(KEY_V) === 'board') setView('board'); } catch { /* xotira yopiq */ }
    const tm = setInterval(() => setNow(new Date()), 30_000);
    return () => { clearInterval(tm); stop.current?.(); };
  }, []);
  useEffect(() => {
    const onSt = (e: StorageEvent) => { if (e.key === KEY || e.key === KEY_H) load(); };   // boshqa tabdagi o'zgarish
    // "Orqaga" bilan qaytilganda (bfcache) bosh sahifada qo'shilgan ish ustidan yozib yuborilmasin
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    // Boshqa qurilmadan ish keldi: eski ro'yxatni qaytaradigan "Qaytarish" tugmasi ham yopiladi
    const onRemote = () => { load(); setToast(null); };
    window.addEventListener('storage', onSt); window.addEventListener('pageshow', onShow); window.addEventListener(PLANNER_REMOTE, onRemote);
    start(true);
    return () => { window.removeEventListener(PLANNER_REMOTE, onRemote); window.removeEventListener('storage', onSt); window.removeEventListener('pageshow', onShow); };
  }, []);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), 6000); return () => clearTimeout(x); }, [toast]);
  const ready = !!tasks;
  const [tour, setTour] = useState<'' | 'first' | 'again'>(''), [pick, setPick] = useState(false);   // pick — yo'riqnomadan keyingi tanlov
  useEffect(() => {   // birinchi marta kirgan odamga yo'riqnoma; sahifa chizilib, akkaunt holati bilinguncha biroz kutiladi
    if (lock) return;
    try { if (localStorage.getItem(TOUR_KEY)) return; } catch { return; }
    const x = setTimeout(() => { if (!document.querySelector('dialog[open]')) setTour('first'); }, 900);
    return () => clearTimeout(x);
  }, [lock]);
  const write = () => { setTimeout(() => box.current?.querySelector<HTMLInputElement>('.pl-new .pl-title')?.focus(), 50); };
  const choice = !SHARED && tour === 'first' && sync.on && !sync.user;
  const endTour = () => { setTour(''); if (choice) { setPick(true); setAcc(true); } try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* xotira yopiq */ } };
  useEffect(() => {   // telefonda ish ushlab turilganda sahifa aylanib ketmasin
    const el = box.current;
    if (!el) return;
    const f = (e: TouchEvent) => { if (dragging.current) e.preventDefault(); };
    el.addEventListener('touchmove', f, { passive: false });
    return () => el.removeEventListener('touchmove', f);
  }, [ready]);
  useEffect(() => {
    if (!fo.end) return;
    const x = setInterval(() => {
      if (Date.now() < fo.end) return setTick(Date.now());
      const next = fo.len === 25 ? 5 : 25;
      setFo(f => ({ ...f, end: 0, len: next, left: next * 60 }));
      setToast({ msg: fo.len === 25 ? pt(lang, 'Fokus tugadi. 5 daqiqa dam oling.') : pt(lang, 'Dam olish tugadi. Ishga qaytamiz.') });
      try { const a = audio.current; if (a) { const o = a.createOscillator(), g = a.createGain(); g.gain.value = .15; o.frequency.value = 660; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .5); } } catch { /* ovozsiz */ }
    }, 500);
    return () => clearInterval(x);
  }, [fo.end, fo.len, lang]);
  const sec = fo.end ? Math.max(0, Math.ceil((fo.end - Math.max(tick, Date.now())) / 1000)) : fo.left, mmss = `${p2(Math.floor(sec / 60))}:${p2(sec % 60)}`;

  const list = useMemo(() => tasks || [], [tasks]);
  const put = useCallback((k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new Event(PLANNER_EVENT)); } catch { setToast({ msg: pt(lang, "Brauzer xotirasi to'lgan, saqlanmadi") }); } }, [lang]);
  const save = useCallback((next: Task[], msg?: string, prev?: Task[]) => {
    setTasks(next); setToast(msg ? { msg, undo: prev && (() => { setTasks(prev); put(KEY, prev); setToast(null); }) } : null); put(KEY, next);
  }, [put]);
  const saveH = (next: Habit[], msg?: string) => { const prev = habits; setHabits(next); setToast(msg ? { msg, undo: () => { setHabits(prev); put(KEY_H, prev); setToast(null); } } : null); put(KEY_H, next); };
  const pickView = (v: 'list' | 'board') => { setView(v); try { localStorage.setItem(KEY_V, v); } catch { /* xotira yopiq */ } };

  const status = (t: Task, st: St) => {
    const next = setStatus(list, t.id, st, today, uid());
    const again = st === 'done' && t.rep ? next.find(x => x.id === next.find(y => y.id === t.id)?.nextId) : null;
    return { next, msg: st === 'done' ? again?.date ? L('Bajarildi. Keyingi safar: {d}', { d: lowDay(dayLabel(again.date, today, lang), lang) }) : L('Bajarildi, barakalla!') : st === 'doing' ? L('Ish boshlandi') : L('Qilinadigan ishlarga qaytdi') };
  };
  const setSt = (t: Task, st: St) => { const r = status(t, st); save(r.next, r.msg, list); };
  const drop = (t: Task, to: Drop | null, at: string | null, after: boolean) => {
    const day = to === 'today' || to === 'next', col: St | null = day ? (t.st === 'done' ? 'new' : null) : to as St | null;
    const r = col && col !== stOf(t) ? status(t, col) : null;
    let next = r ? r.next : list, msg = r?.msg;
    if (day && (r || grpOf(t) !== to)) {   // boshqa guruhga surildi — kuni o'zgaradi
      const date = to === 'today' ? today : addDays(today, 1);
      next = next.map(x => x.id === t.id ? { ...x, date, time: to === 'today' && x.time && x.time < clock ? undefined : x.time } : x);
      msg = to === 'today' ? L("Bugunga ko'chirildi") : L("Ertaga ko'chirildi");
    }
    if (at && at !== t.id) {
      const me = next.find(x => x.id === t.id)!, rest = next.filter(x => x.id !== t.id), i = rest.findIndex(x => x.id === at);
      if (i >= 0) next = [...rest.slice(0, i + +after), me, ...rest.slice(i + +after)];
    }
    if (next !== list) save(next, msg, list);
  };
  const grpOf = (t: Task): Drop => t.st === 'done' ? 'done' : t.date && t.date <= today ? 'today' : 'next';
  const dropRef = useRef(drop);
  useEffect(() => { dropRef.current = drop; });

  /** Surish: sichqonchada darhol, telefonda ishni bosib turgandan keyin boshlanadi. Chetga yaqinlashsa sahifa o'zi suriladi */
  const grab = (e: React.PointerEvent<HTMLElement>, t: Task) => {
    if (e.button || !e.isPrimary || (e.target as Element).closest('.pl-ck,.pl-stb,a')) return;
    stop.current?.();
    const w = e.currentTarget.offsetWidth, x0 = e.clientX, y0 = e.clientY, id = e.pointerId, touch = e.pointerType !== 'mouse';
    let timer = 0, raf = 0, x = x0, y = y0, to: { col: Drop | null; at: string | null; after: boolean } | null = null;
    skipClick.current = false;
    const look = () => {
      const el = document.elementFromPoint(x, y), it = el?.closest<HTMLElement>('[data-id]'), col = el?.closest<HTMLElement>('[data-col]')?.dataset.col as Drop | undefined, r = it?.getBoundingClientRect();
      to = col || it ? { col: col || null, at: it?.dataset.id || null, after: !!r && y > r.top + r.height / 2 } : null;
      setDrag({ t, x, y, w, col: to?.col || null, at: to?.at || null, after: !!to?.after });
    };
    const roll = () => {
      const bar = document.querySelector<HTMLElement>('.pl-drop'), low = innerHeight - (bar?.offsetHeight || 0);
      const v = y < 90 ? -9 : y > low - 70 && y < low ? 9 : 0;
      if (v) { window.scrollBy(0, v); look(); }
      raf = requestAnimationFrame(roll);
    };
    const start = () => { dragging.current = true; skipClick.current = true; if (touch) navigator.vibrate?.(15); look(); raf = requestAnimationFrame(roll); };
    const mv = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      x = ev.clientX; y = ev.clientY;
      if (dragging.current) return look();
      const far = Math.hypot(x - x0, y - y0);
      if (touch) { if (far > 10) end(); } else if (far > 6) start();
    };
    const end = () => {
      clearTimeout(timer); cancelAnimationFrame(raf); dragging.current = false; stop.current = null; setDrag(null);
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', end); window.removeEventListener('keydown', esc);
    };
    const up = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const go = dragging.current ? to : null; end(); if (go) dropRef.current(t, go.col, go.at, go.after); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') end(); };
    if (touch) timer = window.setTimeout(start, 260);
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', end); window.addEventListener('keydown', esc);
    stop.current = end;
  };


  // Server chizgan birinchi ko'rinish to'liq tuzilishda: xotira o'qilguncha ro'yxat o'rnida kulrang qatorlar (sahifa sakramaydi).
  // Sana ham faqat brauzerda yoziladi — statik sahifadagi sana eskirib qoladi
  const doneT = list.filter(t => t.st === 'done' && t.doneAt === today).length, allT = doneT + list.filter(t => t.st !== 'done' && t.date && t.date <= today).length, pct = allT ? Math.round(doneT / allT * 100) : 0;
  const byCat = cat ? list.filter(t => catOf(t) === cat) : list, used = Object.keys(CATS).filter(c => c === cat || list.some(t => catOf(t) === c));
  const rows = filter === 'all' || view === 'board' ? byCat : byCat.filter(t => stOf(t) === filter);

  const meta = (t: Task) => { const late = isLate(t, today, clock); return (
    <span className="m"><span><i className={'fa-solid ' + CATS[catOf(t)].icon} aria-hidden="true" />{L(catOf(t))}</span>
      {t.date ? <span className={late ? 'late' : undefined}><i className="fa-solid fa-calendar-day" aria-hidden="true" />{dayLabel(t.date, today, lang)}{t.time ? `, ${t.time}` : ''}{late ? ' · ' + L('kechikdi') : ''}</span> : null}
      {t.rep ? <span><i className="fa-solid fa-rotate" aria-hidden="true" />{L(REPEATS[t.rep])}</span> : null}
      {view === 'list' && t.st === 'doing' ? <span className="dg">{L('Jarayonda')}</span> : null}</span>); };
  const item = (t: Task) => { const s = stOf(t); return (
    <li key={t.id} data-id={t.id} className={`pl-it s-${s}` + (drag?.t.id === t.id ? ' gone' : drag?.at === t.id ? drag.after ? ' aft' : ' bef' : '')} onPointerDown={e => grab(e, t)} onContextMenu={e => { if (dragging.current) e.preventDefault(); }}>
      <i className="fa-solid fa-grip-vertical gr" aria-hidden="true" />
      <button type="button" className="pl-ck" role="checkbox" aria-checked={s === 'done'} aria-label={L('{n}: bajarildi', { n: t.title })} title={s === 'done' ? L('Qaytarish') : L('Bajardim')} onClick={() => setSt(t, s === 'done' ? 'new' : 'done')}><i className="fa-solid fa-check" aria-hidden="true" /></button>
      <button type="button" className="pl-t" title={L("O'zgartirish")} onClick={() => { if (skipClick.current) { skipClick.current = false; return; } setEdit(t); }}><b>{t.title}</b>{meta(t)}</button>
      {t.link && s !== 'done' ? <a href={t.link.u} target="_blank" rel="noopener" draggable={false}>{t.link.n}<i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></a> : null}
      {view === 'list' && s !== 'done' ? <button type="button" className={'pl-stb' + (s === 'doing' ? ' on' : '')} title={s === 'doing' ? L("To'xtatib qo'yish") : undefined} onClick={() => setSt(t, s === 'doing' ? 'new' : 'doing')}>{s === 'doing' ? L('Jarayonda') : L('Boshlash')}</button> : null}
    </li>); };

  // Server kim kirganini bilmaydi: ikkala ko'rinish ham chiziladi, qaysi biri ko'rinishini <html> klassi birinchi kadrdayoq hal qiladi (miltillamaydi)
  const gate = SHARED && (lock || !known) ? <div key="gate" className={known ? undefined : 'el-out'}><Gate lang={lang} kind="plan" /></div> : null;
  if (lock) return <>{gate}</>;
  return (<>{gate}
    <div key="pl" className={'pl' + (SHARED && !known ? ' el-in' : '')} ref={box}>
      <header className="pl-hi">
        <div><h1>{L('Kun tartibim')}</h1><p className="lead">{ready ? `${WDS[lang][wday(today)]}, ${dayMonth(now, lang)}` : '\u00a0'}</p></div>
        <div className="acts">
          <button type="button" className="pl-btn hp" aria-label={L('Qanday ishlaydi?')} title={L('Qanday ishlaydi?')} onClick={() => setTour('again')}><i className="fa-solid fa-circle-question" aria-hidden="true" /></button>
          <button type="button" className={'pl-btn' + (fo.end ? ' run' : '')} onClick={() => setFo({ ...fo, open: true })}><i className="fa-solid fa-stopwatch" aria-hidden="true" />{fo.end ? mmss : L('Fokus')}</button>
          {SHARED ? sync.user ? <button type="button" className="pl-btn" onClick={() => setAcc(true)}><i className="fa-solid fa-bell" aria-hidden="true" />{L('Eslatma')}</button> : null
            : sync.on ? sync.user ? <button type="button" className="pl-btn who" onClick={() => setAcc(true)}><i className={'fa-solid ' + (sync.st === 'wait' || sync.st === 'full' ? 'fa-triangle-exclamation' : 'fa-circle-user')} aria-hidden="true" /><span>{sync.user}</span></button>
            : <button type="button" className="pl-btn" onClick={() => setAcc(true)}><i className="fa-solid fa-circle-user" aria-hidden="true" />{L('Kirish')}</button> : null}
        </div>
      </header>

      <section className="pl-hab" aria-label={L('Kunlik odatlar')}>
        <h2>{L('Kunlik odatlar')}</h2>
        <ul>
          {!ready ? <li className="pl-sk" aria-hidden="true" /> : null}
          {habits.map(h => { const on = h.days.includes(today), n = streak(h, today); return (
            <li key={h.id} className={on ? 'on' : undefined}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => saveH(habits.map(x => x.id === h.id ? { ...x, days: on ? x.days.filter(d => d !== today) : [today, ...x.days].slice(0, 400) } : x))}><i className="fa-solid fa-check" aria-hidden="true" /><span><b>{h.text}</b><small>{n ? L('{n} kun ketma-ket', { n }) : L('Bugun boshlang')}</small></span></button>
              <button type="button" className="x" aria-label={L("{n}: odatni o'chirish", { n: h.text })} title={L("O'chirish")} onClick={() => saveH(habits.filter(x => x.id !== h.id), L("Odat o'chirildi"))}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
            </li>); })}
          <li className="add">{newHabit === null ? <button type="button" onClick={() => setNewHabit('')}><i className="fa-solid fa-plus" aria-hidden="true" />{L("Odat qo'shish")}</button> : (
            <form onSubmit={e => { e.preventDefault(); const text = newHabit.trim(); if (text) saveH([...habits, { id: uid(), text, days: [] }]); setNewHabit(null); }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && !newHabit.trim()) setNewHabit(null); }}>
              <input value={newHabit} onChange={e => setNewHabit(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setNewHabit(null); }} aria-label={L('Yangi odat')} placeholder={L("Masalan: kitob o'qish")} maxLength={50} autoFocus /><button type="submit" className="pl-btn main">{L("Qo'shish")}</button>
            </form>)}</li>
        </ul>
      </section>

      <section className="card pl-new">
        <TaskForm today={today} now={now} onSave={t => save([t, ...list], `${L("Qo'shildi")}${t.date ? ': ' + lowDay(dayLabel(t.date, today, lang), lang) + (t.time ? `, ${t.time}` : '') : ''}`, list)} />
      </section>

      <div className="pl-day"><p><b>{!ready ? '\u00a0' : allT ? L('Bugungi {a} ishdan {n} tasi bajarildi', { a: allT, n: doneT }) : L('Bugunga ish yozilmagan')}</b><span>{ready ? pct + '%' : ''}</span></p><div role="progressbar" aria-label={L('Bugungi natija')} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + '%' }} /></div></div>

      <div className="pl-bar">
        <div className="seg" role="group" aria-label={L("Ko'rinish")}><button type="button" aria-pressed={view === 'list'} onClick={() => pickView('list')}><i className="fa-solid fa-list" aria-hidden="true" />{L("Ro'yxat")}</button><button type="button" aria-pressed={view === 'board'} onClick={() => pickView('board')}><i className="fa-solid fa-table-columns" aria-hidden="true" />{L('Doska')}</button></div>
        {view === 'list' ? <div className="flt" role="group" aria-label={L('Holati')}>{([['all', 'Barchasi'], ...COLS] as [string, string][]).map(([k, n]) => <button key={k} type="button" className={'g-chip' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k as 'all' | St)}>{L(n)}<em>{!ready ? '–' : k === 'all' ? byCat.length : byCat.filter(t => stOf(t) === k).length}</em></button>)}</div> : null}
        {used.length > 1 ? <span className="sel ct"><i className={'fa-solid ' + (cat ? CATS[cat].icon : 'fa-filter')} aria-hidden="true" /><select aria-label={L('Ish turi')} value={cat} onChange={e => setCat(e.target.value)}><option value="">{L('Turlar')}</option>{used.map(c => <option key={c} value={c}>{L(c)}</option>)}</select></span> : null}
      </div>

      {!ready ? <div className="pl-list" aria-hidden="true"><div className="pl-grp"><h2><i className="ic-box fa-solid fa-sun" />{L('Bugun')}</h2>{[0, 1, 2].map(i => <div key={i} className="pl-it pl-sk" />)}</div></div> : !list.length ? (
        <div className="pl-none card"><h3>{L("Hozircha ish yo'q")}</h3><p>{L('Yuqoridagi maydonga birinchi ishingizni yozing.')}</p></div>
      ) : view === 'list' ? (
        filter !== 'all' ? (rows.length ? <ul className={'pl-list' + (drag ? ' drag' : '')}>{rows.map(item)}</ul> : <p className="pl-none card">{L("Bu bo'limda ish yo'q.")}</p>) : (
          <div className={'pl-list' + (drag ? ' drag' : '')}>{([['today', L('Bugun'), L("Bugunga ish yo'q")], ['next', L('Keyingi kunlar'), L("Keyingi kunlarga ish yo'q")], ['done', L('Bajarilgan'), '']] as [Drop, string, string][]).map(([g, name, empty]) => {
            const r = rows.filter(t => grpOf(t) === g), fold = g === 'done';
            if (fold && !r.length && !drag) return null;
            return <section key={g} data-col={g} className={'pl-grp' + (drag?.col === g && grpOf(drag.t) !== g ? ' over' : '')} aria-label={name}>
              <h2>{fold ? <button type="button" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}><i className="fa-solid fa-chevron-right" aria-hidden="true" />{name}<span>{r.length}</span></button> : <><i className={'ic-box fa-solid ' + (g === 'today' ? 'fa-sun' : 'fa-calendar-days')} aria-hidden="true" />{name}<span>{r.length || ''}</span></>}</h2>
              {fold && !showDone ? null : r.length ? <ul>{r.map(item)}</ul> : empty ? <p>{empty}</p> : null}</section>; })}</div>)
      ) : (
        <div className={'pl-board' + (drag ? ' drag' : '')}>{COLS.map(([c, name, empty]) => { const r = rows.filter(t => stOf(t) === c); return (
          <section key={c} data-col={c} className={`pl-col c-${c}` + (drag?.col === c && stOf(drag.t) !== c ? ' over' : '')} aria-label={L(name)}><h2><i aria-hidden="true" />{L(name)}<span>{r.length}</span></h2>{r.length ? <ul>{r.map(item)}</ul> : <p>{L(empty)}</p>}</section>); })}</div>
      )}

      <p className="pl-note">{!ready ? '\u00a0' : syncText(sync, L)}</p>

      {drag ? <>
        <div className="pl-ghost" style={{ width: drag.w, left: drag.x, top: drag.y }}><b>{drag.t.title}</b></div>
        {view === 'board' ? <div className="pl-drop" aria-hidden="true">{COLS.map(([c, n]) => <span key={c} data-col={c} className={(drag.col === c ? 'over' : '') + (stOf(drag.t) === c ? ' me' : '')}>{L(n)}</span>)}</div> : null}
      </> : null}
      {edit ? <Dialog key={edit.id} label={L("Ishni o'zgartirish")} onClose={() => setEdit(null)}><TaskForm task={edit} today={today} now={now}
        onDelete={() => { save(list.filter(x => x.id !== edit.id), L("O'chirildi"), list); setEdit(null); }} onSave={(t, st) => { const put = list.map(x => x.id === t.id ? t : x); save(st === stOf(t) ? put : setStatus(put, t.id, st, today, uid()), L('Saqlandi'), list); setEdit(null); }} /></Dialog> : null}
      {fo.open ? <Dialog label={L('Fokus taymeri')} onClose={() => setFo(f => ({ ...f, open: false }))}>
        <div className="pl-fo">
          <div className="seg" role="group" aria-label={L('Rejim')}>{[[25, 'Ishlash, 25 daqiqa'], [5, 'Dam olish, 5 daqiqa']].map(([n, l]) => <button key={n} type="button" aria-pressed={fo.len === n} onClick={() => setFo({ ...fo, len: n as number, end: 0, left: (n as number) * 60 })}>{L(l as string)}</button>)}</div>
          <div className="o"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" /><circle className="v" cx="100" cy="100" r="90" pathLength={100} strokeDasharray={`${sec / (fo.len * 60) * 100} 100`} /></svg><b role="timer">{mmss}</b></div>
          <div className="pl-end"><button type="button" className="pl-btn" onClick={() => setFo({ ...fo, end: 0, left: fo.len * 60 })}>{L('Boshidan')}</button>
            <button type="button" className="pl-btn main" onClick={() => { if (fo.end) return setFo({ ...fo, end: 0, left: sec }); try { audio.current ||= new AudioContext(); void audio.current.resume(); } catch { /* ovozsiz */ } setFo({ ...fo, end: Date.now() + sec * 1000 }); }}>{fo.end ? L("To'xtatish") : L('Boshlash')}</button></div>
          <p>{L('Oynani yopsangiz ham vaqt davom etadi.')}</p>
        </div></Dialog> : null}
      {tour ? <Dialog label={L('Qanday ishlaydi?')} onClose={endTour}><Tour bell={sync.on} choice={choice} onLogin={!SHARED && sync.on && !sync.user ? () => { endTour(); setAcc(true); } : undefined}
        onEnd={() => { endTour(); if (!choice) write(); }} /></Dialog> : null}
      {acc && SHARED ? <Dialog label={L('Telegram eslatmasi')} onClose={() => setAcc(false)}><Remind link={remindLink(sync, lang)} /></Dialog> : null}
      {acc && !SHARED ? sync.user ? <Account s={sync} onClose={() => { setAcc(false); setPick(false); }} /> : <Dialog label={L(pick ? 'Qanday davom etasiz?' : 'Telegram orqali kirish')} onClose={() => { setAcc(false); setPick(false); }}><Login login={sync.login} prefix={PREFIX[lang]} onDone={signedIn}
        onLocal={pick ? () => { setAcc(false); setPick(false); write(); } : undefined} /></Dialog> : null}
      {toast ? <div className="pl-toast" role="status"><span>{toast.msg}</span>{toast.undo ? <button type="button" onClick={toast.undo}>{L('Qaytarish')}</button> : null}</div> : null}
    </div></>
  );
}
