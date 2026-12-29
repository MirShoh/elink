'use client';
// Akkaunt: "Kirish" tugmalari, kirish oynasi (Google / Telegram), kirgandan keyingi oyna va bir martalik eslatma.
// Kirish ixtiyoriy: hamma narsa kirmasdan ham ishlaydi, kirgan odamda saqlanganlar va ro'yxatlar hamma qurilmada bir xil bo'ladi.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import { ACCOUNT_WAYS, PLANNER_ON } from '@/lib/nav-menu';
import { check, getState, SAVED_EVENT, start, subscribe, type AccState } from '@/lib/account/saved';
import { useTgLogin } from '@/lib/account/tg';

const T = {
  uz: { in: 'Kirish', acc: 'Akkaunt', title: "eLink'ga kirish", close: 'Yopish',
    b1: 'Hamma qurilmada bir xil', b1s: "Saqlanganlar, shaxsiy ro'yxat va papkalar telefonda ham, kompyuterda ham turadi.", b2: "Hech narsa yo'qolmaydi", b2s: "Shu brauzerdagi ro'yxatlaringiz akkauntingizga qo'shiladi.",
    g: 'Google bilan kirish', tg: 'Telegram bilan kirish', again: 'Telegram: qayta urinish', wait: 'Botda START tugmasini bosing, kutyapmiz', exp: "Telegram havolasining muddati tugadi, qayta urinib ko'ring.", err: "Telegram bilan ulanib bo'lmadi, qayta urinib ko'ring.",
    note: "Parol va telefon raqami so'ralmaydi.", no: "Aloqa yo'q. Birozdan keyin qayta urinib ko'ring.",
    r: ['Kirish orqali ', 'foydalanish shartlari', ' va ', 'maxfiylik qoidalari', 'ga rozilik bildirasiz.'],
    ok: "Ro'yxatlaringiz akkauntda saqlangan", busy: 'Saqlanmoqda', late: "Aloqa yo'q. O'zgarishlar shu brauzerda turibdi, keyin o'zi yuboriladi.", full: "Ba'zi yozuvlar akkauntga saqlanmadi, ular shu brauzerda qoladi.",
    fav: 'Saqlanganlar', app: "Shaxsiy ro'yxat", dir: 'Papkalar', set: "Akkaunt sozlamalari va o'chirish", out: 'Akkauntdan chiqish',
    wipe: "Chiqqanda ro'yxatlarni bu qurilmadan o'chirish", wipes: 'Umumiy kompyuter uchun. Akkauntingizda saqlanib qoladi.', outErr: "Aloqa yo'q, oxirgi o'zgarishlar hali saqlanmadi. Keyinroq urinib ko'ring.",
    hi: "Kirdingiz. Ro'yxatlaringiz endi hamma qurilmada.", ask: "Saqlaganlaringiz telefon va kompyuterda birga ko'rinsinmi?" },
  ru: { in: 'Войти', acc: 'Аккаунт', title: 'Вход в eLink', close: 'Закрыть',
    b1: 'Одинаково на всех устройствах', b1s: 'Сохранённое, личный список и папки будут и на телефоне, и на компьютере.', b2: 'Ничего не потеряется', b2s: 'Списки из этого браузера добавятся в ваш аккаунт.',
    g: 'Войти через Google', tg: 'Войти через Telegram', again: 'Telegram: повторить', wait: 'Нажмите START в боте, мы ждём', exp: 'Срок ссылки Telegram истёк, попробуйте ещё раз.', err: 'Не удалось связаться с Telegram, попробуйте ещё раз.',
    note: 'Пароль и номер телефона не нужны.', no: 'Нет связи. Попробуйте чуть позже.',
    r: ['Входя, вы принимаете ', 'условия использования', ' и ', 'политику конфиденциальности', '.'],
    ok: 'Ваши списки сохранены в аккаунте', busy: 'Сохраняем', late: 'Нет связи. Изменения остались в этом браузере и отправятся позже.', full: 'Часть записей не сохранилась в аккаунте, они остались в этом браузере.',
    fav: 'Сохранённое', app: 'Личный список', dir: 'Папки', set: 'Настройки и удаление аккаунта', out: 'Выйти из аккаунта',
    wipe: 'При выходе удалить списки с этого устройства', wipes: 'Для общего компьютера. В аккаунте всё останется.', outErr: 'Нет связи, последние изменения ещё не сохранены. Попробуйте позже.',
    hi: 'Вы вошли. Ваши списки теперь на всех устройствах.', ask: 'Показывать сохранённое и на телефоне, и на компьютере?' },
  en: { in: 'Sign in', acc: 'Account', title: 'Sign in to eLink', close: 'Close',
    b1: 'The same on every device', b1s: 'Saved items, your personal list and folders on both phone and computer.', b2: 'Nothing gets lost', b2s: 'The lists in this browser are added to your account.',
    g: 'Continue with Google', tg: 'Continue with Telegram', again: 'Telegram: try again', wait: 'Press START in the bot, we are waiting', exp: 'The Telegram link has expired, please try again.', err: 'Could not reach Telegram, please try again.',
    note: 'No password or phone number needed.', no: 'No connection. Please try again shortly.',
    r: ['By signing in you accept the ', 'terms of use', ' and ', 'privacy policy', '.'],
    ok: 'Your lists are saved to your account', busy: 'Saving', late: 'No connection. Changes stay in this browser and will be sent later.', full: 'Some entries were not saved to the account, they stay in this browser.',
    fav: 'Saved', app: 'Personal list', dir: 'Folders', set: 'Account settings and deletion', out: 'Sign out',
    wipe: 'Remove the lists from this device when signing out', wipes: 'For a shared computer. Everything stays in your account.', outErr: 'No connection, the latest changes are not saved yet. Please try later.',
    hi: 'Signed in. Your lists are now on every device.', ask: 'See your saved items on both phone and computer?' },
} satisfies Record<Lang, Record<string, string | string[]>>;

