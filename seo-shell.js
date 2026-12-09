// Statik sahifalar (kategoriyalar, "Qanday qilinadi?") uchun umumiy qobiq — katalog ilovasi bilan bir xil ko'rinish:
// chap menyu, Plus Jakarta Sans, Font Awesome ikonkalari, yorug'/qorong'i rejim (ilova bilan bir xil "lh_theme" sozlamasi).
'use strict';

const CSS = `
:root{--bg:#eff1fb;--card:#fff;--card-2:#f8fafc;--text:#0f172a;--muted:#475569;--soft:#64748b;--line:rgba(15,23,42,.08);--line-2:#e2e8f0;
--brand:#8b5cf6;--brand-2:#d946ef;--brand-ink:#6d28d9;--brand-soft:rgba(139,92,246,.1);--ok:#059669;--ok-soft:#ecfdf5;--warn:#b45309;
--warn-soft:#fffbeb;--warn-line:#fde68a;--glass:rgba(255,255,255,.96);--shadow:0 1px 2px rgba(15,23,42,.04),0 6px 20px rgba(15,23,42,.06);--r:18px}
.dark{--bg:#060a18;--card:#0d1326;--card-2:#111a31;--text:#e8ecf5;--muted:#b4bdd0;--soft:#8592aa;--line:rgba(255,255,255,.07);--line-2:#1e2a44;
--brand:#a78bfa;--brand-ink:#d4c6ff;--brand-soft:rgba(139,92,246,.16);--ok:#34d399;--ok-soft:rgba(16,185,129,.12);--warn:#fbbf24;
--warn-soft:rgba(245,158,11,.1);--warn-line:rgba(245,158,11,.3);--glass:rgba(10,15,32,.96);--shadow:0 1px 2px rgba(0,0,0,.35)}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:76px}
body{margin:0;font:15.5px/1.65 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased}
.bg-app{position:fixed;inset:0;z-index:-1;background:var(--bg);background-image:radial-gradient(at 0 0,rgba(139,92,246,.14) 0,transparent 52%),radial-gradient(at 100% 3%,rgba(6,182,212,.11) 0,transparent 52%),radial-gradient(at 55% 100%,rgba(236,72,153,.09) 0,transparent 50%)}
.dark .bg-app{background-image:radial-gradient(at 0 0,rgba(139,92,246,.22) 0,transparent 52%),radial-gradient(at 100% 3%,rgba(6,182,212,.16) 0,transparent 52%),radial-gradient(at 55% 100%,rgba(236,72,153,.12) 0,transparent 50%)}
a{color:var(--brand)}img{max-width:100%}.fa-solid,.fa-regular{line-height:1}
.glass{background:var(--glass);border:1px solid var(--line)}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow)}

/* ── qobiq: chap menyu + asosiy ustun ── */
.shell{display:flex;min-height:100vh}
.sb{width:17rem;flex:none;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;border-width:0 1px 0 0;z-index:40}
.sb-top{padding:19px 16px 6px}
.sb-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--text);margin-bottom:14px}
.sb-brand img{width:36px;height:36px;border-radius:12px;object-fit:cover}
.sb-brand b{display:block;font-size:17px;font-weight:900;letter-spacing:-.02em;line-height:1.1}.sb-brand b span{color:var(--brand)}
.sb-brand small{display:block;font-size:9px;font-weight:800;color:var(--soft);text-transform:uppercase;letter-spacing:.12em;margin-top:2px}
.sb-search{position:relative}.sb-search i{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--soft);font-size:12px}
.sb-search{margin-bottom:12px}
.sb-search input{width:100%;font:inherit;font-size:14px;line-height:20px;color:var(--text);background:rgba(241,245,249,.8);border:1px solid #e2e8f0;border-radius:12px;padding:10px 40px 10px 32px;outline:none}
.dark .sb-search input{background:rgba(30,41,59,.7);border-color:rgba(51,65,85,.6)}
.sb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px}
.sb-chip{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;line-height:16.5px;padding:6px 12px;border-radius:12px;border:1px solid;text-decoration:none}
.sb-chip i{font-size:10px}
.sb-chip.c-free{background:#ecfdf5;border-color:#a7f3d0;color:#047857}.sb-chip.c-app{background:#f0f9ff;border-color:#bae6fd;color:#0369a1}.sb-chip.c-web{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}
.dark .sb-chip.c-free{background:rgba(16,185,129,.1);border-color:rgba(16,185,129,.3);color:#34d399}.dark .sb-chip.c-app{background:rgba(14,165,233,.1);border-color:rgba(14,165,233,.3);color:#38bdf8}.dark .sb-chip.c-web{background:rgba(59,130,246,.1);border-color:rgba(59,130,246,.3);color:#60a5fa}
.sb-search input:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-soft)}
.sb-pin{flex:none;padding:4px 12px 4px}.sb-pin .sb-hr{margin:6px 0 2px}
.sb-pin+.sb-label{flex:none;margin:0;padding:8px 14px 6px}
.sb-nav{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;scrollbar-width:thin}
.sb-item{display:flex;align-items:center;gap:10px;height:32px;padding:4px 12px;border-radius:12px;color:#475569;text-decoration:none;font-size:14px;line-height:20px;font-weight:400}
.dark .sb-item{color:#94a3b8}
.sb-item:hover{background:#f1f5f9}.dark .sb-item:hover{background:rgba(30,41,59,.5)}
.sb-item i{width:16px;text-align:center;font-size:12px;opacity:.55;flex:none;transition:opacity .15s}.sb-item:hover i{opacity:1}
.sb-item span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-item em{font-style:normal;font-size:9px;line-height:13.5px;font-weight:700;padding:2px 6px;border-radius:999px;background:#e2e8f0;color:#64748b;flex:none}
.dark .sb-item em{background:rgba(51,65,85,.8);color:#64748b}
.sb-nav .sb-item em{background:#f1f5f9;color:#94a3b8}.dark .sb-nav .sb-item em{background:rgba(30,41,59,.8);color:#94a3b8}
.sb-nav .sb-item em.all{background:#e2e8f0;color:#64748b}.dark .sb-nav .sb-item em.all{background:rgba(51,65,85,.8);color:#64748b}
.sb-item em.fav{background:#ffe4e6;color:#f43f5e}.dark .sb-item em.fav{background:rgba(244,63,94,.2);color:#f43f5e}
.sb-item em[hidden]{display:none}
.sb-item.on{background:linear-gradient(135deg,rgba(139,92,246,.14),rgba(217,70,239,.09));color:#8b5cf6;font-weight:700}.sb-item.on i{opacity:1}
.sb-item.on em{background:#cbd5e1;color:#475569}.dark .sb-item.on em{background:#475569;color:#e2e8f0}
.sb-item.gd{color:#6d28d9;font-weight:700;margin-top:2px}.sb-item.gd i{opacity:1;color:#8b5cf6}.dark .sb-item.gd{color:#c4b5fd}
.sb-item.gd:hover{background:rgba(139,92,246,.1)}.sb-item.gd.on{background:linear-gradient(135deg,rgba(139,92,246,.14),rgba(217,70,239,.09))}
.sb-item .new{font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;color:#fff;background:linear-gradient(135deg,#8b5cf6,#d946ef);flex:none}
.sb-label{display:flex;align-items:center;gap:8px;margin:0 0 4px;padding:0 2px;font-size:9px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#a78bfa}
.dark .sb-label{color:#8b5cf6}
.sb-label::before,.sb-label::after{content:"";height:1px;flex:1;background:rgba(226,232,240,.8)}.dark .sb-label::before,.dark .sb-label::after{background:rgba(51,65,85,.6)}
.sb-hr{height:1px;background:#f1f5f9;margin:2px 0 0}.dark .sb-hr{background:rgba(30,41,59,.8)}
.sb-bottom{padding:12px;border-top:1px solid var(--line)}
.sb-cta{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border:0;border-radius:12px;color:#fff;cursor:pointer;font:inherit;font-size:13px;font-weight:700;background:linear-gradient(90deg,#10b981,#14b8a6);box-shadow:0 6px 16px rgba(16,185,129,.22)}
.sb-cta:hover{filter:brightness(1.06)}
.sg-back{position:fixed;inset:0;z-index:100;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.sg-box{width:100%;max-width:440px;max-height:92vh;overflow:auto;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:22px;box-shadow:0 24px 60px rgba(15,23,42,.35);padding:20px;display:grid;gap:12px}
.sg-head{display:flex;gap:12px;align-items:flex-start}.sg-head b{display:block;font-size:17px;font-weight:800}.sg-head small{display:block;color:var(--soft);font-size:12.5px;margin-top:2px}
.sg-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#10b981,#14b8a6)}
.sg-x{margin-left:auto;flex:none;width:32px;height:32px;border:0;border-radius:999px;cursor:pointer;background:var(--card-2);color:var(--muted)}
.sg-box label{display:grid;gap:6px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}
.sg-box .req{color:#ef4444}.sg-box .opt{text-transform:none;letter-spacing:0;font-weight:600}
.sg-box input{font:inherit;font-size:14.5px;text-transform:none;letter-spacing:0;font-weight:500;color:var(--text);background:var(--card-2);border:1px solid var(--line-2);border-radius:12px;padding:11px 14px;outline:none}
.sg-box input:focus{border-color:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.18)}
.sg-err{margin:0;font-size:13px;font-weight:600;color:#ef4444}
.sg-send{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;padding:12px;cursor:pointer;font:inherit;font-size:14px;font-weight:700;color:#fff;background:linear-gradient(90deg,#10b981,#14b8a6)}
.sg-send[disabled]{opacity:.65;cursor:wait}
.sg-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:110;display:flex;align-items:center;gap:10px;background:#0f172a;color:#fff;font-size:14px;font-weight:600;padding:12px 18px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);max-width:calc(100% - 32px)}
.sg-toast i{color:#34d399}
@media (max-width:640px){.sg-back{align-items:flex-end;padding:0}.sg-box{max-width:none;border-radius:22px 22px 0 0;padding-bottom:28px}}
.col{flex:1;min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;height:60px;padding:0 24px;border-width:0 0 1px 0}
.topbar .crumbs{margin:0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tb-logo{display:none;align-items:center;gap:8px;text-decoration:none;color:var(--text);font-weight:900}.tb-logo img{width:30px;height:30px;border-radius:10px}.tb-logo b span{color:var(--brand)}
.tb-btn{display:inline-flex;align-items:center;gap:8px;flex:none;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--muted);background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:8px 14px}
.tb-btn:hover{color:var(--text);border-color:var(--brand)}.menu-btn{display:none;padding:8px 11px}
.spacer{flex:1}
main{width:100%;max-width:1040px;margin:0 auto;padding:24px 24px 0}
footer{width:100%;max-width:1040px;margin:0 auto;padding:36px 24px 44px;color:var(--soft);font-size:13px}footer a{color:var(--soft)}
.sb-overlay{display:none}
@media (max-width:900px){
  .sb{position:fixed;left:0;top:0;bottom:0;transform:translateX(-105%);transition:transform .22s ease;box-shadow:0 10px 40px rgba(0,0,0,.25)}
  body.sb-open .sb{transform:none}
  body.sb-open .sb-overlay{display:block;position:fixed;inset:0;z-index:35;background:rgba(15,23,42,.45)}
  .menu-btn{display:inline-flex}.tb-logo{display:inline-flex}.topbar .crumbs{display:none}.topbar{padding:0 16px}
  main{padding:18px 16px 0}footer{padding:32px 16px 40px}.tb-btn .lbl{display:none}
}

/* ── umumiy matn ── */
nav.crumbs{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--soft);margin:0 0 12px;min-width:0}
nav.crumbs a{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--muted);text-decoration:none;font-weight:600;padding:5px 10px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-2)}
nav.crumbs a:hover{color:var(--brand);border-color:var(--brand)}nav.crumbs a i{font-size:11px;color:var(--brand)}
nav.crumbs .sep{font-size:9px;opacity:.55;flex:none}nav.crumbs .cur{font-weight:700;color:var(--text);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
h1{font-size:clamp(27px,4vw,38px);line-height:1.15;letter-spacing:-.025em;font-weight:800;margin:6px 0 12px}
h2{font-size:21px;line-height:1.3;letter-spacing:-.015em;font-weight:800;margin:40px 0 14px}
.lead{color:var(--muted);max-width:720px;margin:0 0 20px;font-size:16.5px}
.h{font-size:12px;color:var(--soft)}.tags{font-size:11px;color:var(--brand)}
.logo-img{width:36px;height:36px;border-radius:10px;background:var(--card-2);border:1px solid var(--line);object-fit:contain;padding:4px;flex:none}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--brand-ink);background:var(--brand-soft);border-radius:999px;padding:4px 11px;text-decoration:none}
.draft{display:flex;gap:10px;align-items:center;background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn-line);border-radius:14px;padding:10px 14px;font-size:14px;font-weight:700;margin:0 0 18px}
ul.cats{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}
ul.cats a{display:inline-flex;align-items:center;gap:7px;background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:6px 12px;font-size:13.5px;text-decoration:none;color:var(--muted)}
ul.cats a i{font-size:11px;color:var(--brand)}ul.cats a:hover{border-color:var(--brand);color:var(--brand)}

/* ── kategoriya sahifasi ── */
ul.res{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
ul.res li{display:flex;flex-direction:column}
ul.res .rc{display:flex;flex-direction:column;gap:6px;height:100%;padding:14px 16px;text-decoration:none;color:var(--text);transition:border-color .15s,transform .15s}
ul.res .rc:hover{border-color:var(--brand);transform:translateY(-1px)}
ul.res .rh{display:flex;align-items:center;gap:10px}ul.res strong{font-size:14.5px;line-height:1.3}
ul.res p{margin:0;font-size:13px;color:var(--muted)}ul.res .h{margin-top:auto}

/* ── "Qanday qilinadi?" — kengroq sahifa; chap menyu katalogdagidek doim ko'rinib turadi ── */
@media (min-width:901px){
  body.focus main,body.focus footer{max-width:1240px;padding-left:40px;padding-right:40px}
  body.focus .topbar{padding:0 28px}
  body.focus .g-head{max-width:960px}body.focus .guide{max-width:860px;font-size:16.5px}
  body.focus .after{max-width:860px}
  body.focus .guide h2{font-size:23px}body.focus .answer{font-size:17px}
}
@media (min-width:1101px){body.focus .g-layout{grid-template-columns:230px minmax(0,1fr);gap:48px}body.focus .after{margin-left:278px}}
.g-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.g-back{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:700;color:var(--muted);text-decoration:none;background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:5px 12px}
.g-back:hover{color:var(--brand);border-color:var(--brand)}.g-back i{font-size:11px;color:var(--brand)}
/* ── qo'llanma sahifasi ── */
.g-head{max-width:820px}
.answer{display:flex;gap:14px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--brand);border-radius:var(--r);padding:16px 18px;margin:16px 0 16px;box-shadow:var(--shadow);font-size:16px}
.ic-box{flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand);font-size:15px}
.answer b{display:block;font-size:11.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--brand);margin-bottom:2px}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:0 0 10px}
.fact{display:flex;gap:12px;align-items:flex-start;padding:13px 15px}
.fact small{display:block;font-size:11px;font-weight:800;color:var(--soft);text-transform:uppercase;letter-spacing:.07em}
.fact span{font-weight:600;font-size:14.5px;line-height:1.4}
.checked{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ok);background:var(--ok-soft);border-radius:999px;padding:5px 11px;font-weight:700;margin-top:6px}
.g-layout{display:grid;grid-template-columns:200px minmax(0,1fr);gap:36px;margin-top:28px;align-items:start}.g-layout>*{min-width:0}
.toc{position:sticky;top:84px;font-size:13.5px}
.toc b{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--soft);margin-bottom:8px}
.toc ol{list-style:none;margin:0;padding:0;border-left:2px solid var(--line-2)}
.toc a{display:block;padding:6px 0 6px 14px;margin-left:-2px;border-left:2px solid transparent;color:var(--muted);text-decoration:none;line-height:1.35}
.toc a:hover,.toc a.on{color:var(--brand);border-left-color:var(--brand)}
@media (max-width:1100px){.g-layout{grid-template-columns:minmax(0,1fr);gap:6px;margin-top:20px}.toc{position:static}
.toc ol{display:flex;gap:6px;overflow-x:auto;border:0;padding-bottom:4px;scrollbar-width:none}
.toc a{white-space:nowrap;border:1px solid var(--line-2);border-radius:999px;padding:6px 12px;margin:0;background:var(--card)}.toc a.on{border-color:var(--brand)}}
@media (max-width:640px){.facts{gap:6px}.fact{padding:10px 14px}}
.guide{max-width:760px}
.guide section{margin:0 0 34px}.guide h2{display:flex;align-items:center;gap:11px;margin:0 0 14px}
.guide p{margin:0 0 12px}.guide ul,.guide ol{padding-left:22px}.guide li{margin:6px 0}
.guide table{border-collapse:separate;border-spacing:0;width:100%;font-size:14.5px;background:var(--card);border:1px solid var(--line-2);border-radius:14px;overflow:hidden}
.guide th,.guide td{padding:10px 14px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line-2)}
.guide tr:last-child td{border-bottom:0}.guide th{font-size:12.5px;color:var(--soft);background:var(--card-2)}
a.go{display:inline-flex;align-items:center;gap:8px;margin:8px 0 2px;background:var(--card);color:var(--text);font-weight:700;font-size:13.5px;border:1px solid var(--line-2);border-radius:12px;padding:6px 12px 6px 6px;text-decoration:none;box-shadow:var(--shadow)}
a.go img{width:24px;height:24px;border-radius:7px;background:#fff;padding:2px}a.go i{font-size:11px;color:var(--brand)}
a.go:hover{border-color:var(--brand);color:var(--brand)}
ol.steps{list-style:none;padding:0;margin:0;counter-reset:s}
ol.steps li{position:relative;padding:0 0 22px 52px;margin:0;counter-increment:s}
ol.steps li::before{content:counter(s);position:absolute;left:0;top:0;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;color:#fff;background:linear-gradient(135deg,var(--brand),var(--brand-2));box-shadow:0 4px 12px rgba(139,92,246,.3)}
ol.steps li::after{content:"";position:absolute;left:16px;top:40px;bottom:4px;width:2px;background:var(--line-2)}
ol.steps li:last-child::after{display:none}ol.steps li:last-child{padding-bottom:0}
ol.steps .st{padding-top:5px}ol.steps .st p{margin:0 0 4px}
ol.steps li::before{transition:background .2s}
ol.steps li.done::before{content:"\\f00c";font-family:"Font Awesome 6 Free";font-weight:900;font-size:13px;background:var(--ok);box-shadow:0 4px 12px rgba(16,185,129,.3)}
ol.steps li.done::after{background:var(--ok)}ol.steps li.done .st>:not(.st-done){opacity:.6}
ol.steps li.next::before{box-shadow:0 0 0 5px var(--brand-soft),0 4px 12px rgba(139,92,246,.3)}
.st-done{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--soft);background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:4px 11px}
.st-done i{font-size:10.5px}.st-done:hover{border-color:var(--ok);color:var(--ok)}
.st-done[aria-pressed="true"]{color:#fff;background:var(--ok);border-color:var(--ok)}
.st-progress{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--ok);margin:0 0 16px}
.st-reset{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;cursor:pointer;color:var(--soft);background:none;border:0;padding:2px 4px}.st-reset:hover{color:var(--brand)}
.g-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}.g-actions .checked{margin-top:0}.g-actions .spacer{flex:1}
.g-act{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:var(--muted);background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:6px 13px;text-decoration:none}
.g-act i{font-size:12px;color:var(--brand)}.g-act:hover{border-color:var(--brand);color:var(--text)}
@media (max-width:640px){.g-actions .spacer{flex-basis:100%;height:0}.g-act{padding:7px 12px;font-size:12.5px}}
.fact .som{display:inline-block;margin-top:3px;font-size:12.5px;font-weight:800;color:var(--brand);text-decoration:none;border-bottom:1px dashed currentColor}
/* QR kod oynasi */
.qr-dlg{width:min(340px,calc(100vw - 32px));padding:22px 20px 18px;border:1px solid var(--line-2);border-radius:22px;background:var(--card);color:var(--text);text-align:center}
.qr-dlg::backdrop{background:rgba(15,23,42,.5)}.qr-dlg[open]{display:flex;flex-direction:column;align-items:center;gap:8px}
.qr-dlg b{font-size:15.5px;line-height:1.3;padding:0 22px}.qr-dlg img{width:240px;height:240px;border-radius:12px;background:#fff;padding:6px;border:1px solid var(--line)}
.qr-dlg small{font-size:12px;color:var(--soft);word-break:break-all}.qr-dlg p{margin:0;font-size:13px;color:var(--muted)}
.qr-x{position:absolute;top:10px;right:10px;width:32px;height:32px;border-radius:50%;border:1px solid var(--line-2);background:var(--card-2);color:var(--muted);cursor:pointer}
.qr-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}.qr-btns .tb-btn{text-decoration:none}
.calc-link{display:flex;align-items:center;gap:12px;padding:14px 16px;margin:0 0 14px;text-decoration:none;color:var(--text)}
.calc-link b{display:block;font-size:14.5px}.calc-link small{color:var(--soft);font-size:12.5px}.calc-link .ar{margin-left:auto;color:var(--brand)}.calc-link:hover{border-color:var(--brand)}
/* Kalkulyatorlar */
.calcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:22px;align-items:start}
.calc{padding:20px;scroll-margin-top:84px}.calc h2{display:flex;align-items:center;gap:11px;margin:0 0 10px;font-size:19px}
.c-note{font-size:13px;color:var(--muted);margin:0 0 12px}.c-note a{color:var(--brand)}
.c-f{display:block;margin:0 0 10px}.c-f span{display:block;font-size:12px;font-weight:700;color:var(--soft);margin-bottom:4px}
.c-f input{width:100%;font:inherit;font-size:15px;color:var(--text);background:var(--card-2);border:1.5px solid var(--line-2);border-radius:12px;padding:10px 12px;outline:none}
.c-f input:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-soft)}
.c-chk{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);margin:0 0 10px;cursor:pointer}
.c-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.c-chips .g-chip{padding:5px 11px;font-size:12px}
.c-out{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:4px 0 12px;padding:12px 14px;border-radius:14px;background:var(--brand-soft)}
.c-out small{font-size:12px;font-weight:700;color:var(--brand-ink)}.c-out b{font-size:20px;font-weight:900;color:var(--brand-ink);text-align:right}
.c-out.sm{background:var(--card-2);padding:9px 14px}.c-out.sm b{font-size:15px;color:var(--text)}
.j-row{display:grid;grid-template-columns:1fr 1fr 36px;gap:8px;align-items:end}.j-row .c-f{margin-bottom:8px}
.j-del{height:42px;margin-bottom:8px;border-radius:12px;border:1px solid var(--line-2);background:var(--card);color:var(--soft);cursor:pointer}.j-del:hover{color:#ef4444;border-color:#ef4444}
#jAdd{margin:2px 0 12px}
@media print{.qr-dlg,.calc-link,.views{display:none!important}}
@media print{.sb,.topbar,.toc,.g-actions .g-act,.st-done,.st-progress,.fb,.rel,.cats,.after>h2,footer,.bg-app,[class*="yordam"],[id*="yordam"]{display:none!important}
body,main{background:#fff!important;color:#000!important}main{max-width:none;padding:0}.g-layout{display:block;margin-top:12px}
.card,.answer,.fact,details.faq{box-shadow:none!important}a.go{box-shadow:none;border-color:#999}a.go::after{content:" (" attr(href) ")";font-weight:400;font-size:11px;color:#555}
.after{margin-left:0}ol.steps li{break-inside:avoid}}
.need{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.need label{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;cursor:pointer;transition:border-color .15s}
.need input{appearance:none;-webkit-appearance:none;flex:none;width:22px;height:22px;margin:1px 0 0;border:2px solid var(--line-2);border-radius:7px;background:var(--card);cursor:pointer;display:grid;place-items:center}
.need input:checked{background:var(--ok);border-color:var(--ok)}
.need input:checked::after{content:"\\f00c";font-family:"Font Awesome 6 Free";font-weight:900;color:#fff;font-size:11px}
.need label:has(input:checked){border-color:var(--ok)}.need label:has(input:checked) .tx{color:var(--soft);text-decoration:line-through}
.need-progress{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--soft);margin:10px 0 0}
.need-bar{flex:none;width:120px;height:6px;border-radius:99px;background:var(--line-2);overflow:hidden}.need-bar i{display:block;height:100%;width:0;background:var(--ok);transition:width .2s}
.warns{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.warns li{margin:0;display:flex;gap:12px;align-items:flex-start;background:var(--warn-soft);border:1px solid var(--warn-line);border-radius:14px;padding:12px 14px}
.warns li>i{color:var(--warn);margin-top:5px}.warns strong{color:var(--warn)}.warns p{margin:0}
details.faq{padding:0;margin:0 0 10px;overflow:hidden}
details.faq summary{cursor:pointer;list-style:none;padding:14px 48px 14px 16px;font-weight:700;position:relative}
details.faq summary::-webkit-details-marker{display:none}
details.faq summary::after{content:"\\f078";font-family:"Font Awesome 6 Free";font-weight:900;font-size:12px;position:absolute;right:18px;top:17px;color:var(--brand);transition:transform .2s}
details.faq[open] summary::after{transform:rotate(180deg)}
details.faq .a{padding:0 16px 14px;color:var(--muted)}details.faq .a p:last-child{margin:0}
.after{max-width:760px;margin-left:236px}@media (max-width:1100px){.after{margin-left:0}}
.src{padding:16px 18px;margin:0 0 14px}.src b{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--soft);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px}
.src ul{margin:0;padding:0;list-style:none;display:grid;gap:6px}.src li a{display:inline-flex;align-items:center;gap:8px;text-decoration:none}.src li i{font-size:11px}
.note{display:flex;gap:8px;font-size:12.5px;color:var(--soft);margin:0 0 18px}.note i{margin-top:3px}
.fb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:14px 16px;margin:0 0 8px}
.fb>span{font-weight:700;margin-right:auto}
.fb button{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;background:var(--card-2);color:var(--text);border:1px solid var(--line-2);border-radius:999px;padding:7px 14px}
.fb button:hover{border-color:var(--brand);color:var(--brand)}.fb button i{font-size:12px}
.rel{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.rel a{display:flex;align-items:center;gap:10px;height:100%;padding:14px 16px;text-decoration:none;color:var(--text);font-weight:700;font-size:14.5px;line-height:1.35}
.rel a:hover{border-color:var(--brand)}.rel small{display:block;font-weight:500;color:var(--soft);font-size:12.5px;margin-top:3px}.rel .ar{margin-left:auto;color:var(--brand);font-size:12px}

/* ── qo'llanmalar ro'yxati ── */
.hub-hero{padding:4px 0 2px}.hub-hero .lead{margin-bottom:4px}
.cluster{margin:32px 0 0}.cluster h2{display:flex;align-items:center;gap:11px;margin:0 0 14px}
ul.tasks{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
ul.tasks a{display:flex;flex-direction:column;gap:8px;height:100%;padding:16px 18px;text-decoration:none;color:var(--text);transition:border-color .15s,transform .15s}
ul.tasks a:hover{border-color:var(--brand);transform:translateY(-2px)}
ul.tasks .logos{display:flex;gap:6px}ul.tasks .logos img{width:30px;height:30px;padding:3px;border-radius:9px}
ul.tasks strong{font-size:16px;line-height:1.35}ul.tasks p{margin:0;font-size:13.5px;color:var(--muted)}
ul.tasks .meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:4px}
ul.tasks .meta span{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--soft);background:var(--card-2);border:1px solid var(--line);border-radius:999px;padding:3px 9px}
ul.tasks .meta .dr{color:var(--warn);background:var(--warn-soft);border-color:var(--warn-line)}
ul.tasks .go-ar{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--brand)}
/* ── qo'llanmalar: qidiruv va filtrlar ── */
.g-tools{margin:18px 0 4px;padding:0}
.g-search{position:relative;display:block;max-width:640px}
.g-search>i{position:absolute;left:16px;top:50%;transform:translateY(-50%);color:var(--brand);font-size:15px}
.g-search input{width:100%;font:inherit;font-size:15.5px;color:var(--text);background:var(--card);border:1.5px solid var(--line-2);border-radius:16px;padding:13px 48px 13px 44px;outline:none;box-shadow:var(--shadow);-webkit-appearance:none}
.g-search input:focus{border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
.g-search kbd{position:absolute;right:14px;top:50%;transform:translateY(-50%);font:700 11px/1 inherit;color:var(--soft);border:1px solid var(--line-2);border-radius:6px;padding:4px 7px;background:var(--card-2)}
.g-search input:focus+kbd,.g-search input:not(:placeholder-shown)+kbd{display:none}
.g-chips{position:relative;display:flex;gap:8px;margin:10px 0 -6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 0 8px}.g-chips::-webkit-scrollbar{display:none}
.g-chips.fr{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 56px),transparent)}
.g-chips.fl{-webkit-mask-image:linear-gradient(90deg,transparent,#000 56px);mask-image:linear-gradient(90deg,transparent,#000 56px)}
.g-chips.fl.fr{-webkit-mask-image:linear-gradient(90deg,transparent,#000 56px,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(90deg,transparent,#000 56px,#000 calc(100% - 56px),transparent)}
.views{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;color:var(--muted);background:var(--card-2);border:1px solid var(--line);border-radius:999px;padding:5px 11px}.views i{color:var(--brand)}
ul.tasks .meta .vw i{color:var(--brand)}ul.tasks .meta .vw b{font-weight:700}
.g-chip{display:inline-flex;align-items:center;gap:7px;flex:none;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:var(--muted);background:var(--card);border:1px solid var(--line-2);border-radius:999px;padding:7px 13px;white-space:nowrap}
.g-chip i{font-size:12px;color:var(--brand)}.g-chip em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--soft);background:var(--card-2);border-radius:999px;padding:1px 7px}
.g-chip:hover{border-color:var(--brand);color:var(--text)}
.g-chip.on{color:#fff;border-color:transparent;background:linear-gradient(135deg,var(--brand),var(--brand-2));box-shadow:0 4px 14px rgba(139,92,246,.3)}
.g-chip.on i{color:#fff}.g-chip.on em{color:#fff;background:rgba(255,255,255,.22)}
.g-toggle.on{background:linear-gradient(135deg,#10b981,#14b8a6);box-shadow:0 4px 14px rgba(16,185,129,.3)}
.g-count{margin:8px 0 0;font-size:13px;font-weight:600;color:var(--soft);min-height:1em}.g-count:empty{display:none}
.g-empty{display:flex;gap:14px;align-items:flex-start;padding:20px;margin:24px 0 0}.g-empty b{font-size:16px}.g-empty p{margin:4px 0 12px;color:var(--muted)}
.g-empty .tb-btn{margin:0 8px 8px 0;text-decoration:none}
[hidden]{display:none!important}
@media (max-width:900px){.g-tools{margin:12px 0 4px}.g-search kbd{display:none}}`;

