function safeParse(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (e) {
    return fallback;
  }
}


// Sahifa kodini ko'rishni qiyinlashtirish: F12, Ctrl+U, Ctrl+Shift+I/J/C (Mac: Cmd+Option+...)
// va bo'sh joydagi o'ng tugma menyusi. Havola, rasm, matn maydoni va belgilangan matnda menyu ishlayveradi.
// Bu faqat to'siq — brauzer menyusidan yoki "view-source:" orqali baribir ko'rish mumkin.
(function(){
  var K = { KeyI:1, KeyJ:1, KeyC:1, KeyU:1 };
  document.addEventListener('keydown', function(e){
    var mod = e.ctrlKey || e.metaKey;
    if (e.key === 'F12' || (mod && !e.shiftKey && !e.altKey && e.code === 'KeyU') ||
        (mod && (e.shiftKey || e.altKey) && K[e.code])) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('contextmenu', function(e){
    var t = e.target;
    if (t && t.closest && t.closest('a[href],input,textarea,select,[contenteditable="true"],img')) return;
    if (String(window.getSelection ? window.getSelection() : '')) return;
    e.preventDefault();
  });
})();

(function(){
  // Server data.js ni tayyor ro'yxat (window.DATA=[...]) qilib beradi — ochish shart emas
  if(Array.isArray(window.DATA) && window.DATA.length) return;
  if(typeof _D === 'undefined'){ window.DATA=[]; return; }
  try{
    const key = 'elink_uz_2026_secure';
    const b64  = atob(_D);
    const bytes = new Uint8Array(b64.length);
    for(let i=0;i<b64.length;i++)
      bytes[i] = b64.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    window.DATA = JSON.parse(new TextDecoder('utf-8').decode(bytes));
    if(!Array.isArray(window.DATA) || !window.DATA.length) throw new Error('Empty DATA');
  }catch(e){
    console.error('[E-Link] Decode failed:', e.message);
    window.DATA = [];
    if('caches' in window){
      caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
    }
  }
})();


function escHtml(str){
  if(!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}
// HTML belgilarini (&#39; &amp; ...) oddiy matnga qaytaradi. Katalog tavsiflari shunday saqlangan,
// shaxsiy ro'yxatga ko'chganda ikki marta qochirilib "Ta&#39;lim" bo'lib ko'rinardi.
function unEnt(s){
  let v = String(s == null ? '' : s);
  for (let i = 0; i < 2 && /&(#39|#x27|quot|amp|lt|gt|nbsp);/.test(v); i++)
    v = v.replace(/&(#39|#x27|quot|amp|lt|gt|nbsp);/g, (m, k) => ({'#39':"'", '#x27':"'", quot:'"', amp:'&', lt:'<', gt:'>', nbsp:' '})[k]);
  return v;
}

const SUPA_PROXY = '/api/supabase';

async function applyDeletedResources() {
  try {
    const res = await fetch(SUPA_PROXY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: '/rest/v1/deleted_resources?select=name',
        method: 'GET'
      })
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return;
    const deletedNames = new Set(rows.map(r => (r.name || '').toLowerCase()));
    if (!deletedNames.size) return;
    if (Array.isArray(window.DATA)) {
      window.DATA.forEach(cat => {
        cat.items = (cat.items || []).filter(
          item => !deletedNames.has((item.n || '').toLowerCase())
        );
      });
    }
    console.log('[E-Link] deleted_resources applied:', deletedNames.size, 'ta');
  } catch (e) {
    console.warn('[E-Link] deleted_resources yuklanmadi:', e.message);
  }
}


function getOrCreateUserId(){
  let uid = localStorage.getItem('lh_uid');
  if(!uid){
    uid = 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,9);
    localStorage.setItem('lh_uid', uid);
  }
  return uid;
}
const USER_ID = getOrCreateUserId();


async function loadUserDataFromSupabase(){
  try{
    const res = await fetch(SUPA_PROXY,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        path: '/rest/v1/user_data?user_id=eq.'+encodeURIComponent(USER_ID)+'&select=custom_apps,favorites',
        method: 'GET'
      })
    });
    if(!res.ok) return null;
    const rows = await res.json();
    if(Array.isArray(rows) && rows[0]){
      return { customApps: rows[0].custom_apps||[], favorites: rows[0].favorites||[] };
    }
    return null;
  }catch(e){ console.warn('[sync] load error:', e.message); return null; }
}


let _syncTimer = null;

// ─── Drag-and-drop: shaxsiy ro'yxat tartibini o'zgartirish ───────────────────
function _initMyAppsDnD(grid){
  let dragSrc = null;
  let dropIndicator = null;

  function getIndicator(){
    if(!dropIndicator){
      dropIndicator = document.createElement('div');
      dropIndicator.className = 'dnd-drop-indicator';
      dropIndicator.innerHTML = '<div class="dnd-drop-line"></div>';
    }
    return dropIndicator;
  }
  function clearIndicator(){
    if(dropIndicator && dropIndicator.parentNode)
      dropIndicator.parentNode.removeChild(dropIndicator);
    grid.querySelectorAll('[data-appname]').forEach(c=>{
      c.classList.remove('dnd-over-left','dnd-over-right');
    });
  }

  grid.querySelectorAll('[data-appname]').forEach(el => {
    el.addEventListener('dragstart', e => {
      dragSrc = el;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', el.dataset.appname);
      setTimeout(() => {
        el.classList.add('opacity-30','scale-95','ring-2','ring-violet-400/50');
      }, 0);
    });
    el.addEventListener('dragend', () => {
      el.classList.remove('opacity-30','scale-95','ring-2','ring-violet-400/50');
      clearIndicator();
      dragSrc = null;
    });
    el.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if(!dragSrc || dragSrc === el) return;
      const rect = el.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      const insertBefore = e.clientX < midX;
      clearIndicator();
      const ind = getIndicator();
      ind.style.cssText = `position:absolute;top:0;bottom:0;width:3px;background:linear-gradient(to bottom,#8b5cf6,#d946ef);border-radius:99px;z-index:50;pointer-events:none;box-shadow:0 0 8px #8b5cf666;`;
      if(insertBefore){
        el.style.position='relative';
        ind.style.left='-6px'; ind.style.right='';
        el.insertBefore(ind, el.firstChild);
      } else {
        el.style.position='relative';
        ind.style.right='-6px'; ind.style.left='';
        el.appendChild(ind);
      }
      el.dataset.insertBefore = insertBefore ? '1' : '0';
    });
    el.addEventListener('dragleave', () => {
      clearIndicator();
    });
    el.addEventListener('drop', e => {
      e.preventDefault();
      if(!dragSrc || dragSrc === el) return;
      clearIndicator();
      const insertBefore = el.dataset.insertBefore !== '0';
      delete el.dataset.insertBefore;
      if(insertBefore) el.before(dragSrc);
      else el.after(dragSrc);
      // Faqat ekrandagi (shu papkadagi) resurslar o'rni almashadi — boshqa papkadagilar joyida qoladi
      const newOrder = [...grid.querySelectorAll('[data-appname]')].map(c => c.dataset.appname);
      const vis = new Set(newOrder);
      const seq = newOrder.map(n => customApps.find(a => a.n === n)).filter(Boolean);
      let k = 0;
      customApps = customApps.map(a => (vis.has(a.n) && k < seq.length) ? seq[k++] : a);
      localStorage.setItem('lh_custom_apps', JSON.stringify(customApps));
      const cat = DATA.find(c=>c.id==='my_apps');
      if(cat) cat.items = customApps;
      saveUserDataToSupabase();
      // Mini animatsiya
      dragSrc.classList.add('scale-105');
      setTimeout(()=>dragSrc?.classList.remove('scale-105'),200);
    });
  });

  // Drag handle
  grid.querySelectorAll('.drag-handle').forEach(handle => {
    handle.addEventListener('mousedown', e => {
      const wrapper = handle.closest('[data-appname]');
      if(wrapper) wrapper.draggable = true;
    });
  });
}

