// Ulashilgan ro'yxatni tahrirlash (2026-12-17): havola (share-<kod>) o'zgarmaydi, statistika resurs nomi bo'yicha
// yangi o'ringa ko'chadi (lib/server/shared-list.ts). "Shu brauzerda tahrirlash" — saytning o'zida (papka → Ulashish)
// shu havolani yangilash uchun kalit beradi; kalit faqat shu brauzerda (lh_my_shares_v2, sayt bilan bir xil manba).
'use client';
import { useEffect, useMemo, useState } from 'react';
import { adminGrantSharedEdit, adminUpdateSharedList } from '@/lib/actions/admin';
import { useAdmin } from './ctx';
import { getDomain, supa } from './lib';
import { confirm2, toast } from './ui';

type LItem = { n: string; u?: string; d?: string; t?: string[]; logoUrl?: string; [k: string]: unknown };
const MAX_ITEMS = 500;
const HIST_KEY = 'lh_my_shares_v2';

function rememberKey(code: string, key: string, title: string, count: number) {
  try {
    const url = 'https://elink.uz/share-' + code;
    const hist = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
    const list = Array.isArray(hist) ? hist : [];
    const old = list.find((h: { url?: string }) => h && h.url === url) || {};
    const next = [{ ...old, url, title, code, ts: Date.now(), count, key }, ...list.filter((h: { url?: string }) => h && h.url !== url)];
    localStorage.setItem(HIST_KEY, JSON.stringify(next.slice(0, 30)));
    return true;
  } catch { return false; }
}

