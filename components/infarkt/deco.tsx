// Bezaklar: rangli ikonka, bosh rasm (yurak va qizil kartochka), konfetti. Hammasi SVG.
const P = {
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.700 1.700M17.700 17.700l1.700 1.700M19.400 4.600l-1.700 1.700M6.300 17.700l-1.700 1.700",
  phone: "M6.600 3l3 .600 1.400 4.300-2.100 1.900a14 14 0 0 0 5.300 5.300l1.900-2.100 4.300 1.400.6 3c0 1.900-1.500 3.400-3.400 3.400C9.700 20.800 3.200 14.300 3.200 6.400 3.200 4.500 4.700 3 6.600 3z",
  clock: "M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM12 7v5.500l3.500 2",
  home: "M3 11l9-8 9 8M5.500 9.500V21h13V9.500M10 21v-6h4v6",
  heart: "M12 20.500C-4 11 5 .500 12 7c7-6.500 16 4 0 13.500z",
  check: "M4 12.500l5.500 5.500L20 6.500",
  bulb: "M9 18h6M10 21.500h4M12 2.500a6.500 6.500 0 0 0-4 11.600c.7.600 1 1.200 1 2V16h6v.100c0-.800.3-1.400 1-2a6.500 6.500 0 0 0-4-11.600z",
};
export type Icon = keyof typeof P;
export const Ico = ({ n, c }: { n: Icon; c: string }) => <span className={"ig-ico " + c} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"><path d={P[n]} /></svg></span>;

/** Tugma yozuvi va belgisi: oldinga strelka yozuvdan keyin, qolganlari oldin turadi */
const B = { cup: "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 3 1.500 5 4 5.200M17 6h3.500c0 3-1.500 5-4 5.200M12 15v4M8 20.500h8", close: "M6 6l12 12M18 6L6 18", next: "M5 12h14M13 6l6 6-6 6", back: "M19 12H5M11 6l-6 6 6 6", play: "M8 5l11 7-11 7z", heart: P.heart, again: "M20 11a8 8 0 1 0-2.300 6M20 4v7h-7", share: "M12 15V3.500M7.500 8L12 3.500 16.500 8M5 13v7.500h14V13", people: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-7 13-7 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.400.800 3.500 2.700 3.500 5.500", book: "M12 6.500C9.500 4.500 6 4 3 4.500v14c3-.500 6.500 0 9 2 2.500-2 6-2.500 9-2v-14c-3-.500-6.500 0-9 2zM12 6.500v14" };
export type BtnIcon = keyof typeof B;
export const Lbl = ({ n, t }: { n: BtnIcon; t: string }) => { const i = <svg viewBox="0 0 24 24" fill={n === "play" || n === "heart" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={B[n]} /></svg>; return <span className="ig-lbl">{n !== "next" && i}{t}{n === "next" && i}</span>; };

export const Hero = () => <svg className="ig-heroart" viewBox="0 0 340 230" aria-hidden="true">
  <defs>
    <radialGradient id="igh" cx=".34" cy=".26" r=".9"><stop offset="0" stopColor="#ff9db0" /><stop offset=".42" stopColor="#ec3a5c" /><stop offset="1" stopColor="#8f0f33" /></radialGradient>
    <linearGradient id="igc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5f78" /><stop offset="1" stopColor="#c0153a" /></linearGradient>
    <linearGradient id="igp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6a5af0" /><stop offset="1" stopColor="#110070" /></linearGradient>
  </defs>
  <ellipse cx="160" cy="214" rx="96" ry="10" fill="#1100701f" />
  <g className="ig-beat"><path d="M160 204C8 118 88 2 160 66c72-64 152 52 0 138z" fill="url(#igh)" /><path d="M98 64c-18 8-26 28-20 48" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity=".55" /><path className="ig-ecg" pathLength="1" d="M84 122h36l12-26 18 56 16-42 9 12h58" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>
  <g className="ig-float"><g transform="rotate(14 262 78)"><rect x="231" y="26" width="66" height="96" rx="11" fill="#7d0b27" /><rect x="225" y="20" width="66" height="96" rx="11" fill="url(#igc)" /><path d="M244 54l28 28M272 54l-28 28" stroke="#fff" strokeWidth="8" strokeLinecap="round" /></g></g>
  <g className="ig-float b"><circle cx="50" cy="152" r="31" fill="url(#igp)" /><path d={P.phone} transform="translate(33 135) scale(1.42)" fill="#fff" /></g>
  <circle cx="70" cy="44" r="7" fill="#ffc14d" /><circle cx="306" cy="168" r="9" fill="#5cc4f2" /><path d="M24 84l11 4-9 8z" fill="#2fb67a" /><path d="M282 196l12-3-4 12z" fill="#a259e0" />
</svg>;

const BITS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37 + 9) % 100, d: (i * 53 % 17) / 10, s: 7 + i * 5 % 8, r: i * 47 % 180, c: ["#ffc14d", "#ec3a5c", "#5cc4f2", "#2fb67a", "#a259e0", "#6a5af0"][i % 6], k: i % 3 }));
export const Confetti = () => <div className="ig-conf" aria-hidden="true">{BITS.map((b, i) => <i key={i} style={{ left: b.x + "%", width: b.s, height: b.k === 1 ? b.s * 2 : b.s, background: b.c, borderRadius: b.k === 0 ? "50%" : 3, animationDelay: b.d + "s", "--r": b.r + "deg", "--y": 20 + i * 29 % 200 + "px" } as React.CSSProperties} />)}</div>;
