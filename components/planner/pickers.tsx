'use client';
// Kun va vaqtni tanlash (brauzerning sana/soat maydoni o'rniga). Ikkalasi ham o'z maydoni tagida ochiladi.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { addDays, dayLabel, toDate, wday, ymd } from '@/lib/planner/core';
import { MONS_H, pt, WDS, WDS_S } from '@/lib/planner/i18n';
import type { Lang } from '@/lib/i18n/core';

export const LangCtx = createContext<Lang>('uz');
/** L("o'zbekcha matn", {qiymatlar}) — sahifa tilidagi matn */
export const useL = () => { const lang = useContext(LangCtx); return { lang, L: (uz: string, v?: Record<string, string | number>) => pt(lang, uz, v) }; };

const p2 = (n: number) => String(n).padStart(2, '0');

export function DatePick({ value, today, onPick }: { value: string; today: string; onPick: (v: string) => void }) {
  const { lang, L } = useL();
  const [mon, setMon] = useState(() => (value || today).slice(0, 7) + '-01');
  const first = toDate(mon), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const move = (n: number) => setMon(ymd(new Date(first.getFullYear(), first.getMonth() + n, 1)));
  const nextMon = addDays(today, 7 - wday(today));
  const quick: [string, string][] = [[L('Bugun'), today], [L('Ertaga'), addDays(today, 1)], [WDS[lang][0], nextMon], [L('Kunsiz'), '']];
  return (
    <div className="pl-pop pl-pick" role="group" aria-label={L('Kunni tanlash')}>
      <div className="q">{quick.filter(([, v], i) => i !== 2 || v !== addDays(today, 1)).map(([n, v]) => <button key={n} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{n}</button>)}</div>
      <div className="mh"><button type="button" aria-label={L('Oldingi oy')} disabled={mon.slice(0, 7) <= today.slice(0, 7)} onClick={() => move(-1)}><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
        <b aria-live="polite">{MONS_H[lang][first.getMonth()]} {first.getFullYear()}</b>
        <button type="button" aria-label={L('Keyingi oy')} onClick={() => move(1)}><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button></div>
      <div className="cal">
        {WDS_S[lang].map(d => <span key={d} aria-hidden="true">{d}</span>)}
        {Array.from({ length: days }, (_, i) => {
          const d = addDays(mon, i);
          return <button key={d} type="button" style={i ? undefined : { gridColumnStart: wday(mon) + 1 }} className={d === today ? 'td' : undefined} disabled={d < today} aria-pressed={d === value} aria-label={dayLabel(d, today, lang)} onClick={() => onPick(d)}>{i + 1}</button>;
        })}
      </div>
    </div>
  );
}

const SLOTS = Array.from({ length: 48 }, (_, i) => `${p2(i >> 1)}:${i % 2 ? '30' : '00'}`);

/** "14", "1420", "14:20", "9.30" -> "HH:MM"; tushunarsiz bo'lsa null */
export const readTime = (s: string) => {
  const m = /^(\d{1,2})[:.,\s-]?(\d{2})?$/.exec(s.trim());
  return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${p2(+m[1])}:${m[2] || '00'}` : null;
};

/** Vaqt maydoni: yarim soatlik ro'yxatdan bitta bosishda tanlanadi yoki shu maydonga yoziladi ("1420") */
export function TimeField({ id, labelId, value, from, open, setOpen, onPick }: { id: string; labelId: string; value: string; from: string; open: boolean; setOpen: (v: boolean) => void; onPick: (v: string) => void }) {
  const { L } = useL();
  const [text, setText] = useState<string | null>(null);   // null — hozir yozilmayapti
  const [at, setAt] = useState(-1);                         // strelka bilan tanlangan qator
  const [kb, setKb] = useState(false);                      // telefonda klaviatura faqat so'ralganda chiqadi
  const [touch, setTouch] = useState(false);
  const inp = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const typed = text ? readTime(text) : null;
  const opts = typed ? [...new Set([typed, ...['00', '15', '30', '45'].map(m => typed.slice(0, 3) + m)])] : SLOTS;
  useEffect(() => setTouch(matchMedia('(pointer: coarse)').matches), []);
  useEffect(() => {   // ochilganda tanlangan (yoki hozirga yaqin) vaqt ko'rinib tursin
    const ul = list.current;
    if (!open || !ul) return;
    const i = Math.max(0, SLOTS.findIndex(s => s >= (value || from)));
    ul.scrollTop = (ul.children[i] as HTMLElement).offsetTop - 44;
  }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (at >= 0) (list.current?.children[at] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' }); }, [at]);
  const end = (v?: string) => { if (v !== undefined) onPick(v); setText(null); setAt(-1); setKb(false); setOpen(false); };
  return <>
    <div className="tm" data-open={open || undefined}>
      <i className="fa-solid fa-clock" aria-hidden="true" />
      <input ref={inp} id={id} role="combobox" aria-labelledby={labelId} aria-expanded={open} aria-controls={id + 'l'} aria-activedescendant={at >= 0 ? id + 'o' + at : undefined} aria-autocomplete="list"
        value={text ?? value} placeholder={L('Vaqtsiz')} maxLength={5} autoComplete="off" inputMode={touch && !kb ? 'none' : 'numeric'}
        onFocus={e => e.target.select()} onClick={() => setOpen(true)}
        onChange={e => { setText(e.target.value); setAt(-1); setOpen(true); }}
        onBlur={() => { if (text !== null) { if (typed) onPick(typed); else if (!text.trim()) onPick(''); setText(null); } }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) { setOpen(true); return; }
            const d = e.key === 'ArrowDown' ? 1 : -1, start = typed ? 0 : Math.max(0, SLOTS.findIndex(s => s >= (value || from)));
            setAt(at < 0 ? start : (at + d + opts.length) % opts.length);
          } else if (e.key === 'Enter' && (open || text !== null)) { e.preventDefault(); end(at >= 0 ? opts[at] : typed || (text === '' ? '' : undefined)); }
        }} />
      {value ? <button type="button" aria-label={L('Vaqtni olib tashlash')} onClick={() => end('')}><i className="fa-solid fa-xmark" aria-hidden="true" /></button> : <i className="fa-solid fa-chevron-down" aria-hidden="true" />}
    </div>
    {open ? <div className="pl-pop time" onMouseDown={e => e.preventDefault()}>
      <ul ref={list} id={id + 'l'} role="listbox" aria-labelledby={labelId}>
        {opts.map((o, i) => <li key={o} id={id + 'o' + i} role="option" aria-selected={o === value} className={i === at ? 'at' : undefined} onClick={() => end(o)}>{o}</li>)}
      </ul>
      {touch && !kb ? <button type="button" onClick={() => { setKb(true); inp.current?.blur(); setTimeout(() => inp.current?.focus(), 30); }}>{L('Aniq vaqtni yozish')}</button> : null}
    </div> : null}
  </>;
}