function saveUserDataToSupabase(){
  clearTimeout(_syncTimer);
  _syncTimer = setTimeout(async ()=>{
    try{
      await fetch(SUPA_PROXY,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          path: '/rest/v1/rpc/upsert_user_data', method:'POST',
          body: {
            p_user_id: USER_ID,
            p_custom_apps: customApps,
            p_favorites:   favorites
          }
        })
      });
    }catch(e){ console.warn('[sync] save error:', e.message); }
  }, 900);
}

// msg: { type:'report', name, url, reason } yoki { type:'suggest', name, url, desc, contact }
// Xabar matnini server tuzadi (begona matn yuborib bo'lmaydi)
async function sendTelegram(msg){
  try {
    await fetch('/api/telegram', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(msg)
    });
  } catch(e){ console.warn('[TG]', e.message); }
}

let globalClicks = safeParse('lh_clicks_cache', {});

function _saveClicksCache(){
  try{ localStorage.setItem('lh_clicks_cache', JSON.stringify(globalClicks)); }catch(e){}
}

async function initGlobalClicks() {
  if(Object.keys(globalClicks).length){
    Object.entries(globalClicks).forEach(([n, c]) => _updateCountEl(n, c));
    renderTrending();
    updateSidebarStats();
  }

  try {
    let rows = [];

    const directRes = await fetch(SUPA_PROXY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: '/rest/v1/clicks?select=name,count&order=count.desc',
        method: 'GET'
      })
    });
    if (directRes.ok) {
      const directData = await directRes.json();
      if (Array.isArray(directData) && directData.length) {
        rows = directData;
      }
    }

    if (!rows.length) {
      const rpcRes = await fetch(SUPA_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/rest/v1/rpc/get_top_clicks', method: 'GET' })
      });
      if (rpcRes.ok) {
        const rpcData = await rpcRes.json();
        if (Array.isArray(rpcData)) rows = rpcData;
      }
    }

    if (!rows.length) return;

    rows.forEach(r => {
      if (r.count > 0) {
        globalClicks[r.name] = Math.max(r.count, globalClicks[r.name] || 0);
      }
    });
    _saveClicksCache();
    Object.entries(globalClicks).forEach(([n, c]) => _updateCountEl(n, c));
    renderTrending();
    updateSidebarStats();
  } catch (e) { console.warn('[E-Link] Supabase error:', e.message); }
}

