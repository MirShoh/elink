// Umumiy statistika (asl renderOverview): KPI lar, top-10 va kategoriyalar diagrammasi, so'nggi muammo / takliflar
'use client';
import { useMemo } from 'react';
import { useAdmin } from './ctx';
import { SITE_TOTAL_BASE } from '@/lib/site-total';
import { repOpen, stripEmoji } from './lib';
import { ChartCanvas, Empty, Loading, StatCard, StatusBadge } from './ui';

// Saytdagi vidjet "jami" ga ataylab qo'shadigan son (components/widgets/StatsWidget.tsx → TOTAL_BASE)

const CAT_COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#d946ef',
  '#3b82f6', '#14b8a6', '#84cc16', '#fb923c', '#a855f7', '#ec4899'];

export default function Overview(_: { visit: number }) {
  const A = useAdmin();
  const { ready, clicks, sugg, reports, users, siteStats, guideViews, allStatic, supaRes, cats, light } = A;

  const k = useMemo(() => {
    if (!ready) return null;
    const n = (v: number | null | undefined) => v == null ? '—' : Number(v).toLocaleString();
    const supaOnly = supaRes.filter(sr => sr.is_active !== false && !allStatic.find(a => a.n?.toLowerCase() === sr.name?.toLowerCase()));
    return {
      clicks: clicks.reduce((a, r) => a + (r.count || 0), 0).toLocaleString(),
      online: n(siteStats?.online), today: n(siteStats?.today), visits: n(siteStats?.total),
      visitsSite: siteStats?.total == null ? '' : `Saytda: ${(siteStats.total + SITE_TOTAL_BASE).toLocaleString()} (+${SITE_TOTAL_BASE.toLocaleString()})`,
      guide: [...guideViews.values()].reduce((a, v) => a + v, 0).toLocaleString(),
      users: users.length,
      res: allStatic.length + supaOnly.length,
      resSub: `${cats.length} kategoriya`,
      sugg: sugg.filter(s => !s.status || s.status === 'pending').length,
      rep: reports.filter(repOpen).length,
      favs: users.reduce((a, u) => a + (u.favorites?.length || 0), 0).toLocaleString(),
    };
  }, [ready, clicks, sugg, reports, users, siteStats, guideViews, allStatic, supaRes, cats]);

  const topCfg = useMemo(() => {
    const top = clicks.slice(0, 10);
    if (!ready || !top.length) return null;
    const ct = A.ct();
    return {
      type: 'bar',
      data: {
        labels: top.map(r => r.name),
        datasets: [{
          data: top.map(r => r.count),
          backgroundColor: top.map((_, i) => `hsla(${260 + i * 12},80%,${60 + i * 2}%,.85)`),
          borderRadius: 6, borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.raw + ' klik' } } },
        scales: {
          x: { grid: { color: ct.grid }, ticks: { color: '#64748b', font: { size: 10 } } },
          y: { grid: { display: false }, ticks: { color: ct.strong, font: { size: 10, weight: '700' } } },
        },
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, clicks, light]);

  const catCfg = useMemo(() => {
    const cs = cats.slice(0, 12);
    if (!ready || !cs.length) return null;
    return {
      type: 'doughnut',
      data: {
        labels: cs.map(c => stripEmoji(c.title).substring(0, 20)),
        datasets: [{ data: cs.map(c => (c.items || []).length), backgroundColor: CAT_COLORS, borderWidth: 2, borderColor: A.ct().bg2 }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { color: '#94a3b8', font: { size: 9 }, boxWidth: 10, padding: 8 } },
          tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw} ta` } },
        },
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cats, light]);

  const dash = '—';
  return (
    <>
      <div className="page-header"><h2>📊 Umumiy statistika</h2><p>Platforma faoliyati bo&apos;yicha jonli ko&apos;rsatkichlar</p></div>
      <div className="stat-grid">
        <StatCard bg="rgba(16,185,129,.12)" ico="fa-signal" color="var(--emerald)" val={k ? k.online : dash} label="Hozir onlayn" />
        <StatCard bg="rgba(14,165,233,.12)" ico="fa-calendar-day" color="var(--sky)" val={k ? k.today : dash} label="Bugungi tashriflar" />
        <StatCard bg="rgba(139,92,246,.15)" ico="fa-chart-line" color="var(--violet)" val={k ? k.visits : dash} label="Jami tashriflar" sub={k ? k.visitsSite : undefined} />
        <StatCard bg="rgba(245,158,11,.12)" ico="fa-book-open" color="var(--amber)" val={k ? k.guide : dash} label="Qo'llanma ko'rishlari" />
      </div>
      <div className="stat-grid">
        <StatCard bg="rgba(139,92,246,.15)" ico="fa-arrow-pointer" color="var(--violet)" val={k ? k.clicks : dash} label="Resurs kliklari" />
        <StatCard bg="rgba(14,165,233,.12)" ico="fa-users" color="var(--sky)" val={k ? k.users : dash} label="Foydalanuvchilar" />
        {/* sc-sub doim bor (asl kpiResSub) */}
        <div className="stat-card"><div className="sc-ico" style={{ background: 'rgba(16,185,129,.12)' }}><i className="fa-solid fa-layer-group" style={{ color: 'var(--emerald)' }} /></div><div className="sc-val" id="kpiResources">{k ? k.res : dash}</div><div className="sc-label">Jami resurslar</div><div className="sc-sub" id="kpiResSub">{k ? k.resSub : ''}</div></div>
        <StatCard bg="rgba(245,158,11,.12)" ico="fa-lightbulb" color="var(--amber)" val={k ? k.sugg : dash} label="Pending takliflar" valStyle={k && k.sugg > 0 ? { color: 'var(--amber)' } : undefined} />
        <StatCard bg="rgba(244,63,94,.12)" ico="fa-triangle-exclamation" color="var(--rose)" val={k ? k.rep : dash} label="Ochiq muammolar" valStyle={k && k.rep > 0 ? { color: 'var(--rose)' } : undefined} />
        <StatCard bg="rgba(217,70,239,.12)" ico="fa-heart" color="var(--fuchsia)" val={k ? k.favs : dash} label="Jami sevimlilar" />
      </div>
      <div className="grid2">
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-fire" /> Top 10 resurs (klik)</div><div className="live-dot" /></div><div className="panel-body"><div className="chart-wrap"><ChartCanvas id="topChart" cfg={topCfg} /></div></div></div>
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-chart-pie" /> Kategoriyalar bo&apos;yicha</div></div><div className="panel-body"><div className="chart-wrap"><ChartCanvas id="catChart" cfg={catCfg} /></div></div></div>
      </div>
      <div className="grid2">
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-triangle-exclamation" /> So&apos;nggi muammolar</div><button className="act-btn" onClick={() => A.switchTab('reports')}>Barchasi →</button></div>
          <div className="panel-body np" id="recentReports">
            {!ready ? <Loading /> : !reports.length ? <Empty ico="fa-check-circle" text="Muammolar yo'q" /> : reports.slice(0, 5).map((r, i) => (
              <div key={r.id ?? i} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.site_name || r.resource_name || r.title || 'Nomsiz'}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(r.reason || r.message || r.description || '').substring(0, 70)}</div>
                </div>
                <span className={'badge ' + (repOpen(r) ? 'badge-open' : 'badge-resolved')}>{!repOpen(r) ? '✅ Hal' : '🔴 Ochiq'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-lightbulb" /> So&apos;nggi takliflar</div><button className="act-btn" onClick={() => A.switchTab('suggestions')}>Barchasi →</button></div>
          <div className="panel-body np" id="recentSugg">
            {!ready ? <Loading /> : !sugg.length ? <Empty ico="fa-lightbulb" text="Takliflar yo'q" /> : sugg.slice(0, 5).map((s, i) => (
              <div key={s.id ?? i} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{s.name || '—'}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.url || s.description || ''}</div>
                </div>
                <StatusBadge status={s.status || 'pending'} type="sugg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
