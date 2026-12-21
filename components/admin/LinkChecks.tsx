// Havolalar tekshiruvi (2026-12-11): katalogdagi resurs havolalari har dushanba serverda tekshiriladi
// (host: myserver-elink-weekly → link_checks jadvali). Bu yerda faqat natija: ishlamayotganlar, bot himoyasi,
// boshqa saytga yo'naltiradiganlar. "Qayta tekshirish" — shu zahoti (adminCheckSites), "Tahrirlash" — resurs oynasi.
'use client';
import { useEffect, useState } from 'react';
import { adminCheckSites, type SiteCheck } from '@/lib/actions/admin';
import { useAdmin } from './ctx';
import { fmtDate, staleCheck, STALE_MSG, supa } from './lib';
import { Empty, Loading, StatCard, toast } from './ui';

type Row = { url: string; name: string; category: string; status: number; kind: string; error: string | null; final_url: string | null; fail_count: number; first_fail_at: string | null; checked_at: string };

const KIND: Record<string, string> = {
  dns: 'Domen topilmadi', ssl: 'SSL sertifikat xatosi', timeout: 'Javob bermadi', conn: 'Ulanib bo\'lmadi', http: 'Sahifa xatosi', blocked: 'Bloklangan / bot himoyasi', sslwarn: 'SSL ogohlantirish', ok: 'Ishlayapti',
};
const isDead = (r: Row) => r.kind !== 'ok' && r.kind !== 'blocked' && r.kind !== 'sslwarn';
const PILLS: [string, string][] = [['dead', '🔴 2+ hafta ishlamayapti'], ['new', '🟠 Shu hafta ochilmadi'], ['moved', "↪️ Boshqa saytga yo'naltiradi"], ['blocked', '🛡️ Bloklangan / bot himoyasi']];

