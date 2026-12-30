// Tungi Registon (Canvas2D): pastdan yoritilgan peshtoqlar, qovurg'ali firuza gumbazlar, naqshli minoralar.
// Keng ekranda uchala madrasa o'z o'rnida: chapda Ulug'bek, o'rtada Tillakori, o'ngda Sherdor. Telefonda — Sherdorning o'zi.

type Ctx = CanvasRenderingContext2D;
export type City = { cv: HTMLCanvasElement; h: number; roofs: [number, number][] };   // roofs — raketa otiladigan joylar (x, poydevordan balandlik)

const TILE = '#2aa7b8', DEEP = '#164a78', GOLD = '#ffd98a';

export function drawCity(W: number, dpr: number, maxH: number): City {
  const wide = W > 620;
  const s = wide ? Math.min(W / 1180, maxH / 205, 1.5) : Math.min(W / 335, maxH / 205, 1.3);
  const h = Math.ceil(200 * s), cv = document.createElement('canvas');
  cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(h * dpr);
  const c = cv.getContext('2d') as Ctx, roofs: [number, number][] = [];
  c.setTransform(dpr * s, 0, 0, dpr * s, (W / 2) * dpr, h * dpr);   // markaz — (0,0), poydevor y = 0, yuqoriga manfiy
  const half = W / 2 / s;

  const lin = (y0: number, y1: number, ...st: [number, string][]) => { const g = c.createLinearGradient(0, y0, 0, y1); for (const [o, k] of st) g.addColorStop(o, k); return g; };
  const side = (x0: number, x1: number, ...st: [number, string][]) => { const g = c.createLinearGradient(x0, 0, x1, 0); for (const [o, k] of st) g.addColorStop(o, k); return g; };
  const box = (x: number, y: number, w: number, hh: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(x, y, w, hh); };
  const archPath = (x: number, w: number, y: number, hh: number) => {
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - hh * 0.6);
    c.bezierCurveTo(x - w / 2, y - hh * 0.82, x - w * 0.2, y - hh * 0.93, x, y - hh);
    c.bezierCurveTo(x + w * 0.2, y - hh * 0.93, x + w / 2, y - hh * 0.82, x + w / 2, y - hh * 0.6); c.lineTo(x + w / 2, y); c.closePath();
  };
  /** Koshin hoshiya: to'q ko'k ustida firuza va tilla romblar */
  const band = (x: number, y: number, w: number, hh: number) => {
    box(x, y, w, hh, DEEP);
    const vert = hh > w, n = Math.round((vert ? hh : w) / 4), k = Math.min(w, hh) * 0.36;
    for (let i = 0; i < n; i++) {
      const px = vert ? x + w / 2 : x + (i + 0.5) * w / n, py = vert ? y + (i + 0.5) * hh / n : y + hh / 2;
      c.fillStyle = i % 2 ? TILE : GOLD; c.beginPath(); c.moveTo(px, py - k); c.lineTo(px + k, py); c.lineTo(px, py + k); c.lineTo(px - k, py); c.fill();
    }
  };
  const dome = (x: number, y: number, r: number) => {
    box(x - r * 0.82, y - r * 1.05, r * 1.64, r * 1.05, side(x - r, x + r, [0, '#3d2c3f'], [0.4, '#c98f52'], [1, '#4b3040']));
    band(x - r * 0.82, y - r * 0.8, r * 1.64, r * 0.42);
    const b = y - r * 1.05;
    const shape = () => { c.beginPath(); c.moveTo(x - r * 0.84, b); c.bezierCurveTo(x - r * 1.3, b - r * 0.75, x - r * 0.55, b - r * 1.35, x, b - r * 1.78); c.bezierCurveTo(x + r * 0.55, b - r * 1.35, x + r * 1.3, b - r * 0.75, x + r * 0.84, b); c.closePath(); };
    c.save(); shape(); c.fillStyle = side(x - r * 1.1, x + r * 1.1, [0, '#0c3f55'], [0.36, '#56d3dc'], [0.62, '#1f93a6'], [1, '#0a2f49']); c.fill(); c.clip();
    c.lineWidth = 0.7;
    for (let i = -5; i <= 5; i++) { const u = i / 5.6; c.strokeStyle = 'rgba(5,28,48,.55)'; c.beginPath(); c.moveTo(x + u * r * 0.84, b); c.bezierCurveTo(x + u * r * 1.3, b - r * 0.75, x + u * r * 0.55, b - r * 1.35, x, b - r * 1.78); c.stroke(); }
    box(x - r * 1.2, b - r * 1.8, r * 2.4, r * 1.9, lin(b - r * 1.8, b, [0, 'rgba(6,16,40,.5)'], [0.7, 'rgba(6,16,40,0)'], [1, 'rgba(255,205,120,.28)']));
    c.restore(); box(x - 0.5, b - r * 1.78 - 5, 1, 6, GOLD);
  };
  const minaret = (x: number, hh: number) => {
    const wb = 6.4, wt = 4.4, body = () => { c.beginPath(); c.moveTo(x - wb, 0); c.lineTo(x - wt, -hh); c.lineTo(x + wt, -hh); c.lineTo(x + wb, 0); c.closePath(); };
    c.save(); body(); c.fillStyle = side(x - wb, x + wb, [0, '#5b3b36'], [0.38, '#f0b566'], [1, '#57352f']); c.fill(); c.clip();
    c.lineWidth = 0.9;
    for (let y = -hh - 14; y < 14; y += 7) { c.strokeStyle = 'rgba(32,120,150,.75)'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y + 11); c.stroke(); c.strokeStyle = 'rgba(20,60,110,.6)'; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x - 8, y + 11); c.stroke(); }
    box(x - 8, -hh, 16, hh, lin(-hh, 0, [0, 'rgba(14,8,34,.55)'], [0.65, 'rgba(14,8,34,.12)'], [1, 'rgba(255,214,140,.25)']));
    c.restore();
    band(x - wt - 0.4, -hh * 0.62, wt * 2 + 0.8, 4);
    // Muqarnasli toj
    c.fillStyle = side(x - 8, x + 8, [0, '#4c3334'], [0.4, '#e0a55c'], [1, '#452c33']);
    c.beginPath(); c.moveTo(x - wt, -hh + 1); c.lineTo(x - 8, -hh - 7); c.lineTo(x - 8, -hh - 10); c.lineTo(x + 8, -hh - 10); c.lineTo(x + 8, -hh - 7); c.lineTo(x + wt, -hh + 1); c.fill();
    box(x - 8, -hh - 8.6, 16, 1.2, TILE); box(x - 1.4, -hh - 5.5, 2.8, 3.4, '#fff1c4');
  };
  const portal = (x: number, w: number, hh: number, sun: boolean) => {
    box(x - w / 2, -hh, w, hh, lin(-hh, 0, [0, '#7a4b43'], [0.45, '#c98a4e'], [1, '#ffd48a']));
    band(x - w / 2, -hh, w, 5.5); band(x - w / 2, -hh, 5, hh); band(x + w / 2 - 5, -hh, 5, hh);
    box(x - w / 2 + 8, -hh + 8.5, w - 16, 7, '#123a66');
    // Kitoba yozuvi o'rnidagi oltin naqsh
    c.strokeStyle = GOLD; c.lineWidth = 0.7; c.beginPath();
    for (let i = x - w / 2 + 10; i < x + w / 2 - 12; i += 5) { c.moveTo(i, -hh + 13.6); c.quadraticCurveTo(i + 1.2, -hh + 9, i + 2.6, -hh + 12.4); c.quadraticCurveTo(i + 3.4, -hh + 14.6, i + 4.4, -hh + 10.6); } c.stroke();
    const aw = w * 0.64, ah = hh * 0.74;
    c.save(); c.beginPath(); c.rect(x - aw / 2 - 3, -ah - 5, aw + 6, ah * 0.52 + 5); c.fillStyle = '#17507d'; c.fill(); c.clip();
    for (let i = 0; i < 34; i++) { const px = x - aw / 2 + ((i * 37) % 100) / 100 * aw, py = -ah - 3 + ((i * 61) % 100) / 100 * ah * 0.5; c.fillStyle = i % 3 ? TILE : GOLD; c.beginPath(); c.arc(px, py, 1.1, 0, 7); c.fill(); }
    if (sun) for (const d of [-1, 1]) { const px = x + d * aw * 0.37, py = -ah + 5; c.strokeStyle = GOLD; c.lineWidth = 0.7; for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a * Math.PI / 6) * 6.4, py + Math.sin(a * Math.PI / 6) * 6.4); c.stroke(); } c.fillStyle = '#ffc04d'; c.beginPath(); c.arc(px, py, 3.4, 0, 7); c.fill(); }
    c.restore();
    // Chuqur ravoq: ichidan yoritilgan
    archPath(x, aw, 0, ah); c.fillStyle = lin(-ah, 0, [0, '#3a1f45'], [0.4, '#a2583f'], [0.8, '#ffc069'], [1, '#fff0bd']); c.fill();
    c.strokeStyle = TILE; c.lineWidth = 1.4; c.stroke();
    c.save(); c.clip(); c.lineWidth = 0.55; c.strokeStyle = 'rgba(255,226,160,.4)';
    for (let i = 1; i < 6; i++) { archPath(x, aw * (1 - i * 0.13), 0, ah * (1 - i * 0.075)); c.stroke(); }
    c.restore();
    archPath(x, aw * 0.36, 0, ah * 0.42); c.fillStyle = lin(-ah * 0.42, 0, [0, '#1a1233'], [1, '#5a2c2e']); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 0.8; c.stroke();
    for (const d of [-1, 1]) { archPath(x + d * aw * 0.33, aw * 0.16, 0, ah * 0.26); c.fillStyle = '#2b1733'; c.fill(); }
  };
  const madrasa = (x: number, w: number, hh: number, o: { domes: [number, number][]; sun?: boolean; mh: number }) => {
    const wh = hh * 0.52, pw = w * 0.36;
    for (const [d, r] of o.domes) dome(x + d * w, -wh + 1, r);
    box(x - w / 2, -wh, w, wh, lin(-wh, 0, [0, '#6b4242'], [0.5, '#b67c48'], [1, '#f8c57b']));
    band(x - w / 2, -wh - 1.5, w, 3.6);
    const n = Math.max(2, Math.round((w - pw) / 2 / 17)), step = ((w - pw) / 2 - 8) / n;
    for (const d of [-1, 1]) for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) {
      const ax = x + d * (pw / 2 + step * (i + 0.5) + 1), y = r ? -wh * 0.5 : -2, ah = wh * 0.38, lit = (i * 7 + r * 5 + (d > 0 ? 3 : 0)) % 4 !== 0;
      c.fillStyle = DEEP; c.fillRect(ax - step * 0.42, y - ah - 2.5, step * 0.84, ah + 1.5);
      archPath(ax, step * 0.62, y, ah); c.fillStyle = lit ? lin(y - ah, y, [0, '#7c3f2b'], [0.6, '#ffb95c'], [1, '#ffe9ae']) : '#1c1236'; c.fill();
    }
    portal(x, pw, hh, !!o.sun);
    minaret(x - w / 2, o.mh); minaret(x + w / 2, o.mh);
    roofs.push([W / 2 + (x - w / 2) * s, (o.mh + 10) * s], [W / 2 + x * s, hh * s], [W / 2 + (x + w / 2) * s, (o.mh + 10) * s]);
  };

  // Uzoqdagi shahar: past to'q tomlar va mayda chiroqlar
  for (let x = -half, i = 0; x < half; i++) { const w = 14 + (i * 29) % 26, hh = 10 + (i * 47) % 19; box(x, -hh, w + 1, hh, '#150f2e'); if (i % 2) box(x + 4 + (i * 13) % 9, -hh + 4, 1.3, 1.8, 'rgba(255,205,120,.75)'); if (i % 3) box(x + 9, -hh + 7, 1.3, 1.8, 'rgba(255,190,110,.5)'); x += w; }
  if (wide) {
    madrasa(-330, 236, 112, { domes: [[-0.32, 13]], mh: 122 });
    madrasa(330, 236, 112, { domes: [[-0.27, 19], [0.27, 19]], sun: true, mh: 116 });
    madrasa(0, 292, 104, { domes: [[-0.3, 25]], mh: 78 });
  } else madrasa(0, 268, 120, { domes: [[-0.27, 21], [0.27, 21]], sun: true, mh: 126 });
  // Daraxtlar va hovuz qirg'og'i
  const tree = (x: number, r: number) => { c.fillStyle = '#0d1428'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + Math.cos(k * 2.4) * r * 0.55, -r * 1.25 + Math.sin(k * 2.4) * r * 0.5, r * 0.62, 0, 7); c.fill(); } c.fillRect(x - 0.9, -r, 1.8, r); };
  for (const x of wide ? [-176, -192, 178, 194, -470, -486, -505, 470, 488, 508, -540, 545] : [-160, 160, -176, 178]) tree(x, 9 + Math.abs(x * 7) % 5);
  box(-half, -2.2, half * 2, 2.4, lin(-2.2, 0, [0, '#e9b36b'], [1, '#3b2540']));
  roofs.sort((a, b) => a[0] - b[0]);
  return { cv, h, roofs };
}
