// Resurslar boshqaruvi (asl renderResStats / renderResources / deleteResource / deleteStaticResource)
'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAdmin } from './ctx';
import { getDomain, imgFallback, imgHide, stripEmoji, supa } from './lib';
import { confirm2, Empty, toast } from './ui';

export default function Resources(_: { visit: number }) {
  const A = useAdmin();
  const { allStatic, supaRes, cats, clicks, clickCount, ready, customCats } = A;
  const [q0, setQ] = useState('');
  const [catF, setCatF] = useState('');
  const [tagF, setTagF] = useState('');
  const [sort, setSort] = useState('clicks');
  const q = useDeferredValue(q0).toLowerCase();

  const stats = useMemo(() => {
    // supaResources ni static ro'yxatga qo'shib jami hisoblash
    const supaOnly = supaRes.filter(sr => sr.is_active !== false && !allStatic.find(a => a.n?.toLowerCase() === sr.name?.toLowerCase()));
    return {
      all: allStatic.length + supaOnly.length,
      withApp: allStatic.filter(r => (r.t || []).includes('mobil')).length + supaRes.filter(r => (r.tags || []).includes('mobil')).length,
      total: clicks.reduce((a, c) => a + (c.count || 0), 0),
    };
  }, [allStatic, supaRes, clicks]);

  const all = useMemo(() => {
    let all = allStatic;
    // site_resources.is_active=false bo'lgan resurslarni admin paneldan ham yashiramiz
    const deactivated = new Set(supaRes.filter(sr => sr.is_active === false).map(sr => (sr.name || '').toLowerCase()));
    all = all.filter(r => !deactivated.has((r.n || '').toLowerCase()));
    supaRes.forEach(sr => {
      if (sr.is_active === false) return; // O'chirilgan statik resurslarni o'tkazib yuboramiz
      const idx = all.findIndex(a => a.n?.toLowerCase() === sr.name?.toLowerCase());
      const supaItem = {
        n: sr.name, u: sr.url, d: sr.description,
        t: sr.tags || [], android: sr.android, ios: sr.ios,
        v: sr.verified,
        _catId: sr.category_id || '_custom',
        _catTitle: cats.find(c => c.id === sr.category_id)?.title || '➕ Qo\'shilgan',
        _supaId: sr.id, _isCustom: true,
      };
      if (idx !== -1) all[idx] = { ...all[idx], ...supaItem };
      else all.push(supaItem);
    });
    if (q) all = all.filter(r => (r.n || '').toLowerCase().includes(q) || (r.u || '').toLowerCase().includes(q) || (r.d || '').toLowerCase().includes(q));
    if (catF) all = all.filter(r => r._catId === catF);
    if (tagF) all = all.filter(r => (r.t || []).includes(tagF));
    if (sort === 'clicks') all.sort((a, b) => clickCount(b.n) - clickCount(a.n));
    else if (sort === 'alpha') all.sort((a, b) => (a.n || '').localeCompare(b.n || ''));
    else if (sort === 'cat') all.sort((a, b) => (a._catTitle || '').localeCompare(b._catTitle || ''));
    else if (sort === 'custom') all = all.filter(r => r._isCustom).concat(all.filter(r => !r._isCustom));
    return all;
  }, [allStatic, supaRes, cats, q, catF, tagF, sort, clickCount]);

  const maxClicks = Math.max(...all.map(r => clickCount(r.n)), 1);

  function deleteResource(id: any, name: string) {
    confirm2(`"${name}" resursini o'chirasizmi?`, "Bu amal faqat admin qo'shgan resursni o'chiradi.", async () => {
      try {
        await supa(`/rest/v1/site_resources?id=eq.${id}`, 'DELETE', null, 'return=minimal');
        try {
          await supa('/rest/v1/deleted_resources', 'POST', { name, deleted_at: new Date().toISOString() }, 'return=minimal,resolution=ignore-duplicates');
        } catch (e) { console.warn('[admin] deleted_resources write failed:', e.message); }
        toast(`"${name}" o'chirildi`);
        await A.loadSupaResources();
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  function deleteStaticResource(r: any) {
    confirm2(`"${r.n}" resursini o'chirasizmi?`, "Resurs barcha foydalanuvchilar uchun saytdan yo'qoladi. Sozlamalar 'Tiklash' orqali qaytariladi.", async () => {
      try {
        // site_resources jadvalida is_active=false qilib saqlaymiz — sayt katalogi bu belgini ko'rib resursni olib tashlaydi
        const existing = supaRes.find(s => s.name?.toLowerCase() === r.n?.toLowerCase());
        if (existing) {
          await supa(`/rest/v1/site_resources?id=eq.${existing.id}`, 'PATCH', { is_active: false, updated_at: new Date().toISOString() }, 'return=minimal');
        } else {
          await supa('/rest/v1/site_resources', 'POST', {
            name: r.n, url: r.u || '',
            description: r.d || null,
            category_id: r._catId || null,
            tags: r.t || [],
            is_active: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, 'return=minimal');
        }
        // Admin panel ko'rinishidan darhol olib tashlaymiz
        A.setData(d => d.map(c => ({ ...c, items: (c.items || []).filter(i => i.n !== r.n) })));
        toast(`"${r.n}" o'chirildi`);
        await A.loadSupaResources();
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div><h2>📦 Resurslar boshqaruvi</h2><p>Ko&apos;rish, qo&apos;shish, tahrirlash va o&apos;chirish</p></div>
        <button className="tb-btn primary" onClick={() => A.openResModal()}><i className="fa-solid fa-plus" /> Yangi resurs</button>
      </div>
      <div className="stat-grid" id="resStatGrid">
        {ready && <>
          <div className="stat-card">
            <div className="sc-ico" style={{ background: 'rgba(139,92,246,.15)' }}><i className="fa-solid fa-layer-group" style={{ color: 'var(--violet)' }} /></div>
            <div className="sc-val">{stats.all.toLocaleString()}</div>
            <div className="sc-label">Jami resurslar</div>
            <div className="sc-sub">{supaRes.length} ta admin qo&apos;shgan</div>
          </div>
          <div className="stat-card">
            <div className="sc-ico" style={{ background: 'rgba(16,185,129,.12)' }}><i className="fa-solid fa-folder-open" style={{ color: 'var(--emerald)' }} /></div>
            <div className="sc-val">{cats.length}</div>
            <div className="sc-label">Kategoriyalar</div>
          </div>
          <div className="stat-card">
            <div className="sc-ico" style={{ background: 'rgba(14,165,233,.12)' }}><i className="fa-solid fa-mobile-screen-button" style={{ color: 'var(--sky)' }} /></div>
            <div className="sc-val">{stats.withApp}</div>
            <div className="sc-label">Mobil ilovali</div>
          </div>
          <div className="stat-card">
            <div className="sc-ico" style={{ background: 'rgba(245,158,11,.12)' }}><i className="fa-solid fa-arrow-pointer" style={{ color: 'var(--amber)' }} /></div>
            <div className="sc-val">{stats.total.toLocaleString()}</div>
            <div className="sc-label">Jami kliklar</div>
          </div>
        </>}
      </div>
      <div className="panel">
        <div className="filter-bar">
          <div className="fb-search" style={{ maxWidth: 260 }}><i className="fa-solid fa-magnifying-glass" /><input type="text" id="resSearch" placeholder="Nom yoki URL..." value={q0} onChange={e => setQ(e.target.value)} /></div>
          <select className="fb-select" id="resCatFilter" value={catF} onChange={e => setCatF(e.target.value)}>
            <option value="">Barcha kategoriyalar</option>
            {cats.map(c => <option key={c.id} value={c.id}>{stripEmoji(c.title).substring(0, 36)}</option>)}
            {customCats.map(c => <option key={c.id} value={c.id}>{c.name.substring(0, 36)}</option>)}
          </select>
          <select className="fb-select" id="resTagFilter" value={tagF} onChange={e => setTagF(e.target.value)}>
            <option value="">Barcha teglar</option><option value="bepul">Bepul</option><option value="pullik">Pullik</option><option value="mobil">Mobil</option><option value="web">Web</option><option value="uz">O&apos;zbek</option>
          </select>
          <select className="fb-select" id="resSortFilter" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="clicks">Kliklar bo&apos;yicha</option><option value="alpha">A-Z</option><option value="cat">Kategoriya</option><option value="custom">Yangi qo&apos;shilganlar</option>
          </select>
          <span id="resCount" style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>{all.length} ta resurs</span>
        </div>
        <div id="resTable">
          {!all.length ? <Empty ico="fa-box-open" text="Resurslar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl">
                <thead><tr>
                  <th>#</th><th>Resurs</th><th>URL</th><th>Kategoriya</th>
                  <th>Teglar</th><th>Kliklar</th><th>Amallar</th>
                </tr></thead>
                <tbody>{all.map((r, i) => {
                  const clk = clickCount(r.n);
                  const pct = Math.round((clk / maxClicks) * 100);
                  const dom = getDomain(r.u);
                  const supaMatch = supaRes.find(s => s.name === r.n);
                  const sid = supaMatch?.id || r._supaId;
                  const logo = supaMatch?.logo_url || r.logo_url || r.logoUrl;
                  const fav = `https://www.google.com/s2/favicons?domain=${dom}&sz=32`;
                  return (
                    <tr key={i + '|' + r.n}>
                      <td><span className="res-num">{i + 1}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="res-favicon">
                            {logo
                              ? <img src={logo} loading="lazy" style={{ width: 24, height: 24, objectFit: 'contain', borderRadius: 6 }} onError={imgFallback(fav)} alt="" />
                              : <img src={fav} loading="lazy" onError={imgHide} alt="" />}
                          </div>
                          <div>
                            <div data-hc="" style={{ fontSize: 12, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                              {r.n || '—'}
                              {r.v ? <i className="fa-solid fa-circle-check" style={{ color: 'var(--sky)', fontSize: 9 }} title="Tasdiqlangan" /> : null}
                              {r._isCustom ? <span className="badge badge-violet" style={{ fontSize: 8, padding: '1px 5px' }}>Yangi</span> : null}
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.d || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td><a href={r.u || '#'} target="_blank" className="tbl-link">{dom || '—'}</a></td>
                      <td><span className="badge-tag">{stripEmoji(r._catTitle || '—').substring(0, 22)}</span></td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: 110 }}>
                          {(r.t || []).slice(0, 4).map((t, j) => <span key={j} className="badge-tag">{t}</span>)}
                          {(r.t || []).includes('mobil') ? <span className="badge-tag" style={{ color: 'var(--emerald)' }}>📱</span> : null}
                        </div>
                      </td>
                      <td>
                        <div className="click-bar-wrap">
                          <div className="click-bar-bg" style={{ width: 65 }}><div className="click-bar-fill" style={{ width: pct + '%' }} /></div>
                          <span className="click-val">{clk > 0 ? clk.toLocaleString() : '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="act-btns">
                          <button className="act-btn edit" onClick={() => A.openResModal(r)} title={sid ? 'Bazada saqlangan' : 'Lokal resurs — tahrirlansa bazaga saqlanadi'}>
                            <i className="fa-solid fa-pen" /> {sid ? 'Tahrirlash' : <>Tahrirlash <span style={{ fontSize: 9, opacity: 0.7, marginLeft: 2 }}>☁️</span></>}
                          </button>
                          {sid
                            ? <button className="act-btn delete" onClick={() => deleteResource(sid, r.n || '')}><i className="fa-solid fa-trash" /></button>
                            : <button className="act-btn delete" onClick={() => deleteStaticResource(r)} title="O'chirish (yashirish)"><i className="fa-solid fa-trash" /></button>}
                          <a href={r.u || '#'} target="_blank" className="act-btn view"><i className="fa-solid fa-arrow-up-right-from-square" /></a>
                        </div>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
