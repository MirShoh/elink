// Kirish oynasi (asl doLogin): parol serverda tekshiriladi (Server Action), sessiya — httpOnly cookie
'use client';
import { useState } from 'react';
import { adminLogin } from '@/lib/actions/admin';

export default function Login({ hidden, onLogin }: { hidden: boolean; onLogin: () => void }) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  async function doLogin() {
    const p = pass.trim();
    if (!p) { setErr('Parol kiritilishi shart!'); return; }
    try {
      // Parol noto'g'ri yoki urinishlar ko'p — server o'z xabarini qaytaradi
      const data = await adminLogin(p);
      if (!data.ok) {
        setErr(data.error || "Noto'g'ri parol!");
        setShake(true);
        setTimeout(() => setShake(false), 500);
        return;
      }
      // Muvaffaqiyat. Eski versiyalar brauzerda saqlagan token, eski baza kaliti va "parol"ni tozalaymiz.
      ['adm_token', 'adm_url', 'adm_key', 'adm_pass'].forEach(k => localStorage.removeItem(k));
      onLogin();
    } catch (e) {
      setErr('Xato: ' + (e.message || 'Ulanib bo‘lmadi'));
    }
  }
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') doLogin(); };

  return (
    <div id="loginScreen" style={hidden ? { display: 'none' } : undefined}>
      <div className="login-bg" />
      <div className={'login-card' + (shake ? ' login-shake' : '')} id="loginCard">
        <div className="login-logo">
          <div className="login-ico"><img src="/images/eLink_Logo.png" alt="eLink" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 16 }} /></div>
          <div><div className="login-title">Admin Panel</div><div className="login-sub">eLink boshqaruv tizimi</div></div>
        </div>
        <div className="lf">
          <label>Foydalanuvchi nomi</label>
          <div className="lf-inp"><i className="fa-solid fa-user" /><input type="text" id="loginUser" placeholder="admin" autoComplete="username" value={user} onChange={e => setUser(e.target.value)} onKeyDown={onKey} /></div>
        </div>
        <div className="lf">
          <label>Parol</label>
          <div className="lf-inp"><i className="fa-solid fa-lock" /><input type="password" id="loginPass" placeholder="••••••••" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={onKey} /></div>
        </div>
        <div id="loginErr" className="login-err" style={err ? { display: 'flex' } : undefined}><i className="fa-solid fa-circle-xmark" /><span id="loginErrTxt">{err ?? "Noto'g'ri login yoki parol!"}</span></div>
        <button className="login-btn" onClick={doLogin}><i className="fa-solid fa-arrow-right-to-bracket" /> Kirish</button>
      </div>
    </div>
  );
}