const THEME_HEAD = `<script>(function(){var d=document.documentElement;try{var t=localStorage.getItem('lh_theme');
if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');}catch(e){}
var K={KeyI:1,KeyJ:1,KeyC:1,KeyU:1};document.addEventListener('keydown',function(e){var m=e.ctrlKey||e.metaKey;
if(e.key==='F12'||(m&&!e.shiftKey&&!e.altKey&&e.code==='KeyU')||(m&&(e.shiftKey||e.altKey)&&K[e.code])){e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('contextmenu',function(e){var x=e.target;if(x&&x.closest&&x.closest('a[href],input,textarea,select,[contenteditable="true"],img'))return;
if(String(window.getSelection?window.getSelection():''))return;e.preventDefault();});})();</script>`;

// Tayyor tavsiyalar soni (render.js → DEFAULT_COLLECTIONS) — menyudagi "Tavsiyalar" soni katalogdagidek chiqishi uchun
const DEFAULT_PICKS = (() => { try {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'render.js'), 'utf8');
  const block = src.slice(src.indexOf('const DEFAULT_COLLECTIONS'), src.indexOf('let userCollections'));
  return (block.match(/^\s*\{\s*id:'/gm) || []).length || 11;
} catch (e) { return 11; } })();
const q = v => JSON.stringify(String(v)).replace(/</g, '\u003c');
const SHELL_JS = u => `
(function(){
  var d=document.documentElement,b=document.body;
  // Til: shu sahifa tili eslab qolinadi — aks holda katalogga o'tganda (masalan "Qanday qilinadi?" → bo'lim) sahifa avval
  // bir tilda ochilib, keyin eslab qolingan boshqa tilga qayta yo'naltirilardi (2 marta yuklanish)
  try{if(/^(uz|ru|en)$/.test(d.lang)&&localStorage.getItem('elink_lang')!==d.lang)localStorage.setItem('elink_lang',d.lang)}catch(e){}
  // Tekshiruv rejimi (?qoralama=1) boshqa sahifalarga o'tganda ham saqlansin: "Qanday qilinadi?" havolalari qoralamalarni ko'rsatadi
  try{if(/[?&]qoralama=1/.test(location.search))sessionStorage.setItem('elink_qoralama','1');
    if(/[?&]qoralama=0/.test(location.search))sessionStorage.removeItem('elink_qoralama');
    if(sessionStorage.getItem('elink_qoralama')==='1')document.querySelectorAll('a[href="/qanday/"]').forEach(function(a){a.setAttribute('href','/qanday/?qoralama=1')});}catch(e){}
  function sync(){var dark=d.classList.contains('dark');document.querySelectorAll('[data-theme-btn]').forEach(function(x){
    x.querySelector('i').className='fa-solid '+(dark?'fa-sun':'fa-moon');var l=x.querySelector('.lbl');if(l)l.textContent=dark?${q(u.light)}:${q(u.dark)};
    x.setAttribute('aria-label',dark?${q(u.toLight)}:${q(u.toDark)});});}
  document.querySelectorAll('[data-theme-btn]').forEach(function(x){x.addEventListener('click',function(){
    var dark=d.classList.toggle('dark');try{localStorage.setItem('lh_theme',dark?'dark':'light')}catch(e){}sync();});});
  sync();
  // Chap menyudagi sonlar — katalog bilan bir xil (shaxsiy ro'yxat, saqlanganlar, tavsiyalar)
  try{var L=function(k){try{var v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v.length:0}catch(e){return 0}},
    n={my:L('lh_custom_apps'),fav:L('lh_favs'),picks:${DEFAULT_PICKS}+L('lh_collections')};
    document.querySelectorAll('[data-cnt]').forEach(function(x){var v=n[x.getAttribute('data-cnt')];if(v){x.textContent=v;x.hidden=false}});}catch(e){}
  var mb=document.querySelector('.menu-btn'),ov=document.querySelector('.sb-overlay');
  function close(){b.classList.remove('sb-open');if(mb)mb.setAttribute('aria-expanded','false')}
  if(mb)mb.addEventListener('click',function(){var o=b.classList.toggle('sb-open');mb.setAttribute('aria-expanded',o?'true':'false')});
  if(ov)ov.addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  // "Resurs taklif qilish" — katalogdagi forma bilan bir xil: bazaga (suggestions) va Telegram'ga
  var sg=document.getElementById('sg'),form=document.getElementById('sgForm'),err=document.getElementById('sgErr'),toast=document.getElementById('sgToast'),last;
  if(!sg||!form)return;
  function openSg(){last=document.activeElement;close();sg.hidden=false;err.hidden=true;setTimeout(function(){form.name.focus()},30)}
  function closeSg(){sg.hidden=true;if(last&&last.focus)last.focus()}
  document.querySelectorAll('[data-suggest]').forEach(function(x){x.addEventListener('click',openSg)});
  sg.addEventListener('click',function(e){if(e.target===sg||e.target.closest('[data-sg-close]'))closeSg()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!sg.hidden)closeSg()});
  function post(u,b){return fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})}
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var name=form.name.value.trim(),url=form.url.value.trim(),desc=form.desc.value.trim(),contact=form.contact.value.trim();
    if(!name||!url){err.textContent=${q(u.sgNeed)};err.hidden=false;(name?form.url:form.name).focus();return}
    if(!/^https?:/i.test(url))url='https://'+url;
    var btn=form.querySelector('.sg-send');btn.disabled=true;btn.lastElementChild.textContent=${q(u.sending)};
    post('/api/supabase',{path:'/rest/v1/suggestions',method:'POST',body:{name:name,url:url,description:desc,contact:contact}})
      .then(function(r){if(!r.ok)throw new Error(r.status);post('/api/telegram',{type:'suggest',name:name,url:url,desc:desc,contact:contact}).catch(function(){});
        form.reset();closeSg();toast.lastElementChild.textContent=${q(u.sgOk)};toast.hidden=false;
        setTimeout(function(){toast.hidden=true},3500)})
      .catch(function(){err.textContent=${q(u.sgFail)};err.hidden=false})
      .then(function(){btn.disabled=false;btn.lastElementChild.textContent=${q(u.send)}});
  });
})();`;

module.exports = { CSS, THEME_HEAD, SHELL_JS };
