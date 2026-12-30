'use client';
// Akkaunt: "Kirish" tugmalari, kirish oynasi (Google / Telegram) va akkaunt menyusi (til, mavzu, chiqish).
// Katalog hammaga ochiq; shaxsiy ro'yxat, saqlanganlar va kun tartibi faqat kirganlarga (lib/account/gate.ts).
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import { ACCOUNT_WAYS, PLANNER_ON } from '@/lib/nav-menu';
import { check, getState, GUEST, start, subscribe, type AccState } from '@/lib/account/saved';
import { dropWant, OPEN, openAccount } from '@/lib/account/gate';
import { useTgLogin } from '@/lib/account/tg';

const T = {
  uz: { in: 'Kirish', acc: 'Akkaunt', title: "eLink'ga kirish", close: 'Yopish', sub: "Saqlanganlar, shaxsiy ro'yxat va kun tartibi hamma qurilmangizda.",
    g: 'Google bilan kirish', tg: 'Telegram bilan kirish', again: 'Telegram: qayta urinish', wait: 'Botda START tugmasini bosing', exp: "Havola muddati tugadi, qayta urinib ko'ring.", err: "Telegram bilan ulanib bo'lmadi, qayta urinib ko'ring.",
    no: "Aloqa yo'q. Birozdan keyin qayta urinib ko'ring.", r: ['Kirish orqali ', 'shartlar', ' va ', 'maxfiylik qoidalari', 'ga rozilik bildirasiz.'],
    ok: 'Hammasi saqlangan', busy: 'Saqlanmoqda', late: "Aloqa yo'q, keyin o'zi saqlanadi", full: "Ba'zi yozuvlar akkauntga sig'madi", out: 'Chiqish', or: 'yoki', sure: 'Akkauntdan chiqasizmi?', stay: 'Qolish', lang: 'Til', dark: 'Tungi rejim',
    outErr: "Aloqa yo'q, oxirgi o'zgarishlar hali saqlanmadi. Keyinroq urinib ko'ring.", hi: 'Xush kelibsiz', go: 'Davom etish', keep: "{n} ta saqlanganingiz akkauntingizda, hamma qurilmangizda ochiladi.", none: "Endi saqlaganlaringiz va kun tartibingiz hamma qurilmangizda turadi." },
  ru: { in: 'Войти', acc: 'Аккаунт', title: 'Вход в eLink', close: 'Закрыть', sub: 'Сохранённое, личный список и план дня на всех ваших устройствах.',
    g: 'Войти через Google', tg: 'Войти через Telegram', again: 'Telegram: повторить', wait: 'Нажмите START в боте', exp: 'Срок ссылки истёк, попробуйте ещё раз.', err: 'Не удалось связаться с Telegram, попробуйте ещё раз.',
    no: 'Нет связи. Попробуйте чуть позже.', r: ['Входя, вы принимаете ', 'условия', ' и ', 'политику конфиденциальности', '.'],
    ok: 'Всё сохранено', busy: 'Сохраняем', late: 'Нет связи, сохранится позже', full: 'Часть записей не поместилась в аккаунт', out: 'Выйти', or: 'или', sure: 'Выйти из аккаунта?', stay: 'Остаться', lang: 'Язык', dark: 'Тёмная тема',
    outErr: 'Нет связи, последние изменения ещё не сохранены. Попробуйте позже.', hi: 'Добро пожаловать', go: 'Продолжить', keep: 'Сохранённых записей в аккаунте: {n}. Они доступны на всех ваших устройствах.', none: 'Теперь сохранённое и план дня будут на всех ваших устройствах.' },
  en: { in: 'Sign in', acc: 'Account', title: 'Sign in to eLink', close: 'Close', sub: 'Your saved items, personal list and daily plan on every device.',
    g: 'Continue with Google', tg: 'Continue with Telegram', again: 'Telegram: try again', wait: 'Press START in the bot', exp: 'The link has expired, please try again.', err: 'Could not reach Telegram, please try again.',
    no: 'No connection. Please try again shortly.', r: ['By signing in you accept the ', 'terms', ' and ', 'privacy policy', '.'],
    ok: 'Everything is saved', busy: 'Saving', late: 'No connection, will be saved later', full: 'Some entries did not fit in the account', out: 'Sign out', or: 'or', sure: 'Sign out of your account?', stay: 'Stay', lang: 'Language', dark: 'Dark mode',
    outErr: 'No connection, the latest changes are not saved yet. Please try later.', hi: 'Welcome', go: 'Continue', keep: 'Saved items in your account: {n}. You can open them on any device.', none: 'Your saved items and daily plan will now be on every device.' },
} satisfies Record<Lang, Record<string, string | string[]>>;

