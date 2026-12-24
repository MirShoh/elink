// "Infarktga qizil kartochka" hikoya-o'yini natijalari: qidiruv, yo'nalish bo'yicha saralash, Excel, o'chirish
'use client';
import { useEffect, useState } from 'react';
import { infarktDelete, infarktList } from '@/lib/actions/infarkt';
import { kursText } from '@/lib/infarkt/board';
import { LEVELS } from '@/lib/infarkt/story';
import { downloadXlsx, fmtDate, staleCheck } from './lib';
import { confirm2, Empty, Loading, StatCard, toast } from './ui';

type Row = Awaited<ReturnType<typeof infarktList>>[number];
export default function Infarkt({ visit }: { visit: number }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [yon, setYon] = useState('');
  const [bos, setBos] = useState('');
  const [kurs, setKurs] = useState('');
  const [holat, setHolat] = useState('');
  const load = () => infarktList().then(r => { setRows(r); setError(''); }).catch(e => { if (!staleCheck(e)) setError("Natijalarni o'qib bo'lmadi. Qayta kirib ko'ring."); });
  useEffect(() => { load(); }, [visit]);
  if (error) return <Empty ico="fa-triangle-exclamation" text={error} />;
  if (!rows) return <Loading />;
  const key = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’'`]/g, '');
  const yons = [...new Map(rows.map(r => [key(r.yonalish), r.yonalish])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const list = rows.filter(r => (!yon || key(r.yonalish) === yon) && (!bos || r.bosqich === bos) && (!kurs || r.kurs === +kurs) && (!holat || r.done === (holat === '1')) && (!q || key(r.familiya + ' ' + r.ism + ' ' + r.familiya).includes(key(q))));
  const done = list.filter(r => r.done), avg = (f: (r: Row) => number) => done.length ? Math.round(done.reduce((n, r) => n + f(r), 0) / done.length * 10) / 10 : '—';
  const excel = () => downloadXlsx([
    ['№', 'Familiya', 'Ism', 'Bosqich', 'Kurs', "Yo'nalish", 'Holat', 'Ball', 'Foiz', 'Test oldin (6)', 'Test keyin (6)', 'Kundalik (7)', 'Shoshilinch (9)', 'Yurak quvvati', "Yo'qotilgan daqiqa", "Va'dalar", 'Vaqt'],
    ...list.map((r, i) => [i + 1, r.familiya, r.ism, r.bosqich || '', r.kurs || '', r.yonalish, r.done ? 'Tugatdi' : 'Boshladi', ...(r.done ? [r.ball, r.foiz, r.pre, r.post, r.kun, r.sos, r.yurak, r.kechikish, r.vada] : Array(9).fill('')), fmtDate(r.updated_at)]),
  ], `infarkt-natijalar-${new Date().toISOString().slice(0, 10)}.xlsx`, 'Natijalar', [5, 20, 16, 14, 6, 26, 11, 7, 7, 13, 13, 12, 14, 13, 18, 50, 17]);
  const del = (r: Row) => confirm2("Natijani o'chirasizmi?", `${r.familiya} ${r.ism} — qaytarib bo'lmaydi.`, async () => {
    try { await infarktDelete(r.id); setRows(l => l && l.filter(x => x.id !== r.id)); toast("Natija o'chirildi"); }
    catch (e) { toast('Xato: ' + (e as Error).message, 'fa-circle-xmark', true, true); }
  }, false);
  return (
    <>
      <div className="page-header"><h2>❤️ Infarktga qizil kartochka</h2><p>Hikoya-o&apos;yin natijalari (/infarkt/)</p></div>
      <div className="stat-grid">
        <StatCard bg="rgba(14,165,233,.12)" ico="fa-users" color="var(--sky)" val={list.length} label="Boshlagan" />
        <StatCard bg="rgba(16,185,129,.12)" ico="fa-circle-check" color="var(--emerald)" val={done.length} label="Tugatgan" />
        <StatCard bg="rgba(244,63,94,.12)" ico="fa-heart" color="var(--rose)" val={done.length ? avg(r => r.foiz) + '%' : '—'} label="O'rtacha natija" />
        <StatCard bg="rgba(217,70,239,.12)" ico="fa-arrow-trend-up" color="var(--fuchsia)" val={<>{avg(r => r.pre)} → {avg(r => r.post)}</>} label="Test: oldin → keyin (6 dan)" />
      </div>
      <div className="panel">
        <div className="filter-bar">
          <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" aria-label="Ism yoki familiya" placeholder="Ism yoki familiya..." value={q} onChange={e => setQ(e.target.value)} /></div>
          <select className="fb-select" aria-label="Yo'nalish" value={yon} onChange={e => setYon(e.target.value)}><option value="">Barcha yo&apos;nalishlar</option>{yons.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="fb-select" aria-label="Bosqich" value={bos} onChange={e => setBos(e.target.value)}><option value="">Barcha bosqichlar</option>{Object.keys(LEVELS).map(b => <option key={b}>{b}</option>)}</select>
          <select className="fb-select" aria-label="Kurs" value={kurs} onChange={e => setKurs(e.target.value)}><option value="">Barcha kurslar</option>{[1, 2, 3, 4, 5].map(k => <option key={k} value={k}>{k}-kurs</option>)}</select>
          <select className="fb-select" aria-label="Holat" value={holat} onChange={e => setHolat(e.target.value)}><option value="">Hammasi</option><option value="1">Tugatgan</option><option value="0">Tugatmagan</option></select>
          <button className="act-btn edit" onClick={load}><i className="fa-solid fa-rotate" /> Yangilash</button>
          <button className="act-btn edit" onClick={excel} disabled={!list.length}><i className="fa-solid fa-file-excel" /> Excel</button>
        </div>
        {!list.length ? <Empty ico="fa-heart" text="Hozircha natija yo'q" /> : (
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>#</th><th>Talaba</th><th>Kurs</th><th>Yo&apos;nalish</th><th>Holat</th><th>Natija</th><th>Test</th><th>Kun</th><th>103</th><th>Vaqt yo&apos;qotdi</th><th>Sana</th><th /></tr></thead>
            <tbody>{list.map((r, i) => (
              <tr key={r.id}><td>{i + 1}</td><td><b>{r.familiya} {r.ism}</b></td><td>{kursText(r.bosqich, r.kurs) || '—'}</td><td>{r.yonalish}</td><td><span className={'badge ' + (r.done ? 'badge-approved' : 'badge-pending')}>{r.done ? 'Tugatdi' : 'Boshladi'}</span></td>
                {r.done ? <><td><b>{r.foiz}%</b></td><td>{r.pre} → {r.post}</td><td>{r.kun}/7</td><td>{r.sos}/9</td><td>{r.kechikish} daq</td></> : <td colSpan={5}>—</td>}
                <td>{fmtDate(r.updated_at)}</td><td><button className="act-btn delete" aria-label={`${r.familiya} ${r.ism}: o'chirish`} onClick={() => del(r)}><i className="fa-solid fa-trash" /></button></td></tr>))}</tbody>
          </table></div>)}
      </div>
    </>
  );
}
