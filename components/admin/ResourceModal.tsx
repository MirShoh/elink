// Resurs qo'shish / tahrirlash oynasi (asl openResModal / saveResource / translateResDesc / logo / teglar)
'use client';
import { useEffect, useRef, useState } from 'react';
import { useAdmin } from './ctx';
import { getDomain, stripEmoji, supa, staleCheck, STALE_MSG } from './lib';
import { adminTranslate } from '@/lib/actions/admin';
import { toast } from './ui';

const EMPTY = { id: '', name: '', url: '', desc: '', ru: '', en: '', android: '', ios: '', logo: '', catId: '', verified: true,
  news: '', newsRu: '', newsEn: '', newsUntil: '', moveTo: '' };

// "Yangi" belgisi muddati: bugundan N kun (Toshkent sanasi)
const dayPlus = (n: number) => { const d = new Date(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tashkent' }) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export default function ResourceModal({ req }: { req: { n: number; data: any } }) {
  const A = useAdmin();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [title, setTitle] = useState("Yangi resurs qo'shish");
  const [saveTxt, setSaveTxt] = useState('Saqlash');
  const [trBusy, setTrBusy] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const fromSugg = useRef<any>(null);
  // Ochilgandagi holat: tavsif o'zgarsa-yu tarjimaga tegilmasa, saqlashda tarjima yangilanadi
  const tr0 = useRef({ d: '', ru: '', en: '' });
  // "Yangi" eslatmasi ochilgandagi holati (matn o'zgarsa — news_at yangilanadi va resurs yana eng tepaga chiqadi)
  const nw0 = useRef({ t: '', at: '' as string | null });
  const [nwBusy, setNwBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const tagRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof EMPTY, v: any) => setF(x => ({ ...x, [k]: v }));

  // Ochish (asl openResModal): req.n har chaqiruvda oshadi
  useEffect(() => {
    if (!req.n) return;
    const data = req.data;
    let nf = { ...EMPTY }, nt: string[] = [];
    fromSugg.current = (data && data._suggId) || null;
    if (data && typeof data === 'object') {
      setTitle(data._suggId ? "Taklifdan katalogga qo'shish" : data._fromCustom ? "Shaxsiy resursdan katalogga qo'shish" : 'Resursni tahrirlash');
      setSaveTxt(data._suggId ? "Qo'shish va tasdiqlash" : data._fromCustom ? "Qo'shish" : 'Yangilash');
      // Tarjimalar (site_resources.description_ru / _en) — bazadagi yozuvdan
      // Shaxsiy resursdan qo'shilayotgani — yangi yozuv: bir xil nomli boshqa resursning tarjimalari olinmaydi
      const srow = data._fromCustom ? undefined : A.supaRes.find(x => (data._supaId && x.id === data._supaId) || (x.name || '').toLowerCase() === String(data.n || '').toLowerCase());
      nf = {
        id: data._supaId || data._sid || '', name: data.n || '', url: data.u || '', desc: data.d || '',
        android: data.android || data.androidUrl || '', ios: data.ios || data.iosUrl || '', logo: data.logo_url || data.logoUrl || '',
        verified: !!data.v, catId: data._catId || '',
        ru: (srow && srow.description_ru) || '', en: (srow && srow.description_en) || '',
        news: (srow && srow.news) || '', newsRu: (srow && srow.news_ru) || '', newsEn: (srow && srow.news_en) || '',
        newsUntil: (srow && srow.news_until ? String(srow.news_until).slice(0, 10) : ''),
        moveTo: (srow && srow.move_to) || '',
      };
      nw0.current = { t: nf.news.trim(), at: (srow && srow.news_at) || null };
      // Taklifdan qo'shilayotgan resurs — 14 kun "Yangi" belgisi bilan (o'zgartirish yoki olib tashlash mumkin)
      if ((data._suggId || data._fromCustom) && !nf.news) { nf.news = "Katalogga yangi qo'shildi"; nf.newsUntil = dayPlus(14); }
      // Ro'yxatda yo'q kategoriya (asl select.value o'rnatilmasdi) — "Tanlang..."
      if (!A.cats.some(c => c.id === nf.catId) && !A.customCats.some(c => c.id === nf.catId)) nf.catId = '';
      (data.t || []).forEach((t: string) => { const v = normTag(t); if (v && !nt.includes(v)) nt.push(v); });
    } else {
      nw0.current = { t: '', at: null };
      setTitle("Yangi resurs qo'shish");
      setSaveTxt('Saqlash');
    }
    setF(nf); setTags(nt); setTagInput(''); setImgErr(false);
    tr0.current = { d: nf.desc.trim(), ru: nf.ru.trim(), en: nf.en.trim() };
    setOpen(true);
    setTimeout(() => nameRef.current?.focus(), 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.n]);

  const close = () => setOpen(false);

  // ── Logo ko'rinishi (asl updateLogoPreview)
  const logoUrl = f.logo.trim();
  const dom = getDomain(f.url || '');
  const previewSrc = logoUrl || (dom ? `https://www.google.com/s2/favicons?domain=${dom}&sz=64` : '');
  useEffect(() => { setImgErr(false); }, [previewSrc]);
  const showImg = !!previewSrc && !imgErr;
  const letter = (f.name || '?').trim()[0]?.toUpperCase() || '?';

  function autoDetectLogo() {
    const domain = getDomain(f.url.trim());
    if (!domain) { toast('Avval URL kiriting!', 'fa-circle-xmark', true, true); return; }
    const sources = [
      `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
      `https://icons.duckduckgo.com/ip3/${domain}.ico`,
      `https://${domain}/favicon.ico`,
      `https://${domain}/apple-touch-icon.png`,
    ];
    let tried = 0;
    const tryNext = () => {
      if (tried >= sources.length) { toast("Logo topilmadi, URL qo'lda kiriting", 'fa-circle-xmark', true, true); return; }
      const src = sources[tried++];
      const tst = new Image();
      tst.onload = () => { set('logo', src); toast('Logo topildi! ✅'); };
      tst.onerror = tryNext;
      tst.src = src;
    };
    tryNext();
  }

  // ── Teglar
  const normTag = (val: string) => val.toLowerCase().trim().replace(/[,;]/g, '').trim();
  const addTag = (val: string) => {
    const v = normTag(val);
    if (!v) return;
    setTags(t => t.includes(v) ? t : [...t, v]);
  };
  const removeTag = (val: string) => setTags(t => t.filter(x => x !== val));
  const onTagKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === ',' || e.key === 'Enter') && tagInput.trim()) {
      e.preventDefault();
      addTag(tagInput.replace(',', '').trim());
      setTagInput('');
    }
    if (e.key === 'Backspace' && !tagInput && tags.length) removeTag(tags[tags.length - 1]);
  };
  const onTagBlur = () => { if (tagInput.trim()) { addTag(tagInput.trim()); setTagInput(''); } };

  // ── Kategoriya: "➕ Yangi kategoriya qo'shish..."
  function onCatChange(v: string) {
    if (v !== '__new__') { set('catId', v); return; }
    const name = prompt("Yangi kategoriya nomi (masalan: Ta'lim):");
    if (!name || !name.trim()) { set('catId', ''); return; }
    const id = 'custom_' + Date.now();
    A.addCustomCat({ id, name: name.trim() });
    set('catId', id);
    toast('Kategoriya qoshildi: ' + name.trim());
  }

  // O'zbekcha tavsifni ruscha / inglizchaga o'girish (server: avval tayyor lug'at, keyin Google Translate).
  // force=true — "Avtomatik tarjima" tugmasi: ikkala maydon ham qayta to'ldiriladi; aks holda faqat bo'shlari.
  async function translateResDesc(force: boolean, cur = f): Promise<{ ru: string; en: string }> {
    const desc = cur.desc.trim();
    let ru = cur.ru, en = cur.en;
    if (!desc) { if (force) toast("Avval o'zbekcha tavsifni yozing", 'fa-circle-xmark', true, true); return { ru, en }; }
    if (!force && ru.trim() && en.trim()) return { ru, en };
    setTrBusy(true);
    try {
      const j = await adminTranslate(desc).catch(e => { if (staleCheck(e)) throw new Error(STALE_MSG); throw e; });
      if (j.ru && (force || !ru.trim())) ru = j.ru;
      if (j.en && (force || !en.trim())) en = j.en;
      setF(x => ({ ...x, ru, en }));
      if (force) toast(j.ru || j.en ? 'Tarjima tayyor — tekshirib saqlang' : 'Tarjima olinmadi', j.ru || j.en ? 'fa-language' : 'fa-circle-xmark', true, !(j.ru || j.en));
    } catch (e) {
      if (force) toast('Tarjima xatosi: ' + e.message, 'fa-circle-xmark', true, true);
    } finally { setTrBusy(false); }
    return { ru, en };
  }

  // "Yangi" eslatmasini ruscha / inglizchaga (resurs tavsifi bilan bir xil yo'l)
  async function translateNews(force: boolean, cur = f): Promise<{ newsRu: string; newsEn: string }> {
    const t = cur.news.trim();
    let newsRu = cur.newsRu, newsEn = cur.newsEn;
    if (!t) { if (force) toast("Avval o'zbekcha eslatmani yozing", 'fa-circle-xmark', true, true); return { newsRu, newsEn }; }
    if (!force && newsRu.trim() && newsEn.trim()) return { newsRu, newsEn };
    setNwBusy(true);
    try {
      const j = await adminTranslate(t);
      if (j.ru && (force || !newsRu.trim())) newsRu = j.ru;
      if (j.en && (force || !newsEn.trim())) newsEn = j.en;
      setF(x => ({ ...x, newsRu, newsEn }));
      if (force) toast(j.ru || j.en ? 'Tarjima tayyor — tekshirib saqlang' : 'Tarjima olinmadi', j.ru || j.en ? 'fa-language' : 'fa-circle-xmark', true, !(j.ru || j.en));
    } catch (e) {
      if (force) toast('Tarjima xatosi: ' + e.message, 'fa-circle-xmark', true, true);
    } finally { setNwBusy(false); }
    return { newsRu, newsEn };
  }

  async function saveResource() {
    const name = f.name.trim(), url = f.url.trim(), desc = f.desc.trim(), catId = f.catId;
    const android = f.android.trim(), ios = f.ios.trim();
    if (!name) { toast('Resurs nomi kiritilishi shart!', 'fa-circle-xmark', true, true); return; }
    if (!url) { toast('URL kiritilishi shart!', 'fa-circle-xmark', true, true); return; }
    if (!catId) { toast('Kategoriya tanlanishi shart!', 'fa-circle-xmark', true, true); return; }

    // Tarjimalar: tavsif o'zgargan bo'lsa-yu tarjimaga tegilmagan bo'lsa — eskisi o'chiriladi va qayta o'giriladi;
    // bo'sh maydonlar avtomatik to'ldiriladi (admin keyin tahrirlab qo'yishi mumkin)
    const t0 = tr0.current;
    let ru = f.ru, en = f.en;
    if (desc !== (t0.d || '')) {
      if (ru.trim() === (t0.ru || '')) ru = '';
      if (en.trim() === (t0.en || '')) en = '';
      setF(x => ({ ...x, ru, en }));
    }
    if (desc && (!ru.trim() || !en.trim())) ({ ru, en } = await translateResDesc(false, { ...f, ru, en }));

    // "Yangi" belgisi: matn + muddat; matn o'zgarsa tarjimalar yangilanadi va news_at = hozir
    const news = f.news.trim();
    let newsRu = f.newsRu, newsEn = f.newsEn;
    if (news && !f.newsUntil) { toast('"Yangi" belgisi uchun muddatni tanlang', 'fa-circle-xmark', true, true); return; }
    if (news && news !== nw0.current.t) {
      if (newsRu.trim() && nw0.current.t && f.newsRu === newsRu) newsRu = '';
      if (newsEn.trim() && nw0.current.t && f.newsEn === newsEn) newsEn = '';
    }
    if (news && (!newsRu.trim() || !newsEn.trim())) ({ newsRu, newsEn } = await translateNews(false, { ...f, newsRu, newsEn }));

    const payload: Record<string, unknown> = {
      name, url, description: desc, category_id: catId,
      description_ru: desc ? (ru.trim() || null) : null,
      description_en: desc ? (en.trim() || null) : null,
      tags, android: android || null, ios: ios || null,
      verified: f.verified, is_active: true,
      updated_at: new Date().toISOString(),
      logo_url: f.logo.trim() || null,
      news: news || null,
      news_ru: news ? (newsRu.trim() || null) : null,
      news_en: news ? (newsEn.trim() || null) : null,
      news_until: news ? f.newsUntil : null,
      news_at: news ? (news !== nw0.current.t || !nw0.current.at ? new Date().toISOString() : nw0.current.at) : null,
      move_to: catId === 'suggested' ? (f.moveTo || null) : null,
    };

    try {
      const existingInSupa = A.supaRes.find(s => s.name?.toLowerCase() === name.toLowerCase());
      const realId = f.id || existingInSupa?.id;
      // Baza hali tarjima ustunlarisiz bo'lsa (PGRST204) — ularsiz qayta yuboriladi
      const send = async (path: string, method: string) => {
        let r = await supa(path, method, payload, 'return=minimal');
        if (r && typeof r === 'object' && r.code === 'PGRST204' && /description_(ru|en)/.test(r.message || '')) {
          delete payload.description_ru; delete payload.description_en;
          r = await supa(path, method, payload, 'return=minimal');
        }
        // Bazada hali "Yangi" ustunlari yo'q bo'lsa — resurs belgisiz saqlanadi
        if (r && typeof r === 'object' && r.code === 'PGRST204' && /news/.test(r.message || '')) {
          ['news', 'news_ru', 'news_en', 'news_until', 'news_at'].forEach(k => delete payload[k]);
          r = await supa(path, method, payload, 'return=minimal');
          if (!(r && r.code)) toast('Resurs saqlandi, lekin "Yangi" belgisi uchun baza hali tayyor emas', 'fa-triangle-exclamation', true, true);
        }
        // move_to ustuni hali yo'q bo'lsa — usiz saqlanadi
        if (r && typeof r === 'object' && r.code === 'PGRST204' && /move_to/.test(r.message || '')) {
          delete payload.move_to;
          r = await supa(path, method, payload, 'return=minimal');
        }
        if (r && typeof r === 'object' && r.code && r.message) throw new Error(r.message);
      };
      if (realId) {
        await send(`/rest/v1/site_resources?id=eq.${realId}`, 'PATCH');
        toast("Resurs yangilandi ✅ Saytda 1–2 daqiqada ko'rinadi (ochiq sahifani yangilang)");
      } else {
        payload.created_at = new Date().toISOString();
        await send('/rest/v1/site_resources', 'POST');
        toast("Resurs saqlandi ✅ Saytda 1–2 daqiqada ko'rinadi (ochiq sahifani yangilang)");
      }
      // Shu nom avval o'chirilgan bo'lsa (deleted_resources) — sayt uni yashirib qo'yardi; qayta saqlangani uchun tiklanadi
      try { await supa(`/rest/v1/deleted_resources?name=ilike.${encodeURIComponent(name.replace(/[*%_]/g, ''))}`, 'DELETE', null, 'return=minimal'); }
      catch (e) { console.warn('[admin] deleted_resources tozalanmadi:', e.message); }

      close();
      // Taklifdan qo'shilgan bo'lsa — taklif avtomatik tasdiqlanadi. Pullik so'rov esa "kutmoqda" qoladi: to'lovdan keyin
      // "Homiylar" bo'limida "Saytga chiqarish" bosilganda tasdiqlanadi
      if (fromSugg.current) {
        const sid = fromSugg.current; fromSugg.current = null;
        const plan = A.sugg.find(x => String(x.id) === String(sid))?.plan;
        if (plan !== 'fast' && plan !== 'featured') await A.setSuggStatus(sid, 'approved');
      }
      await A.loadSupaResources();
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
  }

  const btnStyle: React.CSSProperties = { padding: '0 10px', borderRadius: 9, border: '1px solid var(--border2)', background: 'var(--card)', color: 'var(--muted)', cursor: 'pointer', fontSize: 11, whiteSpace: 'nowrap', transition: 'all .15s', fontFamily: 'inherit' };
  const hover = (c: string) => ({
    onMouseOver: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = c; },
    onMouseOut: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = 'var(--muted)'; },
  });

  return (
    <div className={'modal-bg' + (open ? ' open' : '')} id="resModal" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head"><div className="modal-title" id="resModalTitle">{title}</div><button className="modal-close" onClick={close}><i className="fa-solid fa-xmark" /></button></div>
        <div className="modal-body">
          <div className="field-row">
            <div className="field"><label>Resurs nomi <span style={{ color: 'var(--rose)' }}>*</span></label><input ref={nameRef} className="finp" id="resName" type="text" placeholder="Masalan: Payme" value={f.name} onChange={e => set('name', e.target.value)} /></div>
            <div className="field"><label>Kategoriya <span style={{ color: 'var(--rose)' }}>*</span></label>
              <select className="fsel" id="resCatId" value={f.catId} onChange={e => onCatChange(e.target.value)}>
                <option value="">Tanlang...</option>
                {A.cats.map(c => <option key={c.id} value={c.id}>{stripEmoji(c.title).substring(0, 36)}</option>)}
                {A.customCats.map(c => <option key={c.id} value={c.id}>{c.name.substring(0, 36)}</option>)}
                <option disabled>──────────</option>
                <option value="__new__">➕ Yangi kategoriya qo&apos;shish...</option>
              </select>
            </div>
          </div>
          {f.catId === 'suggested' ? <div className="field"><label>&quot;Yangi&quot; muddati tugagach qaysi bo&apos;limga ko&apos;chsin</label>
            <select className="fsel" id="resMoveTo" value={f.moveTo} onChange={e => set('moveTo', e.target.value)}>
              <option value="">Takliflarda qolsin</option>
              {A.cats.filter(c => c.id !== 'suggested' && c.id !== 'favorites').map(c => <option key={c.id} value={c.id}>{stripEmoji(c.title)}</option>)}
            </select></div> : null}
          <div className="field"><label>Veb sayt URL <span style={{ color: 'var(--rose)' }}>*</span></label><input className="finp" id="resUrl" type="url" placeholder="https://example.uz" value={f.url} onChange={e => set('url', e.target.value)} /></div>

          {/* LOGO TAHRIRLASH */}
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Logo / Ikonka</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
              <div id="logoPreviewWrap" style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(255,255,255,.06)', border: '1px solid var(--border2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                <img id="logoPreviewImg" src={previewSrc || undefined} alt="" style={{ width: 36, height: 36, objectFit: 'contain', display: showImg ? 'block' : 'none' }} onError={() => setImgErr(true)} />
                <div id="logoPreviewLetter" style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 900, color: '#fff', display: showImg ? 'none' : 'flex' }}>{showImg ? '' : letter}</div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input className="finp" id="resLogoUrl" type="url" placeholder="https://... (logo URL, ixtiyoriy)" style={{ flex: 1, fontSize: 11 }} value={f.logo} onChange={e => set('logo', e.target.value)} />
                  <button type="button" onClick={autoDetectLogo} title="Domendan avtomatik olish" style={btnStyle} {...hover('var(--text)')}>
                    <i className="fa-solid fa-wand-magic-sparkles" /> Auto
                  </button>
                  <button type="button" onClick={() => set('logo', '')} title="Logoni tozalash" style={{ ...btnStyle, padding: '0 9px', whiteSpace: undefined, fontFamily: undefined }} {...hover('var(--rose)')}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
                <div style={{ fontSize: 10, color: 'var(--muted)', lineHeight: 1.5 }}>
                  <b>Auto</b> — domendan Google favicon oladi &nbsp;|&nbsp; Yoki PNG/SVG URL kiriting &nbsp;|&nbsp; Bo&apos;sh qolsa avtomatik favicon ishlatiladi
                </div>
              </div>
            </div>
          </div>

          <div className="field"><label>Tavsif</label><textarea className="ftxt" id="resDesc" placeholder="Qisqacha tavsif..." value={f.desc} onChange={e => set('desc', e.target.value)} /></div>
          <div className="field-row">
            <div className="field"><label>Tavsif (ruscha)</label><textarea className="ftxt" id="resDescRu" rows={2} placeholder="Bo'sh qolsa — saqlashda avtomatik tarjima" value={f.ru} onChange={e => set('ru', e.target.value)} /></div>
            <div className="field"><label>Tavsif (inglizcha)</label><textarea className="ftxt" id="resDescEn" rows={2} placeholder="Bo'sh qolsa — saqlashda avtomatik tarjima" value={f.en} onChange={e => set('en', e.target.value)} /></div>
          </div>
          <div style={{ margin: '-8px 0 16px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" id="resTrBtn" disabled={trBusy} onClick={() => translateResDesc(true)} style={{ fontSize: 11, fontWeight: 700, padding: '6px 12px', borderRadius: 9, border: '1px solid var(--border2)', background: 'rgba(139,92,246,.15)', color: '#c4b5fd', cursor: 'pointer', opacity: trBusy ? 0.6 : undefined }}><i className="fa-solid fa-language" style={{ marginRight: 5 }} />Avtomatik tarjima</button>
            <span id="resTrNote" style={{ fontSize: 10, color: 'var(--muted)' }}>Saytning /ru/ va /en/ sahifalarida shu matn chiqadi. Tekshirib, kerak bo&apos;lsa tuzating.</span>
          </div>
          {/* "YANGI" BELGISI */}
          <div className="field" style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(16,185,129,.3)', background: 'rgba(16,185,129,.06)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><i className="fa-solid fa-bolt" style={{ color: 'var(--emerald)' }} /> &quot;Yangi&quot; belgisi <span style={{ fontWeight: 500, color: 'var(--muted)' }}>(ixtiyoriy)</span></label>
            <textarea className="ftxt" id="resNews" rows={2} maxLength={200} placeholder="Masalan: Akkauntni tiklash soddalashtirildi — telegram.org/restore" value={f.news} onChange={e => set('news', e.target.value)} />
            <div className="field-hint" style={{ marginTop: 4 }}>Muddat tugaguncha kartada &quot;Yangi&quot; belgisi va shu eslatma chiqadi, resurs o&apos;z kategoriyasida eng tepada turadi. {f.news.length}/200</div>
            {f.news.trim() ? <>
              <div className="field-row" style={{ marginTop: 10 }}>
                <div className="field"><label>Eslatma (ruscha)</label><textarea className="ftxt" rows={2} maxLength={240} placeholder="Bo'sh qolsa — saqlashda avtomatik tarjima" value={f.newsRu} onChange={e => set('newsRu', e.target.value)} /></div>
                <div className="field"><label>Eslatma (inglizcha)</label><textarea className="ftxt" rows={2} maxLength={240} placeholder="Bo'sh qolsa — saqlashda avtomatik tarjima" value={f.newsEn} onChange={e => set('newsEn', e.target.value)} /></div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, fontWeight: 700 }}>Muddat:</span>
                {[7, 14, 30].map(n => <button key={n} type="button" className={'filter-pill' + (f.newsUntil === dayPlus(n) ? ' active' : '')} onClick={() => set('newsUntil', dayPlus(n))}>{n} kun</button>)}
                <input className="finp" type="date" style={{ width: 150, fontSize: 11 }} min={dayPlus(0)} value={f.newsUntil} onChange={e => set('newsUntil', e.target.value)} aria-label="Oxirgi kun" />
                <button type="button" disabled={nwBusy} onClick={() => translateNews(true)} style={{ ...btnStyle, padding: '6px 10px', opacity: nwBusy ? 0.6 : undefined }}><i className="fa-solid fa-language" /> Tarjima</button>
                <button type="button" onClick={() => setF(x => ({ ...x, news: '', newsRu: '', newsEn: '', newsUntil: '' }))} style={{ ...btnStyle, padding: '6px 10px' }} {...hover('var(--rose)')}><i className="fa-solid fa-xmark" /> Belgini olib tashlash</button>
              </div>
              {f.newsUntil ? <div className="field-hint" style={{ marginTop: 6 }}>{f.newsUntil} kuni oxirigacha ko&apos;rinadi (Toshkent vaqti).</div> : null}
            </> : null}
          </div>

          <div className="field-row">
            <div className="field"><label>Android URL</label><input className="finp" id="resAndroid" type="url" placeholder="https://play.google.com/..." value={f.android} onChange={e => set('android', e.target.value)} /></div>
            <div className="field"><label>iOS URL</label><input className="finp" id="resIos" type="url" placeholder="https://apps.apple.com/..." value={f.ios} onChange={e => set('ios', e.target.value)} /></div>
          </div>
          <div className="field">
            <label>Teglar (Enter yoki vergul)</label>
            <div className="tag-inp-wrap" id="tagWrap" onClick={() => tagRef.current?.focus()}>
              {tags.map(t => <div key={t} className="tag-chip" data-tag={t}>{t}<button type="button" onClick={() => removeTag(t)}><i className="fa-solid fa-xmark" /></button></div>)}
              <input ref={tagRef} className="tag-inp" id="tagInput" placeholder="uz, bepul, web, mobil..." value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={onTagKey} onBlur={onTagBlur} />
            </div>
            <div className="field-hint">Mashhur: uz, bepul, pullik, web, mobil, ai, edu</div>
          </div>
          <div className="field" style={{ marginBottom: 0 }}><label>Qo&apos;shimcha</label><div className="fchk-wrap"><input type="checkbox" id="resVerified" checked={f.verified} onChange={e => set('verified', e.target.checked)} /><label htmlFor="resVerified">Tasdiqlangan ✓</label></div></div>
        </div>
        <div className="modal-footer">
          <button className="tb-btn" onClick={close}>Bekor qilish</button>
          <button className="tb-btn primary" onClick={saveResource}><i className="fa-solid fa-floppy-disk" /> <span id="resSaveTxt">{saveTxt}</span></button>
        </div>
      </div>
    </div>
  );
}
