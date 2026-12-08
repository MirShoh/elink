// Muammo bildirish (asl renderReports): ro'yxat yoki resurs bo'yicha guruhlab; hal qilish, o'chirish
'use client';
import { useEffect, useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { fmtDate, getDomain, supa } from './lib';
import { confirm2, Empty, StatusBadge, toast } from './ui';

const nameOf = (r: any) => r.site_name || r.resource_name || r.title || 'Nomsiz';
const urlOf = (r: any) => r.site_url || r.url || '';
const msgOf = (r: any) => r.reason || r.message || r.description || '';

export default function Reports({ visit }: { visit: number }) {
  const A = useAdmin();
  const { reports } = A;
  const [filter, setFilter] = useState('all');
  const [group, setGroup] = useState(true);
  const [q0, setQ] = useState('');
  const [open, setOpen] = useState<Set<number>>(new Set());

  const data = useMemo(() => {
    const q = q0.toLowerCase();
    let d = reports;
    if (filter !== 'all') d = d.filter(r => (r.status || 'open') === filter);
    if (q) d = d.filter(r => (r.site_name || r.resource_name || r.title || '').toLowerCase().includes(q) || (r.reason || r.message || '').toLowerCase().includes(q));
    return d;
  }, [reports, filter, q0]);

  // Guruhlab: bitta resurs — bitta qator; sabablar soni bilan; ochiq shikoyati ko'plari yuqorida
  const groups = useMemo(() => {
    const m = new Map<string, any>();
    data.forEach(r => {
      const k = nameOf(r).trim().toLowerCase();
      if (!m.has(k)) m.set(k, { name: nameOf(r), url: urlOf(r), items: [], reasons: new Map(), open: 0, last: r.created_at });
      const g = m.get(k); g.items.push(r);
      if (!r.status || r.status === 'open') g.open++;
      if (!g.url && urlOf(r)) g.url = urlOf(r);
      const msg = msgOf(r).trim() || '—'; g.reasons.set(msg, (g.reasons.get(msg) || 0) + 1);
      if (new Date(r.created_at) > new Date(g.last)) g.last = r.created_at;
    });
    return [...m.values()].sort((a, b) => b.open - a.open || b.items.length - a.items.length || +new Date(b.last) - +new Date(a.last));
  }, [data]);

  // Jadval qayta chizilganda "Batafsil" yopiladi (asl innerHTML qayta yozilardi)
  useEffect(() => { setOpen(new Set()); }, [groups, visit]);

  const markResolved = (ids: any[]) => A.setReports(list => list.map(r => ids.includes(r.id) ? { ...r, status: 'resolved' } : r));

  async function resolveGroup(g: any) {
    const ids = g.items.filter(r => !r.status || r.status === 'open').map(r => r.id).filter(Boolean);
    if (!ids.length) return;
    try {
      await supa(`/rest/v1/reports?id=in.(${ids.map(encodeURIComponent).join(',')})`, 'PATCH', { status: 'resolved' }, 'return=minimal');
      markResolved(ids);
      toast(`${ids.length} ta muammo hal qilindi ✅`);
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
  }
  async function resolveReport(id: any) {
    try {
      await supa(`/rest/v1/reports?id=eq.${id}`, 'PATCH', { status: 'resolved' }, 'return=minimal');
      markResolved([id]);
      toast('Muammo hal qilindi ✅');
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
  }
  function deleteReport(id: any) {
    confirm2("Xabarni o'chirasizmi?", "Bu amalni qaytarib bo'lmaydi.", async () => {
      try {
        await supa(`/rest/v1/reports?id=eq.${id}`, 'DELETE', null, 'return=minimal');
        A.setReports(list => list.filter(r => r.id !== id));
        toast("Xabar o'chirildi");
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  const row = (r: any, i: number) => (
    <tr key={(r.id ?? '') + '|' + i}>
      <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
      <td><span style={{ fontWeight: 700, color: 'var(--text)' }}>{nameOf(r)}</span></td>
      <td>{urlOf(r) ? <a href={urlOf(r)} target="_blank" rel="noopener" className="tbl-link">{getDomain(urlOf(r)) || urlOf(r).substring(0, 30)}</a> : '—'}</td>
      <td style={{ color: 'var(--muted)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={msgOf(r)}>{msgOf(r).substring(0, 100)}</td>
      <td><StatusBadge status={r.status || 'open'} type="rep" /></td>
      <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{fmtDate(r.created_at)}</td>
      <td><div className="act-btns">
        {(!r.status || r.status === 'open') && <button className="act-btn resolve" onClick={() => resolveReport(r.id)}><i className="fa-solid fa-check" /> Hal qilish</button>}
        <button className="act-btn delete" onClick={() => deleteReport(r.id)} aria-label="O'chirish"><i className="fa-solid fa-trash" /></button>
      </div></td>
    </tr>
  );

  const toggle = (gi: number) => setOpen(s => { const n = new Set(s); if (n.has(gi)) n.delete(gi); else n.add(gi); return n; });

  return (
    <>
      <div className="page-header"><h2>⚠️ Muammo bildirish</h2><p>Foydalanuvchilar bildirgan texnik muammolar</p></div>
      <div className="panel">
        <div className="filter-bar">
          <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" id="repSearch" placeholder="Qidirish..." value={q0} onChange={e => setQ(e.target.value)} /></div>
          {([['all', 'Barchasi'], ['open', '🔴 Ochiq'], ['resolved', '✅ Hal qilindi']] as const).map(([k, l]) =>
            <button key={k} className={'filter-pill' + (filter === k ? ' active' : '')} data-rf={k} onClick={() => setFilter(k)}>{l}</button>)}
          <span style={{ flex: 1 }} />
          <button className={'filter-pill' + (group ? ' active' : '')} data-rg="1" onClick={() => setGroup(true)}><i className="fa-solid fa-layer-group" /> Guruhlab</button>
          <button className={'filter-pill' + (!group ? ' active' : '')} data-rg="0" onClick={() => setGroup(false)}><i className="fa-solid fa-list" /> Ro&apos;yxat</button>
        </div>
        <div id="repTable">
          {!data.length ? <Empty ico="fa-triangle-exclamation" text="Muammolar topilmadi" />
            : !group ? (
              <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr>
                <th>#</th><th>Resurs nomi</th><th>Sayt URL</th><th>Sabab</th><th>Status</th><th>Sana</th><th>Amallar</th>
              </tr></thead><tbody>{data.map(row)}</tbody></table></div>
            ) : (
              <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr>
                <th>Resurs</th><th>Shikoyat</th><th>Sabablar</th><th>Oxirgisi</th><th>Amallar</th>
              </tr></thead><tbody>{groups.map((g, gi) => {
                const isOpen = open.has(gi);
                const reasons = [...g.reasons].sort((a, b) => b[1] - a[1]).slice(0, 3);
                return [
                  <tr key={'g' + gi}>
                    <td><span style={{ fontWeight: 700, color: 'var(--text)' }}>{g.name}</span>{g.url ? <div><a href={g.url} target="_blank" rel="noopener" className="tbl-link">{getDomain(g.url) || g.url.substring(0, 30)}</a></div> : null}</td>
                    <td><b style={{ fontSize: 15 }}>{g.items.length}</b>{g.open ? <> <span className="tag-mini" style={{ background: 'rgba(244,63,94,.15)', color: 'var(--rose)' }}>{g.open} ochiq</span></> : null}</td>
                    <td style={{ maxWidth: 320 }}>
                      {reasons.map(([m, n], j) => <div key={j} style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={m}>{n > 1 ? <><b style={{ color: 'var(--text)' }}>{n}×</b> </> : null}{m.substring(0, 70)}</div>)}
                      {g.reasons.size > 3 ? <div style={{ fontSize: 10, color: 'var(--muted)' }}>+{g.reasons.size - 3} boshqa sabab</div> : null}
                    </td>
                    <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{fmtDate(g.last)}</td>
                    <td><div className="act-btns">
                      {g.open ? <button className="act-btn resolve" onClick={() => resolveGroup(g)}><i className="fa-solid fa-check-double" /> Hammasini hal qilish</button> : null}
                      <button className="act-btn" onClick={() => toggle(gi)} aria-expanded={isOpen}><i className={'fa-solid fa-chevron-' + (isOpen ? 'up' : 'down')} /> Batafsil</button>
                    </div></td>
                  </tr>,
                  <tr key={'s' + gi} id={'repSub' + gi} hidden={!isOpen}><td colSpan={5} style={{ padding: 0 }}><table className="tbl" style={{ margin: 0, background: 'transparent' }}><tbody>{g.items.map(row)}</tbody></table></td></tr>,
                ];
              })}</tbody></table></div>
            )}
        </div>
      </div>
    </>
  );
}
