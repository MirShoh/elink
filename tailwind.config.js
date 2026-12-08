/** @type {import('tailwindcss').Config} */
const fs = require('fs');
const path = require('path');

// Kategoriya ranglari (masalan "from-blue-700 to-blue-500") katalog ichida (data.js) — ular JS da
// runtime qo'yiladi, shuning uchun Tailwind ularni kod ichidan topa olmaydi. Katalogdan o'qib safelist ga qo'shamiz.
function catalogGradients() {
  try {
    const src = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8');
    const m = src.match(/_D\s*=\s*"([^"]+)"/);
    const b = Buffer.from(m[1], 'base64');
    const K = 'elink_uz_2026_secure';
    for (let i = 0; i < b.length; i++) b[i] ^= K.charCodeAt(i % K.length);
    const data = JSON.parse(b.toString('utf8'));
    return [...new Set(data.flatMap(c => String(c.gr || '').split(/\s+/)).filter(Boolean))];
  } catch (e) { return []; }
}

module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-jakarta)', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      animation: {
        'fade-up': 'fadeUp .28s ease-out forwards',
        'pop': 'pop .18s ease-out forwards',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(.9)' },
          '60%': { transform: 'scale(1.08)' },
          '100%': { transform: 'scale(1)' },
        },
      },
    },
  },
  // Faqat JS da string birlashtirish orqali dinamik hosil bo'ladigan classlar
  safelist: [
    'text-amber-500','text-slate-400','text-orange-500','text-violet-400',
    'text-violet-500','text-violet-600','text-rose-500','text-rose-600',
    'text-emerald-400','text-emerald-500','text-blue-500','text-sky-500',
    'bg-violet-100','bg-violet-200','bg-rose-100','bg-rose-50',
    'bg-slate-200','bg-slate-700','bg-amber-50','bg-blue-50','bg-red-50',
    'dark:bg-violet-500/20','dark:bg-violet-500/30','dark:bg-rose-500/20',
    'dark:bg-rose-500/15','dark:bg-blue-500/10','dark:bg-amber-500/10',
    'dark:bg-red-500/10','dark:text-violet-300','dark:text-violet-400',
    'dark:text-rose-400',
    'do-pop',
    'opacity-0','opacity-30','scale-95','scale-105',
    'ring-2','ring-violet-400/50',
    'translate-y-0','translate-y-4',
    'line-clamp-1','line-clamp-2','line-clamp-3',
    'fa-spin',
    'accent-violet-500',
    ...catalogGradients(),
  ],
  plugins: [],
};
