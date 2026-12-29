// Yangi yil bezagi (aksiya oynasi va kartasi uchun): burchaklarda archa shoxlari, osilgan sharlar, chiroqlar va qor kristallari.
// Hammasi SVG/CSS — rasm yuklanmaydi. Shakl qat'iy hisoblanadi (tasodifsiz), server va brauzerda bir xil chiqadi.
import { useId } from 'react';

const n1 = (v: number) => v.toFixed(1);

/** Bitta shox: egri novda bo'ylab ikki tomonga ignabarglar. Uch xil yashil — chuqurlik uchun */
function stem(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, len: number, seed: number) {
  const out = ['', '', ''];
  const N = Math.round(Math.hypot(x1 - x0, y1 - y0) / 2.3);
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const a = Math.atan2(u * (cy - y0) + t * (y1 - cy), u * (cx - x0) + t * (x1 - cx));
    for (const s of [-1, 1]) {
      const j = Math.sin((i * 12.9898 + s * 4.1 + seed) * 7.233);
      const L = len * (1 - t * 0.45) * (0.85 + 0.2 * j), b = a + s * (0.72 - t * 0.3 + j * 0.12);
      out[(i + (s > 0 ? 1 : 0)) % 3] += `M${n1(x)} ${n1(y)}L${n1(x + Math.cos(b) * L)} ${n1(y + Math.sin(b) * L)}`;
    }
  }
  return { needles: out, wood: `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}` };
}
const STEMS = [stem(-6, 34, 30, 44, 62, 78, 19, 3), stem(20, -6, 70, 22, 128, 24, 19, 1), stem(-6, 4, 42, 22, 100, 54, 21, 2)];
const GREEN = ['#14532d', '#1f7a43', '#3f9d5f'];

function Bauble({ x, y, r, len, fill }: { x: number; y: number; r: number; len: number; fill: string }) {
  return <g className="nyd-b" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-(x % 5)}s` }}>
    <path d={`M${x} ${y}v${len}`} stroke="#fcd34d" strokeWidth=".8" opacity=".8" />
    <rect x={x - 2.2} y={y + len - 1} width="4.4" height="3.6" rx="1" fill="#fcd34d" />
    <circle cx={x} cy={y + len + r + 2} r={r} fill={fill} />
    <path d={`M${x - r * 0.93} ${y + len + r + 1}q${r * 0.93} ${r * 0.5} ${r * 1.86} 0`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.1" />
    <ellipse cx={x - r * 0.36} cy={y + len + r * 0.6 + 2} rx={r * 0.2} ry={r * 0.32} fill="#fff" opacity=".6" transform={`rotate(28 ${x - r * 0.36} ${y + len + r * 0.6 + 2})`} />
  </g>;
}

function Corner({ right = false }: { right?: boolean }) {
  const id = useId();
  return (
    <svg className={'nyd-c' + (right ? ' r' : '')} viewBox="0 0 150 130">
      <defs>
        <radialGradient id={id + 'r'} cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fb7185" /><stop offset=".45" stopColor="#dc2626" /><stop offset="1" stopColor="#7f1d1d" /></radialGradient>
        <radialGradient id={id + 'g'} cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fef3c7" /><stop offset=".45" stopColor="#fbbf24" /><stop offset="1" stopColor="#b45309" /></radialGradient>
      </defs>
      {STEMS.map((s, i) => <g key={i} fill="none" strokeLinecap="round">
        <path d={s.wood} stroke="#5b3a21" strokeWidth="2" />
        {s.needles.map((d, k) => <path key={k} d={d} stroke={GREEN[k]} strokeWidth="1.35" />)}
      </g>)}
      <Bauble x={50} y={64} r={11} len={14} fill={`url(#${id}${right ? 'g' : 'r'})`} />
      <Bauble x={94} y={48} r={8.5} len={10} fill={`url(#${id}${right ? 'r' : 'g'})`} />
    </svg>
  );
}

const FLAKE = 'M0-10V10M-8.7-5 8.7 5M-8.7 5 8.7-5M0-6l-2.6-2.4M0-6l2.6-2.4M0 6l-2.6 2.4M0 6l2.6 2.4M-5.2-3l-3.4 1M-5.2-3l-.8-3.4M5.2 3l3.4-1M5.2 3l.8 3.4M-5.2 3l-3.4-1M-5.2 3l-.8 3.4M5.2-3l3.4 1M5.2-3l.8-3.4';
const FLAKES: [number, number, number][] = [[7, 60, 15], [80, 50, 12], [14, 80, 11], [91, 74, 16], [38, 22, 9], [62, 26, 11]];   // chapdan %, tepadan %, o'lcham

export default function NyDecor({ left = true, lights = 13 }: { left?: boolean; lights?: number }) {
  return (
    <div className="nyd" aria-hidden="true">
      {FLAKES.map(([x, y, s]) => <svg key={x} className="nyd-f" viewBox="-11 -11 22 22" style={{ left: x + '%', top: y + '%', width: s, height: s }}><path d={FLAKE} fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" /></svg>)}
      <div className="nyd-l">{Array.from({ length: lights }, (_, i) => <i key={i} style={{ animationDelay: `${n1((i * 0.37) % 2.4)}s` }} />)}</div>
      {left ? <Corner /> : null}
      <Corner right />
    </div>
  );
}
