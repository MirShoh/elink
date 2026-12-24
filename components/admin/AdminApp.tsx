// Admin panel ilovasi (asl pentester.html + pentester.js): kirish, yon menyu, bo'limlar, umumiy ma'lumot yuklash
'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Category } from '@/lib/types';
import { AdminCtx, type Admin } from './ctx';
import { logout, missKey, missText, repOpen, supa } from './lib';
import { ConfirmDialog, Toast, toast } from './ui';
import Login from './Login';
import Overview from './Overview';
import Resources from './Resources';
import ResourceModal from './ResourceModal';
import Clicks from './Clicks';
import SharedLists from './SharedLists';
import Sections from './Sections';
import Suggestions from './Suggestions';
import Sponsors from './Sponsors';
import Reports from './Reports';
import Searches from './Searches';
import Guides from './Guides';
import Users from './Users';
import CustomResources from './CustomResources';
import LinkChecks from './LinkChecks';
import Settings from './Settings';
import Infarkt from './Infarkt';
import TestSiteBanner from './TestSiteBanner';

const TAB_TITLES: Record<string, string> = {
  overview: '📊 Umumiy statistika',
  resources: '📦 Resurslar boshqaruvi',
  clicks: '🖱️ Kliklar statistikasi',
  sections: "📑 Bo'limlar hisoboti",
  suggestions: '💡 Resurs takliflari',
  sponsors: '💰 Homiylar (pullik joylashuv)',
  reports: '⚠️ Muammo bildirish',
  guides: "📘 Qo'llanmalar",
  searches: '🔍 Topilmagan qidiruvlar',
  users: '👥 Foydalanuvchilar',
  custom: '📁 Shaxsiy resurslar',
  links: '🔗 Havolalar tekshiruvi',
  lists: "🔗 Ulashilgan ro'yxatlar",
  infarkt: '❤️ Infarkt oʻyini',
  settings: '⚙️ Sozlamalar',
};

// Bo'lim komponentlari (visit — shu bo'limga har o'tishda oshadi: asl switchTab qayta chizardi)
const PANELS: Record<string, React.ComponentType<{ visit: number }>> = {
  overview: Overview, resources: Resources, clicks: Clicks, lists: SharedLists, sections: Sections,
  suggestions: Suggestions, sponsors: Sponsors, reports: Reports, searches: Searches, guides: Guides, users: Users, custom: CustomResources, links: LinkChecks, infarkt: Infarkt, settings: Settings,
};
const ORDER = ['overview', 'resources', 'clicks', 'lists', 'links', 'sections', 'suggestions', 'sponsors', 'reports', 'searches', 'guides', 'users', 'custom', 'infarkt', 'settings'];

const NAV: (string | [string, string, string, string?])[] = [
  'Asosiy',
  ['overview', 'fa-chart-pie', 'Umumiy statistika'],
  'Resurslar',
  ['resources', 'fa-layer-group', 'Resurslar boshqaruvi'],
  ['clicks', 'fa-arrow-pointer', 'Kliklar statistikasi'],
  ['sections', 'fa-table-list', "Bo'limlar hisoboti"],
  ['lists', 'fa-share-nodes', "Ulashilgan ro'yxatlar"],
  ['links', 'fa-link-slash', 'Havolalar tekshiruvi'],
  'Murojaat',
  ['suggestions', 'fa-lightbulb', 'Takliflar', 'sugBadge'],
  ['sponsors', 'fa-sack-dollar', 'Homiylar', 'spBadge'],
  ['searches', 'fa-magnifying-glass-minus', 'Topilmagan qidiruvlar', 'srBadge'],
  ['reports', 'fa-triangle-exclamation', 'Muammolar', 'repBadge'],
  'Foydalanuvchilar',
  ['guides', 'fa-book-open', "Qo'llanmalar", 'gdBadge'],
  ['users', 'fa-users', 'Foydalanuvchilar'],
  ['custom', 'fa-folder-open', 'Shaxsiy resurslar'],
  ['infarkt', 'fa-heart-pulse', 'Infarkt oʻyini'],
  'Tizim',
  ['settings', 'fa-gear', 'Sozlamalar'],
];

