// Sozlamalar: ulanishni tekshirish, JSON eksport / import, o'chirilgan resurslarni tiklash
'use client';
import { useRef, useState } from 'react';
import { useAdmin } from './ctx';
import { supa } from './lib';
import { confirm2, toast } from './ui';

const EXP: [string, string, boolean][] = [['expResources', 'Resurslar', true], ['expClicks', 'Kliklar', true], ['expSugg', 'Takliflar', true], ['expReports', 'Muammolar', true], ['expUsers', 'Foydalanuvchilar', false]];

export default function Settings(_: { visit: number }) {
  const A = useAdmin();
  const [exp, setExp] = useState<Record<string, boolean>>(Object.fromEntries(EXP.map(([k, , v]) => [k, v])));
  const [imp, setImp] = useState<{ st: 'spin' | 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function testConnection() {
    toast('Tekshirilmoqda...', 'fa-wifi spin', false);
    try {
      const r = await supa('/rest/v1/clicks?select=name&limit=1');
      if (Array.isArray(r)) toast('Ulanish muvaffaqiyatli! ✅');
      else toast("Javob noto'g'ri formatda", 'fa-circle-xmark', true, true);
    } catch (e) { toast("Ulanib bo'lmadi: " + e.message, 'fa-circle-xmark', true, true); }
  }

  function restoreHiddenResources() {
    // site_resources jadvalidan is_active=false bo'lganlarni topamiz
    const deactivated = A.supaRes.filter(sr => sr.is_active === false);
    if (!deactivated.length) { toast("O'chirilgan statik resurslar yo'q"); return; }
    const names = deactivated.map(r => r.name);
    confirm2(`${names.length} ta o'chirilgan resursni qaytarasizmi?`, names.slice(0, 6).join(', ') + (names.length > 6 ? '...' : ''), async () => {
      let ok = 0, fail = 0;
      for (const sr of deactivated) {
        try {
          await supa(`/rest/v1/site_resources?id=eq.${sr.id}`, 'PATCH', { is_active: true, updated_at: new Date().toISOString() }, 'return=minimal');
          ok++;
        } catch { fail++; }
      }
      toast(`${ok} ta resurs qaytarildi ✅${fail ? ' | ' + fail + ' ta xato' : ''} — Sahifani yangilang`);
      await A.loadSupaResources();
    }, true);
  }

  // ─── EKSPORT
  function exportData() {
    toast('Eksport qilinmoqda...', 'fa-file-arrow-down', false);
    try {
      const result: Record<string, unknown> = { version: '1.0', exported_at: new Date().toISOString(), source: 'elink.uz' };
      if (exp.expResources) result.site_resources = A.supaRes;
      if (exp.expClicks) result.clicks = A.clicks.concat([...A.guideViews].map(([slug, count]) => ({ name: 'qanday/' + slug, count })));
      if (exp.expSugg) result.suggestions = A.sugg;
      if (exp.expReports) result.reports = A.reports;
      if (exp.expUsers) result.users = A.users;
      const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `elink-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('Eksport muvaffaqiyatli! ✅');
    } catch (e) { toast('Eksport xatosi: ' + e.message, 'fa-circle-xmark', true, true); }
  }

  // ─── IMPORT: site_resources va clicks ga yoziladi, mavjudlari o'zgartirilmaydi
  async function importData(input: HTMLInputElement) {
    const file = input.files[0];
    if (!file) return;
    setImp({ st: 'spin', text: "Fayl o'qilmoqda..." });
    try {
      const data = JSON.parse(await file.text());
      if (!data.version || !data.exported_at) throw new Error("Noto'g'ri fayl formati");
      const counts = { resources: 0, clicks: 0, failed: 0 };
      if (Array.isArray(data.site_resources) && data.site_resources.length) {
        setImp({ st: 'spin', text: `Resurslar import qilinmoqda (${data.site_resources.length} ta)...` });
        for (const r of data.site_resources) {
          if (!r.name || !r.url) continue;
          try {
            await supa('/rest/v1/site_resources', 'POST', {
              name: r.name, url: r.url,
              description: r.description || null, category_id: r.category_id || null, tags: r.tags || [],
              android: r.android || null, ios: r.ios || null, logo_url: r.logo_url || null,
              verified: r.verified ?? true, is_active: r.is_active ?? true,
              created_at: r.created_at || new Date().toISOString(), updated_at: new Date().toISOString(),
            }, 'return=minimal,resolution=ignore-duplicates');
            counts.resources++;
          } catch { counts.failed++; }
        }
      }
      if (Array.isArray(data.clicks) && data.clicks.length) {
        setImp({ st: 'spin', text: `Kliklar import qilinmoqda (${data.clicks.length} ta)...` });
        for (const c of data.clicks) {
          if (!c.name || !c.count) continue;
          try {
            await supa('/rest/v1/clicks', 'POST', { name: c.name, count: c.count }, 'return=minimal,resolution=ignore-duplicates');
            counts.clicks++;
          } catch { counts.failed++; }
        }
      }
      const summary = [
        counts.resources ? `${counts.resources} ta resurs` : '',
        counts.clicks ? `${counts.clicks} ta klik` : '',
        counts.failed ? `${counts.failed} ta xato` : '',
      ].filter(Boolean).join(' | ');
      setImp({ st: 'ok', text: `Import tugadi: ${summary}` });
      toast('Import muvaffaqiyatli! ✅');
      await Promise.all([A.loadSupaResources(), A.loadClicks()]);
    } catch (e) {
      setImp({ st: 'err', text: `Xato: ${e.message}` });
      toast('Import xatosi: ' + e.message, 'fa-circle-xmark', true, true);
    }
    input.value = '';
  }

  const chk = { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text)', cursor: 'pointer', userSelect: 'none' } as const;
  const impIco = imp?.st === 'spin' ? <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 6 }} />
    : imp?.st === 'ok' ? <i className="fa-solid fa-circle-check" style={{ color: 'var(--emerald)', marginRight: 6 }} />
    : <i className="fa-solid fa-circle-xmark" style={{ color: 'var(--rose)', marginRight: 6 }} />;

  return (
    <>
      <div className="page-header"><h2>⚙️ Sozlamalar</h2><p>Admin panel konfiguratsiyasi</p></div>
      <div style={{ maxWidth: 540, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="panel">
          <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-shield-halved" /> Ulanish va xavfsizlik</div></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5, lineHeight: 1.65, color: 'var(--muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(16,185,129,.08)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 10, padding: '10px 14px' }}>
              <i className="fa-solid fa-circle-check" style={{ color: 'var(--emerald)', fontSize: 14, flexShrink: 0 }} />
              <div><div style={{ fontSize: 12, fontWeight: 800, color: 'var(--emerald)' }}>Baza faqat server orqali</div>
                <div style={{ fontSize: 11, marginTop: 2 }}>Baza o&apos;z serverimizda (Postgres + PostgREST). Kalitlar server .env faylida saqlanadi va brauzerga hech qachon yuborilmaydi.</div></div>
            </div>
            <p style={{ margin: 0 }}><b style={{ color: 'var(--text)' }}>Parolni o&apos;zgartirish:</b> serverdagi <code>projects/elink/.env</code> faylida <code>ADMIN_PASS</code> qiymatini yangilang va elink&apos;ni qayta ishga tushiring. Kirish sessiyasi 12 soat amal qiladi.</p>
            <button className="tb-btn" onClick={testConnection} style={{ justifyContent: 'center', padding: 10 }}><i className="fa-solid fa-wifi" /> Ulanishni tekshirish</button>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><div className="panel-title"><i className="fa-solid fa-file-export" style={{ color: 'var(--violet)' }} /> Ma&apos;lumotlar — Eksport / Import</div></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.7 }}>
              Barcha resurslar, kliklar, takliflar va boshqa ma&apos;lumotlarni JSON formatida yuklab oling. Yangi bazaga ko&apos;chirishda import qiling.
            </p>

            {/* EKSPORT */}
            <div style={{ background: 'rgba(139,92,246,.07)', border: '1px solid rgba(139,92,246,.2)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--violet)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="fa-solid fa-file-arrow-down" /> Eksport
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                {EXP.map(([k, l]) => (
                  <label key={k} style={chk}>
                    <input type="checkbox" id={k} checked={exp[k]} onChange={e => setExp(x => ({ ...x, [k]: e.target.checked }))} style={{ accentColor: 'var(--violet)', width: 14, height: 14 }} /> {l}
                  </label>
                ))}
              </div>
              <button className="tb-btn primary" onClick={exportData} style={{ gap: 8 }}>
                <i className="fa-solid fa-file-arrow-down" /> JSON yuklab olish
              </button>
            </div>

            {/* IMPORT */}
            <div style={{ background: 'rgba(16,185,129,.06)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--emerald)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="fa-solid fa-file-arrow-up" /> Import
              </div>
              <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12, lineHeight: 1.6 }}>
                Eksport qilingan JSON faylni yuklang. <b style={{ color: 'var(--text)' }}>site_resources</b> va <b style={{ color: 'var(--text)' }}>clicks</b> jadvallariga yoziladi. Mavjud yozuvlar o&apos;zgartirilmaydi.
              </p>
              <input type="file" id="importFile" ref={fileRef} accept=".json" style={{ display: 'none' }} onChange={e => importData(e.currentTarget)} />
              <button className="tb-btn" onClick={() => fileRef.current?.click()} style={{ borderColor: 'rgba(16,185,129,.4)', color: 'var(--emerald)' }}>
                <i className="fa-solid fa-folder-open" /> JSON fayl tanlash
              </button>
              <div id="importStatus" style={{ display: imp ? 'block' : 'none', marginTop: 12, fontSize: 11, color: 'var(--muted)', lineHeight: 1.7, background: 'rgba(255,255,255,.04)', borderRadius: 8, padding: '10px 13px' }}>
                {imp && <>{impIco}{imp.text}</>}
              </div>
            </div>

            {/* O'CHIRILGAN RESURSLARNI QAYTARISH */}
            <div style={{ background: 'rgba(14,165,233,.06)', border: '1px solid rgba(14,165,233,.2)', borderRadius: 12, padding: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--sky)', marginBottom: 3 }}><i className="fa-solid fa-eye mr-1" /> O&apos;chirilgan resurslarni qaytarish</div>
                <div style={{ fontSize: 10, color: 'var(--muted)' }}>Admin paneldan o&apos;chirilgan statik resurslarni tiklaydi</div>
              </div>
              <button className="act-btn resolve" style={{ fontSize: 11, padding: '7px 14px', whiteSpace: 'nowrap' }} onClick={restoreHiddenResources}>
                <i className="fa-solid fa-rotate-left" /> Tiklash
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
