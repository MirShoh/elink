'use client';
// Birinchi kirganda 3 qadamli tanishtiruv oynasi (asl index.html #onboardModal + builder.js → initOnboarding).
// Tugagach sahifa yumshoq yorug'lik to'lqini bilan "ochiladi" (enterAtmosphere).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCatalog } from '@/lib/catalog/store';
import { totalOf } from '@/lib/catalog/util';
import { withTotal } from '@/lib/round-total';

const STEPS = [
  {
    id: 0, iconFA: 'fa-link',
    title: "eLink ga\nxush kelibsiz!",
    subtitle: "O'zbekistonning eng katta onlayn resurslar katalogi. 3000+ foydali sayt va ilova — bitta joyda.",
    feats: [
      { faIco: 'fa-layer-group', bg: 'from-violet-500 to-fuchsia-500', title: '3000+ resurs katalogi', desc: "Ta'lim, davlat xizmatlari, AI vositalar va yana ko'plab sohalar" },
      { faIco: 'fa-magnifying-glass', bg: 'from-violet-400 to-purple-600', title: 'Tez va aqlli qidiruv', desc: "Kategoriya bo'yicha yoki barcha resurslardan bir zumda toping" },
      { faIco: 'fa-moon', bg: 'from-slate-600 to-slate-900', title: 'Qulay interfeys', desc: 'Tungi rejim, mobil va kompyuter uchun optimallashtirilgan' },
    ],
  },
  {
    id: 1, iconFA: 'fa-thumbtack',
    title: "Shaxsiy linklar\nqo'shing va saqlang",
    subtitle: "O'zingizning sevimli saytlaringizni qo'shing — istalgan vaqt 1 klik bilan kiring.",
    feats: [
      { faIco: 'fa-plus', bg: 'from-sky-500 to-cyan-500', title: "Har qanday saytni qo'shing", desc: "O'z shaxsiy resurslaringizni katalogga qo'shing va boshqaring" },
      { faIco: 'fa-heart', bg: 'from-rose-500 to-pink-500', title: "Sevimlilar ro'yxati", desc: 'Tez-tez foydalanayotgan resurslarni ♥ bilan belgilang' },
      { faIco: 'fa-cloud', bg: 'from-blue-500 to-indigo-600', title: 'Bulutda sinxronlanadi', desc: "Ro'yxatingiz barcha qurilmalaringizda avtomatik saqlanadi" },
    ],
  },
  {
    id: 2, iconFA: 'fa-share-nodes',
    title: "Ro'yxat tuzing\nva ulashing",
    subtitle: "Telegram kanal yoki guruhingiz uchun foydali resurslar to'plamini tuzing va bitta qisqa URL orqali ulashing.",
    feats: [
      { faIco: 'fa-rectangle-list', bg: 'from-emerald-500 to-teal-600', title: "Maxsus to'plam yarating", desc: 'Kerakli resurslarni tanlang, sarlavha bering va kutubxona hosil qiling' },
      { faIco: 'fa-link', bg: 'from-teal-500 to-cyan-600', title: '1 ta qisqa URL', desc: "Bir marta ulashing — barcha a'zolar tezda foydalansin" },
      { faIco: 'fa-paper-plane', bg: 'from-cyan-500 to-blue-600', title: 'Telegram / WhatsApp orqali', desc: "Havola orqali do'stlar to'plamingizni bir bosishda import qilsin" },
    ],
  },
];

// Intro tugagach: sahifa yumshoq yorug'lik to'lqini bilan "ochiladi" — yangi muhitga kirgandek
function enterAtmosphere() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const glow = document.createElement('div');
  glow.className = 'el-glow';
  document.body.appendChild(glow);
  document.body.classList.add('el-enter');
  const cards = [...document.querySelectorAll<HTMLElement>('#mainContent .card, #mainContent [data-card], #mainContent article')].slice(0, 18);
  cards.forEach((c, i) => { c.style.animationDelay = (0.25 + i * 0.035) + 's'; c.classList.add('el-rise'); });
  setTimeout(() => {
    glow.remove(); document.body.classList.remove('el-enter');
    cards.forEach(c => { c.classList.remove('el-rise'); c.style.animationDelay = ''; });
  }, 1800);
}

