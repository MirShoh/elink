// Resurs takliflari (asl renderSuggestions / setSuggStatus / deleteSugg / addFromSugg)
'use client';
import { usdAt } from '@/lib/listing-plans';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Guess } from '@/lib/suggest-section';
import { adminApproveSuggestion, adminCheckSites, adminGuessSections, adminSponsorReportLink, adminSponsorSuggestion, type SiteCheck } from '@/lib/actions/admin';
import { useAdmin } from './ctx';
import ReplyLetter, { readReplied } from './ReplyLetter';
import { fmtDate, stripEmoji, supa, staleCheck, STALE_MSG, urlKey } from './lib';
import { confirm2, Empty, StatusBadge, toast } from './ui';

// Reklama belgilari (utm, referral) olib tashlangan manzil
const cleanUrl = (u: string) => { try { const x = new URL(u.trim()); [...x.searchParams.keys()].forEach(k => { if (/^(utm_|ref$|referral|fbclid|gclid)/i.test(k)) x.searchParams.delete(k); }); return x.toString(); } catch { return u.trim(); } };
/** Ishlatib bo'lmaydigan taklif: noto'g'ri havola, bir nechta havola, nomi yo'q */
function junkReason(s: any): string | null {
  const u = String(s.url || '').trim();
  if (/\s/.test(u)) return 'Bir nechta havola';
  let x: URL; try { x = new URL(u); } catch { return "Noto'g'ri havola"; }
  if (!/^https?:$/.test(x.protocol) || !/\.[a-z]{2,}$/i.test(x.hostname)) return "Noto'g'ri havola";
  if (String(s.name || '').trim().length < 2) return "Nomi yo'q";
  return null;
}
const adHint = (s: any) => /[?&](utm_[a-z]+|ref|referral)=/i.test(String(s.url || ''));

// Pullik tanlov (33.3): fast = 30 kun bo'lim tepasi (24 soat), featured = 30 kun bosh sahifa + bo'lim tepasi (12 soat). Onlayn to'lov hali yo'q — admin kontakt orqali bog'lanadi.
const isPaid = (s: any) => s.plan === 'fast' || s.plan === 'featured';
const PLAN_BADGE: Record<string, [string, string]> = { fast: ["⬆️ Bo'lim tepasi", "30 kun bo'lim tepasida so'raldi, 24 soatda ko'rib chiqing. To'lov uchun kontakt orqali bog'laning"], featured: ['🏠 Bosh sahifa', "30 kun bosh sahifada (va bo'lim tepasida) + ✓ tasdiqlangan belgisi so'raldi, 12 soatda ko'rib chiqing. To'lov uchun kontakt orqali bog'laning"] };

const PILLS: [string, string][] = [['all', 'Barchasi'], ['pending', '⏳ Kutmoqda'], ['paid', '💰 Pullik'], ['approved', '✅ Tasdiqlandi'], ['rejected', '❌ Rad etildi'], ['reply', '✉️ Javob kutmoqda']];

