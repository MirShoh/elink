// Bo'limlar hisoboti: har bir bo'lim (kategoriya) uchun nechta resurs, nechtasi kamida 1 marta ochilgan, jami ochilishlar,
// eng ko'p ochilgan resurs. Manba — `clicks` (jami) yoki `clicks_daily` (davr bo'yicha, Toshkent vaqti).
// Eslatma: bitta resurs bir nechta bo'limda bo'lsa, uning soni har ikkalasida ham ko'rinadi.
'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAdmin } from './ctx';
import { csvQ, downloadCsv, fmtDate, getDomain, stripEmoji, supa, tashkentDay } from './lib';
import { Empty, Loading, StatCard } from './ui';

const DAILY_SINCE = '2026-12-04';

export default function Sections({ visit }: { visit: number }) {
  const A = useAdmin();
  const { cats, supaRes, clickCount, refreshKey } = A;
  const [period, setPeriod] = useState('all');
  // Hisobda ishlatilayotgan davr — kunlik ma'lumot yuklangach almashadi (asl: yuklanguncha eski raqamlar turadi)
  const [eff, setEff] = useState('all');
  const [daily, setDaily] = useState<{ key: string; m: Map<string, number> } | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  const [sel, setSel] = useState('');
  const [q0, setQ] = useState('');
  const [sort, setSort] = useState('views');
  const detailRef = useRef<HTMLDivElement>(null);
  const dailyRef = useRef(daily); dailyRef.current = daily;

  // Kunlik hisob (clicks_daily) — davr boshidan bugungacha, sahifalab
  const loadSecDaily = useCallback(async (p: string, force = false) => {
    if (p === 'all') return;
    const from = tashkentDay(Number(p) - 1);
    const key = p + '|' + tashkentDay(0);
    if (!force && dailyRef.current?.key === key) return;
    const m = new Map<string, number>();
    try {
      for (let off = 0; off < 200000; off += 10000) {
        const r = await supa(`/rest/v1/clicks_daily?select=name,count&day=gte.${from}&order=day.asc,name.asc&limit=10000&offset=${off}`);
        if (!Array.isArray(r)) break;
        r.forEach(x => { const n = String(x.name || ''); if (!n.startsWith('qanday/')) m.set(n, (m.get(n) || 0) + Number(x.count || 0)); });
        if (r.length < 10000) break;
      }
    } catch (e) { console.warn('[clicks_daily]', e.message); }
    setDaily({ key, m });
  }, []);

  // Bo'limga o'tganda ulashilgan ro'yxatlar ham yuklanadi (pastdagi jadval uchun)
  useEffect(() => { A.loadSharedLists(); }, [visit]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Yangilash" — kunlik hisob qayta olinadi
  useEffect(() => { if (refreshKey) loadSecDaily(eff, true); }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function setSecPeriod(p: string) {
    setPeriod(p);
    setNote(p === 'all' ? 'Sayt ochilgandan beri' : `${p === '1' ? 'Bugun' : tashkentDay(Number(p) - 1) + ' — bugun'} · kunlik hisob ${DAILY_SINCE} dan yig'ilmoqda`);
    if (p !== 'all') { setLoading(true); await loadSecDaily(p); setLoading(false); }
    setEff(p);
  }

  const secCount = useCallback((name: string) => eff === 'all' ? clickCount(name) : (daily?.m.get(name) || 0), [eff, clickCount, daily]);

  const secResources = useCallback((catId: string) => {
    const cat = cats.find(c => c.id === catId);
    const seen = new Set<string>(), out: any[] = [];
    (cat?.items || []).forEach(it => { const k = (it.n || '').toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push({ n: it.n, u: it.u || '' }); } });
    supaRes.filter(r => r.category_id === catId).forEach(r => { const k = (r.name || '').toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push({ n: r.name, u: r.url || '', added: true }); } });
    return out.map(r => ({ ...r, c: secCount(r.n) }));
  }, [cats, supaRes, secCount]);

  const rows = useMemo(() => cats.map(cat => {
    const res = secResources(cat.id);
    const total = res.reduce((a, r) => a + r.c, 0);
    const top = res.reduce((b, r) => (r.c > (b?.c || 0) ? r : b), null);
    return { id: cat.id, title: stripEmoji(cat.title || cat.id).trim(), count: res.length, viewed: res.filter(r => r.c > 0).length, total, top };
  }).sort((a, b) => b.total - a.total), [cats, secResources]);

  // Tanlangan bo'lim yo'q bo'lsa — eng faoli
  const cur = sel && rows.find(r => r.id === sel) ? sel : rows[0]?.id || '';

  const detail = useMemo(() => {
    const q = q0.toLowerCase().trim();
    let res = secResources(cur);
    const total = res.reduce((a, r) => a + r.c, 0) || 1;
    const max = Math.max(1, ...res.map(r => r.c));
    if (q) res = res.filter(r => r.n.toLowerCase().includes(q) || r.u.toLowerCase().includes(q));
    res.sort(sort === 'alpha' ? (a, b) => a.n.localeCompare(b.n) : sort === 'low' ? (a, b) => a.c - b.c || a.n.localeCompare(b.n) : (a, b) => b.c - a.c || a.n.localeCompare(b.n));
    return { res, total, max };
  }, [cur, q0, sort, secResources]);

  function openSection(id: string) {
    setSel(id);
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function exportSectionsCsv() {
    const per = eff === 'all' ? 'jami' : eff === '1' ? 'bugun' : eff + ' kun';
    const lines = [["Bo'lim", 'Resurs', 'URL', 'Ochilgan (' + per + ')'].map(csvQ).join(',')];
    rows.forEach(s => secResources(s.id).sort((a, b) => b.c - a.c).forEach(r => lines.push([s.title, r.n, r.u, r.c].map(csvQ).join(','))));
    downloadCsv(lines, 'elink-bolimlar-hisoboti-' + (eff === 'all' ? 'jami' : eff + 'kun') + '-' + tashkentDay(0) + '.csv');
  }

  const all = rows.reduce((a, r) => a + r.total, 0);
  const max = rows[0]?.total || 1;
  const best = rows[0];
  const zero = rows.reduce((a, r) => a + (r.count - r.viewed), 0);
  const ready = cats.length > 0;

  // Ulashilgan ro'yxatlar — ko'p ko'rilganlari (asl birinchi renderSharedLists jadvali)
  const shared = useMemo(() => A.ls.lists.slice().sort((a, b) => b.views - a.views).slice(0, 200), [A.ls.lists]);
  const tv = shared.reduce((a, r) => a + r.views, 0);

  const PB = (p: string, label: string) => <button key={p} className={'act-btn' + (period === p ? ' on' : '')} data-p={p} onClick={() => setSecPeriod(p)}>{label}</button>;

  return (
    <>
      <div className="page-header"><h2>📑 Bo&apos;limlar hisoboti</h2><p>Har bir bo&apos;limda qaysi resurs necha marta ochilgani — jami yoki tanlangan davr bo&apos;yicha. Qatorni bosing — bo&apos;lim ichidagi resurslar chiqadi.</p></div>
      <div className="seg" id="secPeriod" style={{ margin: '-8px 0 16px', alignItems: 'center' }}>
        {PB('all', 'Jami')}{PB('1', 'Bugun')}{PB('7', '7 kun')}{PB('30', '30 kun')}
        <span id="secPeriodNote" style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>{note}</span>
      </div>
      <div className="stat-grid" id="secStatGrid">
        {ready && <>
          <StatCard bg="rgba(139,92,246,.15)" ico="fa-table-list" color="var(--violet)" val={rows.length} label="Bo'limlar" />
          <StatCard bg="rgba(245,158,11,.12)" ico="fa-arrow-pointer" color="var(--amber)" val={all.toLocaleString()} label={"Bo'limlardagi ochilishlar" + (eff === 'all' ? ' (jami)' : eff === '1' ? ' (bugun)' : ` (${eff} kun)`)} />
          <StatCard bg="rgba(16,185,129,.12)" ico="fa-trophy" color="var(--emerald)" val={best?.title || '—'} valStyle={{ fontSize: 17, lineHeight: 1.25 }} label={`Eng faol bo'lim · ${(best?.total || 0).toLocaleString()} marta`} />
          <StatCard bg="rgba(244,63,94,.12)" ico="fa-eye-slash" color="var(--rose)" val={zero.toLocaleString()} label="Hech ochilmagan resurslar" />
        </>}
      </div>
      <div className="panel">
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-table-list" /> Bo&apos;limlar</div><button className="act-btn" onClick={exportSectionsCsv}><i className="fa-solid fa-file-csv" /> CSV yuklab olish</button></div>
        <div id="secTable" className="panel-body np" style={{ overflowX: 'auto' }}>
          {!ready || loading ? <Loading /> : (
            <table className="tbl"><thead><tr><th>#</th><th>Bo&apos;lim</th><th style={{ textAlign: 'right' }}>Resurslar</th><th style={{ textAlign: 'right' }}>Ochilgan</th><th style={{ textAlign: 'right' }}>Jami ochilish</th><th style={{ minWidth: 110 }}>Ulush</th><th>Eng ko&apos;p ochilgan</th></tr></thead><tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className={'sec-row' + (r.id === cur ? ' on' : '')} onClick={() => openSection(r.id)}>
                  <td style={{ color: 'var(--muted)', fontWeight: 800 }}>{i + 1}</td>
                  <td style={{ fontWeight: 800 }}>{r.title}</td>
                  <td className="sec-num">{r.count}</td>
                  <td className="sec-num" style={{ color: 'var(--muted)' }}>{r.viewed} <span style={{ fontWeight: 600 }}>({r.count ? Math.round(r.viewed / r.count * 100) : 0}%)</span></td>
                  <td className="sec-num" style={{ color: 'var(--amber)' }}>{r.total.toLocaleString()}</td>
                  <td><div className="sec-bar"><i style={{ width: Math.max(2, Math.round(r.total / max * 100)) + '%' }} /></div></td>
                  <td style={{ fontSize: 11 }}>{r.top ? <>{r.top.n} <span style={{ color: 'var(--muted)' }}>· {r.top.c.toLocaleString()}</span></> : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>
      <div className="panel" id="secDetailPanel" ref={detailRef}>
        <div className="filter-bar">
          <select className="fb-select" id="secCat" value={cur} onChange={e => setSel(e.target.value)}>
            {rows.map(r => <option key={r.id} value={r.id}>{r.title} ({r.count})</option>)}
          </select>
          <div className="fb-search" style={{ maxWidth: 240 }}><i className="fa-solid fa-magnifying-glass" /><input type="text" id="secSearch" placeholder="Resurs nomi..." value={q0} onChange={e => setQ(e.target.value)} /></div>
          <select className="fb-select" id="secSort" value={sort} onChange={e => setSort(e.target.value)}><option value="views">Ko&apos;p ochilgan</option><option value="low">Kam ochilgan</option><option value="alpha">A-Z</option></select>
          <span id="secCount" style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>{ready ? detail.res.length + ' ta resurs' : ''}</span>
        </div>
        <div id="secDetail" className="panel-body np" style={{ maxHeight: 620, overflow: 'auto' }}>
          {!ready ? null : !detail.res.length ? <Empty ico="fa-magnifying-glass" text="Resurs topilmadi" /> : (
            <table className="tbl"><thead><tr><th>#</th><th>Resurs</th><th style={{ textAlign: 'right' }}>Ochilgan</th><th style={{ textAlign: 'right' }}>Bo&apos;limdagi ulush</th><th style={{ minWidth: 120 }} /></tr></thead><tbody>
              {detail.res.map((r, i) => (
                <tr key={i + '|' + r.n} className={r.c ? '' : 'sec-zero'}>
                  <td style={{ color: 'var(--muted)', fontWeight: 800 }}>{i + 1}</td>
                  <td><div style={{ fontWeight: 800 }}>{r.n}{r.added ? <> <span className="badge badge-approved">admin qo&apos;shgan</span></> : null}</div><div className="tbl-mono">{getDomain(r.u) || r.u}</div></td>
                  <td className="sec-num" style={{ color: r.c ? 'var(--amber)' : 'var(--muted)' }}>{r.c ? r.c.toLocaleString() + ' marta' : 'ochilmagan'}</td>
                  <td className="sec-num" style={{ color: 'var(--muted)' }}>{r.c ? (r.c / detail.total * 100).toFixed(1) + '%' : '—'}</td>
                  <td><div className="sec-bar"><i style={{ width: (r.c ? Math.max(2, Math.round(r.c / detail.max * 100)) : 0) + '%' }} /></div></td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>
      <div className="panel">
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-share-nodes" /> Ulashilgan ro&apos;yxatlar — ko&apos;rishlar</div><span id="slCount" style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>{A.ls.loaded ? `${shared.length} ta ro'yxat · ${tv.toLocaleString()} ko'rish` : ''}</span></div>
        <div id="slTable" className="panel-body np" style={{ maxHeight: 520, overflow: 'auto' }}>
          {!A.ls.loaded ? <Loading /> : !shared.length ? <Empty ico="fa-share-nodes" text="Hali ulashilgan ro'yxat yo'q" /> : (
            <table className="tbl"><thead><tr><th>#</th><th>Ro&apos;yxat</th><th>Muallif</th><th style={{ textAlign: 'right' }}>Resurslar</th><th style={{ textAlign: 'right' }}>Ko&apos;rilgan</th><th>Yaratilgan</th><th /></tr></thead><tbody>
              {shared.map((r, i) => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--muted)', fontWeight: 800 }}>{i + 1}</td>
                  <td style={{ fontWeight: 800 }}>{r.title || '(nomsiz)'}</td>
                  <td style={{ color: 'var(--muted)' }}>{r.author || '—'}</td>
                  <td className="sec-num">{r.items.length}</td>
                  <td className="sec-num" style={{ color: 'var(--amber)' }}>{r.views.toLocaleString()}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 11, whiteSpace: 'nowrap' }}>{r.created ? fmtDate(r.created) : '—'}</td>
                  <td><a className="act-btn" href={`/share-${encodeURIComponent(r.id)}`} target="_blank" rel="noopener"><i className="fa-solid fa-arrow-up-right-from-square" /> Ochish</a></td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>
    </>
  );
}
