// 💰 Homiylar — pullik joylashuvlar bir joyda (2026-12-19):
//   1) Yangi so'rovlar: kim, qaysi tarif, kontakt, ko'rib chiqish muddati (12/24 soat), bir bosishda amal
//   2) Faol homiylar: muddat, qolgan kun, hisobot havolasi, +30 kun, to'xtatish
//   3) Yaqinda tugaganlar (30 kun): qayta taklif qilish uchun
'use client';
import { useMemo, useState } from 'react';
import { adminSponsorReportLink, adminSponsorSet, adminSponsorSuggestion } from '@/lib/actions/admin';
import { useAdmin } from './ctx';
import { fmtDate, getDomain, staleCheck, STALE_MSG, tashkentDay, urlKey } from './lib';
import { confirm2, Empty, StatCard, toast } from './ui';

const PRICE: Record<string, number> = { fast: 3.99, featured: 9.99 };
const TIER: Record<string, [string, string]> = { featured: ['🏠 Bosh sahifa', '#d97706'], fast: ["⬆️ Bo'lim tepasi", '#7c3aed'] };
const HOURS: Record<string, number> = { featured: 12, fast: 24 };
const isPaid = (s: any) => s.plan === 'fast' || s.plan === 'featured';
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400_000);

/** Kontakt: @username → Telegram havolasi, raqam → qo'ng'iroq */
function Contact({ c }: { c: string }) {
  const v = String(c || '').trim();
  if (!v) return <span style={{ color: 'var(--muted)' }}>—</span>;
  const tg = /^@?([A-Za-z][A-Za-z0-9_]{3,31})$/.exec(v.replace(/^https?:\/\/t\.me\//i, ''));
  const tel = /^\+?[\d\s()-]{7,}$/.test(v) ? v.replace(/[^\d+]/g, '') : '';
  const mail = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? v : '';
  return <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
    <b style={{ color: 'var(--text)' }}>{v}</b>
    {tg ? <a className="act-btn edit" href={`https://t.me/${tg[1]}`} target="_blank" rel="noopener"><i className="fa-brands fa-telegram" /> Yozish</a> : null}
    {mail ? <a className="act-btn edit" href={`mailto:${mail}?subject=${encodeURIComponent('eLink — homiylik')}`}><i className="fa-solid fa-envelope" /> Xat yozish</a> : null}
    {tel ? <a className="act-btn edit" href={`tel:${tel}`}><i className="fa-solid fa-phone" /> Qo&apos;ng&apos;iroq</a> : null}
    <button className="act-btn" title="Nusxalash" onClick={() => navigator.clipboard.writeText(v).then(() => toast('Kontakt nusxalandi'))}><i className="fa-regular fa-copy" /></button>
  </span>;
}

/** Ko'rib chiqish muddati: qancha qoldi yoki qancha kechikdi */
function Due({ s }: { s: any }) {
  const h = HOURS[s.plan] || 24;
  const left = (Date.parse(s.created_at) + h * 3600_000 - Date.now()) / 3600_000;
  if (!isFinite(left)) return null;
  const late = left < 0, a = Math.abs(left);
  const txt = a < 1 ? `${Math.max(1, Math.round(a * 60))} daqiqa` : `${Math.round(a)} soat`;
  return <span className="badge" style={{ background: late ? 'rgba(239,68,68,.14)' : a < 3 ? 'rgba(245,158,11,.15)' : 'rgba(16,185,129,.12)', color: late ? '#dc2626' : a < 3 ? '#d97706' : '#059669', fontWeight: 800 }}>
    <i className={'fa-solid ' + (late ? 'fa-triangle-exclamation' : 'fa-clock')} /> {late ? `${txt} kechikdi` : `${txt} qoldi`} ({h} soat)</span>;
}

export default function Sponsors(_: { visit: number }) {
  const A = useAdmin();
  const { sugg, supaRes, allStatic } = A;
  const [busy, setBusy] = useState<string | null>(null);
  const today = tashkentDay(0);
  const resKeys = useMemo(() => new Set(allStatic.map((r: any) => urlKey(r.u || '')).concat(supaRes.map((r: any) => urlKey(r.url || '')))), [allStatic, supaRes]);
  const inCatalog = (s: any) => { const k = urlKey(s.url || ''); return !!k && resKeys.has(k); };

  const pending = useMemo(() => sugg.filter((s: any) => isPaid(s) && (!s.status || s.status === 'pending'))
    .sort((a: any, b: any) => (Date.parse(a.created_at) + (HOURS[a.plan] || 24) * 3600_000) - (Date.parse(b.created_at) + (HOURS[b.plan] || 24) * 3600_000)), [sugg]);
  const active = useMemo(() => supaRes.filter((r: any) => r.is_active !== false && r.sponsored_until && String(r.sponsored_until).slice(0, 10) >= today)
    .sort((a: any, b: any) => String(a.sponsored_until).localeCompare(String(b.sponsored_until))), [supaRes, today]);
  const ended = useMemo(() => supaRes.filter((r: any) => r.sponsored_until && String(r.sponsored_until).slice(0, 10) < today && daysBetween(String(r.sponsored_until).slice(0, 10), today) <= 30), [supaRes, today]);
  const month = today.slice(0, 7);
  const paidMonth = sugg.filter((s: any) => isPaid(s) && s.status === 'approved' && String(s.created_at || '').slice(0, 7) === month);
  const revenue = paidMonth.reduce((n: number, s: any) => n + (PRICE[s.plan] || 0), 0);
  const soon = active.filter((r: any) => daysBetween(today, String(r.sponsored_until).slice(0, 10)) < 5).length;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e: any) { toast('Xato: ' + (staleCheck(e) ? STALE_MSG : e.message), 'fa-circle-xmark', true, true); }
    finally { setBusy(null); }
  };
  const sponsor = (s: any) => confirm2("To'lov keldimi?", `"${s.name}" ${s.plan === 'featured' ? "30 kun bosh sahifada va bo'lim tepasida (✓ belgi bilan)" : "30 kun bo'lim tepasida"} "Homiy" bo'lib turadi.`, () => run('s' + s.id, async () => {
    const r = await adminSponsorSuggestion(s.id);
    if (!r.ok) { toast(`${s.name}: ${(r as { error: string }).error}`, 'fa-circle-xmark', true, true); return; }
    const ok = r as { name: string; until: string };
    A.setSugg((l: any[]) => l.map(x => x.id === s.id ? { ...x, status: 'approved' } : x));
    await A.loadSupaResources();
    toast(`${ok.name} — homiy ${ok.until} gacha ✅ Endi homiyga hisobot havolasini yuboring.`);
  }), true, "Ha, to'landi — homiy qilish");
  const reject = (s: any) => confirm2('Rad etilsinmi?', `"${s.name}" so'rovi rad etiladi. To'lov olingan bo'lsa — qaytaring.`, () => run('r' + s.id, () => A.setSuggStatus(s.id, 'rejected')), false, 'Ha, rad etish');
  const report = (name: string) => run('h' + name, async () => {
    const r = await adminSponsorReportLink(name);
    if (!r.ok || !r.url) { toast(`${name}: ${r.error || 'xato'}`, 'fa-circle-xmark', true, true); return; }
    await navigator.clipboard.writeText(r.url).catch(() => {});
    toast('Hisobot havolasi nusxalandi — homiyga yuboring 📊');
  });
  const extend = (name: string) => confirm2('+30 kun', `"${name}" homiyligi 30 kunga uzaytiriladi (to'lov kelgandan keyin bosing).`, () => run('e' + name, async () => {
    const r = await adminSponsorSet(name, 30);
    if (!r.ok) { toast(`${name}: ${r.error}`, 'fa-circle-xmark', true, true); return; }
    await A.loadSupaResources(); toast(`${name} — homiy ${r.until} gacha ✅`);
  }), true, 'Ha, uzaytirish');
  const stop = (name: string) => confirm2("Homiylik to'xtatilsinmi?", `"${name}" tepadan tushadi va "Homiy" belgisi olib tashlanadi. Resurs katalogda qoladi.`, () => run('x' + name, async () => {
    const r = await adminSponsorSet(name, 0);
    if (!r.ok) { toast(`${name}: ${r.error}`, 'fa-circle-xmark', true, true); return; }
    await A.loadSupaResources(); toast(`${name} — homiylik to'xtatildi`);
  }), false, "Ha, to'xtatish");

  const card: React.CSSProperties = { padding: 14, borderRadius: 14, border: '1px solid var(--border)', background: 'var(--card)', display: 'flex', flexDirection: 'column', gap: 8 };
  const row: React.CSSProperties = { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' };
  const tier = (p: string) => TIER[p] ? <span className="badge" style={{ background: TIER[p][1] + '22', color: TIER[p][1], fontWeight: 800, whiteSpace: 'nowrap' }}>{TIER[p][0]} · ${PRICE[p]}</span> : null;

  return (
    <div>
      <div className="page-header"><h2>💰 Homiylar</h2><p>Pullik joylashuv so&apos;rovlari va faol homiylar — to&apos;lovni oling, keyin bir tugma bilan saytga chiqaring</p></div>
      <div className="stat-grid">
        <StatCard bg="rgba(245,158,11,.15)" ico="fa-hourglass-half" color="#d97706" val={pending.length} label="Kutayotgan so'rovlar" sub={pending.length ? "to'lov bo'yicha bog'laning" : "hammasi ko'rib chiqilgan"} />
        <StatCard bg="rgba(16,185,129,.12)" ico="fa-star" color="var(--emerald)" val={active.length} label="Faol homiylar" sub={soon ? `${soon} tasi 5 kunda tugaydi` : undefined} />
        <StatCard bg="rgba(139,92,246,.15)" ico="fa-sack-dollar" color="var(--violet)" val={'$' + revenue.toFixed(2)} label="Bu oy (taxminiy)" sub={`${paidMonth.length} ta tasdiqlangan pullik so'rov`} />
      </div>

      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-inbox" /> Yangi so&apos;rovlar</div><span style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>Tartib: muddati eng yaqin tepada. Avval kontakt orqali to&apos;lovni oling, keyin tugmani bosing.</span></div>
        {!pending.length ? <Empty ico="fa-circle-check" text="Yangi pullik so'rov yo'q" /> :
          <div style={{ display: 'grid', gap: 10, padding: 12 }}>{pending.map((s: any) => {
            const has = inCatalog(s);
            return (
              <div key={s.id} style={card}>
                <div style={row}>{tier(s.plan)}<Due s={s} />
                  <span className="badge" style={{ background: has ? 'rgba(59,130,246,.12)' : 'rgba(148,163,184,.15)', color: has ? '#2563eb' : 'var(--muted)', fontWeight: 700 }}>{has ? '♻️ Katalogda bor' : '🆕 Yangi resurs'}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>{fmtDate(s.created_at)}</span></div>
                <div style={row}><b style={{ fontSize: 15, color: 'var(--text)' }}>{s.name}</b>
                  <a href={s.url} target="_blank" rel="noopener" style={{ fontSize: 12, color: 'var(--violet)', textDecoration: 'none' }}>{getDomain(s.url)} <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: 9 }} /></a></div>
                {s.description ? <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{s.description}</div> : null}
                <div style={row}><span style={{ fontSize: 12, color: 'var(--muted)' }}>Kontakt:</span><Contact c={s.contact} /></div>
                <div style={row}>
                  {has
                    ? <button className="act-btn approve" disabled={busy === 's' + s.id} onClick={() => sponsor(s)} style={{ background: 'linear-gradient(90deg,#f59e0b,#f97316)', color: '#fff' }}>
                        <i className={'fa-solid ' + (busy === 's' + s.id ? 'fa-spinner fa-spin' : 'fa-star')} /> To&apos;landi — homiy qilish (30 kun)</button>
                    : <><button className="act-btn edit" onClick={() => A.openResModal({ n: s.name || '', u: s.url || '', d: s.description || '', v: false, _suggId: s.id })}><i className="fa-solid fa-plus" /> 1. Katalogga qo&apos;shish</button>
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>qo&apos;shilgach shu yerda &quot;Homiy qilish&quot; chiqadi</span></>}
                  <button className="act-btn reject" disabled={busy === 'r' + s.id} onClick={() => reject(s)}><i className="fa-solid fa-xmark" /> Rad etish</button>
                </div>
              </div>);
          })}</div>}
      </div>

      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-star" style={{ color: '#f59e0b' }} /> Faol homiylar</div><span style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>Muddat tugagach resurs o&apos;zi oddiy holatga qaytadi</span></div>
        {!active.length ? <Empty ico="fa-star" text="Hozircha faol homiy yo'q" /> :
          <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Resurs</th><th>Tarif</th><th>Muddat</th><th>Amallar</th></tr></thead><tbody>
            {active.map((r: any) => {
              const until = String(r.sponsored_until).slice(0, 10), left = daysBetween(today, until) + 1;
              return <tr key={r.name}>
                <td><b style={{ color: 'var(--text)' }}>{r.name}</b><div style={{ fontSize: 11, color: 'var(--muted)' }}>{getDomain(r.url || '')}</div></td>
                <td>{tier(r.sponsored_home ? 'featured' : 'fast')}</td>
                <td><span className="badge" style={{ background: left <= 5 ? 'rgba(245,158,11,.15)' : 'rgba(16,185,129,.12)', color: left <= 5 ? '#d97706' : '#059669', fontWeight: 800, whiteSpace: 'nowrap' }}>{until} gacha · {left} kun</span></td>
                <td><div className="act-btns">
                  <button className="act-btn edit" disabled={busy === 'h' + r.name} onClick={() => report(r.name)}><i className="fa-solid fa-chart-column" /> Hisobot havolasi</button>
                  <button className="act-btn approve" disabled={busy === 'e' + r.name} onClick={() => extend(r.name)}><i className="fa-solid fa-plus" /> 30 kun</button>
                  <button className="act-btn reject" disabled={busy === 'x' + r.name} onClick={() => stop(r.name)}><i className="fa-solid fa-stop" /> To&apos;xtatish</button>
                </div></td></tr>;
            })}</tbody></table></div>}
      </div>

      {ended.length ? <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-clock-rotate-left" /> Yaqinda tugaganlar (30 kun)</div><span style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>Egasiga hisobotni yuborib, uzaytirishni taklif qiling</span></div>
        <div style={{ overflowX: 'auto' }}><table className="tbl"><tbody>{ended.map((r: any) => <tr key={r.name}>
          <td><b style={{ color: 'var(--text)' }}>{r.name}</b></td><td style={{ color: 'var(--muted)', fontSize: 12 }}>{String(r.sponsored_until).slice(0, 10)} da tugadi</td>
          <td><div className="act-btns"><button className="act-btn edit" onClick={() => report(r.name)}><i className="fa-solid fa-chart-column" /> Hisobot havolasi</button>
            <button className="act-btn approve" onClick={() => extend(r.name)}><i className="fa-solid fa-rotate-right" /> Qayta 30 kun</button></div></td></tr>)}</tbody></table></div>
      </div> : null}
    </div>
  );
}