// Bundan past ishonchda (masalan tavsifi yo'q taklif) bo'lim o'zi tanlanmaydi, faqat variantlar ko'rsatiladi
const SURE_MIN = .3;
export default function Suggestions(_: { visit: number }) {
  const A = useAdmin();
  const { sugg, allStatic, supaRes } = A;
  const [filter, setFilter] = useState('pending');
  const [checks, setChecks] = useState<Record<string, SiteCheck>>({});
  const [checking, setChecking] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [q0, setQ] = useState('');
  const [busy, setBusy] = useState<Set<string>>(new Set());
  // Javob xati oynasi va xat tayyorlangan takliflar (shu brauzerda)
  const [letter, setLetter] = useState<any>(null);
  const [replied, setReplied] = useState<Record<string, string>>({});
  useEffect(() => { setReplied(readReplied()); }, []);
  // Tasdiqlashda tanlanadigan bo'lim: resurs 14 kun "Takliflar"da turadi, keyin shu bo'limga o'zi ko'chadi
  const [target, setTarget] = useState<Record<string, string>>({});
  const targets = useMemo(() => A.cats.filter(c => c.id !== 'suggested' && c.id !== 'favorites').map(c => ({ id: c.id, title: stripEmoji(c.title) })), [A.cats]);
  const catName = (id: string) => targets.find(c => c.id === id)?.title || '';

  const resKeys = useMemo(() => new Set(allStatic.map(r => urlKey(r.u || '')).concat(supaRes.map(r => urlKey(r.url || '')))), [allStatic, supaRes]);
  const exists = (s: any) => { const k = urlKey(s.url || ''); return !!k && resKeys.has(k); };

  const sponsoredNow = (s: any) => { const k = urlKey(s.url || ''); return !!s._sponsored || supaRes.some(x => x.sponsored_until && Date.parse(x.sponsored_until) > Date.now() && urlKey(x.url || '') === k); };
  // Ko'rib chiqilgan, kontakt qoldirgan, lekin hali xat tayyorlanmagan
  const needReply = (s: any) => !!String(s.contact || '').trim() && (s.status || 'pending') !== 'pending' && !replied[String(s.id)];
  const pending = sugg.filter(s => (s.status || 'pending') === 'pending');
  const chk = (s: any) => checks[String(s.url || '').trim()];
  // Avtomatik rad etiladiganlar: ishlatib bo'lmaydigan, katalogda bor yoki tekshiruvda ochilmagan
  const autoReason = (s: any) => junkReason(s) || (exists(s) ? 'Katalogda bor' : null) || (chk(s) && !chk(s).ok ? 'Sayt ochilmadi' : null);
  const toReject = pending.filter(s => !isPaid(s) && autoReason(s));

  async function checkSites() {
    const urls = pending.filter(s => !junkReason(s)).map(s => String(s.url).trim());
    if (!urls.length) { toast('Tekshiradigan havola yo\'q'); return; }
    setChecking(true);
    try {
      const r = await adminCheckSites(urls).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      setChecks(c => ({ ...c, ...r }));
      const bad = Object.values(r).filter(x => !x.ok).length;
      toast(`${urls.length} ta sayt tekshirildi: ${urls.length - bad} tasi ishlaydi, ${bad} tasi ochilmadi`, 'fa-circle-check');
    } catch (e) { toast('Tekshiruv xatosi: ' + e.message, 'fa-circle-xmark', true, true); }
    finally { setChecking(false); }
  }

  function autoReject() {
    if (!toReject.length) { toast('Rad etiladigan taklif yo\'q'); return; }
    confirm2(`${toReject.length} ta taklifni rad etasizmi?`, "Ishlatib bo'lmaydigan, katalogda bor yoki ochilmaydigan takliflar \"Rad etildi\" bo'ladi. O'chirilmaydi — \"Rad etildi\" filtrida turadi.", async () => {
      const ids = toReject.map(s => s.id).filter(id => /^[0-9a-f-]+$/i.test(String(id)));
      try {
        await supa(`/rest/v1/suggestions?id=in.(${ids.join(',')})`, 'PATCH', { status: 'rejected' }, 'return=minimal');
        const set = new Set(ids.map(String));
        A.setSugg(list => list.map(s => set.has(String(s.id)) ? { ...s, status: 'rejected' } : s));
        toast(`${ids.length} ta taklif rad etildi`);
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, true, "Ha, rad etish");
  }

  // Rad etilganlarning hammasini bazadan butunlay o'chirish (tasdiq so'raladi; qaytarib bo'lmaydi)
  const rejected = sugg.filter(s => s.status === 'rejected');
  function deleteRejected() {
    if (!rejected.length) { toast("Rad etilgan taklif yo'q"); return; }
    confirm2(`${rejected.length} ta rad etilgan taklifni o'chirasizmi?`, "Ular bazadan butunlay o'chiriladi, bu amalni qaytarib bo'lmaydi.", async () => {
      const ids = rejected.map(s => s.id).filter(id => /^[0-9a-f-]+$/i.test(String(id)));
      try {
        await supa(`/rest/v1/suggestions?id=in.(${ids.join(',')})`, 'DELETE', null, 'return=minimal');
        const set = new Set(ids.map(String));
        A.setSugg(list => list.filter(s => !set.has(String(s.id))));
        toast(`${ids.length} ta taklif o'chirildi`);
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  // Belgilanganlarni butunlay o'chirish
  function deleteSelected() {
    const ids = [...sel].filter(id => /^[0-9a-f-]+$/i.test(id) && sugg.some(s => String(s.id) === id));
    if (!ids.length) return;
    confirm2(`${ids.length} ta belgilangan taklifni o'chirasizmi?`, "Ular bazadan butunlay o'chiriladi, bu amalni qaytarib bo'lmaydi.", async () => {
      try {
        await supa(`/rest/v1/suggestions?id=in.(${ids.join(',')})`, 'DELETE', null, 'return=minimal');
        const set = new Set(ids);
        A.setSugg(list => list.filter(s => !set.has(String(s.id))));
        setSel(new Set());
        toast(`${ids.length} ta taklif o'chirildi`);
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }
  // Bir tugma bilan tasdiqlash: "Takliflar" bo'limiga, o'zbekcha tavsif + ruscha/inglizcha tarjima server tomonida yoziladi
  const canApprove = (s: any) => (s.status || 'pending') === 'pending' && !junkReason(s) && !exists(s);
  // Bo'lim o'zi taklif qilinadi: eng mosi tanlab qo'yiladi, qolgan ikkitasi yonida turadi. Admin tanlagani o'zgartirilmaydi
  const [guess, setGuess] = useState<Record<string, Guess[]>>({});
  const asked = useRef(new Set<string>());
  const toGuess = pending.filter(s => canApprove(s) && !asked.current.has(String(s.id))).map(s => ({ id: String(s.id), name: String(s.name || ''), url: String(s.url || ''), description: String(s.description || '') }));
  const askKey = toGuess.map(s => s.id).join();
  useEffect(() => {
    if (!askKey || !targets.length) return;
    toGuess.forEach(s => asked.current.add(s.id));
    adminGuessSections(toGuess).then(g => {
      setGuess(x => ({ ...x, ...g }));
      setTarget(t => { const n = { ...t }; for (const [id, l] of Object.entries(g)) if (!n[id] && l[0]?.p >= SURE_MIN) n[id] = l[0].id; return n; });
    }).catch(() => { /* tavsiya bo'lmasa — bo'lim avvalgidek qo'lda tanlanadi */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askKey, targets.length]);

  async function approveOne(s: any, quiet = false): Promise<boolean> {
    const id = String(s.id), to = target[id];
    if (!to) { toast(`${s.name}: avval bo'limni tanlang`, 'fa-circle-xmark', true, true); document.getElementById('suggCat' + id)?.focus(); return false; }
    setBusy(b => new Set(b).add(id));
    try {
      const r = await adminApproveSuggestion(id, to).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      if (!r.ok) { toast(`${s.name}: ${(r as { error: string }).error}`, 'fa-circle-xmark', true, true); return false; }
      if (!r.paid) A.setSugg(list => list.map(x => String(x.id) === id ? { ...x, status: 'approved' } : x));
      if (!quiet) { toast(`${r.name} saytga qo'shildi ✅ ${to === 'suggested' ? "Takliflar bo'limida turadi" : `14 kun Takliflarda, keyin "${catName(to)}" bo'limiga o'tadi`}`); await A.loadSupaResources(); if (!r.paid && s.contact) setLetter({ ...s, status: 'approved' }); }
      return true;
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); return false; }
    finally { setBusy(b => { const n = new Set(b); n.delete(id); return n; }); }
  }
  // Pullik taklif + resurs katalogda bor → bir bosishda 30 kunga homiy (to'lov kelgandan keyin bosiladi)
  const canSponsor = (s: any) => isPaid(s) && exists(s) && s.status !== 'rejected' && !s._sponsored;
  function sponsorOne(s: any) {
    const what = s.plan === 'featured' ? "bosh sahifada va bo'lim tepasida (✓ tasdiqlangan belgisi bilan)" : "bo'lim tepasida";
    confirm2('Homiy qilish', `"${s.name}" 30 kun ${what} "Homiy" bo'lib turadi. To'lov kelganini tekshirdingizmi?`, () => { sponsorNow(s); }, true, 'Ha, homiy qilish');
  }
  async function sponsorNow(s: any) {
    const id = String(s.id);
    setBusy(b => new Set(b).add(id));
    try {
      const r = await adminSponsorSuggestion(id).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      if (!r.ok) { toast(`${s.name}: ${(r as { error: string }).error}`, 'fa-circle-xmark', true, true); return; }
      const ok = r as { name: string; until: string; home: boolean };
      A.setSugg(list => list.map(x => String(x.id) === id ? { ...x, status: 'approved', _sponsored: ok.until } : x));
      toast(`${ok.name} — homiy ${ok.until} gacha ✅ (${ok.home ? 'bosh sahifa + bo\'lim' : 'bo\'lim tepasi'}, 1–2 daqiqada ko'rinadi)`);
      await A.loadSupaResources();
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    finally { setBusy(b => { const n = new Set(b); n.delete(id); return n; }); }
  }
  // Homiy uchun hisobot havolasi — nusxalanadi, homiyga yuborasiz (ko'rishlar/bosishlar, "Uzaytirish" tugmasi)
  async function copyReport(s: any) {
    try {
      const r = await adminSponsorReportLink(s.name).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      if (!r.ok || !r.url) { toast(`${s.name}: ${r.error || 'xato'}`, 'fa-circle-xmark', true, true); return; }
      await navigator.clipboard.writeText(r.url).catch(() => {});
      toast(`Hisobot havolasi nusxalandi — homiyga yuboring 📊`);
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
  }
  async function approveSelected() {
    const list = sugg.filter(s => sel.has(String(s.id)) && canApprove(s));
    if (!list.length) { toast("Belgilanganlar ichida tasdiqlanadigan taklif yo'q"); return; }
    const noCat = list.filter(s => !target[String(s.id)]);
    if (noCat.length) { toast(`${noCat.length} ta taklifda bo'lim tanlanmagan: ${noCat.slice(0, 3).map(s => s.name).join(', ')}${noCat.length > 3 ? '…' : ''}`, 'fa-circle-xmark', true, true); document.getElementById('suggCat' + noCat[0].id)?.focus(); return; }
    confirm2(`${list.length} ta taklifni saytga qo'shasizmi?`, "Har biri \"Takliflar\" bo'limiga o'zbekcha tavsif va ruscha/inglizcha tarjima bilan qo'shiladi, 14 kundan keyin tanlangan bo'limiga ko'chadi.", async () => {
      let ok = 0;
      for (const s of list) { if (await approveOne(s, true)) ok++; }
      setSel(new Set());
      await A.loadSupaResources();
      toast(`${ok} ta taklif saytga qo'shildi ✅${ok < list.length ? `, ${list.length - ok} tasi qo'shilmadi` : ''}`);
    }, true, "Ha, qo'shish");
  }
  const nSelOk = sugg.filter(s => sel.has(String(s.id)) && canApprove(s)).length;

  const toggle = (id: unknown) => setSel(x => { const n = new Set(x); const k = String(id); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const q = q0.toLowerCase();
  let data = sugg;
  if (filter === 'paid') data = data.filter(isPaid);
  else if (filter === 'reply') data = data.filter(needReply);
  else if (filter !== 'all') data = data.filter(s => (s.status || 'pending') === filter);
  // Kutayotgan pullik takliflar doim tepada (featured, keyin fast)
  const rank = (s: any) => (s.status || 'pending') !== 'pending' ? 0 : s.plan === 'featured' ? 2 : s.plan === 'fast' ? 1 : 0;
  data = [...data].sort((a, b) => rank(b) - rank(a));
  if (q) data = data.filter(s => (s.name + s.url + (s.description || '')).toLowerCase().includes(q));

  function deleteSugg(id: any) {
    confirm2("Taklifni o'chirasizmi?", "Bu amalni qaytarib bo'lmaydi.", async () => {
      try {
        await supa(`/rest/v1/suggestions?id=eq.${id}`, 'DELETE', null, 'return=minimal');
        A.setSugg(list => list.filter(s => s.id !== id));
        toast("Taklif o'chirildi");
      } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
    }, false);
  }

  return (
    <>
      <div className="page-header"><h2>💡 Resurs takliflari</h2><p>Foydalanuvchilar taklif qilgan yangi resurslar</p></div>
      <div className="panel">
        <div className="filter-bar">
          <div className="fb-search"><i className="fa-solid fa-magnifying-glass" /><input type="text" id="suggSearch" placeholder="Qidirish..." value={q0} onChange={e => setQ(e.target.value)} /></div>
          {PILLS.map(([k, l]) => <button key={k} className={'filter-pill' + (filter === k ? ' active' : '')} data-sf={k} onClick={() => setFilter(k)}>{l}{k === 'reply' ? ` (${sugg.filter(needReply).length})` : ''}</button>)}
        </div>
        {pending.length || rejected.length ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '4px 0 12px' }}>
          <button className="act-btn edit" disabled={checking} onClick={checkSites} style={{ opacity: checking ? 0.6 : undefined }}>
            <i className={'fa-solid ' + (checking ? 'fa-spinner fa-spin' : 'fa-globe')} /> {checking ? 'Tekshirilmoqda...' : `Saytlarni tekshirish (${pending.length})`}</button>
          <button className="act-btn reject" onClick={autoReject}><i className="fa-solid fa-broom" /> Keraksizlarni rad etish ({toReject.length})</button>
          {nSelOk ? <button className="act-btn approve" onClick={approveSelected} disabled={!!busy.size}><i className="fa-solid fa-check-double" /> Belgilanganlarni tasdiqlash ({nSelOk})</button> : null}
          {sel.size ? <button className="act-btn delete" onClick={deleteSelected}><i className="fa-solid fa-trash" /> Belgilanganlarni o&apos;chirish ({sel.size})</button> : null}
          <button className="act-btn delete" onClick={deleteRejected} title="Rad etilgan takliflarning hammasini butunlay o'chiradi"><i className="fa-solid fa-trash" /> Rad etilganlarni o&apos;chirish ({rejected.length})</button>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Keraksiz: noto&apos;g&apos;ri havola, katalogda bor yoki sayt ochilmaydi. Pullik (⚡/⭐) takliflar tepada turadi va avtomatik rad etilmaydi — kontakt orqali to&apos;lov bo&apos;yicha bog&apos;laning; rad etsangiz, to&apos;lov olinmaydi yoki qaytariladi. Mos bo&apos;lim avtomatik tanlab qo&apos;yiladi — to&apos;g&apos;riligini ko&apos;rib (kerak bo&apos;lsa o&apos;zgartirib) &quot;Tasdiqlash&quot;ni bosing: 14 kun &quot;Takliflar&quot;da &quot;Yangi&quot; belgisi bilan turadi, keyin tanlangan bo&apos;limga o&apos;zi ko&apos;chadi (tavsif va tarjimalar avtomatik yoziladi). Birdan bo&apos;limga qo&apos;shish yoki matnni o&apos;zingiz yozish uchun — &quot;Katalogga qo&apos;shish&quot; (mos kategoriyaga) yoki &quot;Takliflarga&quot; (alohida &quot;Takliflar&quot; bo&apos;limi, xalqaro saytlar uchun) bilan qo&apos;shing — 14 kun &quot;Yangi&quot; belgisi bilan chiqadi.</span>
        </div> : null}
        <div id="suggTable">
          {!data.length ? <Empty ico="fa-lightbulb" text="Takliflar topilmadi" /> : (
            <div style={{ overflowX: 'auto' }}><table className="tbl">
              <thead><tr>
                <th><input type="checkbox" aria-label="Ko'rinayotganlarning hammasini belgilash" checked={!!data.length && data.every(s => sel.has(String(s.id)))}
                  onChange={e => setSel(x => { const n = new Set(x); data.forEach(s => { if (e.target.checked) n.add(String(s.id)); else n.delete(String(s.id)); }); return n; })} /></th>
                <th>#</th><th>Nomi</th><th>URL</th><th>Tavsif</th>
                <th>Muallif</th><th>Status</th><th>Sana</th><th>Amallar</th>
              </tr></thead>
              <tbody>{data.map((s, i) => (
                <tr key={s.id ?? i}>
                  <td><input type="checkbox" aria-label={`${s.name || 'Taklif'}ni belgilash`} checked={sel.has(String(s.id))} onChange={() => toggle(s.id)} /></td>
                  <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                  <td>{PLAN_BADGE[s.plan] ? <><span className="badge badge-pending" title={PLAN_BADGE[s.plan][1]} style={{ background: 'rgba(245,158,11,.15)', color: '#d97706', fontWeight: 800 }}>{PLAN_BADGE[s.plan][0]} — ${usdAt(s.plan, s.created_at)}</span> </> : null}<span style={{ fontWeight: 700, color: 'var(--text)' }}>{s.name || '—'}</span>{exists(s) ? <> <span className="tag-mini" title="Shu manzil katalogda allaqachon bor">katalogda bor</span></> : null}
                    {s.status === 'approved' && !exists(s) ? <> <span className="badge badge-pending" title="Tasdiqlangan, lekin saytda hali yo'q — Katalogga qo'shish yoki Takliflarga tugmasini bosing">saytda yo&apos;q</span></> : null}
                    {junkReason(s) ? <> <span className="badge badge-rejected">{junkReason(s)}</span></> : null}
                    {adHint(s) ? <> <span className="badge badge-pending" title="Havolada reklama belgisi (utm/ref) bor — saytdan havola olish uchun yuborilgan bo'lishi mumkin">reklama havolasi?</span></> : null}
                    {chk(s) ? <> <span className={'badge ' + (chk(s).ok ? 'badge-approved' : 'badge-rejected')}>{chk(s).ok ? 'ishlaydi' : 'ochilmadi' + (chk(s).status ? ' (' + chk(s).status + ')' : '')}</span></> : null}
                    {chk(s) && chk(s).title ? <div style={{ fontSize: 11, color: 'var(--muted)', maxWidth: 260 }}>{chk(s).title.slice(0, 90)}</div> : null}</td>
                  <td>{s.url ? <a href={s.url} target="_blank" className="tbl-link">{s.url.substring(0, 35)}…</a> : '—'}</td>
                  <td style={{ color: 'var(--muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(s.description || '').substring(0, 60)}</td>
                  <td style={{ color: isPaid(s) ? 'var(--text)' : 'var(--muted)', fontSize: 11, fontWeight: isPaid(s) ? 700 : undefined }}>{s.contact || (s.source ? <span className="badge badge-violet" title={`Odamlar qidirib topolmagan: ${s.source}. Sayt avtomatik topildi — ochib tekshiring`}>🔍 {String(s.source).slice(0, 40)}</span> : '—')}</td>
                  <td><StatusBadge status={s.status || 'pending'} type="sugg" /></td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{fmtDate(s.created_at)}</td>
                  <td>
                    <div className="act-btns">
                      {canSponsor(s) && <button className="act-btn approve" disabled={busy.has(String(s.id))} onClick={() => sponsorOne(s)} title="To'lov kelgach bosing: resurs 30 kun tepada turadi, keyin o'zi tushadi" style={{ background: 'linear-gradient(90deg,#f59e0b,#f97316)', color: '#fff', opacity: busy.has(String(s.id)) ? 0.6 : undefined }}>
                        <i className={'fa-solid ' + (busy.has(String(s.id)) ? 'fa-spinner fa-spin' : 'fa-star')} /> Homiy qilish (30 kun)</button>}
                      {s._sponsored ? <span className="badge badge-approved" title="Homiylik muddati">⭐ {s._sponsored} gacha</span> : null}
                      {isPaid(s) && exists(s) && s.status === 'approved' && <button className="act-btn edit" onClick={() => copyReport(s)} title="Homiy uchun hisobot sahifasi havolasini nusxalaydi"><i className="fa-solid fa-chart-column" /> Hisobot havolasi</button>}
                      {canApprove(s) && <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, maxWidth: 230 }}><select id={'suggCat' + s.id} className="fb-select" aria-label={`${s.name}: 14 kundan keyin ko'chadigan bo'lim`} title="14 kun Takliflarda turadi, keyin shu bo'limga o'zi ko'chadi"
                        value={target[String(s.id)] || ''} disabled={busy.has(String(s.id))} onChange={e => setTarget(t => ({ ...t, [String(s.id)]: e.target.value }))} style={{ maxWidth: 230 }}>
                        <option value="">Bo&apos;limni tanlang...</option>
                        {targets.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                        <option value="suggested">Takliflarda qolsin</option>
                      </select>
                        {guess[String(s.id)]?.length ? <span className="sg-auto">
                          <span title="Katalogdagi o'xshash resurslarga qarab tanlandi. Tasdiqlashdan oldin tekshiring">{guess[String(s.id)][0].p >= .5 ? '✨ Avtomatik:' : guess[String(s.id)][0].p >= SURE_MIN ? '✨ Taxminiy:' : 'Aniq emas, tanlang:'}</span>
                          {guess[String(s.id)].map(g => <button key={g.id} type="button" className={target[String(s.id)] === g.id ? 'on' : ''} disabled={busy.has(String(s.id))} onClick={() => setTarget(t => ({ ...t, [String(s.id)]: g.id }))}>{catName(g.id)}</button>)}
                        </span> : null}
                      </span>}
                      {canApprove(s) && <button className="act-btn approve" disabled={busy.has(String(s.id))} onClick={() => approveOne(s)} title="Takliflar bo'limiga o'zbekcha tavsif va ruscha/inglizcha tarjima bilan qo'shadi" style={{ opacity: busy.has(String(s.id)) ? 0.6 : undefined }}>
                        <i className={'fa-solid ' + (busy.has(String(s.id)) ? 'fa-spinner fa-spin' : 'fa-check')} /> {busy.has(String(s.id)) ? 'Qo\'shilmoqda...' : 'Tasdiqlash'}</button>}
                      {(!s.status || s.status === 'pending') && <button className="act-btn reject" onClick={() => A.setSuggStatus(s.id, 'rejected')}><i className="fa-solid fa-xmark" /> Rad</button>}
                      {/* Kutmoqda yoki tasdiqlangan, lekin hali katalogda yo'q — qo'shish (saqlanganda taklif "Tasdiqlandi" bo'ladi) */}
                      {(!s.status || s.status === 'pending' || (s.status === 'approved' && !exists(s))) && <>
                        <button className="act-btn edit" onClick={() => A.openResModal({ n: s.name || '', u: cleanUrl(s.url || ''), d: s.description || (chk(s) && chk(s).desc) || '', v: false, _suggId: s.id, _catId: target[String(s.id)] && target[String(s.id)] !== 'suggested' ? target[String(s.id)] : undefined })} title="Mos kategoriyaga qo'shadi"><i className="fa-solid fa-plus" /> Katalogga qo&apos;shish</button>
                        <button className="act-btn approve" onClick={() => A.openResModal({ n: s.name || '', u: cleanUrl(s.url || ''), d: s.description || (chk(s) && chk(s).desc) || '', v: false, _suggId: s.id, _catId: 'suggested' })} title="Saytdagi alohida &quot;Takliflar&quot; bo'limiga qo'shadi (xalqaro saytlar uchun)"><i className="fa-solid fa-lightbulb" /> Takliflarga</button>
                      </>}
                      {s.contact ? <button className={'act-btn ' + (needReply(s) ? 'view' : '')} onClick={() => setLetter(s)} title={replied[String(s.id)] ? 'Xat tayyorlangan: ' + fmtDate(replied[String(s.id)]) : 'Tayyor javob xati'}><i className={'fa-solid ' + (replied[String(s.id)] ? 'fa-envelope-circle-check' : 'fa-envelope')} /> {replied[String(s.id)] ? 'Xat tayyorlangan' : 'Javob xati'}</button> : null}
                      <button className="act-btn delete" onClick={() => deleteSugg(s.id)}><i className="fa-solid fa-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>
      {letter && <ReplyLetter key={letter.id} s={letter} inCatalog={exists(letter)} sponsored={sponsoredNow(letter)} onClose={() => setLetter(null)} onReplied={setReplied} />}
    </>
  );
}
