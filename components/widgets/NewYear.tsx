'use client';
// Yangi yil bezagi (10-dekabr — 14-yanvar): fonda chuqurlik (3D) hissi bilan yog'ayotgan qor, orasida archa, yulduz, sovg'a va qor parchalari.
// Kontent ortida (bg-app ustida, z-index -1), sichqonchani kuzatib yengil "shamol". Tugma bilan o'chiriladi (localStorage "lh_ny_off").
// Tejamkor: kompyuterda ~90, telefonda ~40 zarra; sahifa yashirin bo'lsa to'xtaydi; "kamroq harakat" sozlamasida umuman ishlamaydi.
// Yoqilgan davr <html class="ny"> — <head> skripti qo'yadi (logotipdagi qalpoqcha ham shunga bog'liq).
import { useEffect, useState } from 'react';

const ICONS = ['🎄', '⭐', '🎁', '❄️'];

type P = { x: number; y: number; z: number; r: number; vy: number; sw: number; ph: number; rot: number; vr: number; icon: number };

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

    // Belgilarni bir marta kichik canvasga chizib olamiz (har kadrda matn chizish qimmat)
    const sprites = ICONS.map(ch => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); if (g) { g.font = '48px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 32, 36); }
      return c;
    });

    const N = W < 768 ? 40 : 90;
    const mk = (top: boolean): P => {
      const z = Math.random();               // 0 — uzoq (kichik, sekin, xira), 1 — yaqin (katta, tez)
      const icon = Math.random() < 0.14 ? Math.floor(Math.random() * ICONS.length) : -1;
      return {
        x: Math.random() * W, y: top ? -20 - Math.random() * 40 : Math.random() * H, z,
        r: icon >= 0 ? 11 + z * 13 : 1.4 + z * 3.6, vy: 0.25 + z * 1.1, sw: 0.3 + Math.random() * 0.8,
        ph: Math.random() * Math.PI * 2, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02, icon,
      };
    };
    const ps: P[] = Array.from({ length: N }, () => mk(false)).sort((a, b) => a.z - b.z);

    let wind = 0, windT = 0, raf = 0, last = performance.now();
    const onMove = (e: PointerEvent) => { windT = ((e.clientX / W) - 0.5) * 1.2; };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('resize', resize);

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 16.7, 3); last = now;
      wind += (windT - wind) * 0.02;
      const dark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.ph += 0.01 * dt;
        p.y += p.vy * dt;
        p.x += (Math.sin(p.ph) * p.sw + wind * (0.4 + p.z)) * dt;
        p.rot += p.vr * dt;
        if (p.y > H + 30) Object.assign(p, mk(true));
        if (p.x < -30) p.x = W + 20; else if (p.x > W + 30) p.x = -20;
        const a = dark ? 0.35 + p.z * 0.6 : 0.5 + p.z * 0.5;
        if (p.icon >= 0) {
          ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.drawImage(sprites[p.icon], -p.r, -p.r, p.r * 2, p.r * 2); ctx.restore();
        } else {
          ctx.globalAlpha = a;
          ctx.fillStyle = dark ? '#ffffff' : '#8b9cf0';   // kunduzgi rejimda och fonda ko'rinishi uchun ko'kish
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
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
