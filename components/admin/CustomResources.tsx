// Shaxsiy resurslar (2026-12-11): foydalanuvchilar o'z "Shaxsiy ro'yxati"ga qo'shgan resurslar (user_data.custom_apps).
// "Saytlar" — bir xil manzil bo'yicha jamlangan (nechta foydalanuvchida bor, katalogda bormi); katalogda yo'qlari —
// katalogga qo'shish uchun nomzodlar. "Foydalanuvchilar" — har bir foydalanuvchining resurslari ro'yxati.
// Foydalanuvchi faqat tasodifiy ID bilan ko'rinadi (ism/kontakt saqlanmaydi). Ma'lumot AdminApp.loadUsers dan.
'use client';
import { Fragment, useMemo, useState } from 'react';
import { adminCheckSites, type SiteCheck } from '@/lib/actions/admin';
import { useAdmin } from './ctx';
import { csvQ, downloadCsv, fmtDate, getDomain, staleCheck, STALE_MSG, urlKey } from './lib';
import { Empty, StatCard, toast } from './ui';

type Entry = { n: string; u: string; d: string; t: string[]; fn: string; fromList: boolean; userId: string; android: string; ios: string; logo: string };
type Site = { key: string; u: string; names: Map<string, number>; d: string; t: string[]; users: Set<string>; count: number; fromList: number; folders: Map<string, number>; inCatalog: boolean; android: string; ios: string; logo: string };

const PILLS: [string, string][] = [['new', "🆕 Katalogda yo'q"], ['catalog', '📚 Katalogda bor'], ['all', 'Barchasi']];
const topKey = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';

function entriesOf(u: any): Entry[] {
  const list = Array.isArray(u.custom_apps) ? u.custom_apps : [];
  return list.filter((a: any) => a && typeof a === 'object' && typeof a.u === 'string' && a.u.trim()).map((a: any) => ({
    n: String(a.n || '').trim(), u: a.u.trim(), d: String(a.d || '').trim(),
    t: Array.isArray(a.t) ? a.t.filter((x: unknown) => typeof x === 'string' && x !== 'shaxsiy') : [],
    fn: String(a.fn || '').trim(), fromList: !!a.sl, userId: String(u.user_id || ''),
    android: String(a.androidUrl || a.android || ''), ios: String(a.iosUrl || a.ios || ''), logo: String(a.logoUrl || ''),
  }));
}