const MENU = 'el-acc-menu';
const useAcc = () => useSyncExternalStore(subscribe, getState, () => GUEST);
const initial = (s: string) => ([...s.trim()][0] || '?').toUpperCase();

/** top — tepa panel, icon — telefon sarlavhasi, side — telefon menyusi */
export function AccountButton({ lang, variant }: { lang: Lang; variant: 'top' | 'icon' | 'side' }) {
  const { user } = useAcc(), t = T[lang];
  if (!ACCOUNT_WAYS.length) return null;
  const label = user ? `${t.acc}: ${user}` : t.in;
  return (
    <button type="button" data-acc-open={user ? undefined : ''} className={'acc-btn ' + variant} onClick={e => user ? window.dispatchEvent(new CustomEvent(MENU, { detail: e.currentTarget.getBoundingClientRect() })) : openAccount()} aria-label={label} title={label} aria-haspopup="dialog">
      {user ? <span className="av" aria-hidden="true">{initial(user)}</span> : <i className="fa-solid fa-circle-user" aria-hidden="true" />}
      {variant === 'icon' ? null : <span className="nm">{user ? user.trim().split(/\s+/)[0] : t.in}</span>}
    </button>
  );
}

/** Sarlavhasiz oyna: yopish tugmasi burchakda, qolgani ichidagi mazmunda */
export function Dialog({ label, close, onClose, children, cls = '' }: { cls?: string; label: string; close: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={'acc-dlg ' + cls} aria-label={label} onClose={onClose} onMouseDown={e => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="in">{children}<button type="button" className="x" aria-label={close} onClick={() => ref.current?.close()}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></div>
    </dialog>
  );
}

export const G_ICON = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.400v2.900h3.700c2.2-2 3.4-5 3.4-8.500z" /><path fill="#34A853" d="M12 23.500c3.1 0 5.7-1 7.6-2.800l-3.7-2.900c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.700H1.800v3A11.5 11.5 0 0 0 12 23.500z" /><path fill="#FBBC05" d="M5.6 14.200a6.9 6.9 0 0 1 0-4.400v-3H1.800a11.5 11.5 0 0 0 0 10.400z" /><path fill="#EA4335" d="M12 5.100c1.7 0 3.2.6 4.4 1.700l3.3-3.300A11.5 11.5 0 0 0 1.8 6.800l3.8 3C6.5 7.1 9 5.1 12 5.100z" /></svg>;
export const TG_ICON = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#229ED9" /><path fill="#fff" d="M5.4 11.800l10.9-4.200c.5-.2 1 .1.8.900l-1.9 8.800c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.300c-.2.2-.3.3-.6.300l.2-2.9 5.3-4.800c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.9z" /></svg>;

/** Ilova ichidagi brauzer (Telegram, Instagram): Google u yerda kirishga ruxsat bermaydi */
const inApp = () => /; wv\)|Instagram|FBAN|FBAV/.test(navigator.userAgent) || 'TelegramWebviewProxy' in window;