export default function LinkChecks({ visit }: { visit: number }) {
  const A = useAdmin();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState('dead');
  const [q0, setQ] = useState('');
  const [re, setRe] = useState<Record<string, SiteCheck | 'busy'>>({});
  const [last, setLast] = useState('');

  useEffect(() => {
    let off = false;
    supa('/rest/v1/link_checks?select=*&or=(kind.neq.ok,final_url.not.is.null)&order=fail_count.desc,name.asc&limit=5000')
      .then(r => { if (!off) { setRows(Array.isArray(r) ? r : []); setErr(null); } })
      .catch(e => { if (!off) { setRows([]); setErr(e.message); } });
    // Oxirgi tekshiruv vaqti (muammosiz bo'lsa ham)
    supa('/rest/v1/link_checks?select=checked_at&order=checked_at.desc&limit=1')
      .then(r => { if (!off) setLast(Array.isArray(r) && r[0] ? r[0].checked_at : ''); }).catch(() => {});
    return () => { off = true; };
  }, [visit, A.refreshKey]);

  if (!rows) return <Loading />;
  const dead = rows.filter(r => isDead(r) && r.fail_count >= 2);
  const fresh = rows.filter(r => isDead(r) && r.fail_count < 2);
  const moved = rows.filter(r => r.kind === 'ok' && r.final_url);
  const blocked = rows.filter(r => r.kind === 'blocked' || r.kind === 'sslwarn');
  const q = q0.trim().toLowerCase();
  let data = filter === 'dead' ? dead : filter === 'new' ? fresh : filter === 'moved' ? moved : blocked;
  if (q) data = data.filter(r => (r.name + ' ' + r.url).toLowerCase().includes(q));

  function edit(r: Row) {
    const it = A.allStatic.find(a => (a.u || '').trim() === r.url);
    if (!it) { toast('Resurs katalogda topilmadi (o\'chirilgan bo\'lishi mumkin)', 'fa-circle-xmark', true, true); return; }
    const sr = A.supaRes.find(x => (x.name || '').toLowerCase() === String(it.n || '').toLowerCase());
    A.openResModal({ ...it, ...(sr ? { _supaId: sr.id, _catId: sr.category_id || it._catId } : {}) });
  }

  async function recheck(r: Row) {
    setRe(x => ({ ...x, [r.url]: 'busy' }));
    try {
      const res = await adminCheckSites([r.url]).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      setRe(x => ({ ...x, [r.url]: res[r.url] }));
    } catch (e) {
      setRe(x => { const n = { ...x }; delete n[r.url]; return n; });
      toast('Xato: ' + e.message, 'fa-circle-xmark', true, true);
    }
  }

  const reBadge = (r: Row) => {
    const x = re[r.url];
    if (!x) return null;
    if (x === 'busy') return <span className="badge badge-violet"><i className="fa-solid fa-spinner fa-spin" /></span>;
    return <span className={'badge ' + (x.ok ? 'badge-approved' : 'badge-rejected')} title={x.title || ''}>{x.ok ? 'hozir ishlayapti' : 'hozir ham ochilmadi' + (x.status ? ` (${x.status})` : '')}</span>;
  };

  return (
    <>
      <div className="page-header"><h2>🔗 Havolalar tekshiruvi</h2><p>Katalogdagi barcha havolalar har dushanba 08:00 da avtomatik tekshiriladi.{last ? <> Oxirgi tekshiruv: {fmtDate(last)}.</> : null}</p></div>
      {err ? <div className="panel"><Empty ico="fa-circle-exclamation" text={'Natijalarni o\'qib bo\'lmadi: ' + err} /></div> : <>
        <div className="stat-grid">
          <StatCard bg="rgba(244,63,94,.12)" ico="fa-link-slash" color="var(--rose)" val={dead.length} label="2+ hafta ishlamayapti" sub="tuzatish yoki o'chirish kerak" />
          <StatCard bg="rgba(245,158,11,.15)" ico="fa-triangle-exclamation" color="var(--amber)" val={fresh.length} label="Shu hafta ochilmadi" sub="vaqtinchalik bo'lishi mumkin" />
          <StatCard bg="rgba(14,165,233,.12)" ico="fa-share" color="var(--sky)" val={moved.length} label="Boshqa saytga yo'naltiradi" sub="havolani yangilash kerakmi?" />
          <StatCard bg="rgba(139,92,246,.12)" ico="fa-shield-halved" color="var(--violet)" val={blocked.length} label="Bloklangan / bot himoyasi" sub="sayt ishlaydi, faqat serverimizdan ochilmaydi" />
        </div>
        <div className="panel">
          <div className="filter-bar">
            <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" placeholder="Nomi yoki manzil..." value={q0} onChange={e => setQ(e.target.value)} /></div>
            {PILLS.map(([k, l]) => <button key={k} className={'filter-pill' + (filter === k ? ' active' : '')} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
          {!last && !rows.length ? <Empty ico="fa-hourglass-half" text="Hali tekshiruv bo'lmagan — birinchi natija dushanba kuni chiqadi" /> : !data.length ? <Empty ico="fa-circle-check" text="Bu ro'yxat bo'sh" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr><th>#</th><th>Resurs</th><th>URL</th><th>Holat</th><th>{filter === 'moved' ? 'Qayerga' : 'Qachondan'}</th><th>Amallar</th></tr></thead>
              <tbody>{data.map((r, i) => (
                <tr key={r.url}>
                  <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                  <td><span style={{ fontWeight: 700, color: 'var(--text)' }}>{r.name || '—'}</span><div style={{ fontSize: 10, color: 'var(--muted)' }}>{A.cats.find(c => c.id === r.category)?.title || r.category}</div></td>
                  <td><a href={r.url} target="_blank" rel="noopener noreferrer" className="tbl-link" title={r.url}>{r.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}</a></td>
                  <td>
                    <span className={'badge ' + (r.kind === 'ok' ? 'badge-approved' : r.kind === 'blocked' || r.kind === 'sslwarn' ? 'badge-violet' : 'badge-rejected')} title={r.error || ''}>{KIND[r.kind] || r.kind}{r.status && r.kind !== 'ok' ? ` (${r.status})` : ''}</span>
                    {isDead(r) && r.fail_count > 1 ? <span className="tag-mini">{r.fail_count} hafta</span> : null}
                    {' '}{reBadge(r)}
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                    {filter === 'moved' ? <a href={r.final_url || ''} target="_blank" rel="noopener noreferrer" className="tbl-link" title={r.final_url || ''}>{(r.final_url || '').replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}</a>
                      : r.first_fail_at ? fmtDate(r.first_fail_at) : '—'}
                  </td>
                  <td><div className="act-btns">
                    <button className="act-btn approve" onClick={() => recheck(r)} disabled={re[r.url] === 'busy'} title="Shu zahoti qayta tekshirish"><i className="fa-solid fa-rotate" /></button>
                    <button className="act-btn edit" onClick={() => edit(r)} title="Havolani tuzatish (o'chirish — Resurslar boshqaruvi bo'limida)"><i className="fa-solid fa-pen" /> Tahrirlash</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </>}
    </>
  );
}
