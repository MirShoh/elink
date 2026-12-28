// 💰 Homiylar — pullik joylashuvlar bir joyda (2026-12-19, dizayn qayta ishlangan):
//   tepada "Qanday ishlaydi" (4 qadam) va qisqa raqamlar;
//   1) Yangi so'rovlar — kartalar: resurs | kontakt | asosiy tugma (muddati eng yaqini tepada)
//   2) Faol homiylar — kartalar: qolgan kun chizig'i, hisobot kodi, "Homiyga xabar" (tayyor matn nusxasi), +30 kun
//   3) Yaqinda tugaganlar (30 kun) — qayta taklif qilish uchun
'use client';
import { useEffect, useMemo, useState } from 'react';
import { adminSponsorCodes, adminSponsorSet, adminSponsorSuggestion } from '@/lib/actions/admin';
import { favicon } from '@/lib/catalog-meta';
import { SPONSOR_SLOTS } from '@/lib/sponsored';
import { gmailUrl, guessLang, parseContact, renewalLetter } from '@/lib/reply-letters';
import { priceLabel } from '@/lib/listing-plans';
import { useAdmin } from './ctx';
import { fmtDate, getDomain, staleCheck, STALE_MSG, tashkentDay, urlKey } from './lib';
import { confirm2, Empty, toast } from './ui';

const PRICE: Record<string, number> = { fast: 3.99, featured: 9.99 };
const TIER: Record<string, { label: string; short: string; ico: string; color: string }> = {
  featured: { label: 'Bosh sahifa', short: 'Bosh sahifa + bo\'lim tepasi + ✓ belgi', ico: 'fa-crown', color: '#d97706' },
  fast: { label: "Bo'lim tepasi", short: "Bo'lim tepasi", ico: 'fa-arrow-trend-up', color: '#7c3aed' },
};
const HOURS: Record<string, number> = { featured: 12, fast: 24 };
const HOME_SLOTS = 4; // components/catalog/HomeView.tsx → HOME_SPONSORS
const isPaid = (s: any) => s.plan === 'fast' || s.plan === 'featured';
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400_000);
const copy = (text: string, msg: string) => navigator.clipboard.writeText(text).then(() => toast(msg), () => toast('Nusxalab bo\'lmadi', 'fa-circle-xmark', true, true));

