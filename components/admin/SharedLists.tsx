// Ulashilgan ro'yxatlar statistikasi (asl 2026-12-07 bo'limi): ko'rish, resurs ochilishi (havola / shaxsiy), saqlash.
// shared_lists: views, item_clicks {idx: son}, saves. shared_list_clicks_daily: src 'link' | 'saved' | 'view' | 'save' (idx -1).
'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAdmin } from './ctx';
import { csvQ, downloadCsv, fmtDate, getDomain } from './lib';
import { ChartCanvas, Empty, Loading } from './ui';
import SharedListEditor from './SharedListEditor';

const LS_COLORS = { link: '#8b5cf6', saved: '#10b981', old: '#94a3b8', one: '#8b5cf6' };
const lsDay = (d: Date) => d.toISOString().slice(0, 10);
const lsTashkentToday = () => new Date(Date.now() + 5 * 3600 * 1000);

// Davr ichidagi kunlik qatorlar (ixtiyoriy: faqat bitta ro'yxat)
function lsRange(daily: any[], period: number, listId: string | null) {
  const end = lsTashkentToday();
  const days: string[] = [];
  for (let i = period - 1; i >= 0; i--) days.push(lsDay(new Date(end.getTime() - i * 86400000)));
  const from = days[0];
  return { days, rows: daily.filter(r => r.day >= from && (!listId || r.list_id === listId)) };
}

function lsSeries(days: string[], rows: any[]) {
  const by = { view: {}, open: {}, save: {}, link: 0, saved: 0 };
  rows.forEach(r => {
    const c = +r.count || 0;
    if (r.src === 'view') by.view[r.day] = (by.view[r.day] || 0) + c;
    else if (r.src === 'save') by.save[r.day] = (by.save[r.day] || 0) + c;
    else { by.open[r.day] = (by.open[r.day] || 0) + c; by[r.src] += c; }
  });
  return {
    views: days.map(d => by.view[d] || 0), opens: days.map(d => by.open[d] || 0), saves: days.map(d => by.save[d] || 0),
    link: by.link, saved: by.saved,
  };
}

function lsLineCfg(days: string[], s: ReturnType<typeof lsSeries>, ct: ReturnType<ReturnType<typeof useAdmin>['ct']>) {
  const mk = (label: string, data: number[], color: string) => ({ label, data, borderColor: color, backgroundColor: color + '22', fill: true, tension: 0.35, pointRadius: 2, borderWidth: 2 });
  return {
    type: 'line',
    data: { labels: days.map(d => d.slice(5).split('-').reverse().join('.')), datasets: [
      mk("Ko'rildi", s.views, '#0ea5e9'), mk('Ochildi', s.opens, '#10b981'), mk('Saqlandi', s.saves, '#f59e0b')] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { labels: { color: ct.label, font: { size: 11, weight: '700' }, boxWidth: 12 } } },
      scales: { x: { grid: { color: ct.grid }, ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 10 } },
                y: { beginAtZero: true, grid: { color: ct.grid }, ticks: { color: '#64748b', font: { size: 10 }, precision: 0 } } } },
  };
}

