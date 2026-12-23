'use client';
// Telegram eslatmalari: ikkita yoqgich, o'zgarishi bilan saqlanadi. Standart holat — o'chiq.
import { useEffect, useState } from 'react';
import { useL } from './pickers';

export type Prefs = { tg: boolean; set: boolean; remind: boolean; before: number; digest: boolean };
export const getPrefs = () => fetch('/api/planner/prefs', { cache: 'no-store' }).then(r => r.ok ? r.json() as Promise<Prefs> : null).catch(() => null);

export default function Remind({ link }: { link: string }) {
  const { L } = useL();
  const [p, setP] = useState<Prefs | null>(null), [err, setErr] = useState(false);
  useEffect(() => { let live = true; void getPrefs().then(x => { if (live) { if (x) setP(x); else setErr(true); } }); return () => { live = false; }; }, []);
  const save = async (d: Partial<Prefs>) => {
    if (!p) return;
    const next = { ...p, ...d };
    setP(next); setErr(false);
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* eski brauzer */ }
    const ok = await fetch('/api/planner/prefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...next, tz }) }).then(r => r.ok).catch(() => false);
    if (!ok) { setP(p); setErr(true); }
  };
  if (p && !p.tg) return <div className="pl-rm"><h3>{L('Telegram eslatmasi')}</h3><p>{L('Bu akkauntga Telegram ulanmagan.')} <a href={link}>{L('Ulash')}</a></p></div>;
  return (
    <div className="pl-rm" aria-busy={!p}>
      <h3>{L('Telegram eslatmasi')}</h3>
      <label><span><b>{L('Ish vaqtidan oldin')}</b><small>{L('Vaqti yozilgan ishlar uchun')}</small></span><input type="checkbox" role="switch" checked={!!p?.remind} disabled={!p} onChange={e => void save({ remind: e.target.checked })} /></label>
      {p?.remind ? <div className="opt" role="radiogroup" aria-label={L('Ish vaqtidan oldin')}>{[[15, '15 daqiqa'], [30, '30 daqiqa'], [60, '1 soat'], [0, "O'z vaqtida"]].map(([n, t]) =>
        <button key={n} type="button" role="radio" aria-checked={p.before === n} onClick={() => void save({ before: n as number })}>{L(t as string)}</button>)}</div> : null}
      <label><span><b>{L("Har kuni 08:00 da ro'yxat")}</b><small>{L("Ish bo'lmagan kuni kelmaydi")}</small></span><input type="checkbox" role="switch" checked={!!p?.digest} disabled={!p} onChange={e => void save({ digest: e.target.checked })} /></label>
      {err ? <p className="late" role="alert">{L("Saqlab bo'lmadi. Qayta urinib ko'ring.")}</p> : null}
    </div>
  );
}