const CSS = `
.spx{display:flex;flex-direction:column;gap:16px}
.spx-flow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:14px;border-radius:16px;border:1px solid var(--border);background:var(--card)}
.spx-flow div{display:flex;gap:10px;align-items:flex-start;padding:6px 8px}
.spx-flow b{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;color:#fff;background:linear-gradient(135deg,#f59e0b,#f97316)}
.spx-flow span{font-size:12.5px;line-height:1.4;color:var(--muted)}.spx-flow strong{display:block;color:var(--text);font-size:13px}
.spx-nums{display:flex;flex-wrap:wrap;gap:10px}
.spx-num{flex:1 1 150px;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;border:1px solid var(--border);background:var(--card)}
.spx-num i{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-size:15px}
.spx-num b{display:block;font-size:20px;color:var(--text);line-height:1.1}.spx-num small{color:var(--muted);font-size:12px}
.spx-sec{border-radius:16px;border:1px solid var(--border);background:var(--card);overflow:hidden}
.spx-sh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 16px;border-bottom:1px solid var(--border)}
.spx-sh h3{margin:0;font-size:15px;color:var(--text);display:flex;gap:8px;align-items:center}
.spx-sh .cnt{padding:2px 9px;border-radius:99px;font-size:12px;font-weight:800;background:rgba(245,158,11,.15);color:#d97706}
.spx-sh p{margin:0 0 0 auto;font-size:12px;color:var(--muted)}
.spx-list{display:flex;flex-direction:column}
.spx-req{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 230px;gap:16px;align-items:center;padding:16px;border-bottom:1px solid var(--border)}
.spx-req:last-child{border-bottom:0}.spx-req.late{background:rgba(239,68,68,.04)}
.spx-res{display:flex;gap:12px;align-items:flex-start;min-width:0}
.spx-fav{width:42px;height:42px;flex:none;border-radius:12px;background:#fff;padding:6px;box-sizing:border-box;border:1px solid var(--border)}
.spx-res .nm{font-size:15px;font-weight:800;color:var(--text);word-break:break-word}
.spx-res a{font-size:12.5px;color:var(--violet);text-decoration:none}
.spx-res .ds{margin-top:3px;font-size:12.5px;color:var(--muted);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.spx-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.spx-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;font-size:11.5px;font-weight:800;white-space:nowrap}
.spx-ct{display:flex;flex-direction:column;gap:6px;min-width:0}
.spx-ct small{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.spx-ct .v{font-size:15px;font-weight:800;color:var(--text);word-break:break-all}
.spx-btns{display:flex;flex-wrap:wrap;gap:6px}
.spx-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 11px;border-radius:10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;text-decoration:none;border:1px solid var(--border);background:transparent;color:var(--text)}
.spx-b:hover{border-color:var(--violet)}.spx-b:disabled{opacity:.6;cursor:wait}
.spx-b.main{width:100%;padding:11px 12px;border:0;color:#fff;font-size:13.5px;background:linear-gradient(90deg,#f59e0b,#f97316);box-shadow:0 4px 14px rgba(249,115,22,.25)}
.spx-b.add{width:100%;padding:11px 12px;border:0;color:#fff;font-size:13.5px;background:linear-gradient(90deg,#8b5cf6,#6366f1)}
.spx-b.red{color:#dc2626}.spx-b.red:hover{border-color:#dc2626}
.spx-act{display:flex;flex-direction:column;gap:6px;align-items:stretch}
.spx-act small{font-size:11.5px;color:var(--muted);text-align:center;line-height:1.35}
.spx-act .row{display:flex;gap:6px;justify-content:center}
.spx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;padding:14px}
.spx-sp{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:14px;border:1px solid var(--border)}
.spx-sp .top{display:flex;gap:10px;align-items:center}
.spx-bar{height:7px;border-radius:99px;background:rgba(148,163,184,.2);overflow:hidden}.spx-bar i{display:block;height:100%;border-radius:99px}
.spx-dl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}.spx-dl b{color:var(--text)}
.spx-code{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;border:1px dashed rgba(245,158,11,.6);background:rgba(245,158,11,.07)}
.spx-code small{font-size:11px;color:var(--muted)}.spx-code b{font-family:ui-monospace,monospace;font-size:15px;letter-spacing:.1em;color:var(--text)}
.spx-code button{margin-left:auto}
.spx-end{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 16px;border-bottom:1px solid var(--border)}
.spx-end:last-child{border-bottom:0}.spx-end .nm{font-weight:800;color:var(--text)}.spx-end .d{font-size:12px;color:var(--muted)}
.spx-end .spx-btns{margin-left:auto}
@media (max-width:1100px){.spx-req{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.spx-act{grid-column:1/-1}.spx-flow{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.spx-req{grid-template-columns:minmax(0,1fr)}.spx-flow{grid-template-columns:minmax(0,1fr)}}
`;

const Fav = ({ url }: { url: string }) => {
  const h = getDomain(url || '');
  return h ? <img className="spx-fav" src={favicon(h, 64)} alt="" width={42} height={42} loading="lazy" /> : <span className="spx-fav" />;
};