// Resurs logosi: ro'yxatdagi logoUrl -> katalogdagi rasmiy logo (l) -> sayt favicon'i
function LsLogo({ name, url, logo, catMap }: { name: string; url?: string; logo?: string; catMap: Map<string, any> }) {
  const cat = catMap.get(String(name || '').trim().toLowerCase()) || {};
  const dom = getDomain(url || cat.u || '');
  const fav = dom ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(dom)}&sz=64` : '';
  const src = [logo, cat.l, fav].find(x => /^https?:\/\//i.test(String(x || '')));
  const [st, setSt] = useState<0 | 1 | 2>(0); // 0 — asl, 1 — favicon, 2 — yashirin
  if (!src) return <i className="fa-solid fa-globe" style={{ color: 'var(--muted)', fontSize: 12 }} />;
  return <img src={st === 1 ? fav : src} alt="" loading="lazy" style={st === 2 ? { display: 'none' } : undefined}
    onError={() => setSt(s => s === 0 && fav ? 1 : 2)} />;
}

function LsBars({ rows, stacked, catMap }: { rows: any[]; stacked: boolean; catMap: Map<string, any> }) {
  if (!rows.length) return <Empty ico="fa-arrow-pointer" text="Hali birorta resurs ochilmagan" />;
  const max = Math.max(...rows.map(r => r.total), 1);
  const seg = (v: number, col: string, t: string) => v ? <span style={{ width: (v / max) * 100 + '%', background: col }} title={`${t}: ${v}`} /> : null;
  return (
    <>
      {stacked && <div className="ls-legend"><span><i style={{ background: LS_COLORS.link }} />Havola orqali</span><span><i style={{ background: LS_COLORS.saved }} />Shaxsiy ro&apos;yxatdan</span>{rows.some(r => r.old) && <span><i style={{ background: LS_COLORS.old }} />Oldingi (manbasi yozilmagan)</span>}</div>}
      <div className="ls-bars">
        {rows.map((r, i) => (
          <div key={i + '|' + r.name} className="ls-bar-row" title={`${r.name}: ${r.total} marta`}>
            <span className="ls-rank">{i + 1}</span>
            <span className="ls-logo"><LsLogo name={r.name} url={r.url} logo={r.logo} catMap={catMap} /></span>
            <span className="ls-mid"><span className="ls-name">{r.name}</span>
              <span className="ls-track">{stacked
                ? <>{seg(r.link, LS_COLORS.link, 'Havola orqali')}{seg(r.saved, LS_COLORS.saved, "Shaxsiy ro'yxatdan")}{seg(r.old, LS_COLORS.old, 'Oldingi')}</>
                : seg(r.total, LS_COLORS.one, 'Ochildi')}</span></span>
            <span className="ls-val">{r.total.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function SharedLists({ visit }: { visit: number }) {
  const A = useAdmin();
  const { ls, light, allStatic } = A;
  const [period, setPeriod] = useState(30);
  const [sel, setSel] = useState<string | null>(null);
  const [q0, setQ] = useState('');
  const [sort, setSort] = useState('opens');
  const [edit, setEdit] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const scrollTo = useRef(false);

  // Bo'limga har o'tishda (1 daqiqalik kesh bilan)
  useEffect(() => { A.loadSharedLists(); }, [visit]); // eslint-disable-line react-hooks/exhaustive-deps

  const catMap = useMemo(() => {
    const m = new Map<string, any>();
    allStatic.forEach(r => { const k = String(r.n || '').trim().toLowerCase(); if (k && !m.has(k)) m.set(k, r); });
    return m;
  }, [allStatic]);

  const lists = ls.lists, daily = ls.daily;
  const tot = useMemo(() => lists.reduce((a, l) => (a.views += l.views, a.opens += l.opens, a.saves += l.saves, a), { views: 0, opens: 0, saves: 0 }), [lists]);
  const all = useMemo(() => { const { days, rows } = lsRange(daily, period, null); return { days, s: lsSeries(days, rows) }; }, [daily, period]);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const dailyCfg = useMemo(() => ls.loaded ? lsLineCfg(all.days, all.s, A.ct()) : null, [all, light, ls.loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // Barcha ro'yxatlar bo'yicha eng ko'p ochilgan resurslar (nom bo'yicha jamlanadi)
  const top = useMemo(() => {
    const byName = new Map<string, any>();
    lists.forEach(l => Object.entries(l.ic).forEach(([i, n]) => {
      const it = l.items[+i] || {}; const name = String(it.n || '').trim();
      if (!name) return;
      const cur = byName.get(name) || { name, url: it.u, logo: it.logoUrl, total: 0 };
      cur.total += +n || 0; byName.set(name, cur);
    }));
    return [...byName.values()].filter(r => r.total > 0).sort((a, b) => b.total - a.total).slice(0, 15);
  }, [lists]);

  const table = useMemo(() => {
    const q = q0.toLowerCase().trim();
    const list = q ? lists.filter(l => (l.title + ' ' + l.author + ' ' + l.id).toLowerCase().includes(q)) : lists.slice();
    const key = { opens: l => l.opens, views: l => l.views, saves: l => l.saves, conv: l => l.conv, date: l => +new Date(l.created) }[sort];
    list.sort((a, b) => key(b) - key(a) || b.views - a.views);
    return list;
  }, [lists, q0, sort]);

  // Tanlangan ro'yxat tafsiloti
  const detail = useMemo(() => {
    const l = sel && lists.find(x => x.id === sel);
    if (!l) return null;
    const { days, rows } = lsRange(daily, period, l.id);
    const s = lsSeries(days, rows);
    // Har bir resurs: havola orqali / shaxsiy ro'yxatdan (kunlik jadvaldan, butun davr) va oldingi (manbasi yozilmagan)
    const src = {};
    daily.filter(r => r.list_id === l.id && r.idx >= 0).forEach(r => { src[r.idx] = src[r.idx] || { link: 0, saved: 0 }; src[r.idx][r.src] += +r.count || 0; });
    const res = l.items.map((it, i) => {
      const total = +l.ic[i] || 0, sl = src[i] || { link: 0, saved: 0 };
      return { name: String(it.n || '—'), url: it.u, logo: it.logoUrl, total, link: sl.link, saved: sl.saved, old: Math.max(0, total - sl.link - sl.saved) };
    }).sort((a, b) => b.total - a.total);
    const shown = res.filter(r => r.total > 0);
    return {
      l, res, shown, cfg: lsLineCfg(days, s, A.ct()),
      linkAll: res.reduce((a, r) => a + r.link, 0), savedAll: res.reduce((a, r) => a + r.saved, 0), oldAll: res.reduce((a, r) => a + r.old, 0),
    };
  }, [sel, lists, daily, period, light]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (detail && scrollTo.current) { scrollTo.current = false; detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }, [detail]);

  const openLsDetail = (id: string) => { scrollTo.current = true; setSel(id); };

  function exportLsCsv(l: any) {
    const src = {};
    daily.filter(r => r.list_id === l.id && r.idx >= 0).forEach(r => { src[r.idx] = src[r.idx] || { link: 0, saved: 0 }; src[r.idx][r.src] += +r.count || 0; });
    const lines = [['#', 'Resurs', 'URL', 'Jami ochildi', 'Havola orqali', 'Shaxsiy royxatdan'].map(csvQ).join(',')];
    l.items.forEach((it, i) => { const s = src[i] || { link: 0, saved: 0 }; lines.push([i + 1, it.n, it.u, +l.ic[i] || 0, s.link, s.saved].map(csvQ).join(',')); });
    lines.push('', [csvQ("Ko'rildi"), l.views].join(','), [csvQ('Saqlandi'), l.saves].join(','));
    downloadCsv(lines, 'elink-royxat-' + l.id + '.csv');
  }

  const ready = !!ls.loaded;
  const kpi = (v: string) => ready ? v : '—';
  const P = (p: number) => <button key={p} className={'act-btn' + (period === p ? ' on' : '')} data-p={p} onClick={() => setPeriod(p)}>{p} kun</button>;

  return (
    <>
      <div className="page-header"><h2><i className="fa-solid fa-share-nodes" style={{ color: 'var(--violet)', marginRight: 6 }} />Ulashilgan ro&apos;yxatlar</h2><p>Foydalanuvchilar ulashgan ro&apos;yxatlar: necha marta ko&apos;rilgan, ichidagi resurslar necha marta ochilgan (havola orqali va shaxsiy ro&apos;yxatdan), necha kishi o&apos;ziga saqlagan. Qatorni bosing — batafsil.</p></div>
      <div className="seg" id="lsPeriod" style={{ margin: '-8px 0 16px', alignItems: 'center' }}>
        {[7, 30, 90].map(P)}
        <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>Kunlik ma&apos;lumot 2026-12-07 dan yig&apos;ilmoqda; jami sonlar — boshidan.</span>
      </div>
      <div className="stat-grid">
        <div className="stat-card"><div className="sc-ico" style={{ background: 'rgba(139,92,246,.15)' }}><i className="fa-solid fa-share-nodes" style={{ color: 'var(--violet)' }} /></div><div className="sc-val" id="kpiLsCount">{kpi(lists.length.toLocaleString())}</div><div className="sc-label">Ulashilgan ro&apos;yxatlar</div></div>
        <div className="stat-card"><div className="sc-ico" style={{ background: 'rgba(14,165,233,.12)' }}><i className="fa-solid fa-eye" style={{ color: 'var(--sky)' }} /></div><div className="sc-val" id="kpiLsViews">{kpi(tot.views.toLocaleString())}</div><div className="sc-label">Jami ko&apos;rishlar</div><div className="sc-sub" id="kpiLsViewsSub">{ready ? `${period} kunda: ${sum(all.s.views).toLocaleString()}` : ''}</div></div>
        <div className="stat-card"><div className="sc-ico" style={{ background: 'rgba(16,185,129,.12)' }}><i className="fa-solid fa-arrow-pointer" style={{ color: 'var(--emerald)' }} /></div><div className="sc-val" id="kpiLsOpens">{kpi(tot.opens.toLocaleString())}</div><div className="sc-label">Resurs ochilishlari</div><div className="sc-sub" id="kpiLsOpensSub">{ready ? `${period} kunda: ${sum(all.s.opens).toLocaleString()} (havola ${all.s.link} · shaxsiy ${all.s.saved})` : ''}</div></div>
        <div className="stat-card"><div className="sc-ico" style={{ background: 'rgba(245,158,11,.12)' }}><i className="fa-solid fa-floppy-disk" style={{ color: 'var(--amber)' }} /></div><div className="sc-val" id="kpiLsSaves">{kpi(tot.saves.toLocaleString())}</div><div className="sc-label">O&apos;ziga saqlaganlar</div><div className="sc-sub" id="kpiLsSavesSub">{ready ? `${period} kunda: ${sum(all.s.saves).toLocaleString()}` : ''}</div></div>
      </div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-chart-line" /> Kunlar bo&apos;yicha — barcha ro&apos;yxatlar</div></div><div className="panel-body"><div style={{ height: 280 }}><ChartCanvas id="lsDailyChart" cfg={dailyCfg} /></div></div></div>
        <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-fire" /> Eng ko&apos;p ochilgan resurslar — barcha ro&apos;yxatlar</div></div><div className="panel-body" style={{ maxHeight: 330, overflowY: 'auto' }}><div id="lsTopList">{ready && <LsBars rows={top} stacked={false} catMap={catMap} />}</div></div></div>
      </div>

      <div className="panel" id="lsDetail" ref={detailRef} style={{ display: detail ? undefined : 'none', marginBottom: 20 }}>
        {detail && <>
          <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-magnifying-glass-chart" /> {detail.l.title} {detail.l.author ? <span style={{ color: 'var(--muted)', fontWeight: 600 }}>· @{detail.l.author}</span> : null}</div>
            <div style={{ display: 'flex', gap: 6 }}><a className="act-btn view" href={`https://elink.uz/share-${detail.l.id}`} target="_blank"><i className="fa-solid fa-arrow-up-right-from-square" /> Ochish</a>
              <button className="act-btn edit" onClick={() => setEdit(detail.l.id)}><i className="fa-solid fa-pen" /> Tahrirlash</button>
              <button className="act-btn" onClick={() => exportLsCsv(detail.l)}><i className="fa-solid fa-file-csv" /> CSV</button>
              <button className="act-btn" onClick={() => setSel(null)}><i className="fa-solid fa-xmark" /></button></div></div>
          <div className="panel-body">
            <div className="stat-grid" style={{ marginBottom: 16 }}>
              <div className="stat-card"><div className="sc-val">{detail.l.views.toLocaleString()}</div><div className="sc-label"><i className="fa-solid fa-eye ls-ico" />Ko&apos;rildi</div></div>
              <div className="stat-card"><div className="sc-val" style={{ color: 'var(--emerald)' }}>{detail.l.opens.toLocaleString()}</div><div className="sc-label"><i className="fa-solid fa-arrow-pointer ls-ico" />Resurs ochildi</div><div className="sc-sub">havola {detail.linkAll} · shaxsiy {detail.savedAll}{detail.oldAll ? ' · oldingi ' + detail.oldAll : ''}</div></div>
              <div className="stat-card"><div className="sc-val" style={{ color: 'var(--amber)' }}>{detail.l.saves.toLocaleString()}</div><div className="sc-label"><i className="fa-solid fa-floppy-disk ls-ico" />O&apos;ziga saqladi</div></div>
              <div className="stat-card"><div className="sc-val">{detail.l.views ? Math.round(detail.l.conv * 100) + '%' : '—'}</div><div className="sc-label"><i className="fa-solid fa-percent ls-ico" />Konversiya (ochildi / ko&apos;rildi)</div></div>
            </div>
            <div className="grid2" style={{ alignItems: 'start', marginBottom: 0 }}>
              <div><div style={{ fontSize: 11, fontWeight: 800, color: 'var(--muted)', marginBottom: 8 }}>HAR BIR RESURS NECHA MARTA OCHILGAN</div>
                <LsBars rows={detail.shown} stacked catMap={catMap} /></div>
              <div><div style={{ fontSize: 11, fontWeight: 800, color: 'var(--muted)', marginBottom: 8 }}>KUNLAR BO&apos;YICHA ({period} KUN)</div><div style={{ height: 260 }}><ChartCanvas id="lsItemDaily" cfg={detail.cfg} /></div>
                {detail.res.length - detail.shown.length ? <>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--muted)', margin: '16px 0 8px' }}>HALI OCHILMAGAN ({detail.res.length - detail.shown.length})</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{detail.res.filter(r => !r.total).map((r, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--text)', background: 'var(--card-h)', border: '1px solid var(--border)', borderRadius: 8, padding: '3px 8px 3px 3px' }}>
                      <span className="ls-logo" style={{ width: 20, height: 20, borderRadius: 6 }}><LsLogo name={r.name} url={r.url} logo={r.logo} catMap={catMap} /></span>{r.name}</span>
                  ))}</div>
                </> : null}
              </div>
            </div>
          </div>
        </>}
      </div>

      <div className="panel">
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-list" /> Ro&apos;yxatlar</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="fb-search" style={{ maxWidth: 200 }}><i className="fa-solid fa-magnifying-glass" /><input type="text" id="lsSearch" placeholder="Nomi yoki muallif..." value={q0} onChange={e => setQ(e.target.value)} /></div>
            <select className="fb-select" id="lsSort" value={sort} onChange={e => setSort(e.target.value)}><option value="opens">Ochilishlar</option><option value="views">Ko&apos;rishlar</option><option value="saves">Saqlaganlar</option><option value="conv">Konversiya</option><option value="date">Yangilari</option></select>
          </div>
        </div>
        <div id="lsTable" className="panel-body np">
          {ls.error ? <Empty ico="fa-triangle-exclamation" text={`Yuklab bo'lmadi: ${ls.error}`} />
            : !ready ? <Loading />
            : !table.length ? <Empty ico="fa-share-nodes" text="Ro'yxat topilmadi" />
            : (
              <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Ro&apos;yxat</th><th>Sana</th><th>Resurs</th><th><i className="fa-solid fa-eye ls-ico" />Ko&apos;rildi</th><th><i className="fa-solid fa-arrow-pointer ls-ico" />Ochildi</th><th><i className="fa-solid fa-floppy-disk ls-ico" />Saqlandi</th><th>Konversiya</th><th /></tr></thead><tbody>
                {table.map(l => (
                  <tr key={l.id} style={{ cursor: 'pointer', background: sel === l.id ? 'rgba(139,92,246,.12)' : undefined }} onClick={() => openLsDetail(l.id)}>
                    <td><div style={{ fontWeight: 800, color: 'var(--text)' }}>{l.folder ? <i className="fa-solid fa-folder" style={{ color: 'var(--amber)', marginRight: 5 }} /> : null}{l.title}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>{l.author ? '@' + l.author + ' · ' : ''}<a className="tbl-link" href={`https://elink.uz/share-${l.id}`} target="_blank" onClick={e => e.stopPropagation()}>share-{l.id}</a></div></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(l.created)}</td>
                    <td>{l.items.length}</td>
                    <td><b>{l.views.toLocaleString()}</b></td>
                    <td><b style={{ color: 'var(--emerald)' }}>{l.opens.toLocaleString()}</b></td>
                    <td><b style={{ color: 'var(--amber)' }}>{l.saves.toLocaleString()}</b></td>
                    <td>{l.views ? Math.round(l.conv * 100) + '%' : '—'}</td>
                    <td><button className="act-btn edit" title="Tahrirlash (havola o'zgarmaydi)" onClick={e => { e.stopPropagation(); setEdit(l.id); }}><i className="fa-solid fa-pen" /></button></td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
        </div>
      </div>
      {edit ? <SharedListEditor key={edit} id={edit} onClose={() => setEdit(null)} /> : null}
    </>
  );
}