const OPEN = 'el-acc-open', NUDGE = 'el_acc_nudge';
export const openAccount = () => window.dispatchEvent(new Event(OPEN));
const OFF: AccState = getState();
const useAcc = () => useSyncExternalStore(subscribe, getState, () => OFF);
const initial = (s: string) => ([...s.trim()][0] || '?').toUpperCase();
const count = (k: string) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : 0; } catch { return 0; } };

/** top — tepa panel, icon — telefon sarlavhasi, side — telefon menyusi */
export function AccountButton({ lang, variant }: { lang: Lang; variant: 'top' | 'icon' | 'side' }) {
  const { user } = useAcc(), t = T[lang];
  if (!ACCOUNT_WAYS.length) return null;
  const label = user ? `${t.acc}: ${user}` : t.in;
  return (
    <button type="button" className={'acc-btn ' + variant} onClick={openAccount} aria-label={label} title={label} aria-haspopup="dialog">
      {user ? <span className="av" aria-hidden="true">{initial(user)}</span> : <i className="fa-solid fa-circle-user" aria-hidden="true" />}
      {variant === 'icon' ? null : <span className="nm">{user ? user.trim().split(/\s+/)[0] : t.in}</span>}
    </button>
  );
}

function Dialog({ label, close, onClose, children }: { label: string; close: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="acc-dlg" aria-label={label} onClose={onClose} onMouseDown={e => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="in"><header><h2>{label}</h2><button type="button" aria-label={close} onClick={() => ref.current?.close()}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></header>{children}</div>
    </dialog>
  );
}

const G_ICON = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.400v2.900h3.700c2.2-2 3.4-5 3.4-8.500z" /><path fill="#34A853" d="M12 23.500c3.1 0 5.7-1 7.6-2.800l-3.7-2.900c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.700H1.800v3A11.5 11.5 0 0 0 12 23.500z" /><path fill="#FBBC05" d="M5.6 14.200a6.9 6.9 0 0 1 0-4.400v-3H1.800a11.5 11.5 0 0 0 0 10.400z" /><path fill="#EA4335" d="M12 5.100c1.7 0 3.2.6 4.4 1.700l3.3-3.300A11.5 11.5 0 0 0 1.8 6.800l3.8 3C6.5 7.1 9 5.1 12 5.100z" /></svg>;
const TG_ICON = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff" /><path fill="#229ED9" d="M5.4 11.800l10.9-4.200c.5-.2 1 .1.8.900l-1.9 8.800c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.300c-.2.2-.3.3-.6.300l.2-2.9 5.3-4.800c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.9z" /></svg>;

/** Ilova ichidagi brauzer (Telegram, Instagram): Google u yerda kirishga ruxsat bermaydi */
const inApp = () => /; wv\)|Instagram|FBAN|FBAV/.test(navigator.userAgent) || 'TelegramWebviewProxy' in window;

