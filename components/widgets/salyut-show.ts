// Salyut tomoshasi (canvas): tungi osmon, Registon silueti, raketalar va uchqunlardan yig'iladigan yozuv.
// Bosishlarga xalaqit bermaydi. Odam bosa yoki aylantira boshlasa — osmon pardasi ketadi, salyut sahifa ustida yengil davom etadi.
// Izlar har kadrda qayta chiziladi (xira qoldiq qolmaydi); qurilma sekin bo'lsa uchqunlar soni o'zi kamayadi.

export type Show = { words: string[]; wish: string; count?: boolean; onEnd?: () => void };   // words — uchqun yozuvlari; count — har biri 1 soniya, oxirgisi qoladi

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; w: number; g: number; drag: number; tail: number; tw: boolean };
type Rocket = { x: number; y: number; vy: number; ty: number; c: number; kind: number; big: number };
type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; c: string };

const TAU = Math.PI * 2;
// Har portlash — bitta asosiy rang va yorug' uchqun (tilla, binafsha, firuza, pushti, oq)
const HUES = [['#fbbf24', '#fef3c7'], ['#a855f7', '#e9d5ff'], ['#22d3ee', '#cffafe'], ['#f472b6', '#fce7f3'], ['#e2e8f0', '#ffffff']];

/** Shakl nuqtalari (markazdan tezlik yo'nalishi, 0..1): 0 shar, 1 halqa, 2 tilla majnuntol, 3 sakkiz qirrali yulduz, 4 qor kristali */
function shape(kind: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  if (kind === 3) {
    // Milliy naqshdagi yulduz: ikki kvadrat ustma-ust
    for (let i = 0; i < n; i++) {
      const sq = i % 2, t = ((i >> 1) / (n >> 1)) * 4, k = Math.floor(t), f = t - k;
      const a = k * Math.PI / 2 + sq * Math.PI / 4, b = a + Math.PI / 2;
      out.push([Math.cos(a) * (1 - f) + Math.cos(b) * f, Math.sin(a) * (1 - f) + Math.sin(b) * f]);
    }
  } else if (kind === 4) {
    const per = Math.floor(n / 6);
    for (let k = 0; k < 6; k++) for (let i = 0; i < per; i++) {
      const a = k * TAU / 6 - Math.PI / 2, u = i / per;
      if (u < 0.6) { const r = u / 0.6; out.push([Math.cos(a) * r, Math.sin(a) * r]); continue; }
      const v = (u - 0.6) / 0.4, s = i % 2 ? 1 : -1, r0 = v < 0.5 ? 0.45 : 0.7, l = (v % 0.5) * 0.6;
      out.push([Math.cos(a) * r0 + Math.cos(a + s * 1.05) * l, Math.sin(a) * r0 + Math.sin(a + s * 1.05) * l]);
    }
  } else for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random() * 0.05, r = kind === 1 ? 1 : Math.sqrt(Math.random()) * 0.95 + 0.05;
    out.push([Math.cos(a) * r, Math.sin(a) * r * (kind === 1 ? 0.45 : 1)]);
  }
  return out;
}

/** Registon silueti: uchta peshtoq, gumbazlar va minoralar. W kenglikda, asosi H da */
function skyline(W: number, H: number): { path: Path2D; arches: Path2D; lit: [number, number][] } {
  const p = new Path2D(), ar = new Path2D(), lit: [number, number][] = [];
  const s = Math.min(1.25, Math.max(0.62, W / 1100)), base = H + 2, cx = W / 2;
  const box = (x: number, w: number, h: number) => p.rect(x, base - h, w, h);
  /** Uchli ravoq (peshtoq va hujralar) */
  const arch = (x: number, w: number, h: number, y = base) => {
    ar.moveTo(x - w / 2, y); ar.lineTo(x - w / 2, y - h * 0.58);
    ar.quadraticCurveTo(x - w / 2, y - h * 0.86, x, y - h); ar.quadraticCurveTo(x + w / 2, y - h * 0.86, x + w / 2, y - h * 0.58);
    ar.lineTo(x + w / 2, y); ar.closePath();
  };
  const dome = (x: number, y: number, r: number) => {
    p.rect(x - r * 0.8, y - r * 1.1, r * 1.6, r * 1.1 + 2); y -= r * 0.6;
    p.moveTo(x - r * 0.8, y - r * 0.5);
    p.bezierCurveTo(x - r * 1.25, y - r * 1.25, x - r * 0.35, y - r * 1.6, x, y - r * 2.05);
    p.bezierCurveTo(x + r * 0.35, y - r * 1.6, x + r * 1.25, y - r * 1.25, x + r * 0.8, y - r * 0.5); p.closePath();
  };
  const minaret = (x: number, h: number) => {
    p.moveTo(x - 7 * s, base); p.lineTo(x - 4.6 * s, base - h); p.lineTo(x + 4.6 * s, base - h); p.lineTo(x + 7 * s, base); p.closePath();
    p.rect(x - 7.5 * s, base - h - 7 * s, 15 * s, 8 * s); lit.push([x, base - h - 3 * s]);
  };
  const madrasa = (x: number, w: number, h: number, domes: number[]) => {
    box(x - w / 2, w, h * 0.55); box(x - w * 0.2, w * 0.4, h);
    for (const d of domes) dome(x + d * w, base - h * 0.55, 17 * s);
    minaret(x - w / 2, h * 1.12); minaret(x + w / 2, h * 1.12);
    arch(x, w * 0.27, h * 0.8);
    for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) { arch(x + i * w * 0.135, w * 0.085, h * 0.2, base - 9 * s); arch(x + i * w * 0.135, w * 0.085, h * 0.18, base - h * 0.32); }
  };
  box(0, W, 9 * s);
  madrasa(cx, 250 * s, 104 * s, [-0.31]);
  if (W > 520) { madrasa(cx - 330 * s, 210 * s, 92 * s, [0.3]); madrasa(cx + 330 * s, 210 * s, 92 * s, [-0.3, 0.3]); }
  return { path: p, arches: ar, lit };
}