export default function SharedListEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const A = useAdmin();
  const [orig, setOrig] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [items, setItems] = useState<LItem[]>([]);
  const [q, setQ] = useState('');
  const [cName, setCName] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    supa('/rest/v1/shared_lists?id=eq.' + id + '&select=data').then(rows => {
      const raw = Array.isArray(rows) && rows[0] ? rows[0].data : null;
      const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!d || !Array.isArray(d.items)) { setErr("Ro'yxat topilmadi"); return; }
      setOrig(d); setTitle(String(d.title || '')); setAuthor(String(d.a || '')); setItems(d.items);
    }).catch(e => setErr(e.message));
  }, [id]);

  const have = useMemo(() => new Set(items.map(i => String(i.n).trim().toLowerCase())), [items]);
  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return A.allStatic.filter(r => r.n && (String(r.n).toLowerCase().includes(s) || String(r.u || '').toLowerCase().includes(s)))
      .filter((r, i, arr) => arr.findIndex(x => x.n === r.n) === i).slice(0, 8);
  }, [q, A.allStatic]);

  const change = (f: (x: LItem[]) => LItem[]) => { setItems(f); setDirty(true); };
  const move = (i: number, d: number) => change(x => { const j = i + d; if (j < 0 || j >= x.length) return x; const y = x.slice(); [y[i], y[j]] = [y[j], y[i]]; return y; });
  const remove = (i: number) => change(x => x.filter((_, k) => k !== i));
  const addCat = (r: any) => {
    if (have.has(String(r.n).trim().toLowerCase())) { toast("Bu resurs ro'yxatda bor"); return; }
    if (items.length >= MAX_ITEMS) return;
    const logo = r.logoUrl || r.logo_url || '';
    change(x => [...x, { n: r.n, u: r.u || '', ...(r.d ? { d: r.d } : {}), ...(r.t && r.t.length ? { t: r.t } : {}), ...(logo ? { logoUrl: logo } : {}) }]);
    setQ('');
  };
  const addCustom = () => {
    const n = cName.trim(), u = cUrl.trim();
    if (!n || !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u)) { toast('Nom va to\'g\'ri havola (https://...) kiriting', 'fa-circle-xmark', true, true); return; }
    if (have.has(n.toLowerCase())) { toast("Bu nomdagi resurs ro'yxatda bor"); return; }
    change(x => [...x, { n, u, c: 1 }]);
    setCName(''); setCUrl('');
  };

  async function save() {
    if (!orig || !items.length) { toast("Ro'yxat bo'sh bo'lmasin", 'fa-circle-xmark', true, true); return; }
    setBusy(true);
    const tt = title.trim() || "Mening tavsiyalarim";
    const a = author.trim();
    const data = { ...orig, title: tt.slice(0, 40), items } as Record<string, unknown>;
    if (a) data.a = a.slice(0, 30); else delete data.a;
    try {
      const r = await adminUpdateSharedList(id, JSON.stringify(data));
      if (!r.ok) throw new Error(r.error === 'missing' ? "Ro'yxat topilmadi" : 'Saqlanmadi (' + (r.error || 'xato') + ')');
      toast("Ro'yxat yangilandi — havola o'zgarmadi ✅");
      setDirty(false);
      await A.loadSharedLists(true);
      onClose();
    } catch (e) { toast('Xato: ' + (e as Error).message, 'fa-circle-xmark', true, true); }
    setBusy(false);
  }

  function grant() {
    confirm2("Shu brauzerga tahrirlash huquqi berilsinmi?",
      "Keyin saytning o'zida (Shaxsiy ro'yxat → papka → Ulashish) shu havolani yangilay olasiz. Boshqa brauzerga avval berilgan huquq bekor bo'ladi.",
      async () => {
        const r = await adminGrantSharedEdit(id);
        if (!r.ok || !r.key) { toast('Xato: ' + (r.error || 'berilmadi'), 'fa-circle-xmark', true, true); return; }
        if (rememberKey(id, r.key, title.trim() || String(orig?.title || ''), items.length)) toast('Endi shu brauzerda saytning o\'zidan yangilay olasiz ✅');
        else toast("Brauzer xotirasiga yozib bo'lmadi", 'fa-circle-xmark', true, true);
      }, true, 'Ha, berish');
  }

  const close = () => {
    if (dirty) confirm2("Saqlanmagan o'zgarishlar bor", 'Oyna yopilsa, ular yo\'qoladi.', onClose, false, 'Ha, yopish');
    else onClose();
  };

  return (
    <div className="modal-bg open" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title"><i className="fa-solid fa-pen" style={{ marginRight: 6 }} />Ro&apos;yxatni tahrirlash · <span style={{ color: 'var(--muted)', fontWeight: 600 }}>share-{id}</span></div>
          <button className="modal-close" onClick={close}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="modal-body">
          {err ? <div style={{ color: 'var(--rose)' }}>{err}</div> : !orig ? <div style={{ color: 'var(--muted)' }}><i className="fa-solid fa-spinner fa-spin" /> Yuklanmoqda...</div> : <>
            <div className="field-hint" style={{ marginTop: -8, marginBottom: 14 }}>
              <i className="fa-solid fa-link" /> Havola o&apos;zgarmaydi. Ko&apos;rishlar va saqlashlar soni saqlanadi; har resursning kliklari o&apos;zida qoladi, olib tashlangan resursning kliklari o&apos;chadi.
            </div>
            <div className="field-row">
              <div className="field"><label>Ro&apos;yxat nomi</label><input className="finp" maxLength={40} value={title} onChange={e => { setTitle(e.target.value); setDirty(true); }} /></div>
              <div className="field"><label>Muallif (ixtiyoriy)</label><input className="finp" maxLength={30} value={author} onChange={e => { setAuthor(e.target.value); setDirty(true); }} /></div>
            </div>

            <div className="field">
              <label>Katalogdan qo&apos;shish</label>
              <input className="finp" placeholder="Resurs nomi yoki sayt..." value={q} onChange={e => setQ(e.target.value)} />
              {found.length ? <div className="sle-found">{found.map(r => {
                const inList = have.has(String(r.n).trim().toLowerCase());
                return (
                  <button key={r.n} type="button" disabled={inList} onClick={() => addCat(r)}>
                    <i className={'fa-solid ' + (inList ? 'fa-check' : 'fa-plus')} /> <b>{r.n}</b> <span>{getDomain(r.u || '')}</span>
                  </button>
                );
              })}</div> : null}
            </div>
            <div className="field">
              <label>Katalogda yo&apos;q sayt</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="finp" placeholder="Nomi" value={cName} onChange={e => setCName(e.target.value)} style={{ flex: 1 }} />
                <input className="finp" placeholder="https://..." value={cUrl} onChange={e => setCUrl(e.target.value)} style={{ flex: 1.4 }} />
                <button className="tb-btn" type="button" onClick={addCustom}><i className="fa-solid fa-plus" /></button>
              </div>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Resurslar ({items.length})</label>
              <div className="sle-list">{items.map((it, i) => (
                <div key={i + '|' + it.n} className="sle-row">
                  <span className="sle-n">{i + 1}</span>
                  <span className="sle-mid"><b>{it.n}</b><span>{getDomain(String(it.u || ''))}</span></span>
                  <button type="button" title="Yuqoriga" disabled={!i} onClick={() => move(i, -1)}><i className="fa-solid fa-arrow-up" /></button>
                  <button type="button" title="Pastga" disabled={i === items.length - 1} onClick={() => move(i, 1)}><i className="fa-solid fa-arrow-down" /></button>
                  <button type="button" title="Olib tashlash" className="del" onClick={() => remove(i)}><i className="fa-solid fa-xmark" /></button>
                </div>
              ))}</div>
            </div>
          </>}
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button className="tb-btn" onClick={grant} disabled={!orig} title="Saytning o'zida (papka → Ulashish) shu havolani yangilash uchun">
            <i className="fa-solid fa-key" /> Shu brauzerda tahrirlash
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="tb-btn" onClick={close}>Bekor qilish</button>
            <button className="tb-btn primary" onClick={save} disabled={busy || !orig || !dirty}>
              {busy ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-floppy-disk" />} Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