export default function CustomResources(_: { visit: number }) {
  const A = useAdmin();
  const { users, allStatic, supaRes } = A;
  const [view, setView] = useState<'sites' | 'users'>('sites');
  const [filter, setFilter] = useState('new');
  const [q0, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, SiteCheck>>({});
  const [checking, setChecking] = useState('');
  const q = q0.trim().toLowerCase();

  const resKeys = useMemo(() => new Set(allStatic.map(r => urlKey(r.u || '')).concat(supaRes.map(r => urlKey(r.url || ''))).filter(Boolean)), [allStatic, supaRes]);

  const { sites, people, total } = useMemo(() => {
    const m = new Map<string, Site>();
    const people: { id: string; items: Entry[]; updated: string }[] = [];
    let total = 0;
    for (const u of users) {
      const items = entriesOf(u);
      if (!items.length) continue;
      total += items.length;
      people.push({ id: String(u.user_id || ''), items, updated: u.updated_at || u.last_seen || '' });
      for (const e of items) {
        const key = urlKey(e.u) || e.u.toLowerCase();
        let s = m.get(key);
        if (!s) {
          s = { key, u: e.u, names: new Map(), d: '', t: [], users: new Set(), count: 0, fromList: 0, folders: new Map(), inCatalog: resKeys.has(key), android: '', ios: '', logo: '' };
          m.set(key, s);
        }
        s.count++; s.users.add(e.userId);
        if (e.fromList) s.fromList++;
        if (e.n) s.names.set(e.n, (s.names.get(e.n) || 0) + 1);
        if (e.fn) s.folders.set(e.fn, (s.folders.get(e.fn) || 0) + 1);
        if (!s.d && e.d) s.d = e.d;
        if (!s.t.length && e.t.length) s.t = e.t;
        if (!s.android && e.android) s.android = e.android;
        if (!s.ios && e.ios) s.ios = e.ios;
        if (!s.logo && e.logo) s.logo = e.logo;
      }
    }
    const sites = [...m.values()].sort((a, b) => b.users.size - a.users.size || b.count - a.count);
    people.sort((a, b) => b.items.length - a.items.length);
    return { sites, people, total };
  }, [users, resKeys]);

  const newSites = sites.filter(s => !s.inCatalog);
  let siteRows = filter === 'new' ? newSites : filter === 'catalog' ? sites.filter(s => s.inCatalog) : sites;
  if (q) siteRows = siteRows.filter(s => (s.u + ' ' + [...s.names.keys()].join(' ') + ' ' + s.d).toLowerCase().includes(q));
  const peopleRows = q ? people.filter(p => p.id.toLowerCase().includes(q) || p.items.some(e => (e.n + ' ' + e.u).toLowerCase().includes(q))) : people;

  function addToCatalog(s: Site) {
    A.openResModal({ n: topKey(s.names) || getDomain(s.u), u: s.u, d: s.d || chk(s)?.desc || '', t: s.t, v: false, android: s.android, ios: s.ios, logoUrl: s.logo, _fromCustom: true });
  }

  // Katalogda yo'q saytlarni tekshirish: ishlaydimi, sarlavhasi, tavsifi (80 tadan bo'lib, serverda)
  async function checkSites() {
    const urls = newSites.map(s => s.u).filter(u => /^https?:\/\//.test(u) && !checks[u]);
    if (!urls.length) { toast("Tekshiradigan yangi sayt yo'q"); return; }
    const got: Record<string, SiteCheck> = {};
    try {
      for (let i = 0; i < urls.length; i += 80) {
        setChecking(`${Math.min(i + 80, urls.length)}/${urls.length}`);
        const r = await adminCheckSites(urls.slice(i, i + 80)).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
        Object.assign(got, r);
        setChecks(c => ({ ...c, ...r }));
      }
      const bad = Object.values(got).filter(x => !x.ok).length;
      toast(`${urls.length} ta sayt tekshirildi: ${urls.length - bad} tasi ishlaydi, ${bad} tasi ochilmadi`, 'fa-circle-check');
    } catch (e) { toast('Tekshiruv xatosi: ' + e.message, 'fa-circle-xmark', true, true); }
    finally { setChecking(''); }
  }
  const chk = (s: Site) => checks[s.u];

  function exportCsv() {
    const lines = [['#', 'Nomi', 'URL', 'Foydalanuvchilar', 'Jami qo\'shilgan', "Ulashilgan ro'yxatdan", 'Katalogda', 'Papkalar', 'Tavsif'].map(csvQ).join(',')];
    siteRows.forEach((s, i) => lines.push([i + 1, topKey(s.names), s.u, s.users.size, s.count, s.fromList, s.inCatalog ? 'bor' : "yo'q", [...s.folders.keys()].join('; '), s.d].map(csvQ).join(',')));
    downloadCsv(lines, `elink-shaxsiy-resurslar-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  const name = (s: Site) => topKey(s.names) || getDomain(s.u) || '—';
  const altNames = (s: Site) => [...s.names.keys()].filter(n => n !== topKey(s.names)).slice(0, 3);

  return (
    <>
      <div className="page-header"><h2>📁 Shaxsiy resurslar</h2><p>Foydalanuvchilar o&apos;z &quot;Shaxsiy ro&apos;yxati&quot;ga qo&apos;shgan saytlar. Katalogda yo&apos;q, lekin ko&apos;p qo&apos;shilganlari — katalogga qo&apos;shish uchun nomzodlar.</p></div>
      <div className="stat-grid">
        <StatCard bg="rgba(14,165,233,.12)" ico="fa-users" color="var(--sky)" val={people.length} label="Resurs qo'shgan foydalanuvchi" sub={`jami ${users.length} tadan`} />
        <StatCard bg="rgba(217,70,239,.12)" ico="fa-folder" color="var(--fuchsia)" val={total} label="Jami shaxsiy resurs" />
        <StatCard bg="rgba(139,92,246,.12)" ico="fa-globe" color="var(--violet)" val={sites.length} label="Har xil sayt" />
        <StatCard bg="rgba(16,185,129,.12)" ico="fa-star" color="var(--emerald)" val={newSites.length} label="Katalogda yo'q saytlar" />
      </div>
      <div className="panel">
        <div className="filter-bar">
          <button className={'filter-pill' + (view === 'sites' ? ' active' : '')} onClick={() => setView('sites')}><i className="fa-solid fa-globe" /> Saytlar bo&apos;yicha</button>
          <button className={'filter-pill' + (view === 'users' ? ' active' : '')} onClick={() => setView('users')}><i className="fa-solid fa-user" /> Foydalanuvchilar bo&apos;yicha</button>
          <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" placeholder={view === 'sites' ? 'Nomi yoki manzil...' : 'ID, nomi yoki manzil...'} value={q0} onChange={e => setQ(e.target.value)} /></div>
        </div>

        {view === 'sites' ? <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '4px 0 12px' }}>
            {PILLS.map(([k, l]) => <button key={k} className={'filter-pill' + (filter === k ? ' active' : '')} onClick={() => setFilter(k)}>{l}</button>)}
            <button className="act-btn edit" onClick={exportCsv} disabled={!siteRows.length}><i className="fa-solid fa-file-csv" /> CSV</button>
            {filter === 'new' && newSites.length ? <button className="act-btn approve" onClick={checkSites} disabled={!!checking} style={{ opacity: checking ? 0.6 : undefined }}>
              <i className={'fa-solid ' + (checking ? 'fa-spinner fa-spin' : 'fa-globe')} /> {checking ? `Tekshirilmoqda ${checking}` : `Saytlarni tekshirish (${newSites.length})`}</button> : null}
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>&quot;Foydalanuvchi&quot; — nechta odamda bor. &quot;Ulashilgan ro&apos;yxatdan&quot; — boshqa birov ulashgan ro&apos;yxatdan saqlab olingan nusxalar.</span>
          </div>
          {!siteRows.length ? <Empty ico="fa-folder-open" text="Resurslar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr><th>#</th><th>Nomi</th><th>URL</th><th>Foydalanuvchi</th><th>Qo&apos;shilgan</th><th>Papkalar</th><th>Amallar</th></tr></thead>
              <tbody>{siteRows.map((s, i) => (
                <tr key={s.key}>
                  <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                  <td style={{ maxWidth: 260 }}>
                    <span style={{ fontWeight: 700, color: 'var(--text)' }}>{name(s)}</span>
                    {s.inCatalog ? <span className="tag-mini" title="Shu manzil katalogda bor">katalogda bor</span> : null}
                    {chk(s) ? <> <span className={'badge ' + (chk(s).ok ? 'badge-approved' : 'badge-rejected')}>{chk(s).ok ? 'ishlaydi' : 'ochilmadi' + (chk(s).status ? ' (' + chk(s).status + ')' : '')}</span></> : null}
                    {chk(s) && chk(s).title ? <div style={{ fontSize: 11, color: 'var(--sky)' }} title="Saytning o'z sarlavhasi">{chk(s).title.slice(0, 90)}</div> : null}
                    {altNames(s).length ? <div style={{ fontSize: 10, color: 'var(--muted)' }}>boshqa nomlar: {altNames(s).join(', ')}</div> : null}
                    {s.d ? <div style={{ fontSize: 11, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.d}>{s.d.slice(0, 80)}</div> : null}
                  </td>
                  <td><a href={s.u} target="_blank" rel="noopener noreferrer" className="tbl-link" title={s.u}>{s.u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}</a></td>
                  <td><span className="badge badge-violet">{s.users.size} 👤</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{s.count}{s.fromList ? <span style={{ fontSize: 10, color: 'var(--muted)' }}> ({s.fromList} ro&apos;yxatdan)</span> : null}</td>
                  <td style={{ fontSize: 11, color: 'var(--muted)', maxWidth: 180 }}>{[...s.folders.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f]) => f).join(', ') || '—'}</td>
                  <td>{!s.inCatalog
                    ? <div className="act-btns">
                        <button className="act-btn edit" onClick={() => addToCatalog(s)} title="Mos kategoriyaga qo'shadi"><i className="fa-solid fa-plus" /> Katalogga</button>
                        <button className="act-btn approve" onClick={() => A.openResModal({ n: name(s), u: s.u, d: s.d || chk(s)?.desc || '', t: s.t, v: false, android: s.android, ios: s.ios, logoUrl: s.logo, _fromCustom: true, _catId: 'suggested' })} title="Saytdagi alohida &quot;Takliflar&quot; bo'limiga qo'shadi (xalqaro saytlar uchun)"><i className="fa-solid fa-lightbulb" /> Takliflarga</button>
                      </div>
                    : <span style={{ fontSize: 11, color: 'var(--muted)' }}>—</span>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </> : (
          !peopleRows.length ? <Empty ico="fa-users" text="Foydalanuvchilar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr><th>#</th><th>User ID</th><th>Resurslar</th><th>Katalogda yo&apos;q</th><th>So&apos;nggi faollik</th><th></th></tr></thead>
              <tbody>{peopleRows.map((p, i) => {
                const isOpen = open === p.id;
                const own = p.items.filter(e => !resKeys.has(urlKey(e.u))).length;
                return (
                  <Fragment key={p.id || i}>
                    <tr style={{ cursor: 'pointer' }} onClick={() => setOpen(isOpen ? null : p.id)}>
                      <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                      <td><code className="tbl-mono" style={{ fontSize: 10 }} title={p.id}>{p.id.slice(0, 24)}{p.id.length > 24 ? '…' : ''}</code></td>
                      <td><span className="badge badge-violet">{p.items.length} 📁</span></td>
                      <td>{own ? <span className="badge badge-approved">{own}</span> : <span style={{ color: 'var(--muted)' }}>0</span>}</td>
                      <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{p.updated ? fmtDate(p.updated) : '—'}</td>
                      <td><button className="act-btn edit" aria-expanded={isOpen}><i className={'fa-solid ' + (isOpen ? 'fa-chevron-up' : 'fa-chevron-down')} /> {isOpen ? 'Yopish' : "Ko'rish"}</button></td>
                    </tr>
                    {isOpen && <tr><td colSpan={6} style={{ background: 'var(--card-h)' }}>
                      <table className="tbl" style={{ margin: 0 }}>
                        <thead><tr><th>Nomi</th><th>URL</th><th>Papka</th><th>Manba</th></tr></thead>
                        <tbody>{p.items.map((e, j) => (
                          <tr key={j}>
                            <td><span style={{ fontWeight: 600 }}>{e.n || '—'}</span>{resKeys.has(urlKey(e.u)) ? <span className="tag-mini">katalogda bor</span> : null}</td>
                            <td><a href={e.u} target="_blank" rel="noopener noreferrer" className="tbl-link" title={e.u}>{e.u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 45)}</a></td>
                            <td style={{ fontSize: 11, color: 'var(--muted)' }}>{e.fn || '—'}</td>
                            <td style={{ fontSize: 11, color: 'var(--muted)' }}>{e.fromList ? "Ulashilgan ro'yxatdan" : resKeys.has(urlKey(e.u)) ? 'Katalogdan saqlagan' : "O'zi qo'shgan"}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </td></tr>}
                  </Fragment>
                );
              })}</tbody>
            </table></div>
          )
        )}
      </div>
    </>
  );
}