export function runSalyut({ words, wish, count = false, onEnd }: Show): () => void {
  const cv = document.createElement('canvas');
  cv.className = 'salyut'; cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  if (!ctx) { onEnd?.(); return () => { }; }
  document.body.appendChild(cv);
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let W = 0, H = 0, city = skyline(1, 1), sky: CanvasGradient, glow: CanvasGradient, phone = false;
  const resize = () => {
    W = innerWidth; H = innerHeight; phone = W < 768;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    city = skyline(W, H);
    sky = ctx.createLinearGradient(0, 0, 0, H);
    glow = ctx.createLinearGradient(0, H - 110, 0, H); glow.addColorStop(0, '#7c3aed'); glow.addColorStop(0.45, '#d97706'); glow.addColorStop(1, '#fde68a');
    sky.addColorStop(0, 'rgba(7,6,28,.96)'); sky.addColorStop(0.6, 'rgba(22,14,58,.93)'); sky.addColorStop(1, 'rgba(58,28,92,.92)');
  };
  resize();

  // Vaqt jadvali (s)
  const wordAt = count ? 0.2 : 4.2;
  const lastAt = count ? words.length - 1 : wordAt;            // oxirgi yozuv chiqadigan vaqt
  let fall = lastAt + (count ? 7.5 : 5.5), stopAt = fall + 3.5, endAt = stopAt + 3;

  const stars = Array.from({ length: phone ? 45 : 110 }, () => [Math.random(), Math.random() * 0.75, 0.5 + Math.random(), Math.random() * TAU]);
  let sparks: Spark[] = []; let rockets: Rocket[] = []; let dots: Dot[] = [];
  let q = phone ? 0.6 : 1;      // sifat (uchqun soni ko'paytmasi)
  let t = 0, last = performance.now(), raf = 0, next = 0.2, word = -1, calm = false, veil = 0, flash = 0, flashC = '#fff', slow = 0, step = 0, fell = false, done = false;

  const launch = (big = 0) => {
    step++;
    // Yozuv turgan paytda raketalar chetroqda ochiladi — o'qishga xalaqit bermasin
    const busy = word >= 0 && !fell, side = step % 2 ? 0.08 + Math.random() * 0.2 : 0.72 + Math.random() * 0.2;
    const x = W * (busy ? side : 0.12 + Math.random() * 0.76), ty = H * (busy ? 0.1 + Math.random() * 0.5 : 0.14 + Math.random() * 0.3);
    rockets.push({ x, y: H - 30, vy: -Math.sqrt(2 * 420 * (H - 30 - ty)), ty, c: step % HUES.length, kind: step % 5, big });
  };
  const burst = (r: Rocket) => {
    const willow = r.kind === 2, [c1, c2] = HUES[willow ? 0 : r.c];
    const n = Math.round((r.kind === 1 ? 60 : willow ? 90 : r.kind === 0 ? 110 : 96) * q * (r.big ? 1.4 : 1));
    const v = (phone ? 175 : 265) * (0.85 + Math.random() * 0.3) * (r.big ? 1.3 : 1), rot = r.kind === 4 || r.kind === 3 ? 0 : Math.random() * 0.8 - 0.4;
    const cs = Math.cos(rot), sn = Math.sin(rot), shaped = r.kind === 3 || r.kind === 4;
    for (const [ux, uy] of shape(r.kind, n)) {
      const j = shaped ? 1 : 0.92 + Math.random() * 0.16, max = (willow ? 2.4 : 1.5) + Math.random() * (shaped ? 0.25 : 0.7);
      sparks.push({ x: r.x, y: r.y, vx: (ux * cs - uy * sn) * v * j, vy: (ux * sn + uy * cs) * v * j, life: max, max, c: Math.random() < 0.25 ? c2 : c1, w: r.big ? 2.3 : 1.8, g: willow ? 95 : 48, drag: willow ? 1.5 : 1.9, tail: willow ? 0.16 : 0.06, tw: Math.random() < 0.35 });
    }
    flash = r.big ? 0.5 : 0.28; flashC = c1;
  };

  /** Yozuvni nuqtalarga aylantirish; bor uchqunlar yangi shaklga uchib o'tadi */
  const setWord = (txt: string) => {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); if (!g) return;
    let size = Math.min(phone ? 150 : 230, H * 0.34);
    g.font = `800 ${size}px ${font}`;
    size *= Math.min(1, (W * (phone ? 0.86 : 0.6)) / g.measureText(txt).width);
    const w = c.width = Math.ceil(W), h = c.height = Math.ceil(size * 1.3);
    g.font = `800 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2);
    const px = g.getImageData(0, 0, w, h).data, pts: [number, number][] = [];
    const gap = Math.max(4, size / (phone ? 24 : 30));
    for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) if (px[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 130) pts.push([x, y + H * 0.36 - h / 2]);
    const old = dots; dots = pts.map(([tx, ty], i) => {
      const o = old.length ? old[Math.floor((i / pts.length) * old.length)] : null, a = Math.random() * TAU;
      return { x: o ? o.x : W / 2, y: o ? o.y : H * 0.36, vx: o ? o.vx : Math.cos(a) * 500 * Math.random(), vy: o ? o.vy : Math.sin(a) * 380 * Math.random(), tx, ty, c: i % 7 === 0 ? '#ffffff' : i % 3 ? '#fcd34d' : '#f5b829' };
    });
    if (!old.length) { flash = 0.45; flashC = '#fcd34d'; }
  };
  const scatter = () => {
    fell = true;
    for (const d of dots) sparks.push({ x: d.x, y: d.y, vx: (d.x - W / 2) * 0.5 + (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 120, life: 1.6 + Math.random() * 0.9, max: 2.5, c: d.c, w: 1.8, g: 150, drag: 0.7, tail: 0.06, tw: true });
    dots = [];
  };

  /** Harakat kichik qadamlar bilan: sekin qurilmada ham raketa va uchqunlar o'z vaqtida yetib boradi */
  const move = (dt: number) => {
    const up: Rocket[] = [];
    for (const r of rockets) {
      r.vy += 420 * dt; r.y += r.vy * dt;
      if (r.vy >= -30 || r.y <= r.ty) burst(r); else up.push(r);
    }
    rockets = up;
    sparks = sparks.filter(p => {
      p.life -= dt; if (p.life <= 0) return false;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return true;
    });
    const k = Math.exp(-(count ? 9 : 5.5) * dt), pull = count ? 95 : 32;
    for (const d of dots) { d.vx = d.vx * k + (d.tx - d.x) * pull * dt; d.vy = d.vy * k + (d.ty - d.y) * pull * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.4);
    if (now - last > 30) { if (++slow > 25 && q > 0.35) { q *= 0.7; slow = 0; } } else if (slow > 0) slow -= 0.5;
    t += Math.min((now - last) / 1000, 1); last = now;   // jadval haqiqiy vaqt bilan yuradi, harakat esa sakramaydi

    // Jadval
    const wi = count ? Math.min(words.length - 1, Math.floor(t - wordAt + 0.2)) : t >= wordAt ? 0 : -1;
    if (wi > word && !fell) {
      word = wi; setWord(words[wi]);
      if (count && wi === words.length - 1) for (let i = 0; i < (phone ? 3 : 5); i++) launch(1);   // yarim tun: birdaniga bir necha katta salyut
    }
    // Odam saytdan foydalana boshladi: yozuv matnni to'smasin, sochilib ketadi (yarim tun yozuvi kamida 1,8 s turadi)
    if (calm && !fell && (!count || word === words.length - 1)) { fall = Math.min(fall, Math.max(t, count ? lastAt + 1.8 : 0)); stopAt = fall + 2.5; endAt = stopAt + 3; }
    if (t >= fall && !fell) scatter();
    const party = !count || word === words.length - 1;
    if (t >= next && t < stopAt) {
      launch(t > fall ? 1 : 0);
      next = t + (party ? (phone ? 0.75 : 0.5) * (t > fall ? 0.6 : 1) + Math.random() * 0.4 : 1.6);
    }
    veil += ((calm || t > stopAt + 1.2 ? 0 : 1) - veil) * Math.min(1, dt * (calm ? 7 : 2.6));
    if (t >= endAt || (calm && !count && t > wordAt && !sparks.length && !rockets.length && fell)) { stop(); return; }

    ctx.clearRect(0, 0, W, H);
    if (veil > 0.01) {
      ctx.globalAlpha = veil; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const [x, y, r, p] of stars) { ctx.globalAlpha = veil * (0.35 + 0.35 * Math.sin(t * 1.6 + p)); ctx.fillRect(x * W, y * H, r, r); }
      if (flash > 0.01) {
        const g = ctx.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.35, Math.max(W, H) * 0.7);
        g.addColorStop(0, flashC); g.addColorStop(1, 'transparent');
        ctx.globalAlpha = veil * flash * 0.4; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // Avval chet chizig'i, ustidan to'ldirish: faqat tashqi kontur ko'rinadi va salyut rangida yorishadi
      ctx.globalAlpha = veil; ctx.lineWidth = 3; ctx.strokeStyle = '#4c3a86'; ctx.stroke(city.path);
      if (flash > 0.02) { ctx.globalAlpha = veil * Math.min(1, flash * 2); ctx.strokeStyle = flashC; ctx.stroke(city.path); }
      ctx.globalAlpha = veil; ctx.fillStyle = '#0d0928'; ctx.fill(city.path);
      ctx.globalAlpha = veil * (0.5 + 0.06 * Math.sin(t * 3)); ctx.fillStyle = glow; ctx.fill(city.arches);
      ctx.fillStyle = '#fbbf24';
      for (const [x, y] of city.lit) { ctx.globalAlpha = veil * 0.8; ctx.fillRect(x - 1.5, y - 2, 3, 4); }
    }
    flash *= Math.exp(-dt * 3.2);
    for (let left = dt; left > 1e-4; left -= 0.033) move(Math.min(left, 0.033));

    ctx.lineCap = 'round';
    for (const r of rockets) {
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + Math.sin(t * 30) * 1.5, r.y - r.vy * 0.055); ctx.stroke();
    }
    for (const p of sparks) {
      const a = Math.min(1, (p.life / p.max) * 1.7);
      ctx.globalAlpha = p.tw && p.life < p.max * 0.5 ? a * (0.35 + 0.65 * Math.abs(Math.sin(p.life * 22))) : a;
      ctx.strokeStyle = p.c; ctx.lineWidth = p.w;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * p.tail - 0.1, p.y - p.vy * p.tail); ctx.stroke();
    }
    if (dots.length) {
      const r = phone ? 1.5 : 2;
      for (const d of dots) {
        ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 7 + d.tx * 0.3 + d.ty); ctx.fillStyle = d.c;
        ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, TAU); ctx.fill();
      }
      // Tabrik so'zi — oxirgi yozuv ostida
      const a = Math.min(1, Math.max(0, (t - lastAt - 1) * 1.6)) * Math.min(1, (fall - t) * 2.5);
      if (a > 0) {
        let fs = phone ? 24 : 38; ctx.font = `700 ${fs}px ${font}`;
        const mw = ctx.measureText(wish).width; if (mw > W * 0.9) { fs *= W * 0.9 / mw; ctx.font = `700 ${fs}px ${font}`; }
        ctx.textAlign = 'center'; ctx.globalAlpha = a; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(10,7,32,.75)';
        const y = H * 0.36 + Math.min(phone ? 105 : 165, H * 0.25);
        ctx.strokeText(wish, W / 2, y); ctx.fillStyle = '#fff'; ctx.fillText(wish, W / 2, y);
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  const busyUser = () => { if (t > 0.4) calm = true; };
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !done) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const EV = ['pointerdown', 'wheel', 'touchmove', 'keydown'];
  for (const e of EV) addEventListener(e, busyUser, { passive: true });
  addEventListener('resize', resize); document.addEventListener('visibilitychange', vis);
  function stop() {
    if (done) return; done = true;
    cancelAnimationFrame(raf); cv.remove();
    for (const e of EV) removeEventListener(e, busyUser);
    removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis);
    onEnd?.();
  }
  raf = requestAnimationFrame(frame);
  return stop;
}