function SignIn({ lang, login, onDone }: { lang: Lang; login: string; onDone: () => void }) {
  const t = T[lang], tgOn = ACCOUNT_WAYS.includes('telegram');
  const tg = useTgLogin(tgOn ? login : '', lang, onDone);
  const here = location.origin + location.pathname, next = here.length + location.search.length < 400 ? here + location.search : here;
  const google = ACCOUNT_WAYS.includes('google') && !(tgOn && inApp());
  return (
    <div className="acc-in">
      <img src="/images/eLink_Logo-128.png" alt="" width={56} height={56} />
      <h2>{t.title}</h2>
      <p className="sub">{t.sub}</p>
      {!login ? <p className="s" role="alert">{t.no}</p> : <>
        {google ? <a className="w" href={`${login}/api/auth/google?next=${encodeURIComponent(next)}`} data-no-prerender="" onClick={() => { try { sessionStorage.setItem('el_acc_go', '1'); } catch { /* */ } }}>{G_ICON}<span>{t.g}</span></a> : null}
        {google && tgOn && tg.st !== 'off' ? <p className="or"><span>{t.or}</span></p> : null}
        {!tgOn || tg.st === 'off' ? null : tg.on ? <a className="w" href={tg.link} target="_blank" rel="noopener noreferrer" onClick={tg.opened}>{TG_ICON}<span>{t.tg}</span></a>
          : <button type="button" className="w" disabled={tg.st === 'busy'} onClick={tg.retry}>{TG_ICON}<span>{tg.st === 'busy' ? t.tg : t.again}</span></button>}
        <p className="s" role="status">{tg.st === 'wait' ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{t.wait}</> : tgOn && tg.st === 'expired' ? t.exp : tgOn && tg.st === 'error' ? t.err : null}</p>
        <p className="n">{t.r[0]}<a href={login + PREFIX[lang] + '/terms/'} target="_blank" rel="noopener">{t.r[1]}</a>{t.r[2]}<a href={login + PREFIX[lang] + '/privacy/'} target="_blank" rel="noopener">{t.r[3]}</a>{t.r[4]}</p>
      </>}
    </div>
  );
}

type Row = { t: string; el: HTMLElement };
/** Til va mavzu akkaunt menyusida (kirgan odamda). Asl tugmalar sarlavhada yashirin turadi, shu qatorlar o'shalarni bosadi */
function Prefs({ lang }: { lang: Lang }) {
  const t = T[lang], [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [langs] = useState<Row[]>(() => [...(document.querySelector('.lang-sw')?.querySelectorAll('a') || [])].map(el => ({ t: el.textContent || '', el })));
  const theme = () => { document.querySelector<HTMLElement>('#themeBtnTop,[data-theme-btn]')?.click(); setDark(document.documentElement.classList.contains('dark')); };
  return (
    <div className="acc-pref">
      {langs.length ? <div className="row"><span><i className="fa-solid fa-globe" aria-hidden="true" />{t.lang}</span>
        <div className="seg" role="group" aria-label={t.lang}>{langs.map(x => <button key={x.t} type="button" aria-pressed={x.t.toLowerCase() === lang} onClick={() => x.el.click()}>{x.t}</button>)}</div></div> : null}
      <button type="button" className="row" role="switch" aria-checked={dark} onClick={theme}><span><i className="fa-solid fa-moon" aria-hidden="true" />{t.dark}</span><i className="sw" aria-hidden="true" /></button>
    </div>
  );
}

/** Akkaunt menyusi: kim kirgani, til, mavzu, chiqish. Til va mavzu tugmalarining o'zi sarlavhada qoladi (yashirin), menyu o'shalarni bosadi */
function Menu({ lang, s, at, onClose }: { lang: Lang; s: AccState; at: DOMRect; onClose: () => void }) {
  const t = T[lang], bad = s.st === 'wait' || s.st === 'full', ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(false), [sure, setSure] = useState(false);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const off = (e: PointerEvent) => { const x = e.target as Element; if (!ref.current?.contains(x) && !x.closest?.('.acc-btn')) onClose(); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', off); window.addEventListener('resize', onClose);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', off); window.removeEventListener('resize', onClose); };
  }, [onClose]);
  const out = async () => {
    setBusy(true); setErr(false);
    const { leave } = await import('@/lib/account/leave');
    if (!(await leave(s.login, 'auto'))) { setErr(true); setBusy(false); }
  };
  const w = 272, up = at.bottom > innerHeight / 2;
  return (
    <div ref={ref} className="acc-menu" role="dialog" aria-label={t.acc} tabIndex={-1}
      style={{ width: w, left: Math.max(10, Math.min(at.right - w, innerWidth - w - 10)), ...(up ? { bottom: innerHeight - at.top + 8 } : { top: at.bottom + 8 }) }}>
      <div className="me"><span className="av" aria-hidden="true">{initial(s.user || '')}</span><div><b>{s.user}</b>
        <p className={bad ? 'bad' : undefined} role="status">{s.st === 'wait' ? t.late : s.st === 'full' ? t.full : s.st === 'busy' ? t.busy : t.ok}</p></div></div>
      <Prefs lang={lang} />
      {err ? <p className="late" role="alert">{t.outErr}</p> : null}
      {sure ? <div className="ask" role="group" aria-label={t.sure}><b>{t.sure}</b>
        <div><button type="button" autoFocus onClick={() => { setSure(false); setErr(false); }}>{t.stay}</button><button type="button" className="yes" disabled={busy || !s.login} onClick={() => void out()}>{t.out}</button></div></div>
        : <button type="button" className="row out" onClick={() => setSure(true)}><span><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{t.out}</span></button>}
    </div>
  );
}

