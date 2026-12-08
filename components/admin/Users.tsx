// Foydalanuvchilar (asl renderUsers / deleteUser): user_data jadvali
'use client';
import { useState } from 'react';
import { useAdmin } from './ctx';
import { fmtDate, supa } from './lib';
import { confirm2, Empty, StatCard, toast } from './ui';

export default function Users(_: { visit: number }) {
  const A = useAdmin();
  const { users } = A;
  const [q0, setQ] = useState('');
  const totalFavs = users.reduce((a, u) => a + (u.favorites?.length || 0), 0);
  const totalCustom = users.reduce((a, u) => a + (u.custom_apps?.length || 0), 0);
  const withFavs = users.filter(u => u.favorites?.length > 0).length;
  const q = q0.toLowerCase();
  const data = q ? users.filter(u => (u.user_id || '').toLowerCase().includes(q)) : users;

  function deleteUser(userId: string) {
    if (!userId) return;
    confirm2(`Foydalanuvchini o'chirasizmi?`, `ID: ${userId} — sevimlilar va shaxsiy resurslar ham o'chadi.`, async () => {
      try {
        await supa(`/rest/v1/user_data?user_id=eq.${encodeURIComponent(userId)}`, 'DELETE', null, 'return=minimal');
        A.setUsers(list => list.filter(u => u.user_id !== userId));
        toast("Foydalanuvchi o'chirildi");
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  return (
    <>
      <div className="page-header"><h2>👥 Foydalanuvchilar</h2><p>Ro&apos;yxatga olingan foydalanuvchilar ma&apos;lumotlari</p></div>
      <div className="stat-grid" id="usersKpi">
        <StatCard bg="rgba(14,165,233,.12)" ico="fa-users" color="var(--sky)" val={users.length} label="Jami foydalanuvchi" />
        <StatCard bg="rgba(244,63,94,.12)" ico="fa-heart" color="var(--rose)" val={totalFavs} label="Jami sevimlilar" />
        <StatCard bg="rgba(217,70,239,.12)" ico="fa-folder" color="var(--fuchsia)" val={totalCustom} label="Shaxsiy resurslar" />
        <StatCard bg="rgba(16,185,129,.12)" ico="fa-user-check" color="var(--emerald)" val={withFavs} label="Sevimli saqlagan" />
      </div>
      <div className="panel">
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-users" /> Foydalanuvchilar ro&apos;yxati</div><div className="fb-search" style={{ maxWidth: 200 }}><i className="fa-solid fa-magnifying-glass" /><input type="text" id="usrSearch" placeholder="ID qidirish..." value={q0} onChange={e => setQ(e.target.value)} /></div></div>
        <div id="usersTable" className="panel-body np">
          {!data.length ? <Empty ico="fa-users" text="Foydalanuvchilar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr>
                <th>#</th><th>User ID</th><th>Sevimlilar</th>
                <th>Shaxsiy resurslar</th><th>Ro&apos;yxatga olingan</th><th>So&apos;nggi faollik</th><th>Amallar</th>
              </tr></thead>
              <tbody>{data.map((u, i) => (
                <tr key={u.user_id ?? i}>
                  <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#7c3aed,#d946ef)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                        {(u.user_id || '?').substring(0, 2).toUpperCase()}
                      </div>
                      <code className="tbl-mono" style={{ fontSize: 10 }}>{(u.user_id || '—').substring(0, 24)}{(u.user_id || '').length > 24 ? '…' : ''}</code>
                    </div>
                  </td>
                  <td><span className="badge badge-violet" title={(u.favorites || []).slice(0, 5).join(', ')}>{(u.favorites || []).length} ❤️</span></td>
                  <td><span className="badge badge-violet">{(u.custom_apps || []).length} 📁</span></td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{fmtDate(u.created_at)}</td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{u.last_seen ? fmtDate(u.last_seen) : '—'}</td>
                  <td><button className="act-btn delete" onClick={() => deleteUser(u.user_id || '')}><i className="fa-solid fa-trash" /></button></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>
    </>
  );
}