async function _supaIncrement(name) {
  try {
    const res = await fetch(SUPA_PROXY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '/rest/v1/rpc/increment_click', method: 'POST', body: { p_name: name } })
    });
    if (!res.ok) return null;
    const val = await res.json();
    return typeof val === 'number' ? val : null;
  } catch (e) { return null; }
}

function _updateCountEl(name, count){
const id = 'cb-' + name.replace(/[^a-zA-Z0-9]/g,'_');
const el = document.getElementById(id);
if(!el) return;
const span = el.querySelector('span');
if(!span) return;
span.textContent = count;
if(count > 0){
  el.classList.remove(
    'text-slate-300','dark:text-slate-600','bg-slate-50','dark:bg-slate-800/40',
    'opacity-0','group-hover:opacity-100','transition-opacity'
  );
  el.classList.add('text-violet-500','dark:text-violet-400','bg-violet-50','dark:bg-violet-500/10');
}
}

let customApps = safeParse('lh_custom_apps', []);
if (!Array.isArray(customApps)) customApps = [];
customApps.forEach(a => { if (a && a.d) a.d = unEnt(a.d); });

// ─── Shaxsiy ro'yxat papkalari ───────────────────────────────────────────
// Papka: {id, name, ts, src?}. Papkadagi resursda: item.f = papka id, item.fn = papka nomi
// (fn — boshqa qurilmadan sinxronlanganda papka nomini tiklash uchun; bazaga custom_apps bilan birga ketadi).
// Papka / ro'yxat nomi: HTML teglarini (<b>, <i> ...) va ortiqcha bo'shliqni olib tashlaydi.
// Nomlar sahifaga doim xavfsiz (matn sifatida) chiqadi, shuning uchun teg yozilsa "<b>foydali</b>" bo'lib ko'rinardi.
function cleanName(s, max = 40){
  return unEnt(s).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
let myFolders = safeParse('lh_folders', []);
if (!Array.isArray(myFolders)) myFolders = [];
// avval saqlangan nomlarni ham bir marta tozalaymiz (papka va undagi resurslarning "fn" maydoni)
{
  let ch = false;
  myFolders.forEach(f => { if (f && typeof f.name === 'string') { const c = cleanName(f.name) || 'Papka'; if (c !== f.name) { f.name = c; ch = true; } } });
  customApps.forEach(a => { if (a && typeof a.fn === 'string') { const c = cleanName(a.fn) || 'Papka'; if (c !== a.fn) { a.fn = c; ch = true; } } });
  if (ch) { try { localStorage.setItem('lh_folders', JSON.stringify(myFolders)); localStorage.setItem('lh_custom_apps', JSON.stringify(customApps)); } catch (e) {} }
}
function _saveFolders(){ try { localStorage.setItem('lh_folders', JSON.stringify(myFolders)); } catch(e) {} }
function _syncFoldersFromItems(){
  let ch = false;
  customApps.forEach(a => {
    if (a && a.f && !myFolders.some(f => f.id === a.f)) { myFolders.push({ id: a.f, name: cleanName(a.fn || '') || 'Papka', ts: Date.now() }); ch = true; }
  });
  if (ch) _saveFolders();
}
function _saveCustomApps(){
  try { localStorage.setItem('lh_custom_apps', JSON.stringify(customApps)); } catch(e) {}
  const cat = Array.isArray(window.DATA) ? window.DATA.find(c => c.id === 'my_apps') : null;
  if (cat) cat.items = customApps;
  saveUserDataToSupabase();
}
function _newFolderId(){ return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

async function _syncUserData(){
  const remote = await loadUserDataFromSupabase();
  if(!remote) return false;
  let changed = false;

  // Uzunlik emas, yangilash vaqti bo'yicha merge qilish.
  // Agar remote'da updated_at bo'lsa, undan foydalanamiz,
  // aks holda uzunlik bo'yicha (xavfsiz tomonga o'tish).
  const remoteTs = remote.updated_at ? new Date(remote.updated_at).getTime() : 0;
  const localTs  = parseInt(localStorage.getItem('lh_sync_ts') || '0', 10);
  const remoteIsNewer = remoteTs > 0 ? remoteTs > localTs : false;

  // customApps: remote yangroq yoki remote ko'proq ma'lumot tutsa qabul qilamiz
  if(remoteIsNewer || remote.customApps.length > customApps.length){
    customApps = remote.customApps;
    customApps.forEach(a => { if (a && a.d) a.d = unEnt(a.d); });
    _syncFoldersFromItems();
    localStorage.setItem('lh_custom_apps', JSON.stringify(customApps));
    if(typeof DATA !== 'undefined'){
      const cat = DATA?.find(c=>c.id==='my_apps');
      if(cat) cat.items = customApps;
    }
    changed = true;
  }

  // favorites: union (ikkalasini birlashtirish — hech birini yo'qotmaymiz)
  const mergedFavs = [...new Set([...favorites, ...remote.favorites])];
  if(mergedFavs.length !== favorites.length){
    favorites = mergedFavs;
    localStorage.setItem('lh_favs', JSON.stringify(favorites));
    changed = true;
  }

  if(remoteTs > 0) localStorage.setItem('lh_sync_ts', String(remoteTs));
  return changed;
}

function initCustomApps() {
  if(typeof DATA === 'undefined' || !Array.isArray(DATA)) {
    console.warn('[E-Link] DATA yuklanmagan, initCustomApps kechiktirildi');
    return;
  }
  const myAppsCategory = DATA.find(c => c.id === 'my_apps');
  if (myAppsCategory) myAppsCategory.items = customApps;
  _syncFoldersFromItems();
}

let activeCat  = 'home';   // bosh sahifa: qisqa kirish ko'rinishi ("Barchasi" — menyuda)
let query      = '';
let filters    = [];
let sortMode   = 'def';
let favorites      = safeParse('lh_favs', []);
let srchHist       = safeParse('lh_hist', []);
let recentlyVisited = safeParse('lh_recent', []); 

const MAX_HIST = 5;
const FILTERS  = [
{id:'bepul',  label:'Bepul',    icon:'fa-solid fa-check-circle', color:'emerald'},
{id:'mobil',  label:'Ilova',    icon:'fa-solid fa-mobile-screen-button', color:'sky'},
{id:'web',    label:'Veb',      icon:'fa-solid fa-globe',        color:'blue'},
];

const $=id=>document.getElementById(id);


function getDomain(url){ try{return new URL(url).hostname.replace('www.','');}catch(e){return '';} }

function getFallbackColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const colors = ['ef4444','f97316','f59e0b','10b981','14b8a6','06b6d4','3b82f6','6366f1','8b5cf6','d946ef','f43f5e'];
  return colors[Math.abs(hash) % colors.length];
}

window._logoFail = function(img) {
  img.onerror = null;
  const wrap = img.closest('.card-logo-wrap') || img.parentElement;
  if(wrap && !wrap.dataset.avatarSet){
    wrap.dataset.avatarSet = '1';
    let sz = img.offsetWidth;
    if(!sz){
      const m = (img.className||'').match(/\bw-(\d+)\b/);
      sz = m ? parseInt(m[1])*4 : 44;
    }
    img.style.display = 'none';
    const palettes = [
      ['#6366f1','#8b5cf6'],['#ec4899','#f97316'],['#06b6d4','#6366f1'],
      ['#10b981','#06b6d4'],['#f59e0b','#ef4444'],['#8b5cf6','#ec4899'],
      ['#14b8a6','#3b82f6'],['#f97316','#fbbf24'],['#d946ef','#6366f1'],
      ['#ef4444','#f97316'],['#84cc16','#10b981'],['#a855f7','#ec4899'],
      ['#0ea5e9','#06b6d4'],['#f43f5e','#fb7185'],['#7c3aed','#4f46e5'],
      ['#059669','#84cc16'],['#ea580c','#f59e0b'],['#be185d','#9333ea'],
      ['#0284c7','#0ea5e9'],['#16a34a','#15803d'],['#dc2626','#b91c1c'],
      ['#7c3aed','#c026d3'],['#0891b2','#0e7490'],['#ca8a04','#b45309']
    ];
    let hash = 0;
    for(let i=0;i<(img.alt||'').length;i++) hash = (img.alt||'').charCodeAt(i)+((hash<<5)-hash);
    const [c1,c2] = palettes[Math.abs(hash) % palettes.length];
    const av = document.createElement('div');
    // O'lchov img bilan bir xil, kengaymaydi
    av.style.cssText = `width:${sz}px;height:${sz}px;min-width:${sz}px;min-height:${sz}px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,${c1},${c2});border-radius:inherit;`;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svgEl = document.createElementNS(svgNS,'svg');
    svgEl.setAttribute('viewBox','0 0 64 64');
    svgEl.style.cssText = 'width:72%;height:72%;';
    const shapes = [
      ['circle',{cx:32,cy:32,r:18,fill:'none',stroke:'rgba(255,255,255,0.92)','stroke-width':2.4}],
      ['line',{x1:14,y1:32,x2:50,y2:32,stroke:'rgba(255,255,255,0.75)','stroke-width':1.8}],
      ['line',{x1:32,y1:14,x2:32,y2:50,stroke:'rgba(255,255,255,0.75)','stroke-width':1.8}],
      ['path',{d:'M32 14 Q20 32 32 50',fill:'none',stroke:'rgba(255,255,255,0.65)','stroke-width':1.8}],
      ['path',{d:'M32 14 Q44 32 32 50',fill:'none',stroke:'rgba(255,255,255,0.65)','stroke-width':1.8}],
    ];
    shapes.forEach(([tag,attrs])=>{
      const el = document.createElementNS(svgNS,tag);
      Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
      svgEl.appendChild(el);
    });
    av.appendChild(svgEl);
    wrap.appendChild(av);
  }
};

window._logoLoaded = function(img) {
  if (img.src.startsWith('data:')) return; 
  if (parseInt(img.dataset.step) === 1 &&
      img.src.includes('google.com/s2/favicons') &&
      img.naturalWidth > 0 && img.naturalWidth <= 16) {
    window._logoFail(img);
  }
};

function _globeSVG(c1, c2) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${c1}"/>` +
    `<circle cx="32" cy="32" r="18" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.2"/>` +
    `<line x1="14" y1="32" x2="50" y2="32" stroke="rgba(255,255,255,0.7)" stroke-width="1.7"/>` +
    `<line x1="32" y1="14" x2="32" y2="50" stroke="rgba(255,255,255,0.7)" stroke-width="1.7"/>` +
    `<path d="M32 14 Q20 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.7"/>` +
    `<path d="M32 14 Q44 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.7"/>` +
    `</svg>`
  )}`;
}

function _gradientGlobeDiv(c1, c2, cls) {
  return `<div class="${cls} transition-transform group-hover:scale-110 flex items-center justify-center flex-shrink-0"
    style="background:linear-gradient(135deg,${c1},${c2});border-radius:inherit;overflow:hidden;">
    <svg viewBox="0 0 64 64" style="width:72%;height:72%;min-width:0;min-height:0;" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="18" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="2.4"/>
      <line x1="14" y1="32" x2="50" y2="32" stroke="rgba(255,255,255,0.75)" stroke-width="1.8"/>
      <line x1="32" y1="14" x2="32" y2="50" stroke="rgba(255,255,255,0.75)" stroke-width="1.8"/>
      <path d="M32 14 Q20 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.8"/>
      <path d="M32 14 Q44 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.8"/>
    </svg>
  </div>`;
}

function iconHTML(item, cls="w-10 h-10 object-contain drop-shadow-sm") {
const domain = getDomain(item.u);

const palettes = [
  ['#6366f1','#8b5cf6'],['#ec4899','#f97316'],['#06b6d4','#6366f1'],
  ['#10b981','#06b6d4'],['#f59e0b','#ef4444'],['#8b5cf6','#ec4899'],
  ['#14b8a6','#3b82f6'],['#f97316','#fbbf24'],['#d946ef','#6366f1'],
  ['#ef4444','#f97316'],['#84cc16','#10b981'],['#a855f7','#ec4899'],
  ['#0ea5e9','#06b6d4'],['#f43f5e','#fb7185'],['#7c3aed','#4f46e5'],
  ['#059669','#84cc16'],['#ea580c','#f59e0b'],['#be185d','#9333ea'],
  ['#0284c7','#0ea5e9'],['#16a34a','#15803d'],['#dc2626','#b91c1c'],
  ['#7c3aed','#c026d3'],['#0891b2','#0e7490'],['#ca8a04','#b45309']
];
let hash = 0;
const _nm = String(item.n || '');
for(let i=0;i<_nm.length;i++) hash = _nm.charCodeAt(i)+((hash<<5)-hash);
const [c1,c2] = palettes[Math.abs(hash) % palettes.length];

// Logo manzili ulashilgan ro'yxatdan ham kelishi mumkin — faqat http(s)/data:image va qochirilgan holda
const _lg = String(item.logoUrl || item.logo_url || '').trim();
const customLogo = /^(https?:\/\/|\/|data:image\/)/i.test(_lg) ? _lg : '';

const hasRealDomain = domain && domain.includes('.');
if (!hasRealDomain && !customLogo) {
  return _gradientGlobeDiv(c1, c2, cls.replace('object-contain',''));
}

const svgData = _globeSVG(c1, c2);
const faviconSrc = customLogo || `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

