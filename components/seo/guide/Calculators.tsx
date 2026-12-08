'use client';
// /qanday/kalkulyator/ — BHM → so'm, ish staji, kredit to'lovi (hammasi brauzerda hisoblanadi; asl qanday.js → CALC_JS)
import { useEffect, useRef, useState } from 'react';
import { P, type Lang } from '@/lib/i18n/core';
import { Ls, Lx } from '../guide-i18n';

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const num = (v: string) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
let rowId = 0;
type Row = { id: number; a: string; b: string };

export default function Calculators({ lang, bhm, since }: { lang: Lang; bhm: number; since: string }) {
  const L = (s: string) => Ls(lang, s), X = (s: string) => Lx(lang, s);
  const somW = L(" so'm");

  // 1) BHM → so'm
  const [bk, setBk] = useState('1');
  const [pct, setPct] = useState(false);
  const [sv, setSv] = useState('');
  const bOut = fmt(num(bk) / (pct ? 100 : 1) * bhm) + somW;
  const sNum = num(sv);
  const sOut = sNum ? (Math.round(sNum / bhm * 1000) / 1000).toString().replace('.', ',') + ' BHM' : '—';

  // 2) Ish staji: davrlar yig'indisi (yil/oy/kun), bir-birini qoplagan davrlar bir marta hisoblanadi
  const [rows, setRows] = useState<Row[]>([{ id: 0, a: '', b: '' }]);
  const focusRow = useRef<number | null>(0);   // asl: sahifa ochilganda birinchi qatorga fokus
  const rowsRef = useRef<HTMLDivElement>(null);
  const addRow = () => { const id = ++rowId; focusRow.current = id; setRows(r => [...r, { id, a: '', b: '' }]); };
  useEffect(() => {
    if (focusRow.current == null) return;
    rowsRef.current?.querySelector<HTMLInputElement>(`[data-row="${focusRow.current}"] input`)?.focus();
    focusRow.current = null;
  }, [rows]);
  const setRow = (id: number, k: 'a' | 'b', v: string) => setRows(r => r.map(x => (x.id === id ? { ...x, [k]: v } : x)));
  const staj = (() => {
    const ps: [number, number][] = [];
    rows.forEach(r => {
      const a = r.a ? new Date(r.a) : null, b = r.b ? new Date(r.b) : (r.a ? new Date() : null);
      if (a && b && b >= a) ps.push([a.getTime(), b.getTime() + 864e5]);
    });
    ps.sort((x, y) => x[0] - y[0]);
    let days = 0, end = -Infinity;
    ps.forEach(p => { const s = Math.max(p[0], end); if (p[1] > s) { days += Math.round((p[1] - s) / 864e5); end = p[1]; } });
    if (!days) return '—';
    const y = Math.floor(days / 365.25), rest = days - Math.round(y * 365.25), mo = Math.floor(rest / 30.4375), d = Math.max(0, Math.round(rest - mo * 30.4375));
    return y + X(' yil ') + mo + X(' oy ') + d + X(' kun');
  })();

  // 3) Kredit: annuitet (har oy teng to'lov)
  const [ka, setKa] = useState('10 000 000');
  const [kr, setKr] = useState('24');
  const [kn, setKn] = useState('12');
  const a = num(ka), r = num(kr) / 1200, n = Math.round(num(kn));
  const m = a && n ? (r ? a * r / (1 - Math.pow(1 + r, -n)) : a / n) : 0;
  const kM = a && n ? fmt(m) + somW : '—', kT = a && n ? fmt(m * n) + somW : '—', kP = a && n ? fmt(m * n - a) + somW : '—';

  return (
    <div className="calcs">
      <section className="calc card" id="bhm"><h2><span className="ic-box" aria-hidden="true"><i className="fa-solid fa-coins" /></span>{L("BHM → so'm")}</h2>
        <p className="c-note">1 BHM = <b>{L(fmt(bhm) + " so'm")}</b>{L(` (${since} dan). Boj, jarima va yig'imlar BHM da belgilanadi.`)}</p>
        <label className="c-f"><span>{L('Necha BHM?')}</span><input id="bK" type="text" inputMode="decimal" value={bk} onChange={e => setBk(e.target.value)} autoComplete="off" /></label>
        <label className="c-chk"><input id="bPct" type="checkbox" checked={pct} onChange={e => setPct(e.target.checked)} />{L(' Foizda (masalan, 35% BHM)')}</label>
        <div className="c-chips">{['0,25', '0,5', '0,8', '1', '5', '10'].map(k => <button key={k} type="button" className="g-chip" data-k={k} onClick={() => { setBk(k); setPct(false); }}>{k} BHM</button>)}</div>
        <p className="c-out"><small>{X('Natija')}</small><b id="bOut" aria-live="polite">{bOut}</b></p>
        <label className="c-f"><span>{L("Teskari: so'm → BHM")}</span><input id="sV" type="text" inputMode="numeric" placeholder={L('masalan, 1 000 000')} autoComplete="off" value={sv} onChange={e => setSv(e.target.value)} /></label>
        <p className="c-out sm"><small>{X('Natija')}</small><b id="sOut" aria-live="polite">{sOut}</b></p></section>
      <section className="calc card" id="staj"><h2><span className="ic-box" aria-hidden="true"><i className="fa-solid fa-briefcase" /></span>{X('Ish staji')}</h2>
        <p className="c-note">{L("Har bir ish joyi uchun boshlanish va tugash sanasini kiriting. Hozir ishlayotgan bo'lsangiz, tugash sanasini bo'sh qoldiring.")}</p>
        <div id="jRows" ref={rowsRef}>{rows.map(row => (
          <div key={row.id} className="j-row" data-row={row.id}>
            <label className="c-f"><span>{X('Boshlangan')}</span><input type="date" value={row.a} onChange={e => setRow(row.id, 'a', e.target.value)} /></label>
            <label className="c-f"><span>{X('Tugagan')}</span><input type="date" value={row.b} onChange={e => setRow(row.id, 'b', e.target.value)} /></label>
            <button type="button" className="j-del" data-del aria-label={L("Davrni o'chirish")} onClick={() => setRows(rs => rs.filter(x => x.id !== row.id))}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
          </div>
        ))}</div>
        <button type="button" className="tb-btn" id="jAdd" onClick={addRow}><i className="fa-solid fa-plus" aria-hidden="true" />{L("Yana ish joyi qo'shish")}</button>
        <p className="c-out"><small>{L('Jami staj')}</small><b id="jOut" aria-live="polite">{staj}</b></p>
        <p className="c-note">{L('Rasmiy staj my.gov.uz dagi elektron mehnat daftarchasida: ')}<a href={P(lang, '/qanday/ish-stajini-tekshirish/')}>{X('ish stajini tekshirish')}</a>.</p></section>
      <section className="calc card" id="kredit"><h2><span className="ic-box" aria-hidden="true"><i className="fa-solid fa-building-columns" /></span>{L("Kredit bo'yicha oylik to'lov")}</h2>
        <p className="c-note">{L("Annuitet usuli — har oy teng summa to'lanadi. Bank komissiyalari va sug'urta hisobga olinmagan.")}</p>
        <label className="c-f"><span>{L("Kredit summasi (so'm)")}</span><input id="kA" type="text" inputMode="numeric" value={ka} onChange={e => setKa(e.target.value)} autoComplete="off" /></label>
        <label className="c-f"><span>{L('Yillik foiz stavkasi (%)')}</span><input id="kR" type="text" inputMode="decimal" value={kr} onChange={e => setKr(e.target.value)} autoComplete="off" /></label>
        <label className="c-f"><span>{L('Muddati (oy)')}</span><input id="kN" type="text" inputMode="numeric" value={kn} onChange={e => setKn(e.target.value)} autoComplete="off" /></label>
        <p className="c-out"><small>{X("Oylik to'lov")}</small><b id="kM" aria-live="polite">{kM}</b></p>
        <p className="c-out sm"><small>{L("Jami to'lanadi")}</small><b id="kT">{kT}</b></p><p className="c-out sm"><small>{L("Ortiqcha to'lov (foizlar)")}</small><b id="kP">{kP}</b></p>
        <p className="c-note">{L('Kredit olishdan oldin: ')}<a href={P(lang, '/qanday/kredit-tarixini-tekshirish/')}>{X('kredit tarixini tekshirish')}</a>.</p></section>
    </div>
  );
}