/** Kontakt: @username → Telegram, email → xat, raqam → qo'ng'iroq; hammasida nusxalash */
function Contact({ c }: { c: string }) {
  const v = String(c || '').trim();
  if (!v) return <span className="v" style={{ color: 'var(--muted)', fontWeight: 600 }}>Kontakt yo&apos;q</span>;
  const tg = /^@?([A-Za-z][A-Za-z0-9_]{3,31})$/.exec(v.replace(/^https?:\/\/t\.me\//i, ''));
  const mail = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? v : '';
  const tel = !mail && /^\+?[\d\s()-]{7,}$/.test(v) ? v.replace(/[^\d+]/g, '') : '';
  return <>
    <span className="v">{v}</span>
    <span className="spx-btns">
      {tg && !mail ? <a className="spx-b" href={`https://t.me/${tg[1]}`} target="_blank" rel="noopener"><i className="fa-brands fa-telegram" style={{ color: '#229ED9' }} /> Telegram&apos;da yozish</a> : null}
      {mail ? <a className="spx-b" href={`mailto:${mail}?subject=${encodeURIComponent('eLink — homiylik')}`}><i className="fa-solid fa-envelope" style={{ color: '#6366f1' }} /> Xat yozish</a> : null}
      {tel ? <a className="spx-b" href={`tel:${tel}`}><i className="fa-solid fa-phone" style={{ color: '#059669' }} /> Qo&apos;ng&apos;iroq</a> : null}
      <button className="spx-b" title="Nusxalash" onClick={() => copy(v, 'Kontakt nusxalandi')}><i className="fa-regular fa-copy" /></button>
    </span>
  </>;
}

/** Ko'rib chiqish muddati: qancha qoldi yoki qancha kechikdi */
function due(s: any) {
  const h = HOURS[s.plan] || 24;
  const left = (Date.parse(s.created_at) + h * 3600_000 - Date.now()) / 3600_000;
  if (!isFinite(left)) return null;
  const late = left < 0, a = Math.abs(left);
  const txt = a < 1 ? `${Math.max(1, Math.round(a * 60))} daqiqa` : `${Math.round(a)} soat`;
  return { late, text: late ? `${txt} kechikdi` : `${txt} qoldi`, warn: !late && a < 3, h };
}

const Chip = ({ ico, text, color, bg }: { ico: string; text: string; color: string; bg?: string }) =>
  <span className="spx-chip" style={{ color, background: bg || color + '1f' }}><i className={'fa-solid ' + ico} />{text}</span>;

export default function Sponsors(_: { visit: number }) {
  const A = useAdmin();
  const { sugg, supaRes, allStatic } = A;
  const [busy, setBusy] = useState<string | null>(null);
  const [codes, setCodes] = useState<{ page: string; codes: Record<string, string> }>({ page: '', codes: {} });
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
  const lateN = pending.filter((s: any) => due(s)?.late).length;

  // Faol va tugagan homiylarning hisobot kodlari (serverda hisoblanadi — kalit brauzerga chiqmaydi)
  const codeNames = useMemo(() => [...active, ...ended].map((r: any) => r.name).join('\n'), [active, ended]);
  useEffect(() => { if (codeNames) adminSponsorCodes(codeNames.split('\n')).then(setCodes).catch(() => {}); }, [codeNames]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e: any) { toast('Xato: ' + (staleCheck(e) ? STALE_MSG : e.message), 'fa-circle-xmark', true, true); }
    finally { setBusy(null); }
  };
  // Joylar cheklangan (bo'limda SPONSOR_SLOTS, bosh sahifada HOME_SLOTS) — band bo'lsa, tasdiqlashdan oldin ogohlantiradi
  const catOf = (url: string) => { const k = urlKey(url || ''); return supaRes.find((r: any) => r.category_id && urlKey(r.url || '') === k)?.category_id || allStatic.find((r: any) => urlKey(r.u || '') === k)?._catId; };
  const slotNote = (s: any) => {
    const others = active.filter((r: any) => urlKey(r.url || '') !== urlKey(s.url || '')), cat = catOf(s.url), out: string[] = [];
    const inCat = others.filter((r: any) => cat && (r.category_id || catOf(r.url)) === cat).length, home = others.filter((r: any) => r.sponsored_home).length;
    if (inCat >= SPONSOR_SLOTS) out.push(`bu bo'limda ${inCat} ta homiy bor (joy ${SPONSOR_SLOTS} ta)`);
    if (s.plan === 'featured' && home >= HOME_SLOTS) out.push(`bosh sahifada ${home} ta homiy bor (joy ${HOME_SLOTS} ta)`);
    return out.length ? `⚠️ Diqqat: ${out.join(', ')} — hammasi bir vaqtda ko'rinmaydi. ` : '';
  };
  const sponsor = (s: any) => confirm2("To'lov keldimi?", slotNote(s) + `"${s.name}" ${s.plan === 'featured' ? "30 kun bosh sahifada va bo'lim tepasida (✓ belgi bilan)" : "30 kun bo'lim tepasida"} "Homiy" bo'lib turadi. Keyin homiyga hisobot kodini yuboring.`, () => run('s' + s.id, async () => {
    const r = await adminSponsorSuggestion(s.id);
    if (!r.ok) { toast(`${s.name}: ${(r as { error: string }).error}`, 'fa-circle-xmark', true, true); return; }
    const ok = r as { name: string; until: string };
    A.setSugg((l: any[]) => l.map(x => x.id === s.id ? { ...x, status: 'approved' } : x));
    await A.loadSupaResources();
    toast(`${ok.name} — homiy ${ok.until} gacha ✅ Pastdagi "Faol homiylar"dan homiyga xabar yuboring.`);
  }), true, "Ha, to'landi — saytga chiqarish");
  const reject = (s: any) => confirm2('Rad etilsinmi?', `"${s.name}" so'rovi rad etiladi. To'lov olingan bo'lsa — qaytaring.`, () => run('r' + s.id, () => A.setSuggStatus(s.id, 'rejected')), false, 'Ha, rad etish');
  const extend = (name: string) => confirm2('30 kunga uzaytirish', `"${name}" homiyligi 30 kunga uzaytiriladi. To'lov kelgandan keyin bosing.`, () => run('e' + name, async () => {
    const r = await adminSponsorSet(name, 30);
    if (!r.ok) { toast(`${name}: ${r.error}`, 'fa-circle-xmark', true, true); return; }
    await A.loadSupaResources(); toast(`${name} — homiy ${r.until} gacha ✅`);
  }), true, 'Ha, uzaytirish');
  const stop = (name: string) => confirm2("Homiylik to'xtatilsinmi?", `"${name}" tepadan tushadi va "Homiy" belgisi olib tashlanadi. Resurs katalogda qoladi.`, () => run('x' + name, async () => {
    const r = await adminSponsorSet(name, 0);
    if (!r.ok) { toast(`${name}: ${r.error}`, 'fa-circle-xmark', true, true); return; }
    await A.loadSupaResources(); toast(`${name} — homiylik to'xtatildi`);
  }), false, "Ha, to'xtatish");
  // Homiyga yuboriladigan tayyor matn: muddat, tarif, hisobot sahifasi va kod
  const message = (r: any) => {
    const code = codes.codes[r.name];
    const until = String(r.sponsored_until).slice(0, 10);
    const tier = r.sponsored_home ? "bosh sahifada va bo'lim tepasida" : "bo'lim tepasida";
    return `Assalomu alaykum! «${r.name}» eLink.uz katalogida ${until} gacha ${tier} "Homiy" sifatida turadi.\n\n` +
      `📊 Natijalarni (necha marta ko'rsatildi va bosildi) shu yerda ko'rasiz:\n${codes.page || 'https://elink.uz/sponsor/'}\nHisobot kodi: ${code || '—'}\n\nRahmat!`;
  };

  // Tugashiga oz qolganlar va endi tugaganlar: uzaytirish xati. Pochta bo'lsa Gmail tayyor ochiladi, Telegram bo'lsa nusxalab chat ochiladi
  const renewal = (r: any) => {
    const code = codes.codes[r.name];
    if (!code) return null;
    const k = urlKey(r.url || ''), s = sugg.filter((x: any) => isPaid(x) && k && urlKey(x.url || '') === k).sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    const lang = guessLang({ name: r.name, url: r.url, description: s?.description || r.description, contact: s?.contact }), until = String(r.sponsored_until).slice(0, 10);
    const l = renewalLetter({ lang, name: r.name, until, ended: until < today, home: !!r.sponsored_home, price: priceLabel(r.sponsored_home ? 'featured' : 'fast', lang), page: codes.page || 'https://elink.uz/sponsor/', code });
    const c = parseContact(s?.contact), copyIt = () => copy(l.body, 'Eslatma nusxalandi — homiyga yuboring 📨');
    if (c?.type === 'email') return <a className="spx-b" href={gmailUrl(c.value, l.subject, l.body)} target="_blank" rel="noopener" title="Gmail'da tayyor xat ochiladi, yuborishni o'zingiz bosasiz"><i className="fa-solid fa-envelope" style={{ color: '#6366f1' }} /> Eslatma xati</a>;
    if (c?.type === 'telegram') return <a className="spx-b" href={c.href} target="_blank" rel="noopener" onClick={copyIt} title="Matn nusxalanadi va Telegram chat ochiladi — qo'yib yuboring"><i className="fa-brands fa-telegram" style={{ color: '#229ED9' }} /> Eslatma (nusxa + chat)</a>;
    return <button className="spx-b" onClick={copyIt} title={s?.contact ? `Kontakt: ${s.contact}` : 'Kontakt topilmadi'}><i className="fa-regular fa-bell" style={{ color: '#d97706' }} /> Eslatma matni (nusxa)</button>;
  };

  return (
    <div className="spx">
      <style>{CSS}</style>
      <div className="page-header" style={{ marginBottom: 0 }}><h2>💰 Homiylar</h2><p>Pullik joylashuv: so&apos;rovni ko&apos;ring → to&apos;lovni oling → bir tugma bilan saytga chiqaring</p></div>

      <div className="spx-flow" aria-label="Qanday ishlaydi">
        <div><b>1</b><span><strong>So&apos;rov keladi</strong>Botga xabar va shu ro&apos;yxatda paydo bo&apos;ladi</span></div>
        <div><b>2</b><span><strong>To&apos;lovni oling</strong>Kontakt tugmasi orqali bog&apos;lanib, pulni oling</span></div>
        <div><b>3</b><span><strong>&quot;Saytga chiqarish&quot;</strong>Bir bosishda 30 kun tepada turadi</span></div>
        <div><b>4</b><span><strong>Homiyga xabar</strong>&quot;Faol homiylar&quot;dan tayyor matnni nusxalab yuboring</span></div>
      </div>

      <div className="spx-nums">
        <div className="spx-num"><i className="fa-solid fa-inbox" style={{ background: 'rgba(245,158,11,.15)', color: '#d97706' }} /><span><b>{pending.length}</b><small>kutayotgan so&apos;rov</small></span></div>
        <div className="spx-num"><i className="fa-solid fa-triangle-exclamation" style={{ background: lateN ? 'rgba(239,68,68,.14)' : 'rgba(148,163,184,.15)', color: lateN ? '#dc2626' : 'var(--muted)' }} /><span><b>{lateN}</b><small>muddati o&apos;tgan</small></span></div>
        <div className="spx-num"><i className="fa-solid fa-star" style={{ background: 'rgba(16,185,129,.13)', color: '#059669' }} /><span><b>{active.length}</b><small>faol homiy</small></span></div>
        <div className="spx-num"><i className="fa-solid fa-sack-dollar" style={{ background: 'rgba(139,92,246,.15)', color: '#7c3aed' }} /><span><b>${revenue.toFixed(2)}</b><small>bu oy ({paidMonth.length} ta to&apos;lov, taxminiy)</small></span></div>
      </div>

      <section className="spx-sec">
        <div className="spx-sh"><h3><i className="fa-solid fa-inbox" style={{ color: '#d97706' }} /> Yangi so&apos;rovlar {pending.length ? <span className="cnt">{pending.length}</span> : null}</h3><p>Muddati eng yaqini tepada</p></div>
        {!pending.length ? <Empty ico="fa-circle-check" text="Yangi pullik so'rov yo'q — hammasi ko'rib chiqilgan" /> :
          <div className="spx-list">{pending.map((s: any) => {
            const has = inCatalog(s), d = due(s), t = TIER[s.plan];
            return (
              <div key={s.id} className={'spx-req' + (d?.late ? ' late' : '')}>
                <div className="spx-res">
                  <Fav url={s.url} />
                  <div style={{ minWidth: 0 }}>
                    <div className="nm">{s.name}</div>
                    <a href={s.url} target="_blank" rel="noopener">{getDomain(s.url)} <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: 9 }} /></a>
                    {s.description ? <div className="ds">{s.description}</div> : null}
                    <div className="spx-chips">
                      {t ? <Chip ico={t.ico} text={`${t.label} · $${PRICE[s.plan]}`} color={t.color} /> : null}
                      {d ? <Chip ico={d.late ? 'fa-triangle-exclamation' : 'fa-clock'} text={d.text} color={d.late ? '#dc2626' : d.warn ? '#d97706' : '#059669'} /> : null}
                      <Chip ico={has ? 'fa-circle-check' : 'fa-plus'} text={has ? 'Katalogda bor' : 'Yangi resurs'} color={has ? '#2563eb' : '#64748b'} />
                    </div>
                  </div>
                </div>
                <div className="spx-ct"><small>Kontakt · {fmtDate(s.created_at)}</small><Contact c={s.contact} /></div>
                <div className="spx-act">
                  {has
                    ? <button className="spx-b main" disabled={busy === 's' + s.id} onClick={() => sponsor(s)}>
                        <i className={'fa-solid ' + (busy === 's' + s.id ? 'fa-spinner fa-spin' : 'fa-rocket')} /> To&apos;landi — saytga chiqarish</button>
                    : <><button className="spx-b add" onClick={() => A.openResModal({ n: s.name || '', u: s.url || '', d: s.description || '', v: false, _suggId: s.id })}>
                        <i className="fa-solid fa-plus" /> Avval katalogga qo&apos;shish</button>
                        <small>Qo&apos;shilgach shu yerda &quot;Saytga chiqarish&quot; tugmasi chiqadi</small></>}
                  <div className="row"><button className="spx-b red" disabled={busy === 'r' + s.id} onClick={() => reject(s)}><i className="fa-solid fa-xmark" /> Rad etish</button></div>
                </div>
              </div>);
          })}</div>}
      </section>

      <section className="spx-sec">
        <div className="spx-sh"><h3><i className="fa-solid fa-star" style={{ color: '#f59e0b' }} /> Faol homiylar {active.length ? <span className="cnt" style={{ background: 'rgba(16,185,129,.13)', color: '#059669' }}>{active.length}</span> : null}</h3><p>Muddat tugagach resurs o&apos;zi oddiy holatga qaytadi</p></div>
        {!active.length ? <Empty ico="fa-star" text="Hozircha faol homiy yo'q" /> :
          <div className="spx-grid">{active.map((r: any) => {
            const until = String(r.sponsored_until).slice(0, 10), left = daysBetween(today, until) + 1, t = TIER[r.sponsored_home ? 'featured' : 'fast'];
            const pct = Math.max(4, Math.min(100, left / 30 * 100)), soon = left <= 5, code = codes.codes[r.name];
            return (
              <div key={r.name} className="spx-sp">
                <div className="top"><Fav url={r.url} /><div style={{ minWidth: 0 }}><div style={{ fontWeight: 800, color: 'var(--text)', wordBreak: 'break-word' }}>{r.name}</div>
                  <Chip ico={t.ico} text={t.label} color={t.color} /></div></div>
                <div><div className="spx-dl"><span><b>{left} kun</b> qoldi</span><span>{until} gacha</span></div>
                  <div className="spx-bar"><i style={{ width: pct + '%', background: soon ? 'linear-gradient(90deg,#f59e0b,#ef4444)' : 'linear-gradient(90deg,#10b981,#34d399)' }} /></div></div>
                <div className="spx-code"><span><small>Hisobot kodi</small><br /><b>{code || '…'}</b></span>
                  <button className="spx-b" disabled={!code} title="Kodni nusxalash" onClick={() => copy(code, 'Kod nusxalandi')}><i className="fa-regular fa-copy" /></button></div>
                <div className="spx-btns">
                  <button className="spx-b main" style={{ width: 'auto', flex: '1 1 auto' }} disabled={!code} onClick={() => copy(message(r), 'Xabar nusxalandi — homiyga yuboring 📨')}><i className="fa-solid fa-paper-plane" /> Homiyga xabar (nusxa)</button>
                  {code ? <a className="spx-b" href={`${codes.page}?c=${code}`} target="_blank" rel="noopener" title="Hisobotni ochish"><i className="fa-solid fa-chart-column" /></a> : null}
                </div>
                {soon ? <div className="spx-btns">{renewal(r)}</div> : null}
                <div className="spx-btns">
                  <button className="spx-b" style={{ flex: 1 }} disabled={busy === 'e' + r.name} onClick={() => extend(r.name)}><i className="fa-solid fa-plus" style={{ color: '#059669' }} /> 30 kun uzaytirish</button>
                  <button className="spx-b red" disabled={busy === 'x' + r.name} onClick={() => stop(r.name)}><i className="fa-solid fa-stop" /> To&apos;xtatish</button>
                </div>
              </div>);
          })}</div>}
      </section>

      {ended.length ? <section className="spx-sec">
        <div className="spx-sh"><h3><i className="fa-solid fa-clock-rotate-left" style={{ color: 'var(--muted)' }} /> Yaqinda tugaganlar</h3><p>Oxirgi 30 kun — egasiga natijani ko&apos;rsatib, uzaytirishni taklif qiling</p></div>
        <div>{ended.map((r: any) => <div key={r.name} className="spx-end">
          <Fav url={r.url} /><span><span className="nm">{r.name}</span><br /><span className="d">{String(r.sponsored_until).slice(0, 10)} da tugadi</span></span>
          <div className="spx-btns">
            {codes.codes[r.name] ? <button className="spx-b" onClick={() => copy(`${codes.page}?c=${codes.codes[r.name]}`, 'Hisobot havolasi nusxalandi')}><i className="fa-solid fa-chart-column" /> Hisobot havolasi</button> : null}
            {renewal(r)}
            <button className="spx-b" onClick={() => extend(r.name)}><i className="fa-solid fa-rotate-right" style={{ color: '#059669' }} /> Qayta 30 kun</button></div>
        </div>)}</div>
      </section> : null}
    </div>
  );
}