export default function AdminApp({ data: initialData, authed: sessionOk }: { data: Category[]; authed: boolean }) {
  const [authed, setAuthed] = useState(false);
  const [data, setData] = useState<Category[]>(initialData || []);
  const [clicks, setClicks] = useState<any[]>([]);
  const [guideViews, setGuideViews] = useState<Map<string, number>>(new Map());
  const [siteStats, setSiteStats] = useState<Admin['siteStats']>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [sugg, setSugg] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [supaRes, setSupaRes] = useState<any[]>([]);
  const [guideFb, setGuideFb] = useState<any[]>([]);
  const [guideList, setGuideList] = useState<any[]>([]);
  const [missRows, setMissRows] = useState<any[]>([]);
  const [ready, setReady] = useState(false);
  const [conn, setConn] = useState<boolean | null>(null);
  const [light, setLight] = useState(false);
  const [customCats, setCustomCats] = useState<{ id: string; name: string }[]>([]);
  const [ls, setLs] = useState<Admin['ls']>({ lists: [], daily: [], error: null, loaded: 0 });
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState('overview');
  const [visits, setVisits] = useState<Record<string, number>>({ overview: 1 });
  const [sbOpen, setSbOpen] = useState(false);
  const [clock, setClock] = useState('');
  const [modalReq, setModalReq] = useState<{ n: number; data: any }>({ n: 0, data: null });
  const started = useRef(false);
  const lsRef = useRef(ls); lsRef.current = ls;

  // ── Ma'lumot yuklash (asl loadX funksiyalari)
  const loadClicks = useCallback(async () => {
    try {
      const r = await supa('/rest/v1/clicks?select=name,count&order=count.desc&limit=2000');
      // "qanday/<slug>" — qo'llanmalarning ko'rishlar soni; resurs kliklari bilan aralashmasin
      if (Array.isArray(r)) {
        const pos = r.filter(x => x.count > 0);
        setClicks(pos.filter(x => !String(x.name || '').startsWith('qanday/')));
        setGuideViews(new Map(pos.filter(x => String(x.name || '').startsWith('qanday/')).map(x => [x.name.slice(7), x.count])));
      }
    } catch (e) { console.warn('[clicks]', e.message); }
  }, []);

  // Tashriflar: sayt vidjeti ishlatadigan RPC lar (bugun/jami va hozir onlayn)
  const loadSiteStats = useCallback(async () => {
    try {
      const [st, on] = await Promise.all([
        supa('/rest/v1/rpc/get_site_stats', 'POST', {}),
        supa('/rest/v1/rpc/get_online_count', 'POST', {}),
      ]);
      const o = Array.isArray(on) ? on[0] : on;
      setSiteStats({ today: st?.today ?? null, total: st?.total ?? null,
        online: typeof o === 'number' ? o : (o?.count ?? o?.online ?? null) });
    } catch (e) { console.warn('[stats]', e.message); }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      // user_data jadvalida faqat updated_at bor (created_at / last_seen ustunlari yo'q — eski so'rov xato berib, ro'yxat
      // bo'sh qolardi). "So'nggi faollik" = oxirgi yangilanish; "Ro'yxatga olingan" ma'lumoti yo'q → "—"
      const r = await supa('/rest/v1/user_data?select=user_id,favorites,custom_apps,updated_at&order=updated_at.desc.nullslast&limit=1000');
      if (Array.isArray(r)) setUsers(r.map((u: Record<string, unknown>) => ({ ...u, last_seen: u.updated_at })));
    } catch (e) { console.warn('[users]', e.message); }
  }, []);

  const loadSugg = useCallback(async () => {
    try {
      const r = await supa('/rest/v1/suggestions?select=*&order=created_at.desc&limit=500');
      if (Array.isArray(r)) setSugg(r);
    } catch (e) { console.warn('[sugg]', e.message); }
  }, []);

  const loadReports = useCallback(async () => {
    try {
      // Qo'llanma baholari va Yordamchi savollari "Qo'llanmalar" bo'limida — bu yerda faqat resurslar bo'yicha muammolar
      const r = await supa('/rest/v1/reports?select=*&or=(site_name.is.null,and(site_name.not.like.qanday/*,site_name.neq.Yordamchi,site_name.neq.Qidiruv))&order=created_at.desc&limit=1000');
      if (Array.isArray(r)) setReports(r);
    } catch (e) { console.warn('[reports]', e.message); }
  }, []);

  // Topilmagan qidiruvlar: reports jadvalidagi site_name = "Qidiruv" (katalog) va "Yordamchi" yozuvlari
  const loadSearches = useCallback(async () => {
    try {
      const r = await supa('/rest/v1/reports?select=id,site_name,site_url,reason,created_at,status&site_name=in.(Qidiruv,Yordamchi)&order=created_at.desc&limit=5000');
      if (Array.isArray(r)) setMissRows(r.filter(x => x.status !== 'resolved'));
    } catch (e) { console.warn('[searches]', e.message); }
  }, []);

  // Qo'llanma baholari (site_name = "qanday/<slug>") va Yordamchi topa olmagan savollar
  const loadGuideFb = useCallback(async () => {
    try {
      const [r, list] = await Promise.all([
        supa('/rest/v1/reports?select=site_name,reason,created_at&or=(site_name.like.qanday/*,site_name.eq.Yordamchi)&order=created_at.desc&limit=3000'),
        fetch('/qanday.json?qoralama=1').then(x => x.ok ? x.json() : []).catch(() => []),
      ]);
      if (Array.isArray(r)) setGuideFb(r);
      if (Array.isArray(list)) setGuideList(list);
    } catch (e) { console.warn('[guides]', e.message); }
  }, []);

  const loadSupaResources = useCallback(async () => {
    try {
      const r = await supa('/rest/v1/site_resources?select=*&order=created_at.desc');
      if (Array.isArray(r)) setSupaRes(r);
    } catch { setSupaRes([]); }
  }, []);

  // Ulashilgan ro'yxatlar: shared_lists (views, item_clicks, saves) + shared_list_clicks_daily (1 daqiqa kesh)
  const loadSharedLists = useCallback(async (force?: boolean) => {
    const cur = lsRef.current;
    if (!force && Date.now() - cur.loaded < 60000 && cur.lists.length) return;
    try {
      const [rows, daily] = await Promise.all([
        supa('/rest/v1/shared_lists?select=id,data,views,item_clicks,saves,created_at&order=created_at.desc&limit=2000'),
        supa('/rest/v1/shared_list_clicks_daily?select=day,list_id,idx,src,count&order=day.asc&limit=100000'),
      ]);
      const lists = (Array.isArray(rows) ? rows : []).map(r => {
        let d: any = {};
        try { d = typeof r.data === 'string' ? JSON.parse(r.data) : (r.data || {}); } catch {}
        const items = Array.isArray(d.items) ? d.items : [];
        const ic = r.item_clicks && typeof r.item_clicks === 'object' ? r.item_clicks : {};
        const opens = Object.values(ic).reduce((s: number, n: any) => s + (+n || 0), 0) as number;
        return {
          id: r.id, title: String(d.title || "Nomsiz ro'yxat").slice(0, 100), author: String(d.a || d.author || '').slice(0, 40),
          folder: d.k === 'folder', items, ic, opens, views: r.views || 0, saves: r.saves || 0,
          created: r.created_at, conv: r.views ? opens / r.views : 0,
        };
      });
      setLs({ lists, daily: Array.isArray(daily) ? daily : [], error: null, loaded: Date.now() });
    } catch (e) {
      setLs(x => ({ ...x, error: e.message }));
    }
  }, []);

  const loadAll = useCallback(() => Promise.all([
    loadClicks(), loadUsers(), loadSugg(), loadReports(), loadSupaResources(), loadGuideFb(), loadSiteStats(), loadSearches(),
  ]), [loadClicks, loadUsers, loadSugg, loadReports, loadSupaResources, loadGuideFb, loadSiteStats, loadSearches]);

  // ── Ishga tushirish (asl initApp)
  const initApp = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    const tick = () => {
      const now = new Date();
      setClock(now.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
        '  ' + now.toLocaleDateString('uz', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    };
    tick();
    setInterval(tick, 1000);
    let ok = false;
    try { ok = Array.isArray(await supa('/rest/v1/clicks?select=name&limit=1')); } catch { ok = false; }
    setConn(ok);
    await loadAll();
    setReady(true);
  }, [loadAll]);

  useEffect(() => {
    setLight(document.documentElement.classList.contains('light'));
    // Sessiya (httpOnly cookie) server tomonida tekshirildi
    if (sessionOk) { setAuthed(true); initApp(); }
  }, [initApp, sessionOk]);

  useEffect(() => { document.body.classList.toggle('sb-open', sbOpen); }, [sbOpen]);

  const onLogin = useCallback(() => { setAuthed(true); initApp(); }, [initApp]);

  // Bot xabaridagi havola: /pentester#sponsors yoki #suggestions — kirgandan keyin shu bo'lim ochiladi
  useEffect(() => {
    if (!authed) return;
    const go = () => { const h = location.hash.slice(1); if (h && PANELS[h]) { setTab(h); setVisits(v => ({ ...v, [h]: (v[h] || 0) + 1 })); } };
    go(); window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, [authed]);

  const switchTab = useCallback((id: string) => {
    setTab(id);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    setVisits(v => ({ ...v, [id]: (v[id] || 0) + 1 }));
    setSbOpen(false);
  }, []);

  const toggleTheme = () => {
    const l = !document.documentElement.classList.contains('light');
    document.documentElement.classList.toggle('light', l);
    try { localStorage.setItem('adm_theme', l ? 'light' : 'dark'); } catch {}
    setLight(l);
    setSbOpen(false);
  };

  const refreshAll = async () => {
    toast('Yangilanmoqda...', 'fa-rotate-right spin', false);
    await loadAll();
    if (tab === 'sections') setRefreshKey(k => k + 1);
    toast('Yangilandi! ✅');
  };

  const setSuggStatus = useCallback(async (id: any, status: string) => {
    try {
      await supa(`/rest/v1/suggestions?id=eq.${id}`, 'PATCH', { status }, 'return=minimal');
      setSugg(list => list.map(s => s.id === id ? { ...s, status } : s));
      toast(status === 'approved' ? 'Tasdiqlandi ✅' : 'Rad etildi');
    } catch (e) { toast('Xato: ' + e.message, 'fa-circle-xmark', true, true); }
  }, []);

  // ── Hosila qiymatlar
  const cats = useMemo(() => data.filter(c => c.id !== 'my_apps'), [data]);
  const allStatic = useMemo(() => data.flatMap(cat => (cat.items || []).map(item => ({ ...item, _catId: cat.id, _catTitle: cat.title }))), [data]);
  const clickMap = useMemo(() => {
    const m = new Map<string, number>();
    clicks.forEach(c => { if (!m.has(c.name)) m.set(c.name, c.count); });
    return m;
  }, [clicks]);
  const clickCount = useCallback((name: string) => clickMap.get(name) || 0, [clickMap]);

  const ctx: Admin = useMemo(() => ({
    data, cats, allStatic, clicks, clickCount,
    guideViews, siteStats, users, sugg, reports, supaRes, guideFb, guideList, missRows, ready, light,
    // Diagramma ranglari joriy rejimga qarab
    ct: () => light
      ? { strong: '#1e293b', label: '#334155', grid: 'rgba(15,23,42,.06)', bg2: '#ffffff' }
      : { strong: '#e2e8f0', label: '#cbd5e1', grid: 'rgba(255,255,255,.04)', bg2: '#0d1225' },
    customCats, addCustomCat: c => setCustomCats(x => [...x, c]),
    setData, setClicks, setUsers, setSugg, setReports, setMissRows,
    loadSupaResources, loadClicks, setSuggStatus,
    openResModal: (d?: any) => setModalReq(r => ({ n: r.n + 1, data: d ?? null })),
    switchTab, ls, loadSharedLists, refreshKey,
  }), [data, cats, allStatic, clicks, clickCount, guideViews, siteStats, users, sugg, reports, supaRes, guideFb, guideList, missRows,
    ready, light, customCats, loadSupaResources, loadClicks, setSuggStatus, switchTab, ls, loadSharedLists, refreshKey]);

  // Yon menyu belgilari
  const badges = useMemo(() => {
    const week = Date.now() - 7 * 864e5;
    return {
      sugBadge: ready ? sugg.filter(s => !s.status || s.status === 'pending').length : 0,
      spBadge: ready ? sugg.filter(s => (s.plan === 'fast' || s.plan === 'featured') && (!s.status || s.status === 'pending')).length : 0,
      repBadge: ready ? reports.filter(repOpen).length : 0,
      srBadge: new Set(missRows.filter(x => new Date(x.created_at).getTime() > week).map(x => missKey(missText(x)))).size,
      gdBadge: guideFb.filter(r => /yo'q|eskirgan/i.test(r.reason || '') && Date.now() - new Date(r.created_at).getTime() < 7 * 864e5).length,
    };
  }, [ready, sugg, reports, missRows, guideFb]);

  return (
    <AdminCtx.Provider value={ctx}>
      <TestSiteBanner />
      <Login hidden={authed} onLogin={onLogin} />

      <div id="appWrap" style={{ display: authed ? 'flex' : 'none', flex: 1, overflow: 'hidden' }}>
        <div className="sb-shade" onClick={() => setSbOpen(false)} />
        <aside id="sidebar">
          <div className="sb-top">
            <div className="sb-brand">
              <div className="sb-brand-ico"><img src="/images/eLink_Logo.png" alt="eLink" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 11 }} /></div>
              <div><div className="sb-brand-name">eLink</div><div className="sb-brand-tag">Admin</div></div>
            </div>
          </div>
          <nav className="sb-nav">
            {NAV.map(n => typeof n === 'string'
              ? <div key={n} className="sb-section">{n}</div>
              : (
                <button key={n[0]} className={'nav-item' + (tab === n[0] ? ' active' : '')} data-tab={n[0]} onClick={() => switchTab(n[0])}>
                  <i className={'ni-ico fa-solid ' + n[1]} /> {n[2]}
                  {n[3] && <> <span className="ni-badge" id={n[3]} style={{ display: badges[n[3]] ? undefined : 'none' }}>{badges[n[3]]}</span></>}
                </button>
              ))}
          </nav>
          <div className="sb-bottom">
            <div className="sb-status">
              <div className="sb-status-dot" style={conn === false ? { background: 'var(--rose)', animation: 'none' } : undefined} />
              <span className="sb-status-txt" id="connStatus" style={conn === false ? { color: 'var(--rose)' } : undefined}>
                {conn === null ? 'Ulanmoqda...' : conn ? 'Baza ulangan' : 'Baza ulanmagan'}
              </span>
            </div>
            <div className="sb-user" onClick={logout}>
              <div className="sb-avatar"><i className="fa-solid fa-user-shield" /></div>
              <div><div className="sb-user-name" id="sbUsername">Admin</div><div className="sb-user-role">Super Admin</div></div>
              <i className="sb-logout fa-solid fa-arrow-right-from-bracket" />
            </div>
          </div>
        </aside>

        <div id="main">
          <div className="topbar">
            <button className="tb-menu" id="tbMenu" onClick={() => setSbOpen(o => !o)} aria-label="Menyu" aria-expanded={sbOpen}><i className="fa-solid fa-bars" /></button>
            <div className="tb-title" id="tbTitle">{TAB_TITLES[tab] || tab}</div>
            <div className="tb-right">
              <span className="tb-time" id="tbTime">{clock}</span>
              <button className="tb-btn" id="themeBtn" onClick={toggleTheme} aria-label="Kunduzgi / tungi rejim" title={light ? "Tungi rejimga o'tish" : "Kunduzgi rejimga o'tish"}>
                {light ? <><i className="fa-solid fa-moon" /><span className="tb-lbl"> Tungi</span></> : <><i className="fa-solid fa-sun" /><span className="tb-lbl"> Kunduzgi</span></>}
              </button>
              <button className="tb-btn" onClick={refreshAll} aria-label="Yangilash"><i className="fa-solid fa-rotate-right" /><span className="tb-lbl"> Yangilash</span></button>
              <button className="tb-btn primary" onClick={() => window.open('/', '_blank')} aria-label="Saytga o'tish"><i className="fa-solid fa-arrow-up-right-from-square" /><span className="tb-lbl"> Saytga o&apos;tish</span></button>
            </div>
          </div>
          <div className="content">
            {ORDER.map(id => {
              const P = PANELS[id];
              // Bo'lim birinchi ochilganda quriladi va keyin DOM da qoladi (filtrlar, qidiruv matni saqlanadi)
              return (
                <div key={id} className={'tab-panel' + (tab === id ? ' active' : '')} id={'tab-' + id}>
                  {visits[id] ? <P visit={visits[id]} /> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ResourceModal req={modalReq} />
      <Toast />
      <ConfirmDialog />
    </AdminCtx.Provider>
  );
}
