// Topilmagan qidiruvlar: katalog qidiruvi (Qidiruv) va Yordamchi hech narsa topa olmagan so'rovlar
'use client';
import { useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { csvQ, downloadCsv, downloadXlsx, fmtDate, missJunk, missKey, missLang, missText, supa } from './lib';
import { Empty, confirm2, toast } from './ui';

export default function Searches(_: { visit: number }) {
  const A = useAdmin();
  const { missRows } = A;
  const [period, setPeriod] = useState(7);
  const [src, setSrc] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());          // belgilangan guruhlar (kalit — id'lar)
  const [edit, setEdit] = useState<{ key: string; val: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [hideJunk, setHideJunk] = useState(false);                 // spamga o'xshashlarni ro'yxatdan yashirish

  const { rows, g, list, all, junk } = useMemo(() => {
    const from = period ? Date.now() - period * 864e5 : 0;
    const rows = missRows.filter(r => new Date(r.created_at).getTime() >= from && (!src || r.site_name === src));
    const g = new Map<string, any>();
    rows.forEach(r => {
      const q = missText(r); if (!q) return;
      const k = missKey(q); if (!k) return;
      if (!g.has(k)) g.set(k, { q, n: 0, last: r.created_at, src: new Set(), lang: new Set(), ids: [], junk: missJunk(q) });
      const x = g.get(k); x.n++; x.src.add(r.site_name === 'Yordamchi' ? 'Yordamchi' : 'Katalog'); x.lang.add(missLang(r)); x.ids.push(r.id);
    });
    const all = [...g.values()].sort((a, b) => b.n - a.n || +new Date(b.last) - +new Date(a.last));
    const junk = all.filter(x => x.junk);
    return { rows, g, list: (hideJunk ? all.filter(x => !x.junk) : all).slice(0, 300), all, junk };
  }, [missRows, period, src, hideJunk]);

  async function done(ids: string[]) {
    try {
      await supa(`/rest/v1/reports?id=in.(${ids.map(encodeURIComponent).join(',')})`, 'PATCH', { status: 'resolved' }, 'return=minimal');
      A.setMissRows(m => m.filter(r => !ids.includes(String(r.id))));
      toast('Hal qilindi deb belgilandi');
    } catch (err) { toast('Saqlab bo\'lmadi: ' + err.message, 'fa-circle-xmark', true, true); }
  }

  const gKey = (x: any) => x.ids.map(String).join(',');
  const idsOf = (x: any): string[] => x.ids.map(String).filter(Boolean);

  // Yuklab olish: joriy davr va manba bo'yicha barcha guruhlar (300 tadan ko'p bo'lsa ham)
  const exportRows = () => [["So'rov", 'Necha marta', 'Manba', 'Til', 'Oxirgisi'],
    ...all.map(x => [x.q, x.n, [...x.src].join(', '), [...x.lang].join(', '), fmtDate(x.last)])];
  const fname = (ext: string) => `elink-topilmagan-qidiruvlar-${period ? period + 'kun' : 'hammasi'}${src ? '-' + (src === 'Qidiruv' ? 'katalog' : 'yordamchi') : ''}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  function exportXlsx() { downloadXlsx(exportRows(), fname('xlsx'), 'Topilmagan qidiruvlar', [48, 12, 18, 10, 18]); }
  function exportCsv() { downloadCsv(exportRows().map(r => r.map(csvQ).join(',')), fname('csv')); }

  // Tahrirlash: guruhdagi barcha yozuvlar matni bir xil yangilanadi (masalan, imlo xatosini to'g'rilash)
  async function saveEdit(x: any) {
    const q = (edit?.val || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!q || q === x.q) { setEdit(null); return; }
    const ids = idsOf(x);
    setBusy(true);
    try {
      await supa(`/rest/v1/reports?id=in.(${ids.map(encodeURIComponent).join(',')})`, 'PATCH', { reason: 'Topilmadi: ' + q }, 'return=minimal');
      A.setMissRows(m => m.map(r => ids.includes(String(r.id)) ? { ...r, reason: 'Topilmadi: ' + q } : r));
      setEdit(null); toast('Saqlandi');
    } catch (err) { toast('Saqlab bo\'lmadi: ' + err.message, 'fa-circle-xmark', true, true); }
    setBusy(false);
  }

  // O'chirish: bazadan butunlay (spam, bot so'rovlari, keraksizlar)
  function remove(ids: string[], label: string) {
    if (!ids.length) return;
    confirm2("O'chirilsinmi?", `${label} bazadan butunlay o'chiriladi. Buni qaytarib bo'lmaydi.`, async () => {
      setBusy(true);
      try {
        for (let i = 0; i < ids.length; i += 150) {
          const part = ids.slice(i, i + 150);
          await supa(`/rest/v1/reports?id=in.(${part.map(encodeURIComponent).join(',')})`, 'DELETE', null, 'return=minimal');
        }
        A.setMissRows(m => m.filter(r => !ids.includes(String(r.id))));
        setSel(new Set()); toast("O'chirildi");
      } catch (err) { toast('O\'chirib bo\'lmadi: ' + err.message, 'fa-circle-xmark', true, true); }
      setBusy(false);
    }, false);
  }
  const selGroups = all.filter(x => sel.has(gKey(x)));
  const selIds = selGroups.flatMap(idsOf);
  const toggle = (k: string) => setSel(p => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const allOn = list.length > 0 && list.every(x => sel.has(gKey(x)));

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
          <button className="act-btn" onClick={exportXlsx} disabled={!all.length} title="Excel faylini yuklab olish (joriy davr va manba)"><i className="fa-solid fa-file-excel" /> Excel</button>
          <button className="act-btn" onClick={exportCsv} disabled={!all.length} title="CSV faylini yuklab olish (joriy davr va manba)"><i className="fa-solid fa-file-csv" /> CSV</button>
          {junk.length ? <>
            <button className="act-btn" disabled={busy} style={{ color: '#f59e0b' }} title="Spamga o'xshash so'rovlarni belgilash (qisqa, ma'nosiz, faqat raqam, takror harf, hujum urinishi)"
              onClick={() => { setHideJunk(false); setSel(new Set(junk.map(gKey))); }}><i className="fa-solid fa-robot" /> Spamga o&apos;xshash ({junk.length})</button>
            <button className={'act-btn' + (hideJunk ? ' on' : '')} onClick={() => { setHideJunk(v => !v); setSel(new Set()); }} title="Spamga o'xshashlarni ro'yxatda ko'rsatmaslik"><i className={'fa-solid ' + (hideJunk ? 'fa-eye' : 'fa-eye-slash')} /> {hideJunk ? "Spamni ko'rsatish" : 'Spamni yashirish'}</button>
          </> : null}
          {selGroups.length ? <>
            <button className="act-btn" disabled={busy} onClick={() => done(selIds)} title="Belgilanganlarni hal qilindi deb belgilash"><i className="fa-solid fa-check" /> Hal qilindi ({selGroups.length})</button>
            <button className="act-btn" disabled={busy} style={{ color: '#ef4444' }} onClick={() => remove(selIds, `Belgilangan ${selGroups.length} ta so'rov (${selIds.length} ta yozuv)`)}><i className="fa-solid fa-trash" /> O&apos;chirish ({selGroups.length})</button>
          </> : null}
        </div></div>
        <div className="panel-body np" id="srList">
          {list.length ? (
            <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th style={{ width: 32 }}><input type="checkbox" aria-label="Hammasini belgilash" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(list.map(gKey)))} /></th><th>So&apos;rov</th><th>Necha marta</th><th>Manba</th><th>Til</th><th>Oxirgisi</th><th /></tr></thead><tbody>
              {list.map(x => {
                const prefix = x.lang.has('RU') && !x.lang.has('UZ') ? '/ru/' : x.lang.has('EN') && !x.lang.has('UZ') ? '/en/' : '/';
                return (
                  <tr key={gKey(x)}>
                    <td><input type="checkbox" aria-label={'Belgilash: ' + x.q} checked={sel.has(gKey(x))} onChange={() => toggle(gKey(x))} /></td>
                    <td style={{ fontWeight: 700 }}>{edit?.key === gKey(x) ? (
                      <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input className="finp" autoFocus value={edit.val} maxLength={120} style={{ minWidth: 220 }}
                          onChange={e => setEdit({ key: gKey(x), val: e.target.value })}
                          onKeyDown={e => { if (e.key === 'Enter') saveEdit(x); if (e.key === 'Escape') setEdit(null); }} />
                        <button className="act-btn" disabled={busy} onClick={() => saveEdit(x)} title="Saqlash"><i className="fa-solid fa-floppy-disk" /></button>
                        <button className="act-btn" onClick={() => setEdit(null)} title="Bekor qilish"><i className="fa-solid fa-xmark" /></button>
                      </span>) : <>{x.q}{x.junk ? <span title="Spamga o'xshaydi" style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: '#b45309', background: 'rgba(245,158,11,.14)', borderRadius: 6, padding: '1px 6px', whiteSpace: 'nowrap' }}><i className="fa-solid fa-robot" /> {x.junk}</span> : null}</>}</td><td style={{ fontWeight: 800 }}>{x.n}</td><td>{[...x.src].join(', ')}</td><td>{[...x.lang].join(', ')}</td><td style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.last)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><a className="act-btn" href={`${prefix}?q=${encodeURIComponent(x.q)}`} target="_blank" rel="noopener" title="Katalogda tekshirish"><i className="fa-solid fa-arrow-up-right-from-square" /></a>
                      {' '}<button className="act-btn" title="Tahrirlash" onClick={() => setEdit({ key: gKey(x), val: x.q })}><i className="fa-solid fa-pen" /></button>
                      {' '}<button className="act-btn" data-sr-done={x.ids.join(',')} title="Hal qilindi (resurs qo'shildi yoki keraksiz)" onClick={() => done(idsOf(x))}><i className="fa-solid fa-check" /></button>
                      {' '}<button className="act-btn" disabled={busy} title="O'chirish" style={{ color: '#ef4444' }} onClick={() => remove(idsOf(x), `«${x.q}» (${x.ids.length} ta yozuv)`)}><i className="fa-solid fa-trash" /></button></td>
                  </tr>
                );
              })}
            </tbody></table></div>
          ) : <Empty ico="fa-circle-check" text="Bu davrda topilmagan so'rov yo'q" />}
        </div></div>
    </>
  );
}