const count = () => { try { return ['lh_favs', 'lh_custom_apps'].reduce((n, k) => { const v = JSON.parse(localStorage.getItem(k) || '[]'); return n + (Array.isArray(v) ? v.length : 0); }, 0); } catch { return 0; } };
/** Kirgandan keyin bir marta: kim kirgani va yozuvlari joyida ekani */
function Welcome({ lang, s, onClose }: { lang: Lang; s: AccState; onClose: () => void }) {
  const t = T[lang], ref = useRef<HTMLDivElement>(null), [n] = useState(count);
  return (
    <Dialog cls="hello" label={t.hi} close={t.close} onClose={onClose}>
      <div className="acc-hi" ref={ref}>
        <svg className="tick" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="33" pathLength="1" /><path d="M22 37.5 32 47.500 51 27" pathLength="1" /></svg>
        <h2>{t.hi}{s.user ? `, ${s.user.trim().split(/\s+/)[0]}` : ''}!</h2>
        <p role="status">{n && s.st === 'ok' ? t.keep.replace('{n}', String(n)) : t.none}</p>
        <button type="button" className="go" autoFocus onClick={() => ref.current?.closest('dialog')?.close()}>{t.go}</button>
      </div>
    </Dialog>
  );
}

/** Sahifada bitta: tenglashtirishni boshlaydi, oynani ko'rsatadi */
export default function AccountHost({ lang }: { lang: Lang }) {
  const s = useAcc(), t = T[lang];
  const [open, setOpen] = useState(false), [hello, setHello] = useState(false), [menu, setMenu] = useState<DOMRect | null>(null);
  const shutMenu = useCallback(() => setMenu(null), []);
  const done = useCallback(async () => {
    const ok = await check();
    if (PLANNER_ON) void import('@/lib/planner/sync').then(m => m.check());   // ishlar ham shu akkauntda
    if (ok) { setOpen(false); setHello(true); }
  }, []);
  useEffect(() => {
    if (!ACCOUNT_WAYS.length) return;
    try { start(); } catch { return; }                                         // xotira yopiq bo'lsa akkauntsiz ishlaydi
    const show = () => { setHello(false); setOpen(true); if (!getState().login) void check(); };
    const hi = () => { setHello(true); if (PLANNER_ON) void import('@/lib/planner/sync').then(m => m.check()); };
    const onMenu = (e: Event) => { const at = (e as CustomEvent<DOMRect>).detail; setMenu(m => m ? null : at); if (!getState().login) void check(); };
    const w = window as unknown as { __elAcc?: number };
    if (w.__elAcc === 1) { document.documentElement.classList.remove('el-nav'); if (!getState().user) show(); }
    w.__elAcc = 2;
    window.addEventListener(MENU, onMenu); window.addEventListener(OPEN, show); window.addEventListener('el-acc-in', hi);
    return () => { window.removeEventListener(MENU, onMenu); window.removeEventListener(OPEN, show); window.removeEventListener('el-acc-in', hi); };
  }, []);
  useEffect(() => { const c = document.documentElement.classList; c.toggle('el-user', !!s.user); c.toggle('el-guest', ACCOUNT_WAYS.length > 0 && !s.user && !s.off); if (!s.user) setMenu(null); }, [s.user, s.off]);
  if (!ACCOUNT_WAYS.length) return null;
  // Kirmasdan yopilsa, boshlangan ish ham unutiladi: keyin kutilmaganda saqlanib qolmasin
  const closed = () => { setOpen(false); if (!getState().user) dropWant(); };
  return (
    <>
      {open && !s.user ? <Dialog label={t.title} close={t.close} onClose={closed}><SignIn lang={lang} login={s.login || document.documentElement.dataset.login || ''} onDone={done} /></Dialog> : null}
      {menu && s.user ? <Menu lang={lang} s={s} at={menu} onClose={shutMenu} /> : null}
      {hello && s.user ? <Welcome lang={lang} s={s} onClose={() => setHello(false)} /> : null}
    </>
  );
}
