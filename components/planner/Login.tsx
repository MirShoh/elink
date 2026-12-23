'use client';
// Telegram bilan kirish — shu sahifadagi oynada. Akkaunt va bot Community'da (login — uning manzili), bu yer faqat so'raydi:
// start → bot havolasi, holat → bot START bilan tasdiqladimi. Sessiya cookie'sini Community .elink.uz uchun qo'yadi.
import { useEffect, useState } from 'react';
import { useL } from './pickers';

type St = 'busy' | 'ready' | 'wait' | 'expired' | 'off' | 'error';

export default function Login({ login, prefix, onDone, onLocal }: { login: string; prefix: string; onDone: () => void; /** Yo'riqnomadan keyingi tanlov: kirmasdan davom etish */ onLocal?: () => void }) {
  const { L, lang } = useL();
  const [st, setSt] = useState<St>('busy'), [link, setLink] = useState(''), [ttl, setTtl] = useState(300), [n, setN] = useState(0);

  // Havola oyna ochilishi bilan tayyorlanadi: tugma oddiy havola bo'ladi, brauzer uni to'smaydi
  useEffect(() => {
    let live = true;
    setSt('busy');
    fetch(login + '/api/auth/telegram/start', { method: 'POST', credentials: 'include', body: JSON.stringify({ lang }) }).then(r => r.json())
      .then((r: { ok: boolean; link?: string; ttl?: number; error?: string }) => {
        if (!live) return;
        if (r.ok && r.link && r.link.startsWith('https://t.me/')) { setLink(r.link); setTtl(r.ttl || 300); setSt('ready'); } else setSt(r.error === 'telegram_off' ? 'off' : 'error');
      }).catch(() => { if (live) setSt('error'); });
    return () => { live = false; };
  }, [login, lang, n]);

  const on = st === 'ready' || st === 'wait';
  useEffect(() => {
    if (!on) return;
    let live = true, busy = false;
    const until = Date.now() + ttl * 1000;
    const ask = async () => {
      if (busy || document.hidden) return;
      if (Date.now() > until) { setSt('expired'); return; }
      busy = true;
      const r = await fetch(login + '/api/auth/telegram/holat', { credentials: 'include', cache: 'no-store' }).then(x => x.json()).catch(() => ({ state: 'wait' })) as { state: string };
      busy = false;
      if (!live) return;
      if (r.state === 'ok') { live = false; onDone(); } else if (r.state === 'expired') setSt('expired'); else if (r.state === 'error') setSt('error');
    };
    const t = setInterval(ask, 2000);
    document.addEventListener('visibilitychange', ask);      // Telegram'dan qaytganda kutmasin
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', ask); };
  }, [on, login, ttl, onDone]);

  const rule = L('Kirish orqali |foydalanish shartlari| va |maxfiylik qoidalari|ga rozilik bildirasiz.').split('|');
  const icon = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff" /><path fill="#229ED9" d="M5.4 11.8l10.9-4.2c.5-.2 1 .1.8.9l-1.9 8.8c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.9 5.3-4.8c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.9z" /></svg>;
  return (
    <div className="pl-lg">
      <ul>
        <li><i className="fa-solid fa-bell" aria-hidden="true" /><span><b>{L('Eslatma faqat sizga keladi')}</b>{L("Telegram ishlaringizni o'zingizga eslatish uchun kerak.")}</span></li>
        <li><i className="fa-solid fa-mobile-screen" aria-hidden="true" /><span><b>{L('Hamma qurilmada bir xil')}</b>{L("Ishlaringiz telefon va kompyuterda birga turadi.")}</span></li>
      </ul>
      {on ? <a className="tg" href={link} target="_blank" rel="noopener noreferrer" onClick={() => setSt('wait')}>{icon}{L('Telegramni ochish')}</a>
        : st === 'off' ? null : <button type="button" className="tg" disabled={st === 'busy'} onClick={() => setN(x => x + 1)}>{icon}{st === 'busy' ? L('Telegramni ochish') : L('Qayta urinish')}</button>}
      <p className="s" role="status">{st === 'wait' ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{L('Botda START tugmasini bosing, kutyapmiz')}</>
        : st === 'expired' ? L("Havola muddati tugadi. Qayta urinib ko'ring.") : st === 'off' ? L("Telegram orqali kirish hozircha yoqilmagan.") : st === 'error' ? L("Kirib bo'lmadi. Qayta urinib ko'ring.") : L("Botda START tugmasini bosasiz. Telefon raqami so'ralmaydi.")}</p>
      {onLocal ? <><p className="or"><span>{L('yoki')}</span></p>
        <button type="button" className="lc" onClick={onLocal}><i className="fa-solid fa-laptop" aria-hidden="true" /><span><b>{L('Shu brauzerda davom etish')}</b><small>{L("Kirmasdan, eslatmasiz. Keyin ham ulasa bo'ladi.")}</small></span><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button></> : null}
      <p className="n">{rule[0]}<a href={login + prefix + '/terms/'} target="_blank" rel="noopener">{rule[1]}</a>{rule[2]}<a href={login + prefix + '/privacy/'} target="_blank" rel="noopener">{rule[3]}</a>{rule[4]}</p>
    </div>
  );
}
