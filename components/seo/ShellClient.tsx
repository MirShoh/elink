'use client';
// Statik sahifalar qobig'ining brauzer qismi (asl seo-shell.js → SHELL_JS): menyu, tungi rejim, menyudagi sonlar,
// til va tekshiruv rejimini eslab qolish
import { useCommunityUrl } from '@/lib/community-url';
import { useToday } from '@/lib/planner/use-today';
import { useEffect, useState, type ReactNode } from 'react';
import { SAVED_REMOTE } from '@/lib/account/saved';
import { useLocked } from '@/lib/account/gate';
import { useShell } from './shell-store';

// Tayyor tavsiyalar soni (katalog → DEFAULT_COLLECTIONS) — menyudagi "Tavsiyalar" soni katalogdagidek chiqishi uchun
const DEFAULT_PICKS = 16;

/** Til va ?qoralama=1 rejimini eslab qolish; Escape — menyuni yopish; body.sb-open */
export function ShellEffects() {
  const sbOpen = useShell(s => s.sbOpen);
  useEffect(() => {
    const d = document.documentElement;
    // Til: shu sahifa tili eslab qolinadi — aks holda katalogga o'tganda sahifa avval bir tilda ochilib,
    // keyin eslab qolingan boshqa tilga qayta yo'naltirilardi (2 marta yuklanish)
    try { if (/^(uz|ru|en)$/.test(d.lang) && localStorage.getItem('elink_lang') !== d.lang) localStorage.setItem('elink_lang', d.lang); } catch { /* */ }
    // Tekshiruv rejimi (?qoralama=1) boshqa sahifalarga o'tganda ham saqlansin
    try {
      if (/[?&]qoralama=1/.test(location.search)) sessionStorage.setItem('elink_qoralama', '1');
      if (/[?&]qoralama=0/.test(location.search)) sessionStorage.removeItem('elink_qoralama');
      if (sessionStorage.getItem('elink_qoralama') === '1') useShell.getState().setQoralama(true);
    } catch { /* */ }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') useShell.getState().setSb(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { document.body.classList.toggle('sb-open', sbOpen); }, [sbOpen]);
  return null;
}

/** /how-to/ havolasi — tekshiruv rejimida /how-to/?qoralama=1 */
export function QandayLink({ className, children, ...rest }: { className?: string; children: ReactNode; 'aria-current'?: 'page'; title?: string }) {
  const q = useShell(s => s.qoralama);
  return <a className={className} href={q ? '/how-to/?qoralama=1' : '/how-to/'} {...rest}>{children}</a>;
}

export function MenuButton({ label }: { label: string }) {
  const open = useShell(s => s.sbOpen);
  return (
    <button className="tb-btn menu-btn" type="button" aria-label={label} aria-controls="sb" aria-expanded={open ? 'true' : 'false'}
      onClick={() => useShell.getState().setSb(!open)}><i className="fa-solid fa-bars" aria-hidden="true" /></button>
  );
}

export function SbOverlay() {
  return <div className="sb-overlay" aria-hidden="true" onClick={() => useShell.getState().setSb(false)} />;
}

/** Tungi / kunduzgi rejim — katalog bilan bir xil "lh_theme" sozlamasi */
export function ThemeButton({ dark: darkLbl, light, toDark, toLight }: { dark: string; light: string; toDark: string; toLight: string }) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);
  const toggle = () => {
    const v = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('lh_theme', v ? 'dark' : 'light'); } catch { /* */ }
    setDark(v);
  };
  return (
    <button className="tb-btn" type="button" data-theme-btn aria-label={dark == null ? undefined : dark ? toLight : toDark} onClick={toggle}>
      <i className={'fa-solid ' + (dark ? 'fa-sun' : 'fa-moon')} aria-hidden="true" /><span className="lbl">{dark ? light : darkLbl}</span>
    </button>
  );
}

/** Chap menyudagi sonlar — katalog bilan bir xil (shaxsiy ro'yxat, saqlanganlar, tavsiyalar) */
export function CountBadge({ kind, className }: { kind: 'my' | 'fav' | 'picks'; className?: string }) {
  const lock = useLocked() && kind !== 'picks', [n, setN] = useState(0);
  useEffect(() => {
    const L = (k: string) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : 0; } catch { return 0; } };
    const f = () => setN(kind === 'my' ? L('lh_custom_apps') : kind === 'fav' ? L('lh_favs') : DEFAULT_PICKS + L('lh_collections'));
    f();
    window.addEventListener(SAVED_REMOTE, f);   // akkauntdan yangisi keldi
    return () => window.removeEventListener(SAVED_REMOTE, f);
  }, [kind]);
  return <em className={className} data-cnt={kind} hidden={!n || lock}>{n || null}</em>;
}

/** "Kun tartibim" yonidagi son: bugun qolgan ishlar */
export function PlanBadge() {
  const { left: all } = useToday(), left = useLocked() ? 0 : all;
  return <em hidden={!left}>{left || null}</em>;
}

/** Kirmagan odamga: bo'lim akkaunt bilan ochiladi */
export function Lock() {
  return useLocked() ? <i className="acc-lock fa-solid fa-circle-user" aria-hidden="true" /> : null;
}

export function SuggestButton({ children, className }: { children: ReactNode; className: string }) {
  return <button className={className} type="button" data-suggest onClick={() => useShell.getState().setSg(true)}>{children}</button>;
}

export function Toast() {
  const msg = useShell(s => s.toast);
  return <div className="sg-toast" id="sgToast" role="status" hidden={!msg}><i className="fa-solid fa-circle-check" aria-hidden="true" /><span>{msg}</span></div>;
}

/** Community tugmasi — katalog menyusidagi bilan bir xil; community sayti yo'q hostlarda ko'rinmaydi */
export function CommunityButton({ label }: { label: string }) {
  const url = useCommunityUrl();
  return url ? <a className="sb-cta cm" href={url} aria-label={label} title={label}><i className="fa-solid fa-users" aria-hidden="true" />{label}</a> : null;
}