export default function Onboard() {
  const t0 = useCatalog(s => s.t);
  const tot = useCatalog(s => totalOf(s.data));
  const t = (x: string) => withTotal(t0(x), tot);
  const [vis, setVis] = useState(false);
  const [boxIn, setBoxIn] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const tx = useRef<number | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem('lh_onboarded')) return;
      if (location.hash && location.hash.startsWith('#import')) return;
      if (new URLSearchParams(location.search).get('list')) return;
    } catch (e) { return; }
    const tm = setTimeout(() => {
      setVis(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setBoxIn(true)));
    }, 900);
    return () => clearTimeout(tm);
  }, []);

  const closeOnboard = useCallback(() => {
    localStorage.setItem('lh_onboarded', '1');
    setClosing(true);
    setTimeout(() => { setVis(false); enterAtmosphere(); }, 300);
  }, []);
  const obStep = useCallback((d: number) => {
    if (d > 0 && step < STEPS.length - 1) { setDir(d); setStep(step + 1); }
    else if (d < 0 && step > 0) { setDir(d); setStep(step - 1); }
    else if (d > 0 && step === STEPS.length - 1) closeOnboard();
  }, [step, closeOnboard]);

  useEffect(() => {
    if (!vis) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') obStep(1);
      if (e.key === 'ArrowLeft') obStep(-1);
      if (e.key === 'Escape') closeOnboard();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [vis, obStep, closeOnboard]);

  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const anim = dir >= 0 ? 'ob-slide-in' : 'ob-slide-in-left';
  const title = t(s.title);
  const nl = title.indexOf('\n');
  const boxStyle = closing
    ? { transform: 'translateY(16px) scale(0.97)', opacity: 0 }
    : boxIn ? { transform: 'translateY(0)', opacity: 1 } : { transform: 'translateY(20px) scale(0.98)', opacity: 0 };

  return (
    <div id="onboardModal" role="dialog" aria-modal="true" aria-labelledby="obTitle" className={`fixed inset-0 z-[1000] ${vis ? 'flex' : 'hidden'} items-end sm:items-center justify-center p-0 sm:p-4`}>
      <div className="absolute inset-0 ob-backdrop bg-slate-900/75 backdrop-blur-md" />
      <div id="onboardBox" className={`ob-box relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col${vis ? ' ob-step-' + s.id : ''}`}
        style={{ ...boxStyle, transition: 'transform .35s cubic-bezier(.34,1.56,.64,1),opacity .3s ease-out' }}
        onTouchStart={e => { tx.current = e.touches[0].clientX; }}
        onTouchEnd={e => {
          if (tx.current === null) return;
          const dx = e.changedTouches[0].clientX - tx.current;
          if (Math.abs(dx) > 50) obStep(dx < 0 ? 1 : -1);
          tx.current = null;
        }}>
        <div className="ob-header relative px-5 pt-6 pb-5 shrink-0 overflow-hidden">
          <div className="ob-header-bg" />
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div key={'i' + step} id="obIcon" className={`ob-icon w-12 h-12 rounded-2xl flex items-center justify-center mb-3${vis ? ' ' + anim : ''}`} aria-hidden="true">{vis && <i className={`fa-solid ${s.iconFA} text-white text-2xl`} />}</div>
              <h2 key={'t' + step} id="obTitle" className={`text-xl font-black text-white leading-snug mb-1${vis ? ' ' + anim : ''}`}>
                {vis ? (nl >= 0 ? <>{title.slice(0, nl)}<br />{title.slice(nl + 1)}</> : title) : t('eLink xush kelibsiz')}
              </h2>
              <p key={'s' + step} id="obSubtitle" className={`text-[13px] text-white/75 leading-relaxed${vis ? ' ' + anim : ''}`}>{vis ? t(s.subtitle) : ''}</p>
            </div>
            <button onClick={closeOnboard} aria-label={t('Yopish')} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center ml-3 shrink-0 transition-colors">
              <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
            </button>
          </div>
          <div id="obDots" className="flex gap-1.5 mt-4" role="tablist" aria-label={t('Onboarding qadamlari')}>
            {vis && STEPS.map((_, i) => <div key={i} className={`ob-dot${i === step ? ' active' : ''}`} />)}
          </div>
          {vis && <div className="ob-progress" style={{ width: ((step + 1) / STEPS.length * 100) + '%' }} />}
        </div>
        <div key={'b' + step} id="obBody" className={`p-4 space-y-2 overflow-y-auto flex-1${vis ? ' ' + anim : ''}`}>
          {vis && s.feats.map((f, i) => (
            <div key={i} className="ob-feat" style={{ animationDelay: `${i * 0.06}s` }}>
              <div className={`ob-feat-ico bg-gradient-to-br ${f.bg} flex items-center justify-center`}><i className={`fa-solid ${f.faIco} text-white text-base`} /></div>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-800 dark:text-white leading-snug">{t(f.title)}</p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{t(f.desc)}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 pb-4 pt-2 flex gap-2 shrink-0">
          <button id="obBack" onClick={() => obStep(-1)} aria-label={t('Orqaga')} className={`w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 flex items-center justify-center transition-colors hover:bg-slate-100 dark:hover:bg-slate-800${step === 0 ? ' opacity-0 pointer-events-none' : ''}`}>
            <i className="fa-solid fa-arrow-left text-sm" aria-hidden="true" />
          </button>
          <button onClick={() => obStep(1)} id="obNextBtn" aria-label={t('Keyingi qadam: Davom etish')} className="flex-1 ob-btn-next rounded-xl py-3 flex items-center justify-center gap-2 font-bold text-sm">
            <span id="obNextTxt">{t(last ? 'Boshlash' : 'Davom etish')}</span>
            <i id="obNextIco" className={last ? 'fa-solid fa-rocket text-sm' : 'fa-solid fa-arrow-right text-sm'} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
