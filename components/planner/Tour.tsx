'use client';
// Birinchi marta kirgan odamga jonli yo'riqnoma: bitta ishning yo'li — yozildi, bugunga surildi, Telegram eslatdi, bajarildi.
// Sahnalar toza CSS animatsiya (planner.css, .pl-tr), har qadamda boshidan boshlanadi. Bir marta chiqadi (el_planner_tour), keyin "?" tugmasi bilan ochiladi.
import { useEffect, useRef, useState } from 'react';
import { useL } from './pickers';

export const TOUR_KEY = 'el_planner_tour';
type Step = 'write' | 'move' | 'bell' | 'done';
const TXT: Record<Step, [string, string]> = {
  write: ["Oddiy gap bilan yozing", "Kun va vaqtni o'zi topib qo'yadi."],
  move: ['Kerakli kunga suring', 'Telefonda ishni biroz bosib turib suring.'],
  bell: ['Telegram eslatadi', "Eslatmani yoqsangiz, bot oldindan yozadi."],
  done: ['Bajarilganini belgilang', "Doirani bosing, kun natijasi to'lib boradi."],
};

/** bell — kirish yoqilgan sayt; choice — oxirida kirish yoki shu brauzerda qolish tanlovi chiqadi */
export default function Tour({ bell, choice, onLogin, onEnd }: { bell: boolean; choice: boolean; onLogin?: () => void; onEnd: () => void }) {
  const { L } = useL();
  const steps = (['write', 'move', 'bell', 'done'] as Step[]).filter(s => s !== 'bell' || bell);
  const [i, setI] = useState(0), next = useRef<HTMLButtonElement>(null), x0 = useRef<number | null>(null);
  const s = steps[Math.min(i, steps.length - 1)], last = i >= steps.length - 1;
  const go = (n: number) => setI(Math.max(0, Math.min(steps.length - 1, n)));
  useEffect(() => { const r = requestAnimationFrame(() => next.current?.focus({ preventScroll: true })); return () => cancelAnimationFrame(r); }, []);
  const job = L('Hisobot topshirish');
  const card = (day: React.ReactNode) => <div className="cd"><i className="ck fa-solid fa-check" /><span><b>{job}</b><small><i className="fa-solid fa-calendar-day" />{day}, 15:00</small></span></div>;
  const hand = <i className="hd fa-solid fa-hand-pointer" />;
  return (
    <div className="pl-tr" onKeyDown={e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }}
      onPointerDown={e => { x0.current = e.clientX; }} onPointerUp={e => { const d = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1)); }}>
      <div key={s} className={'st ' + s} aria-hidden="true">
        {s === 'write' ? <>
          <div className="inp"><span className="ty">{job} <mark>{L('ertaga')}</mark> <mark>15:00</mark></span><i className="ad fa-solid fa-plus" /></div>
          {card(L('Ertaga'))}{hand}
        </> : s === 'move' ? <>
          <div className="ln"><h4><i className="fa-solid fa-sun" />{L('Bugun')}</h4></div>
          <div className="ln"><h4><i className="fa-solid fa-calendar-days" />{L('Keyingi kunlar')}</h4></div>
          {card(<span className="sw"><span>{L('Ertaga')}</span><span>{L('Bugun')}</span></span>)}{hand}
        </> : s === 'bell' ? <>
          <div className="ph"><p><i className="fa-solid fa-paper-plane" />Telegram<time>14:45</time></p>
            <div className="ms"><i className="bl fa-solid fa-bell" /><span><b>{L('15 daqiqadan keyin')}</b><small>{job}, 15:00</small></span></div>
            <div className="bt"><span>{L('Bajarildi')}</span><span>{L('1 soatga surish')}</span></div></div>
        </> : <>
          {card(L('Bugun'))}
          <div className="pr"><p><span>{L('Bugungi natija')}</span><b><span>0%</span><span>100%</span></b></p><div><i /></div></div>{hand}
        </>}
      </div>
      <div className="tx" aria-live="polite"><h3>{L(TXT[s][0])}</h3><p>{L(TXT[s][1])}</p>
        {s === 'bell' && onLogin && !choice ? <button type="button" className="tg" onClick={onLogin}>{L('Telegramni ulash')}</button> : null}</div>
      <div className="dt" role="group" aria-label={L('Qadamlar')}>{steps.map((k, n) => <button key={k} type="button" aria-label={L('{n}-qadam', { n: n + 1 })} aria-current={n === i ? 'step' : undefined} onClick={() => go(n)}><i /></button>)}</div>
      <div className="pl-end">{i ? <button type="button" className="pl-btn" onClick={() => go(i - 1)}>{L('Orqaga')}</button> : null}
        <button ref={next} type="button" className="pl-btn main" onClick={() => last ? onEnd() : go(i + 1)}>{last ? L(choice ? 'Davom etish' : 'Birinchi ishni yozish') : L('Keyingi')}</button></div>
    </div>
  );
}