return `<img src="${svgData}" data-src="${escHtml(faviconSrc)}" alt="${escHtml(unEnt(_nm))}" loading="lazy"
  class="${cls} transition-transform group-hover:scale-110 lz-img"
  data-domain="${domain}"
  data-svg="${svgData}"
  data-step="${customLogo ? '2' : '1'}"
  onload="window._logoLoaded(this)"
  onerror="window._logoFail(this)">`;
}

function getClicks(name){
return globalClicks[name] || 0;
}

const CLICK_THROTTLE_MS = 2 * 60 * 60 * 1000; 
function _canClick(name){
  const key = 'lh_ct_' + name.replace(/[^a-zA-Z0-9]/g,'_');
  const last = parseInt(localStorage.getItem(key)||'0',10);
  return Date.now() - last > CLICK_THROTTLE_MS;
}
function _markClicked(name){
  const key = 'lh_ct_' + name.replace(/[^a-zA-Z0-9]/g,'_');
  localStorage.setItem(key, String(Date.now()));
}

function addClick(name){
// Qidiruv natijasidan resurs ochildi — demak qidiruv yakunlangan, tarixga yoziladi
if (typeof commitHist === 'function' && typeof query === 'string' && query.trim()) commitHist(query);
const doCount = _canClick(name);
if(doCount){
  _markClicked(name);
  globalClicks[name] = (globalClicks[name]||0) + 1;
  _saveClicksCache(); 
  _updateCountEl(name, globalClicks[name]);
  renderTrending();
  updateSidebarStats();
  _supaIncrement(name).then(serverVal => {
    if(serverVal !== null && serverVal !== globalClicks[name]){
      globalClicks[name] = serverVal;
      _saveClicksCache(); 
      _updateCountEl(name, serverVal);
      updateSidebarStats();
    }
  });
}

// Topilganda darhol to'xtatadigan qidiruv (forEach dan tezroq)
let foundItem = null;
outer: for(const c of DATA){
  for(const i of c.items){
    if(i.n === name){ foundItem = i; break outer; }
  }
}
if(foundItem){
  recentlyVisited = [foundItem, ...recentlyVisited.filter(i=>i.n!==name)].slice(0,8);
  localStorage.setItem('lh_recent', JSON.stringify(recentlyVisited));
  renderRecent();
}
}