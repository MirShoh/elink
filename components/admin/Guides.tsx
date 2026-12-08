// Qo'llanmalar: "Foydali bo'ldimi?" baholari, ko'rishlar, tekshiruv sanasi va Yordamchi topa olmagan savollar
'use client';
import { useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { daysSince, fmtDate } from './lib';
import { Empty, StatCard } from './ui';

export default function Guides(_: { visit: number }) {
  const A = useAdmin();
  const { guideFb, guideList, guideViews } = A;
  const [sort, setSort] = useState('attn');

  const rows = useMemo(() => {
    // Baholar: slug → {ha, yoq, old, last}
    const fb = new Map<string, any>();
    guideFb.filter(r => (r.site_name || '').startsWith('qanday/')).forEach(r => {
      const slug = r.site_name.slice(7);
      if (!fb.has(slug)) fb.set(slug, { ha: 0, yoq: 0, old: 0, last: r.created_at });
      const g = fb.get(slug), why = r.reason || '';
      if (/eskirgan/i.test(why)) g.old++; else if (/yo'q/i.test(why)) g.yoq++; else if (/ha/i.test(why)) g.ha++;
    });
    // Ro'yxat: barcha qo'llanmalar (+ baho bor, lekin ro'yxatda yo'q eski sluglar)
    const slugs = new Set(guideList.map(g => g.slug).concat([...fb.keys()]));
    const rows = [...slugs].map(slug => {
      const g = guideList.find(x => x.slug === slug) || { slug, title: slug, missing: true };
      const f = fb.get(slug) || { ha: 0, yoq: 0, old: 0, last: null };
      const tot = f.ha + f.yoq, pct = tot ? Math.round(f.ha / tot * 100) : null, age = daysSince(g.checked);
      const views = guideViews.get(slug) || 0;
      const attn = f.old * 30 + f.yoq * 10 - f.ha * 3 + (age > 180 ? 40 : 0) + (pct !== null && pct < 50 ? 20 : 0) + (g.draft ? -50 : 0);
      return { ...g, ...f, tot, pct, age, views, attn };
    });
    const sorters = { attn: (a, b) => b.attn - a.attn || b.views - a.views, views: (a, b) => b.views - a.views, old: (a, b) => (b.age ?? 1e9) - (a.age ?? 1e9) };
    rows.sort(sorters[sort] || sorters.attn);
    return rows;
  }, [guideFb, guideList, guideViews, sort]);

  const pub = guideList.filter(g => !g.draft);
  const totalViews = [...guideViews.values()].reduce((a, n) => a + n, 0);
  const stale = pub.filter(g => daysSince(g.checked) > 180).length;
  const low = rows.filter(r => !r.draft && (r.old > 0 || (r.pct !== null && r.pct < 50))).length;

  const top = useMemo(() => {
    const qs = new Map<string, any>();
    guideFb.filter(r => r.site_name === 'Yordamchi').forEach(r => {
      const q = (r.reason || '').replace(/^Topilmadi:\s*/i, '').trim(); if (!q) return;
      const k = q.toLowerCase().replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-zа-яё0-9ўқғҳ]+/gi, ' ').trim();
      if (!qs.has(k)) qs.set(k, { q, n: 0, last: r.created_at });
      qs.get(k).n++;
    });
    return [...qs.values()].sort((a, b) => b.n - a.n || +new Date(b.last) - +new Date(a.last)).slice(0, 100);
  }, [guideFb]);

  return (
    <>
      <div className="page-header"><h2>📘 Qo&apos;llanmalar</h2><p>&quot;Foydali bo&apos;ldimi?&quot; baholari va Yordamchi javob topa olmagan savollar — qaysi qo&apos;llanmani yangilash va qaysisini yozish kerakligini ko&apos;rsatadi</p></div>
      <div className="stat-grid" id="guideKpis">
        <StatCard ico="fa-book-open" color="var(--violet)" bg="rgba(139,92,246,.15)" val={pub.length} label="E'lon qilingan" sub={guideList.length - pub.length ? `${guideList.length - pub.length} ta qoralama` : ''} />
        <StatCard ico="fa-eye" color="var(--sky)" bg="rgba(14,165,233,.12)" val={totalViews.toLocaleString()} label="Jami ko'rishlar" />
        <StatCard ico="fa-clock-rotate-left" color="var(--amber)" bg="rgba(245,158,11,.12)" val={stale} label="180+ kun tekshirilmagan" />
        <StatCard ico="fa-flag" color="var(--rose)" bg="rgba(244,63,94,.12)" val={low} label={'Past baho yoki "eskirgan"'} />
      </div>
      <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-book-open" /> Barcha qo&apos;llanmalar</div>
        <div className="seg" id="guideSort" role="group" aria-label="Saralash">
          {([['attn', "E'tibor kerak"], ['views', "Ko'p ko'rilgan"], ['old', 'Eski tekshiruv']] as const).map(([k, l]) => <button key={k} className={'act-btn' + (sort === k ? ' on' : '')} data-s={k} onClick={() => setSort(k)}>{l}</button>)}
        </div></div>
        <div className="panel-body np" id="guideStats">
          {rows.length ? (
            <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Qo&apos;llanma</th><th>👁 Ko&apos;rish</th><th>👍</th><th>👎</th><th>🚩</th><th>Foydali</th><th>Tekshirilgan</th></tr></thead><tbody>
              {rows.map(g => {
                const col = g.old ? 'var(--rose)' : g.pct === null ? 'var(--muted)' : g.pct >= 70 ? 'var(--emerald)' : g.pct >= 40 ? 'var(--amber)' : 'var(--rose)';
                const ageCol = g.age === null ? 'var(--muted)' : g.age > 180 ? 'var(--rose)' : g.age > 120 ? 'var(--amber)' : 'var(--text)';
                return (
                  <tr key={g.slug}>
                    <td><a href={`/qanday/${encodeURIComponent(g.slug)}/${g.draft ? '?qoralama=1' : ''}`} target="_blank" rel="noopener" style={{ color: 'inherit', fontWeight: 700 }}>{g.title}</a>
                      {g.draft ? <> <span className="tag-mini">qoralama</span></> : g.missing ? <> <span className="tag-mini">o&apos;chirilgan</span></> : null}
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>{g.cluster || ''}</div></td>
                    <td style={{ fontWeight: 800 }}>{g.views.toLocaleString()}</td><td>{g.ha}</td><td>{g.yoq}</td><td style={g.old ? { color: 'var(--rose)', fontWeight: 800 } : undefined}>{g.old}</td>
                    <td style={{ color: col, fontWeight: 800 }}>{g.pct === null ? '—' : g.pct + '%'}</td>
                    <td style={{ color: ageCol, whiteSpace: 'nowrap' }}>{g.age === null ? '—' : g.age === 0 ? 'bugun' : g.age + ' kun oldin'}</td>
                  </tr>
                );
              })}
            </tbody></table></div>
          ) : <Empty ico="fa-book-open" text="Qo'llanmalar topilmadi" />}
        </div></div>
      <div className="panel"><div className="panel-head"><div className="panel-title"><i className="fa-solid fa-circle-question" /> Yordamchi topa olmagan savollar — yangi qo&apos;llanma mavzulari</div></div>
        <div className="panel-body np" id="guideMissing">
          {top.length ? (
            <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Savol</th><th>Necha marta</th><th>Oxirgisi</th></tr></thead><tbody>
              {top.map((x, i) => <tr key={i}><td>{x.q}</td><td style={{ fontWeight: 800 }}>{x.n}</td><td>{fmtDate(x.last)}</td></tr>)}
            </tbody></table></div>
          ) : <Empty ico="fa-circle-check" text="Javobsiz savollar yo'q" />}
        </div></div>
    </>
  );
}
