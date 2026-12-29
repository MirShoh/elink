'use client';
// Telegram bilan kirish — planner sahifasidagi oyna (eslatmalar uchun Telegram kerak). Oqimning o'zi: lib/account/tg.ts
import { useTgLogin } from '@/lib/account/tg';
import { useL } from './pickers';

export default function Login({ login, prefix, onDone, onLocal }: { login: string; prefix: string; onDone: () => void; /** Yo'riqnomadan keyingi tanlov: kirmasdan davom etish */ onLocal?: () => void }) {
  const { L, lang } = useL();
  const { st, link, on, opened, retry } = useTgLogin(login, lang, onDone);
  const rule = L('Kirish orqali |foydalanish shartlari| va |maxfiylik qoidalari|ga rozilik bildirasiz.').split('|');
  const icon = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff" /><path fill="#229ED9" d="M5.4 11.8l10.9-4.2c.5-.2 1 .1.8.9l-1.9 8.8c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.9 5.3-4.8c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.9z" /></svg>;
  return (
    <div className="pl-lg">
      <ul>
        <li><i className="fa-solid fa-bell" aria-hidden="true" /><span><b>{L('Eslatma faqat sizga keladi')}</b>{L("Telegram ishlaringizni o'zingizga eslatish uchun kerak.")}</span></li>
        <li><i className="fa-solid fa-mobile-screen" aria-hidden="true" /><span><b>{L('Hamma qurilmada bir xil')}</b>{L("Ishlaringiz telefon va kompyuterda birga turadi.")}</span></li>
      </ul>
      {on ? <a className="tg" href={link} target="_blank" rel="noopener noreferrer" onClick={opened}>{icon}{L('Telegramni ochish')}</a>
        : st === 'off' ? null : <button type="button" className="tg" disabled={st === 'busy'} onClick={retry}>{icon}{st === 'busy' ? L('Telegramni ochish') : L('Qayta urinish')}</button>}
      <p className="s" role="status">{st === 'wait' ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />{L('Botda START tugmasini bosing, kutyapmiz')}</>
        : st === 'expired' ? L("Havola muddati tugadi. Qayta urinib ko'ring.") : st === 'off' ? L("Telegram orqali kirish hozircha yoqilmagan.") : st === 'error' ? L("Kirib bo'lmadi. Qayta urinib ko'ring.") : L("Botda START tugmasini bosasiz. Telefon raqami so'ralmaydi.")}</p>
      {onLocal ? <><p className="or"><span>{L('yoki')}</span></p>
        <button type="button" className="lc" onClick={onLocal}><i className="fa-solid fa-laptop" aria-hidden="true" /><span><b>{L('Shu brauzerda davom etish')}</b><small>{L("Kirmasdan, eslatmasiz. Keyin ham ulasa bo'ladi.")}</small></span><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button></> : null}
      <p className="n">{rule[0]}<a href={login + prefix + '/terms/'} target="_blank" rel="noopener">{rule[1]}</a>{rule[2]}<a href={login + prefix + '/privacy/'} target="_blank" rel="noopener">{rule[3]}</a>{rule[4]}</p>
    </div>
  );
}
