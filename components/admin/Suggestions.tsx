// Resurs takliflari (asl renderSuggestions / setSuggStatus / deleteSugg / addFromSugg)
'use client';
import { useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { fmtDate, supa } from './lib';
import { confirm2, Empty, StatusBadge, toast } from './ui';

// Manzil kaliti: domen + yo'l (katalogda bormi tekshiruvi uchun)
const urlKey = (u: string) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, ''); } catch { return ''; } };

const PILLS: [string, string][] = [['all', 'Barchasi'], ['pending', '⏳ Kutmoqda'], ['approved', '✅ Tasdiqlandi'], ['rejected', '❌ Rad etildi']];

export default function Suggestions(_: { visit: number }) {
  const A = useAdmin();
  const { sugg, allStatic, supaRes } = A;
  const [filter, setFilter] = useState('all');
  const [q0, setQ] = useState('');

  const resKeys = useMemo(() => new Set(allStatic.map(r => urlKey(r.u || '')).concat(supaRes.map(r => urlKey(r.url || '')))), [allStatic, supaRes]);
  const exists = (s: any) => { const k = urlKey(s.url || ''); return !!k && resKeys.has(k); };

  const q = q0.toLowerCase();
  let data = sugg;
  if (filter !== 'all') data = data.filter(s => (s.status || 'pending') === filter);
  if (q) data = data.filter(s => (s.name + s.url + (s.description || '')).toLowerCase().includes(q));

  function deleteSugg(id: any) {
    confirm2("Taklifni o'chirasizmi?", "Bu amalni qaytarib bo'lmaydi.", async () => {
      try {
        await supa(`/rest/v1/suggestions?id=eq.${id}`, 'DELETE', null, 'return=minimal');
        A.setSugg(list => list.filter(s => s.id !== id));
        toast("Taklif o'chirildi");
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  return (
    <>
      <div className="page-header"><h2>💡 Resurs takliflari</h2><p>Foydalanuvchilar taklif qilgan yangi resurslar</p></div>
      <div className="panel">
        <div className="filter-bar">
          <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" id="suggSearch" placeholder="Qidirish..." value={q0} onChange={e => setQ(e.target.value)} /></div>
          {PILLS.map(([k, l]) => <button key={k} className={'filter-pill' + (filter === k ? ' active' : '')} data-sf={k} onClick={() => setFilter(k)}>{l}</button>)}
        </div>
        <div id="suggTable">
          {!data.length ? <Empty ico="fa-lightbulb" text="Takliflar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr>
                <th>#</th><th>Nomi</th><th>URL</th><th>Tavsif</th>
                <th>Muallif</th><th>Status</th><th>Sana</th><th>Amallar</th>
              </tr></thead>
              <tbody>{data.map((s, i) => (
                <tr key={s.id ?? i}>
                  <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                  <td><span style={{ fontWeight: 700, color: 'var(--text)' }}>{s.name || '—'}</span>{exists(s) ? <> <span className="tag-mini" title="Shu manzil katalogda allaqachon bor">katalogda bor</span></> : null}</td>
                  <td>{s.url ? <a href={s.url} target="_blank" className="tbl-link">{s.url.substring(0, 35)}…</a> : '—'}</td>
                  <td style={{ color: 'var(--muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(s.description || '').substring(0, 60)}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 11 }}>{s.contact || '—'}</td>
                  <td><StatusBadge status={s.status || 'pending'} type="sugg" /></td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{fmtDate(s.created_at)}</td>
                  <td>
                    <div className="act-btns">
                      {(!s.status || s.status === 'pending') && <>
                        <button className="act-btn approve" onClick={() => A.setSuggStatus(s.id, 'approved')}><i className="fa-solid fa-check" /> Tasdiqlash</button>
                        <button className="act-btn reject" onClick={() => A.setSuggStatus(s.id, 'rejected')}><i className="fa-solid fa-xmark" /> Rad</button>
                        <button className="act-btn edit" onClick={() => A.openResModal({ n: s.name || '', u: s.url || '', d: s.description || '', v: false, _suggId: s.id })} title="Resurs formasini taklif ma'lumotlari bilan ochadi"><i className="fa-solid fa-plus" /> Katalogga qo&apos;shish</button>
                      </>}
                      <button className="act-btn delete" onClick={() => deleteSugg(s.id)}><i className="fa-solid fa-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>
    </>
  );
}