function SignIn({ lang, login, onDone }: { lang: Lang; login: string; onDone: () => void }) {
  const t = T[lang], tgOn = ACCOUNT_WAYS.includes('telegram');
  const tg = useTgLogin(tgOn ? login : '', lang, onDone);
  const here = location.origin + location.pathname, next = here.length + location.search.length < 400 ? here + location.search : here;
  const google = ACCOUNT_WAYS.includes('google') && !(tgOn && inApp());
  return (
    <div className="acc-in">
      <ul>
        <li><i className="fa-solid fa-mobile-screen" aria-hidden="true" /><span><b>{t.b1}</b>{t.b1s}</span></li>
        <li><i className="fa-solid fa-heart" aria-hidden="true" /><span><b>{t.b2}</b>{t.b2s}</span></li>
      </ul>
      {!login ? <p className="s" role="alert">{t.no}</p> : <>
        {google ? <a className="w g" href={`${login}/api/auth/google?next=${encodeURIComponent(next)}`} data-no-prerender="" onClick={() => { try { sessionStorage.setItem('el_acc_go', '1'); } catch { /* */ } }}>{G_ICON}{t.g}</a> : null}
        {!tgOn || tg.st === 'off' ? null : tg.on ? <a className="w tg" href={tg.link} target="_blank" rel="noopener noreferrer" onClick={tg.opened}>{TG_ICON}{t.tg}</a>
          : <button type="button" className="w tg" disabled={tg.st === 'busy'} onClick={tg.retry}>{TG_ICON}{tg.st === 'busy' ? t.tg : t.again}</button>}
        <p className="s" role="status">{tg.st === 'wait' ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{t.wait}</> : tgOn && tg.st === 'expired' ? t.exp : tgOn && tg.st === 'error' ? t.err : t.note}</p>
        <p className="n">{t.r[0]}<a href={login + PREFIX[lang] + '/terms/'} target="_blank" rel="noopener">{t.r[1]}</a>{t.r[2]}<a href={login + PREFIX[lang] + '/privacy/'} target="_blank" rel="noopener">{t.r[3]}</a>{t.r[4]}</p>
      </>}
    </div>
  );
}

