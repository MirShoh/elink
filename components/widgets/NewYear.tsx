'use client';
// Yangi yil bezagi (10-dekabr — 14-yanvar): fonda haqiqiy qorga o'xshash, chuqurlikli yog'ayotgan qor va bir nechta iliq
// miltillovchi chiroqlar (multfilmcha emoji va to'q chiziqli parchalar yo'q — foydalanuvchi talabi 2026-12-21).
// Qor: oppoq, chekkasi xira (uzoqdagisi mayda va xiraroq, yaqindagisi katta va yumshoq — "bokeh"), orasida kam sonli nozik
// kumushrang kristallar; tebranib, aylanib tushadi, vaqti-vaqti bilan yengil shamol (sichqoncha ham ta'sir qiladi).
// Kontent ustida (z-index 35, bosishlarga xalaqit bermaydi; oynalar undan yuqorida) — oq kartalar ortida qor ko'rinmasdi. Tugma bilan o'chiriladi (localStorage "lh_ny_off"). Tejamkor: kompyuterda ~150, telefonda ~60 zarra;
// sahifa yashirin bo'lsa to'xtaydi; "kamroq harakat" sozlamasida umuman ishlamaydi.
// Yoqilgan davr <html class="ny"> — <head> skripti qo'yadi (logotipdagi qalpoqcha ham shunga bog'liq).
import { useEffect, useState } from 'react';

type P = { x: number; y: number; z: number; r: number; vy: number; sw: number; ph: number; fq: number; rot: number; vr: number; kind: 0 | 1; fl: number; a: number };
type L = { x: number; y: number; r: number; ph: number; sp: number; vx: number; vy: number; hue: number };

