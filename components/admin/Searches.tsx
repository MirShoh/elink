// Topilmagan qidiruvlar: katalog qidiruvi (Qidiruv) va Yordamchi hech narsa topa olmagan so'rovlar
'use client';
import { useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { fmtDate, missKey, missLang, missText, supa } from './lib';
import { Empty, toast } from './ui';

export default function Searches(_: { visit: number }) {
  const A = useAdmin();
  const { missRows } = A;
  const [period, setPeriod] = useState(7);
  const [src, setSrc] = useState('');

  const { rows, g, list } = useMemo(() => {
    const from = period ? Date.now() - period * 864e5 : 0;
    const rows = missRows.filter(r => new Date(r.created_at).getTime() >= from && (!src || r.site_name === src));
    const g = new Map<string, any>();
    rows.forEach(r => {
      const q = missText(r); if (!q) return;
      const k = missKey(q); if (!k) return;
      if (!g.has(k)) g.set(k, { q, n: 0, last: r.created_at, src: new Set(), lang: new Set(), ids: [] });
      const x = g.get(k); x.n++; x.src.add(r.site_name === 'Yordamchi' ? 'Yordamchi' : 'Katalog'); x.lang.add(missLang(r)); x.ids.push(r.id);
    });
    const list = [...g.values()].sort((a, b) => b.n - a.n || +new Date(b.last) - +new Date(a.last)).slice(0, 300);
    return { rows, g, list };
  }, [missRows, period, src]);

  async function done(ids: string[]) {
    try {
      await supa(`/rest/v1/reports?id=in.(${ids.map(encodeURIComponent).join(',')})`, 'PATCH', { status: 'resolved' }, 'return=minimal');
      A.setMissRows(m => m.filter(r => !ids.includes(String(r.id))));
      toast('Hal qilindi deb belgilandi');
    } catch (err) { toast('Saqlab bo\'lmadi: ' + err.message, 'fa-circle-xmark', true, true); }
  }

  const kpis: [string, string, number][] = [
    ['fa-magnifying-glass', 'Jami so\'rov', rows.length], ['fa-list', 'Har xil so\'rov', g.size],
    ['fa-grip', 'Katalogdan', rows.filter(r => r.site_name === 'Qidiruv').length], ['fa-wand-magic-sparkles', 'Yordamchidan', rows.filter(r => r.site_name === 'Yordamchi').length],
  ];

  return (
    <>
      <div className="page-header"><h2>🔍 Topilmagan qidiruvlar</h2><p>Katalog qidiruvi va Yordamchi hech narsa topa olmagan so&apos;rovlar. Ko&apos;p qidirilganlari — katalogga qo&apos;shiladigan yangi resurslar yoki yangi qo&apos;llanma mavzulari.</p></div>
      <div className="stat-grid" id="srKpis">
        {kpis.map(([i, l, v]) => (
          <div key={l} className="stat-card"><div className="sc-ico" style={{ background: 'rgba(139,92,246,.12)' }}><i className={'fa-solid ' + i} style={{ color: 'var(--violet, #8b5cf6)' }} /></div><div className="sc-val">{v.toLocaleString()}</div><div className="sc-label">{l}</div></div>
        ))}
      </div>
      <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-magnifying-glass-minus" /> So&apos;rovlar</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="seg" id="srPeriod" role="group" aria-label="Davr">
            {([[7, '7 kun'], [30, '30 kun'], [0, 'Hammasi']] as const).map(([p, l]) => <button key={p} className={'act-btn' + (period === p ? ' on' : '')} data-p={p} onClick={() => setPeriod(p)}>{l}</button>)}
          </div>
          <div className="seg" id="srSrc" role="group" aria-label="Manba">
            {([['', 'Hammasi'], ['Qidiruv', 'Katalog'], ['Yordamchi', 'Yordamchi']] as const).map(([s, l]) => <button key={s} className={'act-btn' + (src === s ? ' on' : '')} data-s={s} onClick={() => setSrc(s)}>{l}</button>)}
          </div>
        </div></div>
        <div className="panel-body np" id="srList">
          {list.length ? (
            <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>So&apos;rov</th><th>Necha marta</th><th>Manba</th><th>Til</th><th>Oxirgisi</th><th /></tr></thead><tbody>
              {list.map(x => {
                const prefix = x.lang.has('RU') && !x.lang.has('UZ') ? '/ru/' : x.lang.has('EN') && !x.lang.has('UZ') ? '/en/' : '/';
                return (
                  <tr key={x.ids.join(',')}>
                    <td style={{ fontWeight: 700 }}>{x.q}</td><td style={{ fontWeight: 800 }}>{x.n}</td><td>{[...x.src].join(', ')}</td><td>{[...x.lang].join(', ')}</td><td style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.last)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><a className="act-btn" href={`${prefix}?q=${encodeURIComponent(x.q)}`} target="_blank" rel="noopener" title="Katalogda tekshirish"><i className="fa-solid fa-arrow-up-right-from-square" /></a>
                      {' '}<button className="act-btn" data-sr-done={x.ids.join(',')} title="Hal qilindi (resurs qo'shildi yoki keraksiz)" onClick={() => done(x.ids.map(String).filter(Boolean))}><i className="fa-solid fa-check" /></button></td>
                  </tr>
                );
              })}
            </tbody></table></div>
          ) : <Empty ico="fa-circle-check" text="Bu davrda topilmagan so'rov yo'q" />}
        </div></div>
    </>
  );
}