function Mine({ lang, s }: { lang: Lang; s: AccState }) {
  const t = T[lang], bad = s.st === 'wait' || s.st === 'full';
  const [wipe, setWipe] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  const out = async () => {
    setBusy(true); setErr(false);
    const { leave } = await import('@/lib/account/leave');
    if (!(await leave(s.login, wipe))) { setErr(true); setBusy(false); }
  };
  return (
    <div className="acc-me">
      <div className="me"><span className="av" aria-hidden="true">{initial(s.user || '')}</span><div><b>{s.user}</b>
        <p className={bad ? 'bad' : ''} role="status"><i className={'fa-solid ' + (bad ? 'fa-triangle-exclamation' : 'fa-circle-check')} aria-hidden="true" />{s.st === 'wait' ? t.late : s.st === 'full' ? t.full : s.st === 'busy' ? t.busy : t.ok}</p></div></div>
      <dl><div><dt>{t.fav}</dt><dd>{count('lh_favs')}</dd></div><div><dt>{t.app}</dt><dd>{count('lh_custom_apps')}</dd></div><div><dt>{t.dir}</dt><dd>{count('lh_folders')}</dd></div></dl>
      {s.login ? <a className="set" href={`${s.login}${PREFIX[lang]}/settings/`} target="_blank" rel="noopener"><i className="fa-solid fa-gear" aria-hidden="true" />{t.set}<i className="fa-solid fa-chevron-right" aria-hidden="true" /></a> : null}
      <label className="ck"><input type="checkbox" checked={wipe} onChange={e => setWipe(e.target.checked)} /><span><b>{t.wipe}</b><small>{t.wipes}</small></span></label>
      {err ? <p className="late" role="alert">{t.outErr}</p> : null}
      <button type="button" className="out" disabled={busy || !s.login} onClick={() => void out()}><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />{t.out}</button>
    </div>
  );
}

/** Sahifada bitta: tenglashtirishni boshlaydi, oynani va eslatmani ko'rsatadi */
export default function AccountHost({ lang }: { lang: Lang }) {
  const s = useAcc(), t = T[lang];
  const [open, setOpen] = useState(false), [bar, setBar] = useState<'' | 'hi' | 'ask'>('');
  const done = useCallback(async () => {
    const ok = await check();
    if (PLANNER_ON) void import('@/lib/planner/sync').then(m => m.check());   // ishlar ham shu akkauntda
    if (ok) { setOpen(false); setBar('hi'); }
  }, []);
  useEffect(() => {
    if (!ACCOUNT_WAYS.length) return;
    let tm = 0;
    try { start(); } catch { return; }                                         // xotira yopiq bo'lsa akkauntsiz ishlaydi
    const show = () => { setBar(''); setOpen(true); if (!getState().login) void check(); };
    const hi = () => { setBar('hi'); if (PLANNER_ON) void import('@/lib/planner/sync').then(m => m.check()); };
    // Uchinchi resurs saqlanganda bir marta: foydasi ko'ringan payt
    const saved = () => {
      if (getState().user || count('lh_favs') < 3 || localStorage.getItem(NUDGE)) return;
      clearTimeout(tm);
      tm = window.setTimeout(() => { if (getState().user || document.querySelector('dialog[open]')) return; localStorage.setItem(NUDGE, '1'); setBar('ask'); }, 2500);
    };
    window.addEventListener(OPEN, show); window.addEventListener('el-acc-in', hi); window.addEventListener(SAVED_EVENT, saved);
    return () => { clearTimeout(tm); window.removeEventListener(OPEN, show); window.removeEventListener('el-acc-in', hi); window.removeEventListener(SAVED_EVENT, saved); };
  }, []);
  useEffect(() => { if (!bar) return; const x = setTimeout(() => setBar(''), bar === 'hi' ? 5000 : 15000); return () => clearTimeout(x); }, [bar]);
  if (!ACCOUNT_WAYS.length) return null;
  return (
    <>
      {open ? <Dialog key={s.user ? 'me' : 'in'} label={s.user ? t.acc : t.title} close={t.close} onClose={() => setOpen(false)}>{s.user ? <Mine lang={lang} s={s} /> : <SignIn lang={lang} login={s.login} onDone={done} />}</Dialog> : null}
      {bar ? <div className="acc-bar" role="status"><i className={'fa-solid ' + (bar === 'hi' ? 'fa-circle-check' : 'fa-mobile-screen')} aria-hidden="true" /><span>{bar === 'hi' ? t.hi : t.ask}</span>
        {bar === 'ask' ? <button type="button" className="go" onClick={() => { setBar(''); setOpen(true); if (!getState().login) void check(); }}>{t.in}</button> : null}
        <button type="button" className="x" aria-label={t.close} onClick={() => setBar('')}><i className="fa-solid fa-xmark" aria-hidden="true" /></button></div> : null}
    </>
  );
}