/** Yumshoq qor donasi: markazi to'liq, chetga qarab eriydi. Tunda oppoq; kunduzi (oq fonda oq ko'rinmaydi) — muzdek och havorang */
function softFlake(blur: number, light: boolean): HTMLCanvasElement {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); if (!g) return c;
  const R = S / 2, col = light ? '125,170,230' : '255,255,255';
  const core = 0.42 - blur * 0.3;          // blur 0 — aniq, 1 — juda xira (fokusdan tashqari)
  const gr = g.createRadialGradient(R, R, 0, R, R, R);
  gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(Math.max(0.08, core), `rgba(${col},.9)`);
  gr.addColorStop(Math.min(0.9, core + 0.3), `rgba(${col},.3)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.fill();
  return c;
}

/** Nozik muz kristali: ingichka shoxchalar, yengil yorug'lik (tunda oq, kunduzi och havorang) — to'q kontur yo'q */
function crystal(seed: number, light: boolean): HTMLCanvasElement {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const S = 96, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); if (!g) return c;
  const R = S * 0.44, cx = S / 2;
  const nb = 2 + Math.floor(rnd() * 2);
  const br = Array.from({ length: nb }, (_, i) => ({ t: 0.3 + (i + rnd() * 0.6) * (0.6 / nb), l: (0.14 + rnd() * 0.2) * (1 - i * 0.15) }));
  const arm = () => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R);
    for (const b of br) {
      const y = -R * b.t, L = R * b.l;
      for (const d of [-1, 1]) { g.moveTo(0, y); g.lineTo(d * L * Math.sin(Math.PI / 3), y - L * Math.cos(Math.PI / 3)); }
    }
    g.stroke();
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.translate(cx, cx);
  g.shadowColor = light ? 'rgba(147,197,253,.9)' : 'rgba(255,255,255,.9)'; g.shadowBlur = 5;
  g.strokeStyle = light ? 'rgba(125,170,230,.95)' : 'rgba(241,245,249,.95)';
  g.lineWidth = S * 0.026;
  for (let k = 0; k < 6; k++) { arm(); g.rotate(Math.PI / 3); }
  g.restore();
  return c;
}

/** Iliq chiroq (bokeh): oltinrang yumshoq doira */
function glow(hue: number): HTMLCanvasElement {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); if (!g) return c;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `hsla(${hue},95%,82%,1)`); gr.addColorStop(0.25, `hsla(${hue},95%,68%,.55)`); gr.addColorStop(1, `hsla(${hue},95%,60%,0)`);
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return c;
}

export default function NewYear({ label }: { label: string }) {
  const [on, setOn] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const ny = document.documentElement.classList.contains('ny');
    setActive(ny);
    let off = false;
    try { off = localStorage.getItem('lh_ny_off') === '1'; } catch { /* */ }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setOn(ny && !off && !reduce);
  }, []);

  useEffect(() => {
    if (!on) return;
    const cv = document.createElement('canvas');
    cv.className = 'ny-snow';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    if (!ctx) { cv.remove(); return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0;
    const resize = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();

    // Spraytlar bir marta chiziladi (kunduzgi va tungi rejim uchun alohida)
    const SOFT = [0, 0.35, 0.7, 1];          // xiralik darajalari
    const FL = 5;
    const spr = (light: boolean) => ({ soft: SOFT.map(b => softFlake(b, light)), cry: Array.from({ length: FL }, (_, i) => crystal(i + 1, light)) });
    const sp = { light: spr(true), dark: spr(false) };
    const glows = [42, 36, 48].map(glow);

    const N = W < 768 ? 60 : 150;
    const mk = (top: boolean): P => {
      const z = Math.pow(Math.random(), 1.6);   // ko'pi uzoqda (mayda), ozi yaqinda (katta)
      const kind: 0 | 1 = z > 0.35 && Math.random() < 0.16 ? 1 : 0;
      return {
        x: Math.random() * W, y: top ? -20 - Math.random() * 60 : Math.random() * H, z, kind,
        r: kind ? 5 + z * 9 : 1.2 + z * z * 9 + Math.random() * 1.2,
        fl: kind ? Math.floor(Math.random() * FL) : (z < 0.15 ? 1 : z > 0.85 ? 3 : z > 0.6 ? 2 : 0),
        vy: 0.22 + z * 1.15 + Math.random() * 0.15, sw: 0.25 + Math.random() * 0.9, fq: 0.006 + Math.random() * 0.014,
        ph: Math.random() * Math.PI * 2, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.01,
        a: 0.3 + z * 0.5,          // kontent ustida — matnni to'smasin
      };
    };
    const ps: P[] = Array.from({ length: N }, () => mk(false)).sort((p, q) => p.z - q.z);
    const NL = W < 768 ? 4 : 9;
    const ls: L[] = Array.from({ length: NL }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H, r: 14 + Math.random() * 26, ph: Math.random() * 6.28, sp: 0.008 + Math.random() * 0.012,
      vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.08, hue: i % glows.length,
    }));

    let wind = 0, windT = 0, mouse = 0, raf = 0, last = performance.now(), t = 0;
    const onMove = (e: PointerEvent) => { mouse = ((e.clientX / W) - 0.5) * 0.8; };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('resize', resize);

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 16.7, 3); last = now; t += dt;
      // Shamol: sekin o'zgaruvchi asos + vaqti-vaqti bilan esadigan yengil quyun + sichqoncha
      const gust = Math.max(0, Math.sin(t * 0.004)) ** 6 * 1.4;
      windT = Math.sin(t * 0.0011) * 0.35 + gust + mouse;
      wind += (windT - wind) * 0.015;
      const dark = document.documentElement.classList.contains('dark');
      const S = dark ? sp.dark : sp.light;
      ctx.clearRect(0, 0, W, H);
      // Iliq chiroqlar — faqat tungi rejimda (och fonda dog'dek ko'rinadi), sekin miltillaydi
      if (dark) ctx.globalCompositeOperation = 'lighter';
      if (dark) for (const l of ls) {
        l.ph += l.sp * dt; l.x += l.vx * dt; l.y += l.vy * dt;
        if (l.x < -60) l.x = W + 50; else if (l.x > W + 60) l.x = -50;
        if (l.y < -60) l.y = H + 50; else if (l.y > H + 60) l.y = -50;
        ctx.globalAlpha = 0.16 * (0.55 + 0.45 * Math.sin(l.ph));
        ctx.drawImage(glows[l.hue], l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const p of ps) {
        p.ph += p.fq * dt;
        p.y += (p.vy + Math.sin(p.ph * 1.7) * 0.08) * dt;
        p.x += (Math.sin(p.ph) * p.sw * (0.4 + p.z * 0.6) + wind * (0.3 + p.z * 1.2)) * dt;
        p.rot += (p.vr + wind * 0.002) * dt;
        if (p.y > H + 30) Object.assign(p, mk(true));
        if (p.x < -30) p.x = W + 20; else if (p.x > W + 30) p.x = -20;
        ctx.globalAlpha = Math.min(1, p.a * (dark ? 0.95 : 1));
        if (p.kind) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.drawImage(S.cry[p.fl], -p.r, -p.r, p.r * 2, p.r * 2); ctx.restore();
        } else {
          ctx.drawImage(S.soft[p.fl], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener('visibilitychange', vis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove); removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', vis);
      cv.remove();
    };
  }, [on]);

  if (!active) return null;
  const toggle = () => {
    const v = !on; setOn(v);
    try { localStorage.setItem('lh_ny_off', v ? '0' : '1'); } catch { /* */ }
  };
  return (
    <button type="button" className={'ny-btn' + (on ? ' on' : '')} onClick={toggle} aria-pressed={on} aria-label={label} title={label}>
      <span aria-hidden="true">❄️</span>
    </button>
  );
}
