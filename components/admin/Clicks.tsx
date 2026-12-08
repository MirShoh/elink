// Kliklar statistikasi (asl renderClickChart / renderClickList)
'use client';
import { useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { ChartCanvas, Empty } from './ui';

export default function Clicks({ visit }: { visit: number }) {
  const A = useAdmin();
  const { clicks, light } = A;
  const [q0, setQ] = useState('');
  const q = q0.toLowerCase();

  const cfg = useMemo(() => {
    const top = clicks.slice(0, 20);
    if (!top.length) return null;
    const ct = A.ct();
    return {
      type: 'bar',
      data: {
        labels: top.map(r => r.name),
        datasets: [{
          data: top.map(r => r.count),
          backgroundColor: top.map((_, i) => `hsla(${260 + i * 8},75%,${58 + i * 1.5}%,.85)`),
          borderRadius: 6, borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.raw + ' klik' } } },
        scales: {
          x: { grid: { color: ct.grid }, ticks: { color: '#64748b', font: { size: 10 } } },
          y: { grid: { display: false }, ticks: { color: ct.strong, font: { size: 10, weight: '700' }, maxTicksLimit: 20 } },
        },
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clicks, light, visit]);

  const data = q ? clicks.filter(r => (r.name || '').toLowerCase().includes(q)) : clicks;
  const max = data[0]?.count || 1;

  return (
    <>
      <div className="page-header"><h2>🖱️ Kliklar statistikasi</h2><p>Qaysi resurslar eng ko&apos;p ishlatilayapti</p></div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-chart-bar" /> Top 20 — grafik</div></div><div className="panel-body"><div style={{ height: 480 }}><ChartCanvas id="clicksChart" cfg={cfg} /></div></div></div>
        <div className="panel">
          <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-list-ol" /> To&apos;liq ro&apos;yxat</div><div className="fb-search" style={{ maxWidth: 160 }}><i className="fa-solid fa-magnifying-glass" /><input type="text" id="clickSearch" placeholder="Qidirish..." value={q0} onChange={e => setQ(e.target.value)} /></div></div>
          <div id="clickList" className="panel-body np" style={{ maxHeight: 500, overflowY: 'auto' }}>
            {!data.length ? <Empty ico="fa-arrow-pointer" text="Kliklar topilmadi" /> : data.map((r, i) => (
              <div key={i + '|' + r.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,.04)' }} className="ls-row">
                <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', width: 24, textAlign: 'right', flexShrink: 0 }}>{i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</div>
                  <div className="click-bar-wrap" style={{ marginTop: 5 }}>
                    <div className="click-bar-bg"><div className="click-bar-fill" style={{ width: Math.round((r.count / max) * 100) + '%' }} /></div>
                    <span className="click-val">{r.count.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
