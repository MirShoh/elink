// Umumiy kichik bloklar: KPI kartasi, bo'sh holat, yuklanmoqda, status belgisi, toast, tasdiqlash oynasi, diagramma
'use client';
import { useEffect, useRef, useState } from 'react';

export function StatCard({ ico, color, bg, val, label, sub, valStyle }: { ico?: string; color?: string; bg?: string; val: React.ReactNode; label: React.ReactNode; sub?: React.ReactNode; valStyle?: React.CSSProperties }) {
  return (
    <div className="stat-card">
      {ico && <div className="sc-ico" style={{ background: bg }}><i className={'fa-solid ' + ico} style={{ color }} /></div>}
      <div className="sc-val" style={valStyle}>{val}</div>
      <div className="sc-label">{label}</div>
      {sub ? <div className="sc-sub">{sub}</div> : null}
    </div>
  );
}

export const Empty = ({ ico, text }: { ico: string; text: React.ReactNode }) => (
  <div className="empty-state"><i className={'fa-solid ' + ico} /><p>{text}</p></div>
);
export const Loading = () => <div className="loading"><i className="fa-solid fa-spinner spin" /> Yuklanmoqda...</div>;

export function StatusBadge({ status, type }: { status: string; type: 'sugg' | 'rep' }) {
  if (type === 'sugg') {
    const m = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' };
    const l = { pending: '⏳ Kutmoqda', approved: '✅ Tasdiqlandi', rejected: '❌ Rad etildi' };
    return <span className={'badge ' + (m[status] || 'badge-pending')}>{l[status] || status}</span>;
  }
  if (status === 'resolved') return <span className="badge badge-resolved">✅ Hal qilindi</span>;
  return <span className="badge badge-open">🔴 Ochiq</span>;
}

// ── Toast: toast(msg, ico, autoHide, isErr) — istalgan joydan chaqiriladi
let toastFn: ((m: string, ico: string, auto: boolean, err: boolean) => void) | null = null;
export function toast(msg: string, ico = 'fa-circle-check', autoHide = true, isErr = false) { toastFn?.(msg, ico, autoHide, isErr); }

export function Toast() {
  const [s, setS] = useState({ show: false, msg: '', ico: 'fa-circle-check', err: false });
  useEffect(() => {
    toastFn = (msg, ico, auto, err) => {
      setS({ show: true, msg, ico, err });
      if (auto !== false) setTimeout(() => setS(x => ({ ...x, show: false })), 2800);
    };
    return () => { toastFn = null; };
  }, []);
  return (
    <div id="adminToast" className={s.show ? 'show' : ''}>
      <i id="toastIco" className={'fa-solid ' + s.ico} style={{ color: s.err ? 'var(--rose)' : 'var(--emerald)' }} />
      <span id="toastMsg">{s.msg}</span>
    </div>
  );
}

// ── Tasdiqlash oynasi: confirm2(sarlavha, matn, cb, safe, okLabel) — safe=false: qizil "Ha, o'chirish"; okLabel tugma matnini almashtiradi
let confirmFn: ((t: string, m: string, cb: () => void, safe: boolean, ok?: string) => void) | null = null;
export function confirm2(title: string, msg: string, cb: () => void, safe = true, okLabel?: string) { confirmFn?.(title, msg, cb, safe, okLabel); }

export function ConfirmDialog() {
  const [s, setS] = useState<{ show: boolean; title: string; msg: string; safe: boolean; ok?: string; cb: (() => void) | null }>({ show: false, title: 'Ishonchingiz komilmi?', msg: '', safe: true, cb: null });
  useEffect(() => {
    confirmFn = (title, msg, cb, safe, ok) => setS({ show: true, title, msg, cb, safe, ok });
    return () => { confirmFn = null; };
  }, []);
  const hide = () => setS(x => ({ ...x, show: false, cb: null }));
  return (
    <div id="confirmDlg" className={s.show ? 'show' : ''} onClick={e => { if (e.target === e.currentTarget) hide(); }}>
      <div className="confirm-box">
        <h3 id="confirmTitle">{s.title}</h3>
        <p id="confirmMsg">{s.msg}</p>
        <div className="confirm-btns">
          <button className="confirm-cancel" onClick={hide}>Bekor qilish</button>
          <button className={'confirm-ok' + (s.safe ? ' safe' : '')} id="confirmOkBtn" onClick={() => { s.cb?.(); hide(); }}>{s.ok || (s.safe ? 'Tasdiqlash' : "Ha, o'chirish")}</button>
        </div>
      </div>
    </div>
  );
}

// ── Chart.js (CDN, window.Chart): cfg o'zgarsa diagramma qayta chiziladi; cfg = null — bo'sh
export function ChartCanvas({ id, cfg }: { id?: string; cfg: any }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const C = (window as any).Chart;
    if (!cfg || !C || !ref.current) return;
    const ch = new C(ref.current.getContext('2d'), cfg);
    return () => ch.destroy();
  }, [cfg]);
  return <canvas id={id} ref={ref} />;
}
