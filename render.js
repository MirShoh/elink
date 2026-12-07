// ─── Aqlli qidiruv: o'zbek / rus / ingliz tillarida, kirill ↔ lotin, imlo xatolari, qo'shimchalar va sinonimlar ───
// Har bir resurs uchun so'zlar ro'yxati bir marta tuziladi (nom, domen, tavsif, bo'lim, teglar; ruscha/inglizcha
// sahifada o'zbekcha asl tavsif ham). Savol so'zlari: aniq mos → boshlanishi mos → 1–2 harf xato bilan mos.
// Natija: 0 (mos emas) yoki ball (qanchalik yuqori — shuncha oldinda).
const SEARCH = (function(){
  const CYR = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o',
    'п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya',
    'ў':'o','қ':'q','ғ':'g','ҳ':'h'};
  const norm = s => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] || c)
    .replace(/[ʻʼ‘’'`´]/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();
  const STOP = new Set(('va bilan uchun ham yoki bu shu qanday qilib nima qayerda kerak bor eng ' +
    'i v na s dlya ili kak gde chto eto po ot do iz za the a an and or for to of in on with best top free').split(' '));
  const UZ_SUF = /(larning|larini|lardan|larga|larda|ning|lari|dagi|lar|dan|ga|ka|qa|da|ni|ini|si)$/;
  const RU_SUF = /(iyami|yami|ami|ogo|ego|omu|emu|iyu|uyu|aya|yaya|iye|oye|iy|yy|oy|ey|ov|ev|am|yam|om|em|ax|yax|ix|ie|oe|ye|a|ya|o|e|i|u|yu)$/;
  const EN_SUF = /(ing|ers|er|es|s)$/;
  const stem = w => {
    if (w.length <= 4) return w;
    let r = w.replace(UZ_SUF, '');
    if (r === w) r = w.replace(RU_SUF, '');
    if (r === w) r = w.replace(EN_SUF, '');
    return r.length >= 3 ? r : w;
  };
  // Bir ma'noli so'zlar guruhi (o'zbek / rus / ingliz) — "паспорт" deb yozsa "pasport" ham topiladi
  const SYN = [
    'pasport pasporti passport pasportni zagranpasport zagran', 'soliq nalog tax taxes soliqqa', 'kredit loan qarz zaym kreditni',
    'bank banki banking', 'tolov oplata payment pay tolash platezh', 'ish rabota job jobs vakansiya vakansii vacancy career',
    'tarjima perevod translate translator perevodchik tarjimon', 'rasm kartinka izobrazhenie image images photo foto surat',
    'video videolar rolik', 'musiqa muzyka music qoshiq pesni', 'kino film filmy movie movies serial', 'taksi taxi',
    'ovqat eda food yetkazib dostavka delivery', 'dars urok lesson darslar uroki', 'til yazyk language tillar',
    'ingliz angliyskiy english ingliz tili', 'rus russkiy russian', 'maktab shkola school', 'universitet vuz university otm oliygoh',
    'kitob kniga book books', 'obhavo havo pogoda weather prognoz', 'xarita karta map maps', 'hamyon koshelek wallet',
    'kripto kriptovalyuta crypto bitcoin', 'dizayn design', 'dasturlash programmirovanie programming code kod dasturchi razrabotka developer',
    'suniy intellekt ai ii neyroset neural', 'moy my mening mine', 'pochta email mail', 'shifokor vrach doctor', 'kasalxona bolnitsa hospital klinika clinic',
    'dori lekarstvo apteka pharmacy dorixona', 'sugurta strahovka insurance', 'avto avtomobil mashina car auto', 'uy kvartira house apartment uy joy',
    'sayohat puteshestvie travel tur', 'aviachipta aviabilet flight chipta bilet ticket', 'poyezd poezd train', 'yangilik novosti news',
    'oyin igra game games', 'kurs kursy course courses', 'test testy exam imtihon ekzamen', 'davlat gos government', 'xizmat usluga service',
    'ariza zayavlenie application', 'hujjat dokument document', 'elektron imzo eri ecp signature', 'yordam pomosh help', 'bepul besplatno free',
    'telefon phone mobil', 'internet', 'vpn', 'chat', 'prezentatsiya prezentatsii presentation slides slayd', 'jadval tablitsa spreadsheet excel',
    'rezyume rezume resume cv', 'frilans freelance', 'savdo torgovlya shop magazin dokon store', 'kiyim odezhda clothes'
  ].map(g => g.split(' ').map(stem));
  // Sinonim so'z boshi sifatida faqat 4+ harfli bo'lsa ("nalog" → "nalogovaya"); qisqasi faqat aynan yoki ko'plikda
  // ("tax" → "taxi" EMAS: aks holda "soliq" qidirsa taksi ilovalari chiqib qolardi; "car" → "career" ham)
  const synHit = (w, x) => w === x || (x.length >= 4 ? w.startsWith(x) : w === x + 's');
  const SYN_OF = new Map();
  SYN.forEach(g => g.forEach(w => { const s = SYN_OF.get(w) || new Set(); g.forEach(x => s.add(x)); SYN_OF.set(w, s); }));

  const words = s => norm(s).split(' ').filter(w => w && !STOP.has(w));
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const docs = new WeakMap();
  function docOf(item, cat) {
    let d = docs.get(item);
    if (d) return d;
    const f = (text, w) => ({ w, words: words(text).map(stem) });
    d = {
      name: norm(item.n),
      fields: [f(item.n, 6), f(host(item.u).replace(/\./g, ' '), 4), f(item.d, 2.2), f(item._d0, 1.6),
        f(cat ? cat.title : '', 1.4), f(cat ? cat._t0 : '', 1), f((item.t || []).join(' '), 0.6)]
    };
    docs.set(item, d);
    return d;
  }
  function lev1(a, b, max) {   // tahrir masofasi (max dan oshsa — max+1)
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function tokScore(t, w) {
    if (w === t) return 1;
    if (t.length >= 2 && w.startsWith(t)) return t.length <= 3 && w.length > t.length ? 0.55 : 0.85;   // qisqa so'z boshqa so'zning boshi bo'lsa — kuchsizroq
    if (t.length >= 4 && w.length >= 4 && t.startsWith(w)) return 0.7;
    // Imlo xatosi: 6+ harfli so'zda 1 ta, 9+ harflida 2 ta xato; birinchi harf bir xil bo'lishi kerak
    if (t.length >= 6 && w[0] === t[0]) { const max = t.length >= 9 ? 2 : 1; const d = lev1(t, w.slice(0, t.length + max), max); if (d <= max) return d === 1 ? 0.6 : 0.45; }
    if (t.length >= 3 && w.length > t.length && w.endsWith(t)) return 0.3;   // kuchsiz: "nalog" → "Analog", "karta" → "Flipkart" oldinga chiqmasin   // qo'shma nom: "vpn" → "protonvpn"
    if (t.length >= 6 && w.length >= 5 && w.startsWith(t.slice(0, t.length - 2))) return 0.45;   // umumiy o'zak: "udalit" → "udalenie"
    return 0;
  }
  let lastQ = null, qTokens = [], qNorm = '', cache = new WeakMap();
  function prepare(q) {
    if (q === lastQ) return;
    lastQ = q; cache = new WeakMap(); qNorm = norm(q);
    qTokens = words(q).map(stem).map(t => ({ t, syn: [...(SYN_OF.get(t) || [])].filter(x => x !== t) }));
  }
  function score(item, cat, q) {
    prepare(q != null ? q : (query || ''));
    if (!qTokens.length && !qNorm) return 1;
    if (cache.has(item)) return cache.get(item);
    const d = docOf(item, cat);
    let total = 0, hit = 0;
    for (const { t, syn } of qTokens) {
      let best = 0;
      for (const fl of d.fields) for (const w of fl.words) {
        let s = tokScore(t, w);
        if (s < 0.85) for (const x of syn) { if (synHit(w, x)) { s = Math.max(s, 0.35); break; } }   // sinonim — aniq so'zdan pastroq ("to'lov": avval Click/Payme, keyin Apple Pay)
        if (s * fl.w > best) best = s * fl.w;
      }
      if (best > 0) hit++;
      total += best;
    }
    let s = 0;
    if (qTokens.length && hit === qTokens.length) s = total;                      // hamma so'z topildi
    else if (qTokens.length >= 3 && hit >= qTokens.length - 1) s = total * 0.5;   // uzun savolda bitta so'z yetmasa ham
    // Nomning o'zi bilan moslik — eng oldinga
    if (qNorm && d.name === qNorm) s += 30;
    else if (qNorm && d.name.startsWith(qNorm)) s += 15;
    else if (qNorm.length >= 3 && (' ' + d.name + ' ').includes(' ' + qNorm + ' ')) s += 8;
    cache.set(item, s);
    return s;
  }
  // "To'g'ri yozilgan" qidiruv: har bir so'z biror resursda aynan, so'z boshi sifatida yoki sinonim orqali bor
  // (imlo xatosiga chidamli moslik bu yerda hisobga olinmaydi) — tarixga faqat shunday qidiruv yoziladi
  function strict(item, cat, q) {
    prepare(q);
    if (!qTokens.length) return !!qNorm && docOf(item, cat).name.includes(qNorm);
    const d = docOf(item, cat);
    return qTokens.every(({ t, syn }) => d.fields.some(fl => fl.words.some(w =>
      w === t || (t.length >= 2 && w.startsWith(t)) || syn.some(x => synHit(w, x)))));
  }
  return { score, norm, strict };
})();

function renderTrending() {
  const sec = $('trendingSection'), grid = $('trendingGrid');
  if (query && query.trim()) { sec.classList.add('hidden'); return; }
  const all = [];
  DATA.forEach(c => {
    if (c.id !== 'my_apps') c.items.forEach(i => { if (getClicks(i.n) > 0) all.push({ ...i, _cat: c }); });
  });
  all.sort((a, b) => getClicks(b.n) - getClicks(a.n));
  const top = all.slice(0, 7);
  if (!top.length) { sec.classList.add('hidden'); return; }
  sec.classList.remove('hidden');
  grid.innerHTML = top.map((item, idx) => {
    function _escAttr(s){ return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }
    const esc    = _escAttr(item.n);
    const rawUrl = (item.u||'').trim();
    const safeRawUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
    const escUrl = _escAttr(safeRawUrl);
    const isMob  = item.t?.includes('mobil');
    const hasWeb = item.t?.includes('web');
    const clickAct = (isMob || item.androidUrl)
      ? `openPlatformModal('${esc}','${escUrl}',${hasWeb},true)`
      : `addClick('${esc}');setTimeout(()=>rerenderClickFor('${esc}'),50);window.open('${escUrl}','_blank','noopener,noreferrer')`;
    const rankCls = idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-slate-400' : idx === 2 ? 'text-orange-500' : 'text-violet-400';
    return `
      <div onclick="${clickAct}" class="trend-card group">
        <span class="text-[9px] font-black ${rankCls} w-5 text-center">#${idx + 1}</span>
        <div class="shrink-0">${iconHTML(item, 'w-7 h-7 rounded-lg shadow-sm object-contain')}</div>
        <span class="text-[11px] font-bold text-slate-800 dark:text-white">${item.n}</span>
        <span class="flex items-center gap-0.5 text-[10px] font-black text-orange-500"><i class="fa-solid fa-fire text-[8px]"></i>${getClicks(item.n)}</span>
      </div>`;
  }).join('');
  if (_imgObserver) grid.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
}

function hl(s,q){
if(!q||!s) return escHtml(s)||'';
// Avval HTML escape, keyin highlight — XSS oldini olish
const safe = escHtml(String(s));
const safeQ = escHtml(String(q));
const rx = new RegExp(`(${safeQ.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
return safe.replace(rx,'<mark>$1</mark>');
}

// Hech narsa topilmagan qidiruvlar admin panelga ("Topilmagan qidiruvlar") — yangi resurs qo'shish uchun
let _missT = null; const _missSent = new Set();
function _logMiss(q){
  q = String(q || '').replace(/\s+/g, ' ').trim();
  if (q.length < 2 || q.length > 120) return;
  clearTimeout(_missT);
  _missT = setTimeout(() => {
    if (query.trim() !== q) return;   // foydalanuvchi hali yozyapti
    const k = q.toLowerCase(); if (_missSent.has(k)) return;
    // Bo'lim ichida topilmasa — butun katalogda bormi? Bor bo'lsa, bu "topilmagan" emas
    if (DATA.some(c => c.id !== 'my_apps' && (c.items || []).some(i => SEARCH.score(i, c, q) > 0))) return;
    _missSent.add(k);
    fetch('/api/miss', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q, lang: window.ELINK_LANG || 'uz' }) }).catch(() => {});
  }, 1800);
}
function matchItem(item, cat){
const q2=query.trim();
const textOk=!q2||SEARCH.score(item,cat)>0;
const tagOk=!filters.length||filters.every(f=>item.t&&item.t.includes(f));
return textOk&&tagOk;
}
function sortItems(arr){
if(sortMode==='az') return [...arr].sort((a,b)=>a.n.localeCompare(b.n));
if(sortMode==='za') return [...arr].sort((a,b)=>b.n.localeCompare(a.n));
if(sortMode==='popular') return [...arr].sort((a,b)=>getClicks(b.n)-getClicks(a.n));
// Qidiruvda — eng mos natijalar oldinda
if(query.trim()) return [...arr].sort((a,b)=>SEARCH.score(b)-SEARCH.score(a));
return arr;
}


// ─── "Qanday qilinadi?" qo'llanmalari: menyudagi bo'lim va kartalardagi "Qo'llanma" belgisi ───
let GUIDES = [];
let GUIDE_BY_HOST = new Map();
// Tekshiruv rejimi: ?qoralama=1 bilan bir marta ochilsa, shu brauzer oynasida boshqa sahifalarga o'tganda ham saqlanadi
const GUIDE_DRAFTS = (function(){
  try {
    if (/[?&]qoralama=1/.test(location.search)) sessionStorage.setItem('elink_qoralama', '1');
    if (/[?&]qoralama=0/.test(location.search)) sessionStorage.removeItem('elink_qoralama');
    return sessionStorage.getItem('elink_qoralama') === '1';
  } catch (e) { return /[?&]qoralama=1/.test(location.search); }
})();
const GUIDE_PFX = window.ELINK_LANG ? '/' + window.ELINK_LANG : '';   // /ru/, /en/ katalogida qo'llanmalar ham shu tilda
function guidesHref(slug){ return GUIDE_PFX + '/qanday/' + (slug ? slug + '/' : (GUIDE_DRAFTS ? '?qoralama=1' : '')); }
function _hostOf(u){ try { return new URL(u).hostname.replace(/^www\./,'').toLowerCase(); } catch(e){ return ''; } }
function guidesFor(item){ return (item && !item.isCustom && GUIDE_BY_HOST.get(_hostOf(item.u))) || null; }

async function loadGuides(){
  try {
    // Server ro'yxatni sahifaga o'rnatgan bo'lsa (window.__QJSON) — so'rovsiz, birinchi chizishdayoq
    let list = !GUIDE_DRAFTS && Array.isArray(window.__QJSON) ? window.__QJSON : null;
    if (!list) {
      const r = await fetch('/qanday.json' + (GUIDE_DRAFTS ? '?qoralama=1' : (window.ELINK_LANG ? '?lang=' + window.ELINK_LANG : '')));
      if(!r.ok) return;
      list = await r.json();
    }
    if(!Array.isArray(list)) return;
    GUIDES = list;
    GUIDE_BY_HOST = new Map();
    list.forEach(g => (g.hosts||[]).forEach(h => {
      if(!GUIDE_BY_HOST.has(h)) GUIDE_BY_HOST.set(h, []);
      GUIDE_BY_HOST.get(h).push(g);
    }));
  } catch(e) {}
}

// Kartadagi belgi bosilganda: 1 ta qo'llanma bo'lsa — to'g'ri unga, bir nechta bo'lsa — ro'yxat oynasi
window.openGuides = function(name, host){
  const list = GUIDE_BY_HOST.get(host) || [];
  if(!list.length) return;
  if(list.length === 1){ location.href = guidesHref(list[0].slug); return; }
  document.getElementById('gdModal')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'gdModal';
  wrap.className = 'gd-back';
  wrap.innerHTML = `<div class="gd-box" role="dialog" aria-modal="true" aria-labelledby="gdTitle">
    <div class="gd-head"><div><b id="gdTitle"><i class="fa-solid fa-book-open" style="color:#8b5cf6;margin-right:6px" aria-hidden="true"></i>${escHtml(name)} — qo'llanmalar</b><small>Shu sayt orqali bajariladigan ishlar, qadamma-qadam</small></div>
      <button class="gd-x" aria-label="Yopish" onclick="document.getElementById('gdModal').remove()"><i class="fa-solid fa-xmark"></i></button></div>
    <ul class="gd-list">${list.map(g => `<li><a href="${guidesHref(g.slug)}"><span>${escHtml(g.title)}${g.duration ? `<small><i class="fa-solid fa-clock" aria-hidden="true"></i> ${escHtml(g.duration)}</small>` : ''}</span><i class="fa-solid fa-arrow-right ar" aria-hidden="true"></i></a></li>`).join('')}</ul>
    <a class="gd-all" href="${guidesHref()}"><i class="fa-solid fa-list" aria-hidden="true"></i> Barcha qo'llanmalar →</a></div>`;
  wrap.addEventListener('click', e => { if(e.target === wrap) wrap.remove(); });
  document.addEventListener('keydown', function onEsc(e){ if(e.key === 'Escape'){ wrap.remove(); document.removeEventListener('keydown', onEsc); } });
  document.body.appendChild(wrap);
  wrap.querySelector('a')?.focus();
};

function card(item){
const isFav      = favorites.includes(item.n);
const isBepul    = item.t?.includes('bepul');
const isPullik   = item.t?.includes('pullik');
const isMob      = item.t?.includes('mobil');
const hasWeb     = item.t?.includes('web') || item.isCustom ||
  (item.u && !item.u.includes('play.google.com') && !item.u.includes('apps.apple.com') && !item.u.includes('appgallery.huawei'));
const isCustom   = item.isCustom;
const isVerified = !!item.v;
const q2         = query.trim();
const c          = getClicks(item.n);
const isHot      = !!item._isTop;
// Backslash, single-quote va double-quote ni ham escape qilish (XSS oldini olish)
function _escAttr(s){ return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }
const esc    = _escAttr(item.n);
const rawUrl = (item.u||'').trim();
// Faqat http(s) va market URL-lariga ruxsat
const safeRawUrl = /^(https?:\/\/|market:\/\/)/i.test(rawUrl) ? rawUrl : '';
const escUrl = _escAttr(safeRawUrl);
const safeName   = isCustom ? escHtml(unEnt(item.n)) : item.n;
const safeDesc   = isCustom ? escHtml(unEnt(item.d||'')) : (item.d||'');
// hl() o'zi escape qiladi — unga xom (dekodlangan) matn beriladi, aks holda ikki marta escape bo'ladi
const hlName = isCustom ? unEnt(item.n) : item.n;
const hlDesc = isCustom ? unEnt(item.d||'') : (item.d||'');

const mainClick = isCustom
  ? `if(!openItemUrls('${esc}'))window.open('${escUrl}','_blank','noopener,noreferrer')`
  : (isMob || item.androidUrl)
    ? `openPlatformModal('${esc}','${escUrl}',${hasWeb},${!!(isMob||item.androidUrl)})`
    : `addClick('${esc}');setTimeout(()=>rerenderClickFor('${esc}'),50);window.open('${escUrl}','_blank','noopener,noreferrer')`;

const itemGuides = guidesFor(item);
const guideHost  = itemGuides ? _escAttr(_hostOf(item.u)) : '';
const badges = [
  itemGuides ? `<button type="button" class="badge-guide" onclick="event.stopPropagation();openGuides('${esc}','${guideHost}')"
      title="${safeName} orqali nima qilish mumkin — qadamma-qadam qo'llanma"
      aria-label="${safeName} bo'yicha qo'llanmalar (${itemGuides.length} ta)"><i class="fa-solid fa-book-open" aria-hidden="true"></i>${itemGuides.length > 1 ? itemGuides.length + " ta qo'llanma" : "Qo'llanma"}</button>` : '',
  isBepul  ? `<span class="badge-bepul">✓ Bepul</span>` : '',
  isPullik ? `<span class="badge-pullik">💎 Pullik</span>` : '',
  isCustom ? `<span class="badge-custom">Shaxsiy</span>` : '',
  hasWeb && isMob ? `<span class="badge-web" title="Veb-sayt"><i class="fa-solid fa-globe text-[9px]"></i></span>` : '',
  isMob    ? `<span class="badge-mob" title="Mobil ilova"><i class="fa-solid fa-mobile-screen-button text-[9px]"></i></span>` : '',
].filter(Boolean).join('');

return `
<article onclick="${mainClick}" aria-label="${safeName}" class="card glass rounded-2xl p-4 flex flex-col h-full group relative cursor-pointer">
  ${isHot ? `<div class="ribbon-top" aria-label="Top resurs"><i class="fa-solid fa-fire text-[8px] mr-0.5" aria-hidden="true"></i>Top</div>` : ''}

  <!-- TOP RIGHT: fav + drag handle for custom -->
  <div class="absolute top-3 right-3 flex items-center gap-1.5 z-20">
    ${isCustom ? `
    <div class="drag-handle opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing" title="Tartibni o'zgartirish">
      <i class="fa-solid fa-grip-dots-vertical text-[9px]"></i>
    </div>` : ''}
    <button onclick="event.stopPropagation();toggleFav('${esc}',this)"
        aria-label="${isFav ? `${safeName}ni sevimlilardan olib tashlash` : `${safeName}ni sevimlilarga qo'shish`}"
        aria-pressed="${isFav}"
        class="fav-btn w-7 h-7 rounded-full flex items-center justify-center text-[11px] shadow-sm backdrop-blur-sm transition-colors ${isFav?'bg-rose-100 text-rose-500 dark:bg-rose-500/20':isCustom?'bg-transparent text-slate-300 opacity-0 group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10':'bg-white/80 dark:bg-slate-800/80 text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'}">
        <i class="fa-${isFav?'solid':'regular'} fa-heart" aria-hidden="true"></i>
    </button>
  </div>

  <!-- LOGO + NAME + BADGES -->
  <div class="flex items-start gap-3 mb-2.5 relative z-10 pr-9">
    <div class="shrink-0">
      <div class="card-logo-wrap">
        ${iconHTML(item, 'w-11 h-11 object-contain')}
      </div>
    </div>
    <div class="flex-1 min-w-0 pt-0.5">
      <div class="font-black text-[14px] text-slate-900 dark:text-white leading-snug flex items-center gap-1.5">
        <span class="truncate">${hl(hlName,q2)}</span>
        ${isVerified ? `<span class="verified-icon" title="Rasmiy va ishonchli platforma"><svg width="16" height="16" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.477-1.044.507-1.68.135-.636.08-1.3-.144-1.9.587-.274 1.087-.705 1.443-1.245.356-.54.555-1.17.574-1.817z" fill="#1D9BF0"/><path d="M9.662 14.854l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246-5.683 6.206z" fill="white"/></svg></span>` : ''}
      </div>
      <div class="flex flex-wrap gap-1 mt-1.5 items-center">${badges}</div>
    </div>
  </div>

  <!-- DESCRIPTION -->
  <p class="text-[11.5px] text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors line-clamp-2 leading-relaxed ${isCustom?'':'flex-1'} relative z-10">${hl(hlDesc,q2)}</p>

  <!-- CARD FOOTER -->
  <div class="flex items-center justify-between ${isCustom?'mt-1.5 pt-1.5':'mt-2.5 pt-2'} border-t border-slate-100/80 dark:border-slate-800/50 relative z-10">
    ${isCustom ? `
    <!-- Shaxsiy: o'ng pastda hover ikonkalar -->
    <div class="flex-1"></div>
    <div class="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 fd-acts transition-opacity">
      <button onclick="event.stopPropagation();openMoveFolder('${esc}',this)" aria-label="${safeName}ni papkaga ko'chirish" title="Papkaga ko'chirish"
          class="card-action-btn text-slate-400 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10">
          <i class="fa-solid fa-folder-open text-[11px]" aria-hidden="true"></i>
      </button>
      <button onclick="event.stopPropagation();openEditModal('${esc}')" aria-label="${safeName}ni tahrirlash"
          class="card-action-btn text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10">
          <i class="fa-solid fa-pen text-[11px]" aria-hidden="true"></i>
      </button>
      <button onclick="event.stopPropagation();deleteCustomApp('${esc}')" aria-label="${safeName}ni o'chirish"
          class="card-action-btn text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
          <i class="fa-solid fa-trash text-[11px]" aria-hidden="true"></i>
      </button>
    </div>
    ` : `
    <!-- Oddiy: Ko'rishlar + Report + Share -->
    <div class="flex items-center gap-1 text-[10px] font-bold rounded-full px-1.5 py-0.5
      ${c ? 'text-violet-500 dark:text-violet-400' : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity'}"
      id="cb-${item.n.replace(/[^a-zA-Z0-9]/g,'_')}" aria-label="${safeName} ko'rishlar soni: ${c||0}">
      <i class="fa-regular fa-eye text-[9px]" aria-hidden="true"></i>
      <span>${c||0}</span>
    </div>
    <div class="flex items-center gap-1.5">
      <button onclick="event.stopPropagation();openReportModal('${esc}','${escUrl}')"
          aria-label="${safeName} uchun muammo bildirish"
          class="card-action-btn text-slate-400 dark:text-slate-500 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10">
          <i class="fa-solid fa-triangle-exclamation text-sm" aria-hidden="true"></i>
      </button>
      <button onclick="event.stopPropagation();shareCard('${esc}','${escUrl}')"
          aria-label="${safeName}ni ulashish"
          class="card-action-btn text-slate-400 dark:text-slate-500 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10">
          <i class="fa-solid fa-share-nodes text-sm" aria-hidden="true"></i>
      </button>
    </div>
    `}
  </div>

</article>`;
}

window.rerenderClickFor = function(name){
const id='cb-'+name.replace(/[^a-zA-Z0-9]/g,'_');
const el=document.getElementById(id);
if(!el) return;
const c=getClicks(name);
el.innerHTML = `<i class="fa-regular fa-eye text-[9px]"></i><span>${c}</span>`;
el.classList.remove('text-slate-300','dark:text-slate-600','opacity-0','group-hover:opacity-100','transition-opacity');
el.classList.add('text-violet-500','dark:text-violet-400','do-pop');
setTimeout(()=>el.classList.remove('do-pop'),200);
renderTrending();
};

window.toggleFav = function(name, btn, silent){
  if(!name) return;
  var wasIn = favorites.includes(name);
  favorites = wasIn ? favorites.filter(function(n){ return n !== name; }) : favorites.concat([name]);
  localStorage.setItem('lh_favs', JSON.stringify(favorites));
  saveUserDataToSupabase();
  var on = favorites.includes(name);
  if(!silent && on) showToast("Saqlanganlarga qo'shildi!", 'fa-heart text-rose-400');
  // Bosilgan tugmani yangilaymiz
  if(btn){
    var isCv = btn.classList.contains('cv-fav-btn');
    var sz = btn.classList.contains('w-6') ? 'w-6 h-6' : 'w-7 h-7';
    btn.className = (isCv ? 'cv-fav-btn ' : '') + 'fav-btn ' + sz + ' rounded-full flex items-center justify-center shrink-0 text-[11px] transition-colors ' + (on ? 'bg-rose-100 text-rose-500 dark:bg-rose-500/20' : 'text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10');
    btn.innerHTML = '<i class="fa-' + (on ? 'solid' : 'regular') + ' fa-heart"></i>';
  }
  renderNav();
  if(activeCat === 'favorites') renderContent();
};

function renderNav(){
const total=DATA.reduce((a,c)=> c.id !== 'my_apps' ? a+c.items.length : a,0);
$('sidebarCount').textContent=`${total} ta resurs`;

const mobCnt = $('mobResCount');
if(mobCnt) mobCnt.textContent = total + ' ta resurs';


const navBtn = (onclick, title, icon, label, count, extraClass='', countClass='') => {
  const isActive = extraClass.includes('nav-active') || extraClass.includes('bg-violet-100') || extraClass.includes('bg-rose-50') || extraClass.includes('bg-violet-50');
  return `<button onclick="${onclick}" aria-label="${label}${count ? ` (${count} ta)` : ''}" ${isActive ? 'aria-current="page"' : ''}
    class="sb-nav-item ${extraClass} w-full flex items-center justify-between px-3 py-1 rounded-xl transition-all text-sm group">
    <div class="flex items-center gap-2.5 min-w-0 overflow-hidden">
      <i class="fa-solid ${icon} w-4 text-center text-xs opacity-55 group-hover:opacity-100 transition-opacity shrink-0" aria-hidden="true"></i>
      <span class="truncate text-left">${label}</span>
    </div>
    ${count ? `<span class="text-[9px] px-1.5 py-0.5 rounded-full ${countClass} shrink-0 font-bold" aria-hidden="true">${count}</span>` : ''}
  </button>`;
};


const myActive = activeCat==='my_apps';
const myCountCls = myActive ? 'bg-violet-200 dark:bg-violet-500/30 text-violet-600 dark:text-violet-300' : 'bg-slate-200 dark:bg-slate-700/80 text-slate-500';
const myExtraCls = myActive ? 'bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 font-bold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50';
const pinned = navBtn(`setCat('my_apps')`, "Shaxsiy ro'yxat", 'fa-folder-open',
  "Shaxsiy ro'yxat", customApps.length||'', myExtraCls, myCountCls);


  const favActive = activeCat==='favorites';
const favCountCls = favActive ? 'bg-rose-200 dark:bg-rose-500/30 text-rose-600' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-500';
const favExtraCls = favActive ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 font-bold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50';
const favPinned = navBtn(`setCat('favorites')`, 'Saqlanganlar', 'fa-heart', 'Saqlanganlar',
  favorites.length||'', favExtraCls, favCountCls);

const collActive = activeCat==='collections';
const collExtraCls = collActive ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 font-bold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50';
const collBtn = navBtn(`setCat('collections')`, 'Tavsiyalar', 'fa-star', 'Tavsiyalar',
  getCollections().length||'', collExtraCls, collActive?'bg-violet-200 dark:bg-violet-500/30 text-violet-600':'bg-slate-200 dark:bg-slate-700/80 text-slate-500');
// "Qanday qilinadi?" — doim ko'rinadi (qo'llanmalar hali qoralama bo'lsa ham bo'lim sahifasi ochiladi)
const guideLink = `<a href="${guidesHref()}" aria-label="Qanday qilinadi? — qadamma-qadam qo'llanmalar"
    class="sb-nav-item sb-guide w-full flex items-center justify-between px-3 py-1 rounded-xl transition-all text-sm group mt-0.5">
    <div class="flex items-center gap-2.5 min-w-0 overflow-hidden">
      <i class="fa-solid fa-book-open w-4 text-center text-xs shrink-0" aria-hidden="true"></i>
      <span class="truncate text-left">Qanday qilinadi?</span>
    </div>
    <span class="guide-new" aria-hidden="true">Yangi</span>
  </a>`;
const homeActive = activeCat==='home';
const homeBtn = navBtn(`setCat('home')`, 'Bosh sahifa', 'fa-house', 'Bosh sahifa', '',
  homeActive ? 'bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 font-bold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50', '');
$('sidebarPinned').innerHTML = homeBtn + pinned + favPinned + collBtn + guideLink +
  `<div class="h-px w-full bg-slate-100 dark:bg-slate-800/80 mt-1.5 mb-0.5"></div>`;


  const allActive = activeCat==='all';

let s = navBtn(`setCat('all')`, 'Barchasi', 'fa-border-all', 'Barchasi', total,
  allActive ? 'nav-active' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50',
  allActive ? 'bg-slate-300 dark:bg-slate-600 text-slate-600 dark:text-slate-200' : 'bg-slate-200 dark:bg-slate-700/80 text-slate-500');

DATA.forEach(c=>{
  if(c.id==='my_apps') return;
  const cnt = c.items.filter(i=>matchItem(i,c)).length;
  const isAct = activeCat===c.id;
  s += navBtn(`setCat('${c.id}')`, c.title, c.icon, c.title, cnt,
    isAct ? 'nav-active' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50',
    isAct ? 'bg-violet-200 dark:bg-violet-500/25 text-violet-600 dark:text-violet-300' : 'bg-slate-100 dark:bg-slate-800/80 text-slate-400');
});

$('sidebarNav').innerHTML = s;


let m=`
  <button onclick="setCat('home')" aria-label="Bosh sahifa" ${activeCat==='home'?'aria-current="page"':''} class="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full border transition-all ${activeCat==='home'?'pill-active':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}"><i class="fa-solid fa-house text-[11px]" aria-hidden="true"></i></button>
  <button onclick="openCustomModal()" aria-label="Yangi resurs qo'shish" class="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/20 transition-all active:scale-95"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
  <button onclick="setCat('my_apps')" aria-label="Shaxsiy ro'yxat${customApps.length ? ` (${customApps.length} ta)` : ''}" ${activeCat==='my_apps'?'aria-current="page"':''} class="flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${activeCat==='my_apps'?'pill-active':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">🛠️ Shaxsiy${customApps.length?` <span class="text-[9px] bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 px-1 rounded-full font-black" aria-hidden="true">${customApps.length}</span>`:''}</button>
  <button onclick="setCat('favorites')" aria-label="Saqlanganlar${favorites.length ? ` (${favorites.length} ta)` : ''}" ${favActive?'aria-current="page"':''} class="flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${favActive?'bg-rose-500 text-white border-transparent shadow-lg shadow-rose-500/30':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">
    <i class="fa-solid fa-heart" aria-hidden="true"></i>${favorites.length?` <span class="text-[9px] ${favActive?'bg-white/25':'bg-rose-100 text-rose-500'} px-1 rounded-full font-black" aria-hidden="true">${favorites.length}</span>`:''}
  </button>
  <a href="${guidesHref()}" aria-label="Qanday qilinadi? — qadamma-qadam qo'llanmalar" class="guide-pill flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"><i class="fa-solid fa-book-open" aria-hidden="true"></i>Qo'llanmalar</a>
  <button onclick="setCat('all')" aria-label="Barcha resurslar (${total} ta)" ${allActive?'aria-current="page"':''} class="flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all ${allActive?'pill-active':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">Barchasi <span class="text-[9px] ${allActive?'bg-white/25 text-white':'bg-slate-100 dark:bg-slate-700 text-slate-400'} px-1.5 rounded-full font-black" aria-hidden="true">${total}</span></button>`;
DATA.forEach(c=>{
  if (c.id === 'my_apps') return;
  const cnt = c.items.filter(i=>matchItem(i,c)).length;
  const isAct = activeCat===c.id;
  m+=`<button onclick="setCat('${c.id}')" aria-label="${c.title} (${cnt} ta)" ${isAct?'aria-current="page"':''} class="flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap ${isAct?'pill-active':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">${c.title} <span class="text-[9px] ${isAct?'bg-white/25 text-white':'bg-slate-100 dark:bg-slate-700 text-slate-400'} px-1.5 rounded-full font-black" aria-hidden="true">${cnt}</span></button>`;
});

$('mobNav').innerHTML=m;
renderChips(); renderActiveBadges();
}

function renderChips(){
const colorMap = {
  emerald:['bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400',
            'bg-emerald-500 border-emerald-500 text-white shadow-emerald-500/25'],
  amber:  ['bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-400',
            'bg-amber-500 border-amber-500 text-white shadow-amber-500/25'],
  sky:    ['bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400',
            'bg-sky-500 border-sky-500 text-white shadow-sky-500/25'],
  blue:   ['bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/30 dark:text-blue-400',
            'bg-blue-500 border-blue-500 text-white shadow-blue-500/25'],
  green:  ['bg-green-50 border-green-200 text-green-700 dark:bg-green-500/10 dark:border-green-500/30 dark:text-green-400',
            'bg-green-500 border-green-500 text-white shadow-green-500/25'],
  violet: ['bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-500/10 dark:border-violet-500/30 dark:text-violet-400',
            'bg-violet-500 border-violet-500 text-white shadow-violet-500/25'],
};
const h=FILTERS.map(f=>{
  const on = filters.includes(f.id);
  const [offCls, onCls] = colorMap[f.color] || colorMap.violet;
  return `
  <button onclick="toggleFilter('${f.id}')" aria-pressed="${on}" aria-label="${f.label} filtri${on ? ' (faol, olib tashlash uchun bosing)' : ''}" class="filter-chip inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border transition-all ${on ? onCls+' shadow-md' : offCls}">
    <i class="${f.icon} text-[10px]" aria-hidden="true"></i>
    <span>${f.label}</span>
    ${on ? '<i class="fa-solid fa-xmark text-[9px] opacity-80 ml-0.5" aria-hidden="true"></i>' : ''}
  </button>`;
}).join('');
['deskChips','mobChips'].forEach(id => { const el = $(id); if (el) el.innerHTML = h; });   // Bepul/Ilova/Veb tugmalari olib tashlangan (2026-12-04)
const hasFilter=filters.length>0||sortMode!=='def';
$('clrFilters').style.opacity=hasFilter?'1':'0';
$('clrFilters').style.pointerEvents=hasFilter?'auto':'none';
}

function renderActiveBadges(){
const b=filters.map(f=>{
  const fo=FILTERS.find(x=>x.id===f);
  return `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400">
    ${fo?.label||f} <button onclick="toggleFilter('${f}')" aria-label="${fo?.label||f} filtrini olib tashlash" class="hover:text-red-500 ml-0.5 leading-none" aria-hidden="false">×</button>
  </span>`;
}).join('');
$('activeBadges').innerHTML=b;
}

window.toggleFilter=function(id){
filters=filters.includes(id)?filters.filter(x=>x!==id):[...filters,id];
renderNav(); renderContent();
};
window.clearAll=function(){
filters=[];sortMode='def';
if($('sSort')) $('sSort').value='def';
if($('topSort')) $('topSort').value='def';
renderNav(); renderContent();
};

// Bo'lim manzili: ?url=<slug> (masalan ?url=otmlar). Eski ?bolim= va ?cat=<id> havolalar ham ochiladi.
const CAT_SPECIAL_SLUG = { all: 'barchasi', my_apps: 'shaxsiy', favorites: 'saqlanganlar', collections: 'tavsiyalar' };
window.catSlug = id => CAT_SPECIAL_SLUG[id] || ((DATA.find(c => c.id === id) || {}).sl) || id;
window.catFromSlug = s => {
  if (!s) return null;
  const sp = Object.keys(CAT_SPECIAL_SLUG).find(k => CAT_SPECIAL_SLUG[k] === s);
  if (sp) return sp;
  const c = DATA.find(x => x.sl === s || x.id === s);
  return c ? c.id : (['all', 'home', 'my_apps', 'favorites', 'collections'].includes(s) ? s : null);
};
window.setCat=function(id){
activeCat=id; query=''; myFolderOpen=null;
// Manzil satrida joriy bo'lim (?url=...): til almashtirilsa yoki sahifa yangilansa — o'sha bo'lim ochiladi, bosh sahifa emas
try {
  const sp = new URLSearchParams(location.search);
  sp.delete('q');
  sp.delete('cat');
  sp.delete('bolim');
  if (id === 'home') sp.delete('url'); else sp.set('url', catSlug(id));
  const s = sp.toString();
  history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
} catch (e) {}
$('deskSrc').value=$('mobSrc').value='';
if($('catSrc')) $('catSrc').value='';
$('deskClr').classList.add('opacity-0', 'pointer-events-none');
$('mobClr').classList.add('opacity-0', 'pointer-events-none');
const catClr=$('catClr');
if(catClr){catClr.classList.add('opacity-0','pointer-events-none');}
hideDrop();


const catWrap=$('catSWrap');
const isSpecificCat = id!=='all' && id!=='home' && id!=='favorites' && id!=='my_apps' && id!=='collections';

if(catWrap){
  if(isSpecificCat){
    catWrap.classList.remove('hidden');
    catWrap.style.display = 'flex';
  } else {
    catWrap.classList.add('hidden');
  }
}

const _titles = {
  home: 'Bosh sahifa',
  all: 'Barcha resurslar',
  favorites: 'Saqlanganlar',
  my_apps: "Shaxsiy ro'yxat",
  collections: 'Tavsiyalar',
};
const catTitle = _titles[id] || DATA.find(c=>c.id===id)?.title || '';
$('pageTitle').textContent = catTitle;

// Barcha qidiruv inputlari placeholder ni yangilash
const ph = catTitle ? `${catTitle} ichida qidirish...` : 'Qidirish...';
['deskSrc','mobSrc'].forEach(sid => { if($(sid)) $(sid).placeholder = ph; });
if($('catSrc')) $('catSrc').placeholder = ph;

renderNav(); renderContent();
$('mainContent').scrollTo({top:0,behavior:'smooth'});
};



function skeletonCard(){
  return `<div class="skel-card glass rounded-2xl p-4 flex flex-col h-full">
    <div class="flex items-start gap-3 mb-3">
      <div class="skel-box w-11 h-11 rounded-2xl shrink-0"></div>
      <div class="flex-1 pt-1 space-y-2">
        <div class="skel-box h-3.5 w-3/4 rounded-lg"></div>
        <div class="skel-box h-2.5 w-1/3 rounded-lg"></div>
      </div>
    </div>
    <div class="space-y-1.5 flex-1">
      <div class="skel-box h-2.5 w-full rounded-lg"></div>
      <div class="skel-box h-2.5 w-5/6 rounded-lg"></div>
    </div>
    <div class="mt-3 pt-2 border-t border-slate-100/80 dark:border-slate-800/50 flex justify-between">
      <div class="skel-box h-2.5 w-8 rounded-lg"></div>
      <div class="flex gap-1.5">
        <div class="skel-box w-7 h-7 rounded-xl"></div>
        <div class="skel-box w-7 h-7 rounded-xl"></div>
      </div>
    </div>
  </div>`;
}


let _renderToken = 0;

let _imgObserver = null;


/* ═══════════════════════════════════════════════════════════
   KOLLEKSIYALAR TIZIMI — v2
   ═══════════════════════════════════════════════════════════ */
const DEFAULT_COLLECTIONS = [
  // Nomlar katalogdagi resurs nomi bilan aynan mos bo'lishi kerak (katta-kichik harf farqi muhim emas).
  // ── TA'LIM ──────────────────────────────────────────────────────
  {
    id:'c_school_student', faIcon:'fa-school', title:"Maktab o'quvchisi", emoji:'🏫',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-emerald-500 to-green-600',
    desc:"5–11 sinf o'quvchilari uchun: kundalik, darsliklar, matematika va til",
    items:['eMaktab','Kundalik.com','Maktab.uz','ZiyoNET','Khan Academy','Photomath','Brainly AI','Duolingo','Quizlet','Google Classroom','Canva','Zoom']
  },
  {
    id:'c_teacher', faIcon:'fa-chalkboard-teacher', title:"O'qituvchi vositalari", emoji:'👩‍🏫',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-teal-500 to-cyan-600',
    desc:"Dars tayyorlash, test o'tkazish, baholash va sinf boshqaruvi uchun",
    items:['eMaktab','Google Classroom','Google Forms','Kahoot','Mentimeter','Quizlet','Canva','Gamma App','Miro','Zoom','Microsoft Teams','ChatGPT']
  },
  {
    id:'c_professor', faIcon:'fa-user-tie', title:"Professor-o'qituvchi", emoji:'🎓',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-indigo-600 to-violet-700',
    desc:"Ilmiy tadqiqot, maqola nashri, dissertatsiya va ma'ruza tayyorlash uchun",
    items:['Google Scholar','Scopus','ScienceDirect','ResearchGate','diss.natlib.uz','Mendeley','Overleaf','Grammarly','Wolfram Alpha','Notion','Zoom','ChatGPT']
  },
  {
    id:'c_student', faIcon:'fa-book-open', title:"Talaba (oliy ta'lim)", emoji:'📚',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-blue-500 to-indigo-600',
    desc:"OTM talabasi uchun: Hemis, o'qish, referat yozish va loyiha ishlash",
    items:['Hemis','My.edu.uz','Notion','Google Docs','Google Drive','Grammarly','DeepL','Coursera','Khan Academy','Quizlet','Wolfram Alpha','Overleaf']
  },
  {
    id:'c_abitur', faIcon:'fa-graduation-cap', title:"Abituriyent to'plami", emoji:'🎯',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-lime-500 to-emerald-600',
    desc:"DTM imtihoni va universitetga kirishga tayyorlanish uchun",
    items:['UZBMB (DTM)','My.edu.uz','Khan Academy','Photomath','Brainly AI','Quizlet','Duolingo','IELTS Zone','ZiyoNET','Google Classroom']
  },
  {
    id:'c_languages', faIcon:'fa-language', title:"Til o'rganish va IELTS", emoji:'🗣️',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-cyan-500 to-sky-600',
    desc:"Ingliz va boshqa tillarni o'rganish, IELTS/CEFR imtihoniga tayyorlanish",
    items:['Duolingo','IELTS Zone','IELTS.org','IELTS Writing Mastery','British Council','Cambridge English','Cambridge Dictionary','Quizlet','DeepL','Google Translate','Tilmoch','Grammarly']
  },
  // ── IT & DASTURLASH ─────────────────────────────────────────────
  {
    id:'c_it_start', faIcon:'fa-seedling', title:"Dasturlashni o'zbekcha boshlash", emoji:'🌱',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-green-500 to-teal-600',
    desc:"Noldan dasturlashni o'rganish: o'zbek kurslari va bepul mashq saytlari",
    items:['Mohirdev',"Najot Ta'lim",'PDP University','IT Park Uzbekistan','Stepik','FreeCodeCamp','W3Schools','Solo Learn','Codeforces','LeetCode','Udemy','Coursera']
  },
  {
    id:'c_frontend', faIcon:'fa-code', title:"Frontend dasturchi", emoji:'💻',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-violet-500 to-purple-600',
    desc:"Zamonaviy frontend dasturlash uchun eng kerakli vositalar",
    items:['VS Code','GitHub','Figma','MDN Web Docs','Tailwind CSS','CodePen','StackOverflow','Vercel','Netlify','Postman','npm','W3Schools']
  },
  {
    id:'c_backend', faIcon:'fa-server', title:"Backend dasturchi", emoji:'⚙️',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-slate-600 to-zinc-700',
    desc:"Server, API, ma'lumotlar bazasi va infratuzilma uchun",
    items:['GitHub','Docker','Linux','PostgreSQL','Redis','MongoDB Atlas','Nginx','Postman','Supabase','Railway','Vercel','StackOverflow']
  },
  {
    id:'c_ai_start', faIcon:'fa-robot', title:"AI boshlang'ich", emoji:'🤖',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-sky-500 to-blue-600',
    desc:"Sun'iy intellekt vositalarini birinchi marta ishlatuvchilar uchun",
    items:['ChatGPT','Google Gemini','Claude','Microsoft Copilot','DeepSeek','Perplexity','Gamma App','Midjourney','Canva','Grammarly','DeepL','Notion']
  },
  {
    id:'c_ai_code', faIcon:'fa-wand-magic-sparkles', title:"AI bilan dastur yaratish", emoji:'✨',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-pink-500 to-purple-600',
    desc:"Kod yozmasdan yoki AI yordamida sayt va ilova yaratish",
    items:['Cursor','GitHub Copilot','Claude','ChatGPT','Lovable','Bolt.new','v0 by Vercel','Replit','VS Code','GitHub','Vercel','Supabase']
  },
  // ── IJOD & DIZAYN ───────────────────────────────────────────────
  {
    id:'c_designer', faIcon:'fa-palette', title:"Dizayner vositalari", emoji:'🎨',
    group:'ijod', groupIcon:'fa-paintbrush',
    color:'from-pink-500 to-rose-500',
    desc:"Professional dizaynerlar uchun eng foydali vositalar",
    items:['Figma','Adobe Photoshop','Canva','Dribbble','Behance','Unsplash','Adobe Color','Coolors','Google Fonts','Framer','Blender','Spline']
  },
  // ── ISH & BIZNES ────────────────────────────────────────────────
  {
    id:'c_freelance', faIcon:'fa-briefcase', title:"O'zbek frilanser", emoji:'🚀',
    group:'biznes', groupIcon:'fa-chart-line',
    color:'from-orange-500 to-amber-500',
    desc:"Masofadan ishlash, mijoz topish va xorijdan to'lov olish uchun",
    items:['Upwork','Fiverr','Freelancer','Toptal','LinkedIn','HH.uz','Payoneer','Wise','Trello','Slack','Notion','Zoom']
  },
  // ── KUNDALIK ────────────────────────────────────────────────────
  {
    id:'c_uzb_daily', faIcon:'fa-flag', title:"O'zbek kundalik", emoji:'🇺🇿',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-blue-500 to-cyan-500',
    desc:"O'zbekistonda kundalik hayotda eng ko'p ishlatiladigan xizmatlar",
    items:['Payme','Click','Telegram','Uzum Market','OLX.uz','Yandex Go','Express24','Yandex Eats','2GIS','Yandex Maps','Korzinka','Kun.uz']
  },
  {
    id:'c_gov', faIcon:'fa-landmark', title:"Davlat xizmatlari onlayn", emoji:'🏛️',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-sky-500 to-indigo-600',
    desc:"Navbatsiz: hujjatlar, soliq, ERI, qonunlar va chiptalar — uydan turib",
    items:['My.gov.uz','OneID','E-imzo.uz','Soliq.uz','Soliq kabineti','Adliya.uz','Lex.uz','Railway.uz','Uzbekistan Airways','UZBMB (DTM)']
  },
  {
    id:'c_money', faIcon:'fa-wallet', title:"To'lovlar va bank", emoji:'💳',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-emerald-500 to-teal-600',
    desc:"Kommunal to'lov, pul o'tkazish, karta va onlayn banklar",
    items:['Payme','Click','PAYNET','Uzum Bank','Uzcard','Humo','Anorbank','TBC Bank Uzbekistan','Ipoteka Bank','Uzum Nasiya']
  },
];

let userCollections = safeParse('lh_collections', []);

function getCollections(){ return [...DEFAULT_COLLECTIONS, ...userCollections]; }
function saveUserCollections(){ localStorage.setItem('lh_collections', JSON.stringify(userCollections)); }

function _colAccentColor(color){
  if(color.includes('violet')||color.includes('purple')) return {text:'text-violet-600 dark:text-violet-400', bg:'bg-violet-50 dark:bg-violet-500/10', border:'border-violet-200 dark:border-violet-500/30'};
  if(color.includes('emerald')||color.includes('teal'))  return {text:'text-emerald-600 dark:text-emerald-400', bg:'bg-emerald-50 dark:bg-emerald-500/10', border:'border-emerald-200 dark:border-emerald-500/30'};
  if(color.includes('sky')||color.includes('blue')||color.includes('cyan')) return {text:'text-sky-600 dark:text-sky-400', bg:'bg-sky-50 dark:bg-sky-500/10', border:'border-sky-200 dark:border-sky-500/30'};
  if(color.includes('orange')||color.includes('amber'))  return {text:'text-orange-600 dark:text-orange-400', bg:'bg-orange-50 dark:bg-orange-500/10', border:'border-orange-200 dark:border-orange-500/30'};
  if(color.includes('pink')||color.includes('rose'))     return {text:'text-pink-600 dark:text-pink-400', bg:'bg-pink-50 dark:bg-pink-500/10', border:'border-pink-200 dark:border-pink-500/30'};
  if(color.includes('indigo'))                           return {text:'text-indigo-600 dark:text-indigo-400', bg:'bg-indigo-50 dark:bg-indigo-500/10', border:'border-indigo-200 dark:border-indigo-500/30'};
  return {text:'text-slate-600 dark:text-slate-400', bg:'bg-slate-50 dark:bg-slate-800', border:'border-slate-200 dark:border-slate-600'};
}

// To'plamdagi resurslar — to'plamda yozilgan tartibda, katta-kichik harfga qaramay, takrorlarsiz
// (bir resurs bir nechta kategoriyada bo'lsa ham bir marta chiqadi).
let _colIndex = null, _colIndexData = null;
function _getColItems(col){
  if(!_colIndex || _colIndexData !== DATA){
    _colIndex = new Map(); _colIndexData = DATA;
    DATA.forEach(cat=>{ if(cat.id==='my_apps') return; cat.items.forEach(i=>{ const k=String(i.n||'').toLowerCase(); if(k && !_colIndex.has(k)) _colIndex.set(k, {...i,_cat:cat}); }); });
  }
  const seen=new Set(), found=[];
  (col.items||[]).forEach(name=>{
    const k=String(name||'').toLowerCase();
    if(seen.has(k)) return; seen.add(k);
    const it=_colIndex.get(k);
    if(it) found.push(it);
  });
  return found;
}

// To'plamni "Shaxsiy ro'yxat"ga alohida papka qilib saqlash (bir bosishda hammasi)
window.saveCollectionAsFolder=function(colId){
  const col=getCollections().find(c=>c.id===colId);
  if(!col) return;
  const items=_getColItems(col);
  const fresh=items.filter(it=>!customApps.some(a=>String(a.n||'').toLowerCase()===String(it.n).toLowerCase()));
  if(!fresh.length){ showToast("Bu to'plamdagi barcha resurslar ro'yxatingizda allaqachon bor", 'fa-circle-info text-blue-500'); return; }
  const base=cleanName(col.title)||"Tavsiya"; let name=base, k=2;
  while(myFolders.some(f=>f.name.toLowerCase()===name.toLowerCase())) name=base.slice(0,36)+' ('+(k++)+')';
  const folder={ id:_newFolderId(), name, ts:Date.now() };
  myFolders.push(folder); _saveFolders();
  fresh.forEach(it=>{
    const a={ n:it.n, u:it.u||'', d:it.d||'', t:Array.isArray(it.t)?it.t.slice(0,8):[], isCustom:true, f:folder.id, fn:folder.name };
    if(it.logoUrl) a.logoUrl=it.logoUrl;
    if(it.androidUrl) a.androidUrl=it.androidUrl;
    if(it.iosUrl) a.iosUrl=it.iosUrl;
    customApps.push(a);
  });
  _saveCustomApps();
  closeCollectionView();
  setTimeout(()=>{
    const skipped=items.length-fresh.length;
    showToast(`🎉 ${fresh.length} ta resurs "${folder.name}" papkasiga saqlandi`+(skipped?` (${skipped} tasi oldindan bor edi)`:''), 'fa-circle-check text-emerald-400');
    openMyFolder(folder.id);
    renderNav();
  }, 280);
};

/* ── RENDER COLLECTIONS PAGE ── */
function _renderCollections(container, token){
  const skelEl=document.getElementById('_skelGrid');
  if(skelEl) skelEl.remove();
  $('appsContainer').classList.remove('hidden');
  $('noResults').classList.add('hidden');
  const collections=getCollections();
  $('resultCount').textContent=collections.length+' ta tavsiya to\'plami';

  const wrap=document.createElement('div');
  wrap.className='animate-fade-up';

  wrap.innerHTML=`
    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
      <div class="relative flex-1 w-full">
        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px]"></i>
        <input id="colSearch" placeholder="Tavsiya to'plamini qidirish..." oninput="filterCollections(this.value)"
          class="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-violet-400 placeholder-slate-400">
      </div>
      <button onclick="openNewCollectionModal()"
        class="shrink-0 flex items-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl px-4 py-2.5 text-[12px] transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98] whitespace-nowrap">
        <i class="fa-solid fa-plus text-[10px]"></i> Yangi tavsiya
      </button>
    </div>
    <div id="colGroups" class="flex items-center gap-2 overflow-x-auto pb-1 mb-5" role="group" aria-label="Guruh bo'yicha saralash"></div>
    <div id="collectionsGrid"></div>`;

  container.appendChild(wrap);
  _colGroup='all'; _colQuery='';
  _renderColGroups();
  _fillCollectionGrid(collections);
}

// Guruh tugmalari (Barchasi / Ta'lim / IT ...) va qidiruv birga ishlaydi
let _colGroup='all', _colQuery='';
const _colGroupOf = c => c.id.startsWith('uc_') ? 'my' : (c.group||'other');
function _renderColGroups(){
  const box=document.getElementById('colGroups'); if(!box) return;
  const all=getCollections(), cnt={};
  all.forEach(c=>{ const g=_colGroupOf(c); cnt[g]=(cnt[g]||0)+1; });
  const keys=["ta'lim",'it','ijod','biznes','kundalik','my'].filter(k=>cnt[k]);
  const chip=(key,label,icon,n)=>{
    const on=_colGroup===key;
    return `<button type="button" data-g="${escHtml(key)}" aria-pressed="${on}" class="shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition-all whitespace-nowrap ${on?'bg-violet-500 border-violet-500 text-white':'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-violet-400'}">
      <i class="fa-solid ${icon} text-[10px]" aria-hidden="true"></i>${label}<span class="text-[10px] ${on?'text-white/80':'text-slate-400'}">${n}</span></button>`;
  };
  box.innerHTML=chip('all','Barchasi','fa-border-all',all.length)+keys.map(k=>{ const m=GROUP_META[k]; return chip(k,m.label,m.icon,cnt[k]); }).join('');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{ _colGroup=b.dataset.g; _renderColGroups(); _applyColFilter(); });
}
function _applyColFilter(){
  const q=_colQuery.trim().toLowerCase();
  let list=getCollections();
  if(_colGroup!=='all') list=list.filter(c=>_colGroupOf(c)===_colGroup);
  if(q) list=list.filter(c=>String(c.title||'').toLowerCase().includes(q)||String(c.desc||'').toLowerCase().includes(q)||
    (c.items||[]).some(n=>String(n).toLowerCase().includes(q)));
  _fillCollectionGrid(list);
}

window.filterCollections = function(q){ _colQuery=q||''; _applyColFilter(); };

const GROUP_META = {
  "ta'lim":  { label:"Ta'lim",         icon:'fa-graduation-cap', color:'text-emerald-600 dark:text-emerald-400', bg:'bg-emerald-50 dark:bg-emerald-500/10', border:'border-emerald-200 dark:border-emerald-500/20' },
  'it':      { label:'IT & Dasturlash', icon:'fa-laptop-code',    color:'text-violet-600 dark:text-violet-400',   bg:'bg-violet-50 dark:bg-violet-500/10',   border:'border-violet-200 dark:border-violet-500/20' },
  'ijod':    { label:'Ijod & Dizayn',   icon:'fa-paintbrush',     color:'text-pink-600 dark:text-pink-400',       bg:'bg-pink-50 dark:bg-pink-500/10',       border:'border-pink-200 dark:border-pink-500/20' },
  'biznes':  { label:'Ish & Biznes',    icon:'fa-chart-line',     color:'text-orange-600 dark:text-orange-400',   bg:'bg-orange-50 dark:bg-orange-500/10',   border:'border-orange-200 dark:border-orange-500/20' },
  'kundalik':{ label:'Kundalik hayot',  icon:'fa-sun',            color:'text-sky-600 dark:text-sky-400',         bg:'bg-sky-50 dark:bg-sky-500/10',         border:'border-sky-200 dark:border-sky-500/20' },
  'my':      { label:'Mening tavsiyalarim', icon:'fa-folder-heart', color:'text-fuchsia-600 dark:text-fuchsia-400', bg:'bg-fuchsia-50 dark:bg-fuchsia-500/10', border:'border-fuchsia-200 dark:border-fuchsia-500/20' },
};

function _fillCollectionGrid(collections){
  const grid=document.getElementById('collectionsGrid');
  if(!grid) return;
  grid.innerHTML='';

  if(collections.length===0){
    grid.innerHTML=`<div class="flex flex-col items-center py-16 text-center">
      <div class="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
        <i class="fa-solid fa-folder-open text-3xl text-slate-300 dark:text-slate-600"></i>
      </div>
      <p class="text-sm font-bold text-slate-400">Hech narsa topilmadi</p>
    </div>`;
    return;
  }

  // Group by: default collections have .group, user collections => 'my'
  const grouped = {};
  const ORDER = ["ta'lim",'it','ijod','biznes','kundalik','my'];
  collections.forEach(col=>{
    const g = col.id.startsWith('uc_') ? 'my' : (col.group||'other');
    if(!grouped[g]) grouped[g]=[];
    grouped[g].push(col);
  });

  // Render each group
  ORDER.concat(Object.keys(grouped).filter(k=>!ORDER.includes(k))).forEach(gKey=>{
    const cols = grouped[gKey];
    if(!cols||!cols.length) return;
    const meta = GROUP_META[gKey] || { label:gKey, icon:'fa-layer-group', color:'text-slate-500', bg:'bg-slate-50 dark:bg-slate-800', border:'border-slate-200' };

    // Group header
    const section = document.createElement('div');
    section.className='mb-4';
    section.innerHTML=`
      <div class="flex items-center gap-2.5 mb-3">
        <div class="flex items-center gap-2 ${meta.bg} border ${meta.border} rounded-xl px-3 py-1.5">
          <i class="fa-solid ${meta.icon} ${meta.color} text-[11px]"></i>
          <span class="text-[12px] font-black ${meta.color} tracking-tight">${meta.label}</span>
          <span class="text-[10px] font-bold text-slate-400 dark:text-slate-500 ml-0.5">${cols.length}</span>
        </div>
        <div class="flex-1 h-px bg-slate-100 dark:bg-slate-800"></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 col-group-grid"></div>`;

    const cardGrid = section.querySelector('.col-group-grid');
    cols.forEach(col=>{
      const isUser=col.id.startsWith('uc_');
      const acc=_colAccentColor(col.color);
      const previewItems=_getColItems(col);
      const found=previewItems.length;
      const cTitle=escHtml(col.title||''), cDesc=escHtml(col.desc||'');
      const previewHtml=previewItems.slice(0,5).map(it=>{
        const dm=getDomain(it.u||'');
        const hasRealDomain=dm&&dm.includes('.');
        const palettes=['#6366f1,#8b5cf6','#ec4899,#f97316','#06b6d4,#6366f1','#10b981,#06b6d4','#f59e0b,#ef4444','#8b5cf6,#ec4899'];
        let hash=0; for(let i=0;i<it.n.length;i++) hash=it.n.charCodeAt(i)+((hash<<5)-hash);
        const [c1,c2]=palettes[Math.abs(hash)%palettes.length].split(',');
        if(hasRealDomain) return `<img src="https://www.google.com/s2/favicons?domain=${dm}&sz=32" alt="${it.n}" class="w-7 h-7 rounded-lg object-contain bg-white dark:bg-slate-700 border-2 border-white dark:border-slate-800 shadow-sm" onerror="this.outerHTML='<div style=\\'background:linear-gradient(135deg,${c1},${c2})\\' class=\\'w-7 h-7 rounded-lg flex items-center justify-center text-white text-[9px] font-bold border-2 border-white dark:border-slate-800\\' aria-label=\\'${it.n}\\'>${it.n[0]}</div>'" loading="lazy">`;
        return `<div style="background:linear-gradient(135deg,${c1},${c2})" class="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[9px] font-bold border-2 border-white dark:border-slate-800">${it.n[0]}</div>`;
      }).join('');

      const card=document.createElement('div');
      card.className='col-card group cursor-pointer rounded-2xl overflow-hidden border border-slate-200/70 dark:border-slate-700/60 bg-white dark:bg-slate-800/90 hover:shadow-xl hover:shadow-black/8 dark:hover:shadow-black/30 hover:-translate-y-0.5 transition-all duration-200';
      card.onclick=()=>openCollectionView(col.id);
      card.innerHTML=`
        <div class="bg-gradient-to-br ${col.color} relative overflow-hidden px-4 pt-4 pb-3">
          <div class="absolute inset-0 opacity-20" style="background:radial-gradient(circle at 85% 15%,rgba(255,255,255,0.6),transparent 55%)"></div>
          <div class="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/10"></div>
          <div class="relative z-10 flex items-start justify-between gap-2">
            <div class="w-10 h-10 rounded-xl bg-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-sm">
              <i class="fa-solid ${col.faIcon||'fa-layer-group'} text-white text-[16px]"></i>
            </div>
            <div class="flex gap-1 shrink-0">
              ${isUser?`
                <button onclick="event.stopPropagation();openEditCollection('${col.id}')" aria-label="${cTitle} to'plamini tahrirlash"
                  class="w-7 h-7 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                  <i class="fa-solid fa-pen text-[9px]" aria-hidden="true"></i>
                </button>
                <button onclick="event.stopPropagation();deleteUserCollection('${col.id}')" aria-label="${cTitle} to'plamini o'chirish"
                  class="w-7 h-7 rounded-full bg-white/20 hover:bg-red-400/80 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                  <i class="fa-solid fa-trash text-[9px]" aria-hidden="true"></i>
                </button>`
              :`<span class="text-[9px] font-bold bg-white/25 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">✦ Tavsiya</span>`}
            </div>
          </div>
          <div class="relative z-10 mt-2.5">
            <h4 class="text-[13px] font-black text-white leading-snug">${cTitle}</h4>
            <p class="text-[10px] text-white/80 leading-snug mt-0.5 line-clamp-2" title="${cDesc}">${cDesc}</p>
          </div>
        </div>
        <div class="px-4 py-3">
          <div class="flex items-center -space-x-1.5 mb-3">
            ${previewHtml}
            ${found>5?`<div class="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-500 dark:text-slate-400 border-2 border-white dark:border-slate-800">+${found-5}</div>`:''}
          </div>
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold ${acc.text} flex items-center gap-1.5 ${acc.bg} px-2.5 py-1 rounded-full border ${acc.border}">
              <i class="fa-solid fa-layer-group text-[8px]"></i> ${found} ta resurs
            </span>
            <span class="flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-violet-500 dark:group-hover:text-violet-400 transition-colors font-semibold">
              Ochish <i class="fa-solid fa-arrow-right text-[9px] transition-transform group-hover:translate-x-1"></i>
            </span>
          </div>
        </div>`;
      cardGrid.appendChild(card);
    });

    grid.appendChild(section);
  });
}

/* ── COLLECTION VIEW MODAL ── */
window.openCollectionView=function(colId){
  const col=getCollections().find(c=>c.id===colId);
  if(!col) return;
  const items=_getColItems(col);
  const acc=_colAccentColor(col.color);
  const isUser=col.id.startsWith('uc_');

  if(!document.getElementById('collectionViewModal')) _buildCollectionViewModal();
  const m=document.getElementById('collectionViewModal');

  // Header gradient
  document.getElementById('cvGrad').className=`bg-gradient-to-br ${col.color} px-6 py-6 relative overflow-hidden shrink-0`;
  document.getElementById('cvGrad').innerHTML=`
    <div class="absolute inset-0" style="background:radial-gradient(circle at 80% 0%,rgba(255,255,255,0.18),transparent 60%)"></div>
    <div class="absolute -bottom-8 -right-8 w-36 h-36 rounded-full bg-white/8 pointer-events-none"></div>
    <div class="absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/6 pointer-events-none"></div>
    <div class="relative z-10 flex items-start justify-between gap-3">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-lg">
          <i class="fa-solid ${col.faIcon||'fa-layer-group'} text-white text-2xl"></i>
        </div>
        <div>
          <div class="flex items-center gap-2 mb-1">
            <h3 class="text-[20px] font-black text-white leading-tight">${escHtml(col.title||'')}</h3>
            ${!isUser?'<span class="text-[9px] font-bold bg-white/25 text-white px-2 py-0.5 rounded-full">✦ Tavsiya</span>':''}
          </div>
          <p class="text-[12px] text-white/75 leading-snug max-w-md">${escHtml(col.desc||'')}</p>
          <div class="flex flex-wrap items-center gap-2 mt-2.5">
            <span class="flex items-center gap-1.5 text-[11px] font-bold text-white/90 bg-white/20 px-2.5 py-1 rounded-full">
              <i class="fa-solid fa-layer-group text-[9px]"></i> ${items.length} ta resurs
            </span>
            ${items.length?`<button onclick="saveCollectionAsFolder('${col.id}')" aria-label="To'plamni Shaxsiy ro'yxatga papka qilib saqlash" class="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 bg-white hover:opacity-90 px-2.5 py-1 rounded-full transition-all shadow-sm">
              <i class="fa-solid fa-folder-plus text-[9px]" aria-hidden="true"></i> Papka qilib saqlash
            </button>`:''}
            ${isUser?`<button onclick="openAddToCollection('${col.id}')" aria-label="To'plamga resurs qo'shish" class="flex items-center gap-1.5 text-[11px] font-bold text-white bg-white/20 hover:bg-white/35 px-2.5 py-1 rounded-full transition-all">
              <i class="fa-solid fa-plus text-[9px]" aria-hidden="true"></i> Resurs qo'shish
            </button>`:''}
            <button onclick="shareCollection('${col.id}')" aria-label="To'plamni ulashish" class="flex items-center gap-1.5 text-[11px] font-bold text-white/80 hover:text-white hover:bg-white/20 px-2.5 py-1 rounded-full transition-all">
              <i class="fa-solid fa-share-nodes text-[9px]" aria-hidden="true"></i> Ulashish
            </button>
          </div>
        </div>
      </div>
      <button onclick="closeCollectionView()" aria-label="To'plamni yopish" class="w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition-all shrink-0 mt-0.5">
        <i class="fa-solid fa-xmark text-sm" aria-hidden="true"></i>
      </button>
    </div>`;

  const body=document.getElementById('cvBody');
  body.innerHTML='';

  if(items.length===0){
    body.innerHTML=`<div class="flex flex-col items-center py-16 text-center">
      <div class="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
        <i class="fa-solid fa-inbox text-3xl text-slate-300 dark:text-slate-600"></i>
      </div>
      <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Hali resurslar yo'q</p>
      <p class="text-xs text-slate-400">${isUser?'Yuqoridagi "+ Resurs qo\'shish" tugmasini bosing':'Resurslar topilmadi'}</p>
    </div>`;
  } else {
    const grid=document.createElement('div');
    grid.className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3';
    items.forEach(item=>{
      const dm=getDomain(item.u||'');
      const hasRealDomain=dm&&dm.includes('.');
      const palettes=['#6366f1,#8b5cf6','#ec4899,#f97316','#06b6d4,#6366f1','#10b981,#06b6d4','#f59e0b,#ef4444','#8b5cf6,#ec4899'];
      let hash=0; for(let i=0;i<item.n.length;i++) hash=item.n.charCodeAt(i)+((hash<<5)-hash);
      const [c1,c2]=palettes[Math.abs(hash)%palettes.length].split(',');
      const logoHtml = hasRealDomain
        ? `<img src="https://www.google.com/s2/favicons?domain=${dm}&sz=64" alt="${item.n}" class="w-full h-full object-contain p-1" onerror="this.parentElement.innerHTML='<span class=\\'text-white font-black text-lg\\' aria-hidden=\\'true\\'>${item.n[0]}</span>';this.parentElement.style='background:linear-gradient(135deg,${c1},${c2})'" loading="lazy">`
        : `<span class="text-white font-black text-lg" aria-hidden="true">${item.n[0]}</span>`;
      const logoWrap = hasRealDomain
        ? `<div class="w-12 h-12 rounded-xl bg-white dark:bg-slate-700 border border-slate-100 dark:border-slate-600 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">`
        : `<div class="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm" style="background:linear-gradient(135deg,${c1},${c2})">`;

      // Badges — asosiy card() dagi kabi
      const cvIsBepul = item.t?.includes('bepul');
      const cvIsPullik= item.t?.includes('pullik');
      const cvIsMob   = item.t?.includes('mobil');
      const cvHasWeb  = item.t?.includes('web') ||
        (item.u && !item.u.includes('play.google.com') && !item.u.includes('apps.apple.com'));
      const isFav = favorites.includes(item.n);
      const clicks = getClicks(item.n);

      const cvBadges = [
        cvIsBepul  ? `<span class="badge-bepul">✓ Bepul</span>` : '',
        cvIsPullik ? `<span class="badge-pullik">💎 Pullik</span>` : '',
        cvHasWeb && cvIsMob ? `<span class="badge-web" title="Veb-sayt"><i class="fa-solid fa-globe text-[9px]"></i></span>` : '',
        cvIsMob    ? `<span class="badge-mob" title="Mobil ilova"><i class="fa-solid fa-mobile-screen-button text-[9px]"></i></span>` : '',
      ].filter(Boolean).join('');

      const wrapper=document.createElement('div');
      wrapper.className='cv-item-card relative group/cvitem bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 flex items-start gap-3 cursor-pointer hover:shadow-lg hover:border-violet-300 dark:hover:border-violet-600/50 hover:-translate-y-0.5 transition-all duration-150';

      wrapper.innerHTML=`
        ${logoWrap}${logoHtml}</div>
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-1 mb-1">
            <h4 class="cv-item-title text-[13px] font-black text-slate-800 dark:text-white leading-snug line-clamp-1 group-hover/cvitem:text-violet-600 dark:group-hover/cvitem:text-violet-400 transition-colors">${item.n}</h4>
            <button onclick="event.stopPropagation();toggleFav(this.dataset.favname,this)"
              data-favname="${item.n.replace(/"/g,'&quot;')}"
              aria-label="${item.n}ni ${isFav ? 'sevimlilardan olib tashlash' : 'sevimlilarga qo\'shish'}"
              aria-pressed="${isFav}"
              class="cv-fav-btn fav-btn shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-[11px] transition-colors ${isFav?'bg-rose-100 text-rose-500 dark:bg-rose-500/20':'text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'}">
              <i class="fa-${isFav?'solid':'regular'} fa-heart" aria-hidden="true"></i>
            </button>
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mb-2">${item.d||''}</p>
          <div class="flex items-center justify-between">
            <div class="flex flex-wrap gap-1">${cvBadges}</div>
            <span id="cvcb-${item.n.replace(/[^a-zA-Z0-9]/g,'_')}"
              aria-label="${item.n} ko'rishlar soni: ${clicks||0}"
              class="flex items-center gap-1 text-[10px] font-bold rounded-full px-1.5 py-0.5 transition-all ${clicks ? 'text-violet-500 dark:text-violet-400' : 'text-slate-300 dark:text-slate-600 opacity-0'}">
              <i class="fa-regular fa-eye text-[9px]" aria-hidden="true"></i>
              <span>${clicks||0}</span>
            </span>
          </div>
        </div>
        ${item.u?`<a data-href="${item.u}" aria-label="${item.n} saytini ochish" class="cv-open-btn shrink-0 w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 hover:bg-violet-500 hover:text-white transition-all mt-0.5">
          <i class="fa-solid fa-arrow-up-right-from-square text-[10px]" aria-hidden="true"></i>
        </a>`:''}`;

      // ── Yurakcha va link: delegated listener global darajada ishlaydi ──
      const openBtn = wrapper.querySelector('.cv-open-btn');
      if(openBtn){
        openBtn.addEventListener('click', function(e){
          e.stopPropagation();
          const href = this.dataset.href;
          if(href) window.open(href,'_blank','noopener,noreferrer');
        });
      }

      // ── Wrapper klik: faqat kartani bosganda (yurakcha/link emas) ──
      wrapper.addEventListener('click', function(e){
        if(e.target.closest('.cv-fav-btn') || e.target.closest('.cv-open-btn')) return;
        addClick(item.n);
        setTimeout(()=>{
          const cbEl = document.getElementById('cvcb-'+item.n.replace(/[^a-zA-Z0-9]/g,'_'));
          if(cbEl){
            const c = getClicks(item.n);
            cbEl.querySelector('span').textContent = c;
            cbEl.classList.remove('opacity-0');
            cbEl.classList.add('text-violet-500','dark:text-violet-400');
          }
        }, 50);
        if(item.isCustom && openItemUrls(item.n)) return;
        if(item.u) window.open(item.u,'_blank','noopener,noreferrer');
      });

      if(isUser){
        const removeBtn = document.createElement('button');
        removeBtn.className='absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full bg-red-500 text-white text-[9px] items-center justify-center shadow-md z-30 hidden group-hover/cvitem:flex transition-all hover:bg-red-600 hover:scale-110 active:scale-95';
        removeBtn.title="Olib tashlash";
        removeBtn.innerHTML='<i class="fa-solid fa-minus"></i>';
        removeBtn.onclick=(e)=>{ e.stopPropagation(); removeFromCollection(col.id, item.n); };
        wrapper.appendChild(removeBtn);
      }
      grid.appendChild(wrapper);
    });
    body.appendChild(grid);
  }

  m.classList.remove('hidden'); m.classList.add('flex');
};

window.closeCollectionView=function(){
  const m=document.getElementById('collectionViewModal');
  if(m){ m.classList.add('hidden'); m.classList.remove('flex'); }
};

function _buildCollectionViewModal(){
  const m=document.createElement('div');
  m.id='collectionViewModal';
  m.className='fixed inset-0 z-50 hidden items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm';
  m.innerHTML=`
    <div class="bg-slate-50 dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full sm:max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
      <div id="cvGrad" class="shrink-0"></div>
      <div id="cvBody" class="flex-1 overflow-y-auto p-5"></div>
    </div>`;
  document.body.appendChild(m);
  m.addEventListener('click',e=>{ if(e.target===m) closeCollectionView(); });
  document.addEventListener('keydown', function _cvEsc(e){
    if(e.key==='Escape'){
      const m=document.getElementById('collectionViewModal');
      if(m && m.classList.contains('flex')) closeCollectionView();
    }
  });
}

/* ── ADD ITEMS TO COLLECTION ── */
window.openAddToCollection=function(colId){
  const col=getCollections().find(c=>c.id===colId);
  if(!col) return;
  const existing=new Set(col.items);

  let modal=document.getElementById('addToColModal');
  if(!modal){
    modal=document.createElement('div');
    modal.id='addToColModal';
    modal.className='fixed inset-0 z-[60] hidden items-center justify-center p-4 bg-black/50 backdrop-blur-sm';
    modal.innerHTML=`
      <div class="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div class="px-5 pt-5 pb-3 shrink-0">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-plus text-white text-sm"></i>
            </div>
            <div class="flex-1">
              <h3 class="text-[13px] font-black text-slate-800 dark:text-white" id="atcTitle">Resurs qo'shish</h3>
              <p class="text-[10px] text-slate-400">Tavsiyaga resurs qo'shing</p>
            </div>
            <button onclick="document.getElementById('addToColModal').classList.add('hidden');document.getElementById('addToColModal').classList.remove('flex')"
              class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-colors">
              <i class="fa-solid fa-xmark text-sm"></i>
            </button>
          </div>
          <div class="relative">
            <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px]"></i>
            <input id="atcSearch" placeholder="Resurs nomi..." oninput="searchForCollection(this.value)"
              class="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-violet-400">
          </div>
        </div>
        <div id="atcList" class="flex-1 overflow-y-auto px-4 pb-4 space-y-1"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click',e=>{ if(e.target===modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); } });
  }

  modal.dataset.colId=colId;
  document.getElementById('atcTitle').textContent=`"${col.title}" ga qo'shish`;
  modal.classList.remove('hidden'); modal.classList.add('flex');
  searchForCollection('');
  setTimeout(()=>document.getElementById('atcSearch')?.focus(),100);
};

window.searchForCollection=function(q){
  const modal=document.getElementById('addToColModal');
  if(!modal) return;
  const colId=modal.dataset.colId;
  const col=getCollections().find(c=>c.id===colId);
  if(!col) return;
  const existing=new Set(col.items);

  const allItems=[];
  DATA.forEach(cat=>{ if(cat.id==='my_apps') return; cat.items.forEach(i=>allItems.push(i)); });
  const filtered=q.trim()?allItems.filter(i=>i.n.toLowerCase().includes(q.toLowerCase())||(i.d||'').toLowerCase().includes(q.toLowerCase())):allItems.slice(0,40);

  const list=document.getElementById('atcList');
  list.innerHTML=filtered.slice(0,50).map(item=>{
    const dm=getDomain(item.u||'');
    const hasReal=dm&&dm.includes('.');
    const inCol=existing.has(item.n);
    const palettes=['#6366f1,#8b5cf6','#ec4899,#f97316','#06b6d4,#6366f1','#10b981,#06b6d4'];
    let hash=0; for(let k=0;k<item.n.length;k++) hash=item.n.charCodeAt(k)+((hash<<5)-hash);
    const [c1,c2]=palettes[Math.abs(hash)%palettes.length].split(',');
    const icoHtml=hasReal
      ?`<img src="https://www.google.com/s2/favicons?domain=${dm}&sz=32" class="w-8 h-8 rounded-xl object-contain" onerror="this.outerHTML='<div style=\\'background:linear-gradient(135deg,${c1},${c2})\\' class=\\'w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold\\'>${item.n[0]}</div>'" loading="lazy">`
      :`<div style="background:linear-gradient(135deg,${c1},${c2})" class="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold">${item.n[0]}</div>`;
    return `<div class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors cursor-pointer group/atc" onclick="toggleInCollection('${colId}','${item.n.replace(/'/g,"\\'")}',this)">
      <div class="shrink-0">${icoHtml}</div>
      <div class="flex-1 min-w-0">
        <p class="text-[12px] font-bold text-slate-800 dark:text-white truncate">${item.n}</p>
        ${item.d?`<p class="text-[10px] text-slate-400 truncate">${item.d.slice(0,50)}</p>`:''}
      </div>
      <div class="shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${inCol?'bg-violet-500 border-violet-500':'border-slate-300 dark:border-slate-600 group-hover/atc:border-violet-400'}" data-checked="${inCol?'1':'0'}">
        ${inCol?'<i class="fa-solid fa-check text-white text-[9px]"></i>':''}
      </div>
    </div>`;
  }).join('');
};

window.toggleInCollection=function(colId, name, el){
  const col=userCollections.find(c=>c.id===colId);
  if(!col) return;
  const check=el.querySelector('[data-checked]');
  const inCol=check.dataset.checked==='1';
  if(inCol){
    col.items=col.items.filter(n=>n!==name);
    check.dataset.checked='0';
    check.className='shrink-0 w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center transition-all';
    check.innerHTML='';
  } else {
    if(!col.items.includes(name)) col.items.push(name);
    check.dataset.checked='1';
    check.className='shrink-0 w-6 h-6 rounded-full border-2 bg-violet-500 border-violet-500 flex items-center justify-center transition-all';
    check.innerHTML='<i class="fa-solid fa-check text-white text-[9px]"></i>';
  }
  saveUserCollections();
  // Refresh open collection view if same
  const m=document.getElementById('collectionViewModal');
  if(m&&!m.classList.contains('hidden')) openCollectionView(colId);
};

window.removeFromCollection=function(colId, name){
  const col=userCollections.find(c=>c.id===colId);
  if(!col) return;
  col.items=col.items.filter(n=>n!==name);
  saveUserCollections();
  openCollectionView(colId);
};

/* ── SHARE COLLECTION ── */
window.shareCollection=function(colId){
  const col=getCollections().find(c=>c.id===colId);
  if(!col) return;
  const items=_getColItems(col);
  const text=`📚 ${col.emoji} *${col.title}*\n\n${items.slice(0,10).map((it,i)=>`${i+1}. ${it.n} — ${it.u}`).join('\n')}\n\n🔗 eLink UZ — https://elink.uz`;
  if(navigator.share){ navigator.share({title:col.title, text}); }
  else { navigator.clipboard?.writeText(text).then(()=>showToast('Nusxalandi!','fa-circle-check text-emerald-400')); }
};

/* ── EDIT USER COLLECTION ── */
window.openEditCollection=function(colId){
  const col=userCollections.find(c=>c.id===colId);
  if(!col) return;
  // Reuse new collection modal with prefill
  openNewCollectionModal();
  setTimeout(()=>{
    const t=document.getElementById('ncTitle'); if(t) t.value=col.title;
    const e=document.getElementById('ncEmoji'); if(e) e.value=col.emoji;
    const d=document.getElementById('ncDesc');  if(d) d.value=col.desc||'';
    // Set color
    document.querySelectorAll('.nc-color').forEach(b=>{
      b.classList.remove('ring-2','ring-offset-1','ring-violet-500');
      if(b.dataset.color===col.color) b.classList.add('ring-2','ring-offset-1','ring-violet-500');
    });
    // Change save button to update
    const btn=document.querySelector('#newCollectionModal button[onclick="saveNewCollection()"]');
    if(btn){ btn.onclick=()=>updateUserCollection(colId); btn.innerHTML='<i class="fa-solid fa-check mr-2"></i> Yangilash'; }
    const h=document.querySelector('#newCollectionModal h3'); if(h) h.textContent='Tavsiyani tahrirlash';
  },50);
};

window.updateUserCollection=function(colId){
  const col=userCollections.find(c=>c.id===colId);
  if(!col) return;
  col.title=document.getElementById('ncTitle')?.value.trim()||col.title;
  col.emoji=document.getElementById('ncEmoji')?.value.trim()||col.emoji;
  col.desc=document.getElementById('ncDesc')?.value.trim()||'';
  const colorBtn=document.querySelector('.nc-color.ring-2');
  if(colorBtn) col.color=colorBtn.dataset.color;
  col.faIcon = col.faIcon||'fa-layer-group';
  saveUserCollections();
  document.getElementById('newCollectionModal')?.classList.add('hidden');
  document.getElementById('newCollectionModal')?.classList.remove('flex');
  renderContent();
  showToast('Tavsiya yangilandi!','fa-circle-check text-emerald-400');
};

/* ── NEW COLLECTION MODAL ── */
window.openNewCollectionModal=function(){
  let modal=document.getElementById('newCollectionModal');
  if(modal){ modal.remove(); }
  modal=document.createElement('div');
  modal.id='newCollectionModal';
  modal.className='fixed inset-0 z-[60] hidden items-center justify-center p-4 bg-black/50 backdrop-blur-sm';
  const COLORS=[
    ['from-violet-500 to-fuchsia-500','bg-gradient-to-br from-violet-500 to-fuchsia-500'],
    ['from-sky-500 to-blue-600','bg-gradient-to-br from-sky-500 to-blue-600'],
    ['from-emerald-500 to-teal-600','bg-gradient-to-br from-emerald-500 to-teal-600'],
    ['from-orange-500 to-amber-500','bg-gradient-to-br from-orange-500 to-amber-500'],
    ['from-pink-500 to-rose-500','bg-gradient-to-br from-pink-500 to-rose-500'],
    ['from-indigo-500 to-violet-600','bg-gradient-to-br from-indigo-500 to-violet-600'],
    ['from-red-500 to-orange-500','bg-gradient-to-br from-red-500 to-orange-500'],
    ['from-cyan-500 to-sky-600','bg-gradient-to-br from-cyan-500 to-sky-600'],
    ['from-slate-600 to-slate-800','bg-gradient-to-br from-slate-600 to-slate-800'],
    ['from-lime-500 to-green-600','bg-gradient-to-br from-lime-500 to-green-600'],
  ];
  modal.innerHTML=`
    <div class="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
      <div class="px-5 pt-5 pb-4 border-b border-slate-200/60 dark:border-slate-700/60 flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-folder-plus text-white text-sm"></i>
        </div>
        <h3 class="text-[13px] font-black text-slate-800 dark:text-white flex-1">Yangi tavsiya</h3>
        <button onclick="document.getElementById('newCollectionModal').classList.add('hidden');document.getElementById('newCollectionModal').classList.remove('flex')"
          class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-colors">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>
      <div class="p-5 space-y-4">
        <div>
          <label class="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">Emoji va nomi *</label>
          <div class="flex gap-2">
            <input id="ncEmoji" maxlength="2" value="📁" class="w-12 text-center text-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-violet-400 py-2.5">
            <input id="ncTitle" placeholder="Masalan: Mening AI to'plamim" class="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-violet-400">
          </div>
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">Qisqacha tavsif</label>
          <input id="ncDesc" placeholder="Bu to'plam nima uchun?" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-violet-400">
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2 block">Rang tanlang</label>
          <div class="grid grid-cols-5 gap-2">
            ${COLORS.map(([val,cls],i)=>`<button class="nc-color w-full aspect-square rounded-xl ${cls} transition-all hover:scale-105 active:scale-95 ${i===0?'ring-2 ring-offset-2 ring-violet-500':''}" data-color="${val}" onclick="document.querySelectorAll('.nc-color').forEach(b=>b.classList.remove('ring-2','ring-offset-2','ring-violet-500'));this.classList.add('ring-2','ring-offset-2','ring-violet-500')"></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="px-5 pb-5">
        <button onclick="saveNewCollection()" class="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
          <i class="fa-solid fa-check mr-2 text-[11px]"></i> Yaratish
        </button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener('click',e=>{ if(e.target===modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); } });
  modal.classList.remove('hidden'); modal.classList.add('flex');
  setTimeout(()=>document.getElementById('ncTitle')?.focus(),100);
};

window.saveNewCollection=function(){
  const title=document.getElementById('ncTitle')?.value.trim();
  const emoji=document.getElementById('ncEmoji')?.value.trim()||'📁';
  const desc=document.getElementById('ncDesc')?.value.trim()||'';
  const colorBtn=document.querySelector('.nc-color.ring-2');
  const color=colorBtn?.dataset.color||'from-violet-500 to-fuchsia-500';
  if(!title){ showToast('Nomi kiritilishi shart!','fa-circle-xmark text-red-400'); return; }
  userCollections.push({ id:'uc_'+Date.now(), title, emoji, desc, color, faIcon:'fa-layer-group', items:[] });
  saveUserCollections();
  document.getElementById('newCollectionModal')?.classList.add('hidden');
  document.getElementById('newCollectionModal')?.classList.remove('flex');
  renderNav(); renderContent();
  showToast(`"${title}" yaratildi! Endi resurs qo'shing.`,'fa-circle-check text-emerald-400');
};

window.deleteUserCollection=function(id){
  const col = getCollections().find(c=>c.id===id);
  if(!col) return;

  const existing = document.getElementById('deleteConfirmModal');
  if(existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'deleteConfirmModal';
  modal.className = 'fixed inset-0 z-[600] flex items-center justify-center px-4';
  modal.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" id="deleteModalBg"></div>
    <div class="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-xs p-6 border border-slate-200 dark:border-slate-700 transform scale-95 opacity-0 transition-all duration-200" id="deleteModalBox">
      <div class="flex flex-col items-center text-center">
        <div class="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mb-4">
          <i class="fa-solid fa-trash-can text-red-500 text-2xl" aria-hidden="true"></i>
        </div>
        <h3 class="text-base font-black text-slate-900 dark:text-white mb-1">Tavsiyani o'chirish</h3>
        <p class="text-[12px] text-slate-400 leading-relaxed mb-5">
          <span class="font-bold text-slate-600 dark:text-slate-300">"${escHtml(col.title)}"</span> tavsiyasi o'chiriladi
        </p>
        <div class="flex gap-2.5 w-full">
          <button id="deleteCancelBtn" class="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
            Bekor qilish
          </button>
          <button id="deleteConfirmBtn" class="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/25 active:scale-[0.97]">
            <i class="fa-solid fa-trash-can mr-1.5 text-xs" aria-hidden="true"></i> O'chirish
          </button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const box = document.getElementById('deleteModalBox');
  const close = () => { box.classList.add('scale-95','opacity-0'); setTimeout(()=>modal.remove(), 180); };
  setTimeout(()=>{ box.classList.remove('scale-95','opacity-0'); box.classList.add('scale-100','opacity-100'); }, 10);
  document.getElementById('deleteCancelBtn').onclick = close;
  document.getElementById('deleteModalBg').onclick = close;
  document.getElementById('deleteConfirmBtn').onclick = () => {
    close();
    setTimeout(()=>{
      userCollections = userCollections.filter(c=>c.id!==id);
      saveUserCollections();
      renderContent();
      showToast("Tavsiya o'chirildi", 'fa-circle-check text-emerald-400');
    }, 200);
  };
};


function renderContent(opts){
const _quiet = !!(opts && opts.quiet);

if(!window.DATA || !Array.isArray(window.DATA) || window.DATA.length === 0){
  setTimeout(()=>{ if(window.DATA?.length) renderContent(); }, 100);
  return;
}
// Qidiruv holatiga qarab trending ko'rsat/yashir (renderTrending faqat click/load da chaqiriladi)
const _tSec=$('trendingSection');
if(_tSec){ if(query&&query.trim()) _tSec.classList.add('hidden'); else _tSec.classList.remove('hidden'); }
// Server qo'shgan SEO bloki (barcha qo'llanmalar + kategoriyalar ro'yxati) faqat bosh sahifada ko'rinsin —
// boshqa bo'limlarda (masalan, Milliy startaplar) ortiqcha "Qanday qilinadi?" ro'yxati chiqmasin
document.querySelectorAll('.seo-cats').forEach(el=>{ el.style.display = _isHomeView() ? '' : 'none'; });
const myToken = ++_renderToken;
const container = $('appsContainer');
if(!_quiet){
container.innerHTML = '';
$('noResults').classList.add('hidden');
$('noResults').classList.remove('flex');


const SKEL_COUNT = 10;
const skelFrag = document.createDocumentFragment();
const skelGrid = document.createElement('div');
skelGrid.id = '_skelGrid';
skelGrid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 md:gap-3';
skelGrid.innerHTML = Array(SKEL_COUNT).fill(skeletonCard()).join('');
skelFrag.appendChild(skelGrid);
container.appendChild(skelFrag);
}


setTimeout(()=>{
  if(myToken !== _renderToken) return; 
  // Jim yangilash: eski kartalar shu yergacha turadi va shu kadrning o'zida yangisiga almashadi (miltillamaydi)
  if(_quiet){ container.innerHTML = ''; $('noResults').classList.add('hidden'); $('noResults').classList.remove('flex'); }


  let sections = []; 
  let totalFound = 0;

  if(activeCat==='collections'){
    _renderCollections(container, myToken);
    return;
  } else if(activeCat==='favorites'){
    const fItems=[];
    DATA.forEach(c=>c.items.forEach(i=>{ if(favorites.includes(i.n)&&matchItem(i,c)) fItems.push(i); }));
    if(fItems.length){
      sections.push({heading:null, gr:'from-rose-400 to-rose-600', catId:null, items:sortItems(fItems)});
      totalFound = fItems.length;
    } else {
      // Bo'sh saqlanganlar — maxsus yo'riqnoma ko'rsat
      const skelEl2 = document.getElementById('_skelGrid');
      if(skelEl2) skelEl2.remove();
      container.innerHTML = '';
      $('noResults').classList.add('hidden');
      $('noResults').classList.remove('flex');
      $('resultCount').textContent = '';
      $('appsContainer').classList.remove('hidden');
      const favEmpty = document.createElement('div');
      favEmpty.className = 'animate-fade-up flex flex-col items-center text-center py-12 px-4';
      favEmpty.innerHTML = `
        <div class="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center text-white text-3xl shadow-lg shadow-rose-400/30 mb-5">
          <i class="fa-solid fa-heart"></i>
        </div>
        <h3 class="text-xl font-black text-slate-800 dark:text-white mb-2">Saqlanganlar bo'sh</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-6">
          Yoqtirgan resursingizni saqlash uchun istalgan kartaning <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 font-bold text-xs border border-rose-200 dark:border-rose-500/30"><i class="fa-regular fa-heart text-[10px]"></i> yurakcha</span> belgisini bosing
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-md w-full mb-6 text-left">
          <div class="p-3 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20">
            <i class="fa-solid fa-globe text-violet-500 text-base mb-1.5 block"></i>
            <p class="text-xs font-bold text-slate-700 dark:text-slate-300">Veb-saytlar</p>
            <p class="text-[10px] text-slate-400 mt-0.5">Sevimli saytlaringiz</p>
          </div>
          <div class="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
            <i class="fa-solid fa-robot text-emerald-500 text-base mb-1.5 block"></i>
            <p class="text-xs font-bold text-slate-700 dark:text-slate-300">AI vositalar</p>
            <p class="text-[10px] text-slate-400 mt-0.5">Eng ko'p ishlatadiganlar</p>
          </div>
          <div class="p-3 rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-100 dark:border-sky-500/20">
            <i class="fa-solid fa-mobile-screen-button text-sky-500 text-base mb-1.5 block"></i>
            <p class="text-xs font-bold text-slate-700 dark:text-slate-300">Mobil ilovalar</p>
            <p class="text-[10px] text-slate-400 mt-0.5">Qulay ilova havolalar</p>
          </div>
        </div>
        <button onclick="setCat('all')" class="flex items-center gap-2 bg-gradient-to-r from-rose-400 to-pink-500 hover:opacity-90 text-white font-bold rounded-xl px-5 py-3 text-sm transition-all shadow-lg shadow-rose-400/25 active:scale-[0.98]">
          <i class="fa-solid fa-border-all text-sm"></i> Barcha resurslarga o'tish
        </button>`;
      container.appendChild(favEmpty);
      return;
    }
  } else if(activeCat==='my_apps'){
    _renderMyApps(container, myToken);
    return;
  } else if(_isHomeView()){
    _setSearchTitle();
    _renderHome(container);
    return;
  } else {
    const _all = activeCat==='all' || activeCat==='home';
    if(_all) _setSearchTitle();
    DATA.forEach(c=>{
      if(!_all&&activeCat!==c.id) return;
      const items=sortItems(c.items.filter(i=>matchItem(i,c)));
      if(!items.length) return;
      totalFound += items.length;
      sections.push({
        heading: (_all||query.trim())?c.title:null,
        gr: c.gr, catId: c.id, items
      });
    });
  }


  const skelEl = document.getElementById('_skelGrid');
  if(skelEl) skelEl.remove();

  if(totalFound===0){
    // Resurs topilmasa ham mos qo'llanma bo'lsa ("jarima") — "hech narsa topilmadi" o'rniga qo'llanmalar
    const _gs0 = query.trim() ? _buildGuideStrip() : null;
    if(_gs0){
      container.innerHTML='';
      container.appendChild(_gs0);
      $('resultCount').textContent='';
      $('appsContainer').classList.remove('hidden');
      $('noResults').classList.add('hidden');
      $('noResults').classList.remove('flex');
      return;
    }
    _logMiss(query);
    container.innerHTML='';
    $('resultCount').textContent='';
    $('appsContainer').classList.add('hidden');
    $('noResults').classList.remove('hidden');
    $('noResults').classList.add('flex');
    return;
  }

  $('resultCount').textContent = `${totalFound} ta resurs`;
  $('appsContainer').classList.remove('hidden');
  const _gs = _buildGuideStrip();
  if (_gs) container.appendChild(_gs);


  // Qidiruvda bo'limlar ham eng mos natijasi bo'yicha tartiblanadi
  if(query.trim() && sortMode==='def') sections.sort((a,b)=>SEARCH.score(b.items[0])-SEARCH.score(a.items[0]));
  _renderSectionsProgressively(sections, container, myToken);
}, 0);
}


// ═════════════ Bosh sahifa: qisqa va tushunarli ═════════════
// Birinchi kirganda 3000+ resurs birdan chiqmaydi: salomlashish, qidiruv, 3 qadamli yo'riqnoma,
// mashhur bo'limlar va qo'llanmalar. Qidiruv yoki filtr yoqilsa — odatdagi natijalar ("Barchasi" kabi).
const HOME_CATS = ['gov_uz', 'banks_uz', 'startups_uz', 'education', 'ai_chat', 'marketplace_uz', 'tools', 'telecom_uz'];
const HOME_QUICK = ['my.gov.uz', 'Soliq', 'Pasport', 'Payme', 'ChatGPT', 'Ish topish'];
function _isHomeView(){ return activeCat === 'home' && !(query && query.trim()) && !filters.length; }
// Bosh sahifa bo'limlari: rang va ikonka shu yerda (Tailwind gradient klasslari oldindan yig'ilgan CSS da bo'lmasligi mumkin)
const HOME_CAT_STYLE = {
  gov_uz:        ['#2563eb', '#06b6d4', 'fa-landmark'],
  banks_uz:      ['#059669', '#10b981', 'fa-building-columns'],
  startups_uz:   ['#f97316', '#fb923c', 'fa-rocket'],
  education:     ['#7c3aed', '#a855f7', 'fa-graduation-cap'],
  ai_chat:       ['#8b5cf6', '#d946ef', 'fa-robot'],
  marketplace_uz:['#f59e0b', '#f97316', 'fa-cart-shopping'],
  tools:         ['#0ea5e9', '#6366f1', 'fa-screwdriver-wrench'],
  telecom_uz:    ['#e11d48', '#f43f5e', 'fa-tower-cell'],
};
function _renderHome(container){
  const skelEl = document.getElementById('_skelGrid');
  if(skelEl) skelEl.remove();
  const total = DATA.reduce((a,c)=> c.id !== 'my_apps' ? a + c.items.length : a, 0);
  const cats = HOME_CATS.map(id => DATA.find(c => c.id === id)).filter(Boolean);
  const el = document.createElement('section');
  el.className = 'hm animate-fade-up';
  el.setAttribute('aria-label', 'Bosh sahifa');
  el.innerHTML = `
    <div class="hm-hero">
      <div class="hm-main">
        <p class="hm-hello">Assalomu alaykum! 👋</p>
        <h3 class="hm-t">Kerakli sayt va ilovani tez toping</h3>
        <p class="hm-s"><b>${total.toLocaleString('ru-RU')}</b> ta foydali sayt va ilova — bitta joyda.</p>
        <div class="hm-sw">
        <form class="hm-search" role="search" onsubmit="event.preventDefault();homeSearch(this.q.value)">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <label for="hmSrc" class="sr-only">Resurs qidirish</label>
          <input id="hmSrc" name="q" type="search" autocomplete="off" maxlength="100" placeholder="Masalan: soliq, pasport, Payme, ChatGPT..." aria-controls="hmLive" aria-autocomplete="list">
          <button type="submit">Qidirish</button>
        </form>
        <div id="hmLive" class="hm-live" role="listbox" aria-label="Mos resurslar" hidden></div>
        </div>
        <div class="hm-quick"><span>Ko'p qidiriladi:</span>${HOME_QUICK.map(q => `<button type="button" onclick="homeSearch('${q.replace(/'/g,"\\'")}')">${escHtml(q)}</button>`).join('')}</div>
      </div>
      <ol class="hm-how" aria-label="Qanday foydalaniladi">
        <li><span class="hm-n">1</span><span><b>Qidiring</b> yoki menyudan bo'lim tanlang</span></li>
        <li><span class="hm-n">2</span><span><b>Oching</b> — sayt yoki ilovaga bir bosishda o'tasiz</span></li>
        <li><span class="hm-n">3</span><span><i class="fa-regular fa-heart" aria-hidden="true"></i> <b>Saqlang</b> — "Shaxsiy ro'yxat"da papkalarga ajrating</span></li>
      </ol>
    </div>

    <div class="hm-sub"><span>Mashhur bo'limlar</span><button type="button" onclick="setCat('all')">Barcha ${total.toLocaleString('ru-RU')} ta resurs <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></div>
    <div class="hm-cats">
      ${cats.map(c => { const st = HOME_CAT_STYLE[c.id] || ['#8b5cf6', '#d946ef', c.icon || 'fa-layer-group'];
        return `<button type="button" class="hm-cat" onclick="setCat('${c.id}')" aria-label="${escHtml(c.title)} (${c.items.length} ta)">
        <span class="hm-cat-ic" style="background:linear-gradient(135deg,${st[0]},${st[1]})" aria-hidden="true"><i class="fa-solid ${st[2]}"></i></span>
        <span class="hm-cat-t">${escHtml(c.title)}</span><span class="hm-cat-n">${c.items.length} ta</span></button>`; }).join('')}
    </div>`;
  container.appendChild(el);
  _hmBind();
  const gs = _buildGuideStrip();
  if(gs) container.appendChild(gs);
  $('resultCount').textContent = '';
  $('appsContainer').classList.remove('hidden');
  $('noResults').classList.add('hidden');
  $('noResults').classList.remove('flex');
}
// Bosh sahifadagi qidiruv: yozish bilan birga ostida mos resurslar chiqadi (jonli)
function _hmLive(q){
  const box = document.getElementById('hmLive'); if(!box) return;
  q = String(q||'').replace(/\s+/g,' ').trim();
  if(!q){ box.hidden = true; box.innerHTML = ''; return; }
  const seen = new Set(), res = [];
  DATA.forEach(c => { if(c.id === 'my_apps') return; (c.items||[]).forEach(i => {
    const sc = SEARCH.score(i, c, q); if(!sc) return;
    const k = (i.n||'').toLowerCase(); if(seen.has(k)) return; seen.add(k); res.push({ i, c, sc });
  }); });
  res.sort((a, b) => b.sc - a.sc || getClicks(b.i.n) - getClicks(a.i.n));
  // Mos "Qanday qilinadi?" qo'llanmalari ham (masalan: jarima, pasport, haydovchilik guvohnomasi) — ro'yxat boshida
  const gd = GUIDES.map(g => ({ g, sc: SEARCH.score(_guideDoc(g), null, q) })).filter(x => x.sc > 0)
    .sort((a, b) => b.sc - a.sc).slice(0, 2);
  const top = res.slice(0, gd.length ? 5 : 6);
  const esc = s => escHtml(String(s||''));
  const gdHtml = gd.map(({g}) => `<a class="hm-li" role="option" href="${esc(guidesHref(g.slug))}">
        <span class="hm-li-ic hm-li-gd" aria-hidden="true"><i class="fa-solid ${GUIDE_ICONS[g.cluster] || 'fa-book-open'}"></i></span>
        <span class="hm-li-b"><b>${hl(g.title, q)}</b><small>Qanday qilinadi? · qadamma-qadam qo'llanma${g.duration ? ' · ' + esc(g.duration) : ''}</small></span>
        <i class="fa-solid fa-arrow-right hm-li-go" aria-hidden="true"></i></a>`).join('');
  // Resurs nomi bo'yicha aniq topilgan bo'lsa (masalan "Payme") — u birinchi, qo'llanmalar undan keyin
  const nameHit = res.length && res[0].sc >= 14;
  box.innerHTML = (top.length || gd.length) ? (nameHit ? '' : gdHtml) + `${top.map(({i, c}, k) => {
      const u = /^https?:\/\//i.test(i.u||'') ? i.u : '';
      return `<a class="hm-li" role="option" href="${esc(u) || '#'}" target="_blank" rel="noopener" data-k="${k}">
        <span class="hm-li-ic">${iconHTML(i, 'w-full h-full object-contain')}</span>
        <span class="hm-li-b"><b>${hl(i.n, q)}</b><small>${esc(c.title)}${i.d ? ' · ' + esc(String(i.d).slice(0, 70)) : ''}</small></span>
        <i class="fa-solid fa-arrow-up-right-from-square hm-li-go" aria-hidden="true"></i></a>`; }).join('')}${nameHit ? gdHtml : ''}
      ${res.length ? `<button type="button" class="hm-li-all" onclick="homeSearch(document.getElementById('hmSrc').value)">Barcha natijalar (${res.length}) <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>` : ''}`
    : `<div class="hm-li-none">"${esc(q)}" bo'yicha hech narsa topilmadi — boshqacha yozib ko'ring</div>`;
  box.hidden = false;
  box.querySelectorAll('a.hm-li').forEach(a => a.addEventListener('click', e => {
    const it = top[+a.dataset.k]; if(!it) return;
    if(!/^https?:\/\//i.test(it.i.u||'')) e.preventDefault();
    commitHist(q);
    try { addClick(it.i.n); } catch(_) {}
  }));
  if(!top.length && !gd.length) _logMiss(q);
}
const _gDocs = new WeakMap();   // qo'llanma → qidiruv uchun "resurs" ko'rinishi (bir marta tuziladi)
function _guideDoc(g){
  let d = _gDocs.get(g);
  if(!d){ d = { n: g.title, u: '', d: '', t: [] }; _gDocs.set(g, d); }   // faqat sarlavha bo'yicha (guruh nomi bo'yicha emas)
  return d;
}
function _hmBind(){
  const inp = document.getElementById('hmSrc'); if(!inp || inp._hmBound) return;
  inp._hmBound = true;
  let t;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => _hmLive(inp.value), 120); });
  inp.addEventListener('keydown', e => {
    if(e.key === 'Escape'){ inp.value = ''; _hmLive(''); }
    if(e.key === 'ArrowDown'){ const f = document.querySelector('#hmLive a.hm-li'); if(f){ e.preventDefault(); f.focus(); } }
  });
  const box = document.getElementById('hmLive');
  box.addEventListener('keydown', e => {
    const items = [...box.querySelectorAll('a.hm-li, .hm-li-all')], i = items.indexOf(document.activeElement);
    if(e.key === 'ArrowDown' && i < items.length - 1){ e.preventDefault(); items[i + 1].focus(); }
    if(e.key === 'ArrowUp'){ e.preventDefault(); (i > 0 ? items[i - 1] : inp).focus(); }
    if(e.key === 'Escape'){ inp.focus(); }
  });
  document.addEventListener('click', e => { const f = inp.closest('form'); if(f && !f.parentNode.contains(e.target)) box.hidden = true; }, true);
  inp.addEventListener('focus', () => { if(inp.value.trim()) _hmLive(inp.value); });
}
window.homeSearch = function(q){
  q = String(q||'').trim().slice(0, 100);
  commitHist(q);
  if(!q){ const i = $('hmSrc'); if(i) i.focus(); return; }
  if(typeof window.applySearch === 'function') window.applySearch(q);
};

// "Qanday qilinadi?" qatori: bosh sahifada — eng kerakli qo'llanmalar; kategoriyada — shu kategoriya saytlari bilan bog'liqlari
const GUIDE_TOP = ['yhxbb-jarimalarini-tekshirish', 'bogchaga-navbatga-qoyish', 'eri-olish', 'biometrik-pasport-olish', 'kredit-tarixini-tekshirish', 'mol-mulk-solig-ini-tolash'];
const GUIDE_ICONS = { 'Shaxsiy hujjatlar': 'fa-id-card', 'Raqamli kirish': 'fa-fingerprint', 'Soliq va biznes': 'fa-receipt', "Ta'lim": 'fa-graduation-cap',
  "Moliya va to'lovlar": 'fa-credit-card', 'Transport': 'fa-car', 'Ish va pensiya': 'fa-briefcase', "Sog'liq": 'fa-heart-pulse', 'Ijtimoiy yordam': 'fa-hand-holding-heart' };
// Qaysi bo'limda qaysi qo'llanmalar chiqadi: null = shu bo'lim saytlari bilan bog'liq hammasi; ro'yxat = faqat shu mavzular.
// Bu yerda yo'q bo'limlarda "Qanday qilinadi?" qatori chiqmaydi.
const GUIDE_CAT_CLUSTERS = {
  gov_uz: null,
  banks_uz: ["Moliya va to'lovlar"],
  education: ["Ta'lim"],
  otm_uz: ["Ta'lim"],
};
// Bosh sahifa / Barchasi'da qidirilganda sarlavha "Bosh sahifa" bo'lib qolmasin
function _setSearchTitle(){
  const pt = $('pageTitle'); if(!pt || (activeCat !== 'home' && activeCat !== 'all')) return;
  pt.textContent = (query || '').trim() ? 'Qidiruv natijalari' : (activeCat === 'home' ? 'Bosh sahifa' : 'Barcha resurslar');
}

function _buildGuideStrip(){
  if (!GUIDES.length) return null;
  const q = (query || '').trim();
  let list;
  if (q) {
    // Qidiruvda: sarlavhasi so'rovga mos qo'llanmalar ("pasport" → "Biometrik pasport olish")
    list = GUIDES.map(g => ({ g, sc: SEARCH.score(_guideDoc(g), null, q) })).filter(x => x.sc > 0)
      .sort((a, b) => b.sc - a.sc).slice(0, 6).map(x => x.g);
  } else if (activeCat === 'all' || activeCat === 'home') {
    list = GUIDE_TOP.map(s => GUIDES.find(g => g.slug === s)).filter(Boolean);
    GUIDES.forEach(g => { if (list.length < 6 && !list.includes(g)) list.push(g); });
  } else {
    // Faqat qo'llanmalar tegishli bo'limlarda: boshqa bo'limlarda (masalan, Milliy startaplar) ko'rsatilmaydi,
    // hatto o'sha bo'limda qo'llanmada tilga olingan sayt (click.uz, play.google.com...) bo'lsa ham
    const clusters = GUIDE_CAT_CLUSTERS[activeCat];
    if (clusters === undefined) return null;
    const cat = DATA.find(c => c.id === activeCat);
    if (!cat) return null;
    const hosts = new Set(cat.items.map(i => _hostOf(i.u)));
    list = GUIDES.filter(g => clusters ? clusters.includes(g.cluster) : (g.hosts || []).some(h => hosts.has(h))).slice(0, 6);
  }
  if (!list.length) return null;
  const el = document.createElement('section');
  el.className = 'gs animate-fade-up';
  el.setAttribute('aria-label', "Qanday qilinadi? — qo'llanmalar");
  el.innerHTML = `<div class="gs-head"><span class="gs-ic" aria-hidden="true"><i class="fa-solid fa-book-open"></i></span>
    <div><b>${q ? "Mos qo'llanmalar" : 'Qanday qilinadi?'}</b><small>${q ? `"${escHtml(q.slice(0, 40))}" bo'yicha qadamma-qadam yo'riqnoma` : 'Davlat xizmatlarini onlayn bajarish — qadamma-qadam'}</small></div>
    <a class="gs-all" href="${guidesHref()}">Hammasi ${GUIDES.length} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>
    <div class="gs-row">${list.map(g => `<a class="gs-card" href="${guidesHref(g.slug)}"><i class="fa-solid ${GUIDE_ICONS[g.cluster] || 'fa-book-open'} gs-ci" aria-hidden="true"></i>
      <span class="gs-t">${escHtml(g.title)}</span>${g.duration ? `<span class="gs-d"><i class="fa-solid fa-clock" aria-hidden="true"></i>${escHtml(g.duration.length > 34 ? g.duration.slice(0, 32) + '…' : g.duration)}</span>` : ''}</a>`).join('')}</div>`;
  return el;
}

function _renderSectionsProgressively(sections, container, token){
  const FIRST_BATCH = 2; // birinchi 2 ta section darhol
  const frag = document.createDocumentFragment();


  const immediate = sections.slice(0, FIRST_BATCH);
  const deferred  = sections.slice(FIRST_BATCH);

  immediate.forEach(s => frag.appendChild(_buildSectionEl(s)));
  container.appendChild(frag);

  if(!deferred.length) return;


  let idx = 0;
  function scheduleNext(){
    if(token !== _renderToken) return;
    if(idx >= deferred.length) return;
    const s = deferred[idx++];
    const el = _buildSectionEl(s);
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    container.appendChild(el);

    requestAnimationFrame(()=>{
      el.style.transition = 'opacity .2s ease-out, transform .2s ease-out';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
    const schedule = typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : (cb=>setTimeout(cb,16));
    schedule(scheduleNext);
  }
  const schedule = typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : (cb=>setTimeout(cb,16));
  schedule(scheduleNext);
}


function _buildSectionEl(s){
  const sec = document.createElement('div');
  sec.className = 'animate-fade-up';

  const shareUrl = s.catId ? ('https://elink.uz/?url=' + encodeURIComponent(catSlug(s.catId))) : 'https://elink.uz';
  const shareTitle = s.heading ? s.heading + ' — E-Link UZ' : 'E-Link UZ';
  const shareBtn = s.heading ? `
    <button onclick="shareCat('${shareTitle.replace(/'/g,"\\'")}','${shareUrl.replace(/'/g,"\\'")}',this)"
      class="ml-auto flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors border border-transparent hover:border-violet-200 dark:hover:border-violet-500/20">
      <i class="fa-solid fa-share-nodes text-[10px]"></i>
      <span class="hidden sm:inline">Ulashish</span>
    </button>` : '';
  const heading = s.heading ? `<div class="flex items-center gap-3 mb-1.5">
    <div class="w-1 h-5 rounded-full bg-gradient-to-b ${s.gr}"></div>
    <h3 class="text-base font-black text-slate-800 dark:text-white">${s.heading}</h3>
    <span class="text-xs font-bold text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-md">${s.items.length} ta</span>
    ${shareBtn}
  </div>` : '';

  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 md:gap-3';

  // Top 3 ni kliklarga qarab aniqlash va tepaga chiqarish
  const itemsWithMeta = s.items.map(i => ({...i, _clicks: getClicks(i.n), _isTop: false}));
  const byClicks = [...itemsWithMeta].sort((a, b) => b._clicks - a._clicks);
  const top3Names = new Set(byClicks.slice(0, 3).filter(i => i._clicks > 0).map(i => i.n));
  const topItems = itemsWithMeta.filter(i => top3Names.has(i.n)).map(i => ({...i, _isTop: true}));
  const restItems = itemsWithMeta.filter(i => !top3Names.has(i.n));
  const finalItems = [...topItems, ...restItems];
  grid.innerHTML = finalItems.map(i => card(i)).join('');

  sec.innerHTML = heading;
  sec.appendChild(grid);
  return sec;
}


// ═════════════ Shaxsiy ro'yxat: papkalar bilan ═════════════
// Asosiy ko'rinish: papkalar (plitkalar) + papkaga kirmagan resurslar. Papka ichida faqat o'sha papka resurslari.
// Papka ma'lumoti core.js da (myFolders, item.f / item.fn).
let myFolderOpen = null;               // ochiq papka id; null = asosiy ro'yxat
function _folderById(id){ return myFolders.find(f => f.id === id) || null; }
function _folderOf(a){ return (a && a.f && _folderById(a.f)) ? a.f : null; }
function _folderItems(id){ return customApps.filter(a => _folderOf(a) === id); }

function _myBanner(){
  const _histCount = (()=>{ try{ return JSON.parse(localStorage.getItem('lh_my_shares_v2')||'[]').length; }catch(e){ return 0; } })();
  const _histBtn = _histCount > 0
    ? `<button onclick="openShareHistoryDrawer()" class="fd-btn fd-btn-ghost"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i> Ulashganlar <span class="fd-pill">${_histCount}</span></button>`
    : '';
  // "Yangi papka" faqat boshqa joyda papka yaratish tugmasi bo'lmaganda: ro'yxat bo'sh bo'lsa pastda "Papka yaratish",
  // papkalar bo'lsa ular orasida "+ Yangi papka" kartasi bor \u2014 takrorlanmasin
  const _newFolderBtn = customApps.length > 0 && myFolders.length === 0;
  const el = document.createElement('div');
  el.innerHTML = `
    <div class="fd-banner">
      <div class="fd-banner-ic" aria-hidden="true"><i class="fa-solid fa-list-check"></i></div>
      <div class="fd-banner-tx">
        <p class="fd-banner-t">Ro\u2019yxat tuzish va ulashish</p>
        <p class="fd-banner-s"><b>Papka</b> \u2014 resurslaringizni o\u2019zingiz uchun saralash. <b>Ro\u2019yxat</b> \u2014 tanlangan resurslarni havola orqali boshqalarga yuborish.</p>
      </div>
      <div class="fd-banner-btns">
        ${_histBtn}
        ${_newFolderBtn ? `<button onclick="openNewFolder()" class="fd-btn fd-btn-ghost"><i class="fa-solid fa-folder-plus" aria-hidden="true"></i> Yangi papka</button>` : ''}
        <button onclick="openListBuilderModal()" class="fd-btn fd-btn-main"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Ro\u2019yxat tuzish</button>
      </div>
    </div>`;
  return el;
}

function _folderTile(f){
  const items = _folderItems(f.id);
  const logos = items.slice(0, 4).map(i => `<span class="fd-logo">${iconHTML(i, 'w-full h-full object-contain')}</span>`).join('');
  const idA = _escAttrG(f.id);
  return `<div class="fd-tile" role="button" tabindex="0" onclick="openMyFolder('${idA}')" onkeydown="if(event.key==='Enter')openMyFolder('${idA}')"
      aria-label="${escHtml(f.name)} papkasi, ${items.length} ta resurs" data-folder="${escHtml(f.id)}">
    <div class="fd-tile-ic" aria-hidden="true"><i class="fa-solid fa-folder"></i></div>
    <div class="fd-tile-body">
      <b title="${escHtml(f.name)}">${escHtml(f.name)}</b>
      <span class="fd-tile-meta">
        ${items.length ? `<span class="fd-tile-logos" aria-hidden="true">${logos}</span>` : ''}
        <small>${items.length} ta resurs</small>
        ${f.src ? `<i class="fa-solid fa-link fd-tile-src" title="Ulashilgan ro’yxatdan olingan" aria-label="Ulashilgan ro’yxatdan olingan"></i>` : ''}
      </span>
    </div>
  </div>`;
}
function _escAttrG(s){ return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }

// Shaxsiy ro'yxat kartasi — ixcham bir qator: logo, nom, sayt manzili; amallar sichqoncha ustiga kelganda
// Ulashilgan ro'yxatdan saqlangan resurs shaxsiy ro'yxatdan ochildi -> ro'yxat egasining statistikasiga qo'shiladi.
// Kuzatuvdan oldin saqlanganlar (sl/si yo'q) papkaning manbasi (src: share-<kod>) orqali nomi bo'yicha bir marta bog'lanadi.
const _slIdxCache = {};
function _slIndex(code){
  if(!_slIdxCache[code]) _slIdxCache[code] = fetch(SUPA_PROXY, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ path:'/rest/v1/shared_lists?id=eq.' + code + '&select=data', method:'GET' }) })
    .then(r => r.ok ? r.json() : [])
    .then(rows => {
      const raw = Array.isArray(rows) && rows[0] ? rows[0].data : null;
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const map = {};
      ((data && data.items) || []).forEach((it, i) => { const k = unEnt(it.n || '').trim().toLowerCase(); if(k && !(k in map)) map[k] = i; });
      return map;
    }).catch(() => ({}));
  return _slIdxCache[code];
}
function _slOpen(name){
  try{
    const it = customApps.find(a => a.n === name); if(!it) return;
    const count = (c, i) => { if(typeof _slCount === 'function') _slCount(c, i, 'saved'); };
    if(/^[a-z0-9_-]{4,32}$/i.test(it.sl || '') && Number.isInteger(it.si)) return count(it.sl, it.si);
    const f = Array.isArray(myFolders) ? myFolders.find(x => x.id === it.f) : null;
    const m = /^share-([a-z0-9_-]{4,32})$/i.exec((f && f.src) || ''); if(!m) return;
    _slIndex(m[1]).then(map => {
      const i = map[unEnt(name).trim().toLowerCase()];
      if(!Number.isInteger(i)) return;
      it.sl = m[1]; it.si = i; _saveCustomApps();
      count(m[1], i);
    });
  }catch(e){}
}

function _myCard(item){
  const esc  = _escAttrG(item.n);
  const url  = [item.u, item.androidUrl, item.iosUrl].map(u => String(u||'').trim()).find(u => /^https?:\/\//i.test(u)) || '';
  const escUrl = _escAttrG(url);
  const name = unEnt(item.n || '');
  const safeName = escHtml(name);
  const nUrls = _itemUrls(item).length;
  const sub  = url ? getDomain(url) : unEnt(item.d || '');
  const isFav = favorites.includes(item.n);
  const q2 = (query || '').trim();
  return `<article class="mc" onclick="${url ? `if(!openItemUrls('${esc}'))window.open('${escUrl}','_blank','noopener,noreferrer');_slOpen('${esc}')` : `openEditModal('${esc}')`}"
      aria-label="${safeName}" title="${escHtml(unEnt(item.d || name))}">
    <span class="mc-logo card-logo-wrap">${iconHTML(item, 'w-full h-full object-contain')}</span>
    <span class="mc-b"><b>${hl(name, q2)}</b><small>${nUrls > 1 ? `<i class="fa-solid fa-layer-group mc-multi" aria-hidden="true"></i> ${nUrls} ta havola · ` : ''}${escHtml(sub)}</small></span>
    ${isFav ? '<i class="fa-solid fa-heart mc-favdot" title="Sevimli" aria-hidden="true"></i>' : ''}
    <button class="mc-more" data-n="${safeName}" onclick="event.stopPropagation();_mcMenu(this)" title="Amallar" aria-label="${safeName} — amallar" aria-haspopup="menu"><i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i></button>
  </article>`;
}

// Kartochka amallari: bitta "⋯" tugma ichida (kartochkaning o'zi — tezkor ochish uchun)
function _mcMenu(btn){
  const old = document.querySelector('.mc-menu');
  if(old){ old.remove(); if(old._btn === btn) return; }
  const n = btn.dataset.n;
  const isFav = favorites.includes(n);
  const items = [
    ['fa-'+(isFav?'solid':'regular')+' fa-heart', isFav ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo\u2019shish', () => { toggleFav(n, null); renderContent(); }],
    ['fa-solid fa-folder-open', 'Papkaga ko\u2019chirish', () => openMoveFolder(n, btn)],
    ['fa-solid fa-pen', 'Tahrirlash', () => openEditModal(n)],
    ['fa-solid fa-trash', 'O\u2019chirish', () => deleteCustomApp(n), 'mc-mi-del']
  ];
  const m = document.createElement('div');
  m.className = 'mc-menu'; m.setAttribute('role','menu'); m._btn = btn;
  items.forEach(([ic, label, fn, cls]) => {
    const it = document.createElement('button');
    it.type = 'button'; it.setAttribute('role','menuitem');
    it.className = 'mc-mi' + (cls ? ' '+cls : '');
    it.innerHTML = '<i class="'+ic+'" aria-hidden="true"></i><span></span>';
    it.lastChild.textContent = label;
    it.onclick = e => { e.stopPropagation(); m.remove(); fn(); };
    m.appendChild(it);
  });
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  let top = r.bottom + 4; if(top + mh > innerHeight - 8) top = r.top - mh - 4;
  m.style.top = Math.max(8, top) + 'px';
  m.style.left = Math.max(8, Math.min(r.right - mw, innerWidth - mw - 8)) + 'px';
  setTimeout(() => {
    const close = e => { if(!m.contains(e.target)){ m.remove(); off(); } };
    const esc = e => { if(e.key === 'Escape'){ m.remove(); off(); btn.focus(); } };
    const off = () => { document.removeEventListener('click', close, true); document.removeEventListener('keydown', esc); removeEventListener('scroll', close, true); };
    document.addEventListener('click', close, true); document.addEventListener('keydown', esc); addEventListener('scroll', close, true);
  }, 0);
  const f = m.querySelector('.mc-mi'); if(f) f.focus();
}

// Resursni papkaga sudrab tashlash: papka kartasiga — o'sha papkaga; papka ichida "← Shaxsiy ro'yxat" ga — asosiy ro'yxatga
function _bindFolderDrops(sec, grid){
  grid.addEventListener('dragstart', () => document.body.classList.add('fd-dragging'));
  grid.addEventListener('dragend', () => {
    document.body.classList.remove('fd-dragging');
    sec.querySelectorAll('.fd-drop-on').forEach(t => t.classList.remove('fd-drop-on'));
  });
  sec.querySelectorAll('.fd-tile[data-folder], [data-drop-main]').forEach(t => {
    t.addEventListener('dragover', e => {
      if(!document.body.classList.contains('fd-dragging')) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move'; t.classList.add('fd-drop-on');
    });
    t.addEventListener('dragleave', e => { if(!t.contains(e.relatedTarget)) t.classList.remove('fd-drop-on'); });
    t.addEventListener('drop', e => {
      e.preventDefault(); t.classList.remove('fd-drop-on'); document.body.classList.remove('fd-dragging');
      const name = e.dataTransfer.getData('text/plain');
      if(name && customApps.some(a => a.n === name)) _moveApp(name, t.dataset.folder || null);
    });
  });
}

function _renderMyApps(container, token){
  const skelEl = document.getElementById('_skelGrid');
  if(skelEl) skelEl.remove();
  if(myFolderOpen && !_folderById(myFolderOpen)) myFolderOpen = null;

  const q = (query||'').trim();
  const sec = document.createElement('div');
  sec.className = 'animate-fade-up space-y-3';
  const folder = myFolderOpen ? _folderById(myFolderOpen) : null;

  if(!folder) sec.appendChild(_myBanner());

  if(!folder && customApps.length === 0 && myFolders.length === 0){
    const emptyGuide = document.createElement('div');
    emptyGuide.innerHTML = `
      <div class="rounded-2xl border-2 border-dashed border-violet-200 dark:border-violet-800/50 p-8 flex flex-col items-center text-center">
        <div class="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-4 shadow-sm">
          <i class="fa-solid fa-folder-open text-2xl text-slate-400" aria-hidden="true"></i>
        </div>
        <h3 class="text-base font-black text-slate-800 dark:text-white mb-1.5">Shaxsiy resurslaringizni qo'shing</h3>
        <p class="text-[12px] text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed mb-5">Istalgan sayt, ilova yoki havola — bitta joyda saqlang, papkalarga ajrating va 1 klik bilan kiring</p>
        <div class="flex flex-wrap justify-center gap-2">
          <button onclick="openCustomModal()" class="fd-btn fd-btn-main"><i class="fa-solid fa-plus" aria-hidden="true"></i> Birinchi resursni qo'shish</button>
          <button onclick="openNewFolder()" class="fd-btn fd-btn-ghost"><i class="fa-solid fa-folder-plus" aria-hidden="true"></i> Papka yaratish</button>
        </div>
      </div>`;
    sec.appendChild(emptyGuide);
    container.appendChild(sec);
    $('resultCount').textContent = '';
    $('appsContainer').classList.remove('hidden');
    return;
  }

  let items;
  if(folder){
    const all = _folderItems(folder.id);
    items = sortItems(all.filter(i=>matchItem(i,null)));
    const idA = _escAttrG(folder.id);
    const head = document.createElement('div');
    head.innerHTML = `
      <div class="fd-head">
        <button onclick="closeMyFolder()" class="fd-back" data-drop-main="1" aria-label="Shaxsiy ro'yxatga qaytish" title="Resursni shu yerga sudrab tashlasangiz, asosiy ro'yxatga o'tadi"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Shaxsiy ro'yxat</button>
        <div class="fd-head-main">
          <div class="fd-tile-ic" aria-hidden="true"><i class="fa-solid fa-folder-open"></i></div>
          <div class="min-w-0">
            <h3 class="fd-head-t">${escHtml(folder.name)}</h3>
            <p class="fd-head-s">${all.length} ta resurs</p>
          </div>
        </div>
        <!-- Kam ishlatiladigan amallar — o'ng yuqori burchakda, ixcham -->
        <div class="fd-head-btns fd-head-corner">
          ${all.length ? `<button onclick="shareMyFolder('${idA}')" class="fd-cbtn fd-cbtn-share" title="Papkani ulashish"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i> Ulashish</button>` : ''}
          <button onclick="renameMyFolder('${idA}')" class="fd-cbtn" title="Nomini o'zgartirish" aria-label="Nomini o'zgartirish"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
          <button onclick="deleteMyFolder('${idA}')" class="fd-cbtn fd-cbtn-del" title="Papkani o'chirish" aria-label="Papkani o'chirish"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
        </div>
      </div>`;
    sec.appendChild(head);
  } else if(q){
    // Qidiruvda — barcha papkalardagi mos resurslar
    items = sortItems(customApps.filter(i=>matchItem(i,null)));
  } else {
    if(myFolders.length){
      const fwrap = document.createElement('div');
      fwrap.innerHTML = `<div class="fd-sub"><i class="fa-solid fa-folder" aria-hidden="true"></i> Papkalar <span class="fd-pill">${myFolders.length}</span><span class="fd-dnd-hint"><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i> Resursni sichqoncha bilan papkaga sudrab tashlash mumkin</span></div>
        <div class="fd-tiles">${myFolders.map(_folderTile).join('')}
          <div class="fd-tile fd-tile-new" role="button" tabindex="0" onclick="openNewFolder()" onkeydown="if(event.key==='Enter')openNewFolder()">
            <div class="fd-tile-ic" aria-hidden="true"><i class="fa-solid fa-folder-plus"></i></div>
            <div class="fd-tile-body"><b>Yangi papka</b><small>Mavzu bo'yicha ajrating</small></div>
          </div></div>`;
      sec.appendChild(fwrap);
      const sub = document.createElement('div');
      sub.innerHTML = `<div class="fd-sub"><i class="fa-solid fa-bars-staggered" aria-hidden="true"></i> Asosiy ro'yxat <span class="fd-pill">${customApps.filter(a=>!_folderOf(a)).length}</span></div>`;
      sec.appendChild(sub);
    }
    items = sortItems(customApps.filter(a=>!_folderOf(a)).filter(i=>matchItem(i,null)));
  }

  const grid = document.createElement('div');
  grid.id = 'myAppsGrid';
  grid.className = 'mc-grid';

  if(!q){
    const addCard = document.createElement('div');
    addCard.onclick = openCustomModal;
    addCard.className = 'mc mc-add';
    addCard.dataset.addcard = '1';
    addCard.setAttribute('role','button'); addCard.tabIndex = 0;
    addCard.onkeydown = e => { if(e.key === 'Enter') openCustomModal(); };
    addCard.innerHTML = `
      <span class="mc-logo mc-add-ic" aria-hidden="true"><i class="fa-solid fa-plus"></i></span>
      <span class="mc-b"><b>${folder ? 'Shu papkaga qo\u2019shish' : 'Yangi resurs qo\u2019shish'}</b><small>Sayt yoki ilova havolasi</small></span>`;
    grid.appendChild(addCard);
  }
  items.forEach(i => {
    const wrapper = document.createElement('div');
    wrapper.dataset.appname = i.n;
    wrapper.draggable = !q;
    wrapper.innerHTML = _myCard(i);
    grid.appendChild(wrapper);
  });
  sec.appendChild(grid);

  if(folder && !items.length && !q){
    const hint = document.createElement('p');
    hint.className = 'fd-hint';
    hint.innerHTML = `<i class="fa-solid fa-lightbulb" aria-hidden="true"></i> Papka bo'sh. Yangi resurs qo'shing yoki boshqa resursning <i class="fa-solid fa-folder-open" aria-hidden="true"></i> tugmasi orqali shu papkaga ko'chiring.`;
    sec.appendChild(hint);
  }

  container.appendChild(sec);
  const found = items.length;
  $('resultCount').textContent = folder ? `${folder.name} · ${found} ta resurs` : `${customApps.length} ta resurs${myFolders.length ? ` · ${myFolders.length} ta papka` : ''}`;
  $('appsContainer').classList.remove('hidden');
  $('noResults').classList.add('hidden');
  $('noResults').classList.remove('flex');
  if(!q){ _initMyAppsDnD(grid); _bindFolderDrops(sec, grid); }
}

window.openMyFolder = function(id){
  if(!_folderById(id)) return;
  if(activeCat !== 'my_apps') setCat('my_apps');   // setCat papkani yopadi — keyin ochamiz
  myFolderOpen = id;
  renderContent();
  const pt = $('pageTitle'); if(pt) pt.textContent = _folderById(id).name;
  $('mainContent').scrollTo({top:0,behavior:'smooth'});
};
window.closeMyFolder = function(){
  myFolderOpen = null;
  const pt = $('pageTitle'); if(pt) pt.textContent = "Shaxsiy ro'yxat";
  renderContent();
};

// Kichik oyna: nom so'rash (yangi papka / nomini o'zgartirish)
function _fdDialog({title, text, value, ok, danger, input, extra}, cb){
  const old = document.getElementById('fdDialog'); if(old) old.remove();
  const m = document.createElement('div');
  m.id = 'fdDialog';
  m.className = 'fixed inset-0 z-[650] flex items-center justify-center px-4';
  m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
  m.innerHTML = `<div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" data-x="1"></div>
    <div class="fd-dlg">
      <h3 class="fd-dlg-t">${title}</h3>
      ${text ? `<p class="fd-dlg-s">${text}</p>` : ''}
      ${input ? `<input id="fdDlgIn" type="text" maxlength="40" class="fd-in" value="${escHtml(value||'')}" placeholder="Masalan: O'qish uchun">` : ''}
      ${extra || ''}
      <div class="fd-dlg-btns">
        <button class="fd-btn fd-btn-ghost" data-x="1">Bekor qilish</button>
        <button class="fd-btn ${danger ? 'fd-btn-dangerfill' : 'fd-btn-main'}" id="fdDlgOk">${ok}</button>
      </div>
    </div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
  const inp = m.querySelector('#fdDlgIn');
  const go = (v) => { const r = cb(v); if(r !== false) close(); };
  m.querySelector('#fdDlgOk').onclick = () => go(inp ? inp.value.trim() : 'ok');
  if(inp){ inp.focus(); inp.select(); inp.onkeydown = e => { if(e.key==='Enter') go(inp.value.trim()); if(e.key==='Escape') close(); }; }
  m.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { const r = cb(b.dataset.act); if(r !== false) close(); });
  return m;
}
function _folderNameOk(name, exceptId){
  if(!name){ showToast('Papka nomini yozing', 'fa-circle-xmark text-amber-500'); return false; }
  if(myFolders.some(f => f.id !== exceptId && f.name.toLowerCase() === name.toLowerCase())){
    showToast('Bu nomdagi papka allaqachon bor', 'fa-triangle-exclamation text-amber-500'); return false;
  }
  return true;
}
// Yangi papka yaratadi; cb(id) — yaratilgandan keyin (masalan, resursni shu papkaga ko'chirish uchun)
window.openNewFolder = function(cb){
  _fdDialog({ title: '<i class="fa-solid fa-folder-plus text-violet-500" aria-hidden="true"></i> Yangi papka', text: "Papka nomini yozing. Uni keyin istalgan vaqtda o'zgartirishingiz mumkin.", input: true, ok: 'Yaratish' }, name => {
    name = cleanName(name);
    if(!_folderNameOk(name)) return false;
    const f = { id: _newFolderId(), name, ts: Date.now() };
    myFolders.push(f); _saveFolders();
    showToast(`"${name}" papkasi yaratildi`, 'fa-folder-plus text-violet-400');
    if(typeof cb === 'function') cb(f.id);
    else openMyFolder(f.id);
  });
};
window.renameMyFolder = function(id){
  const f = _folderById(id); if(!f) return;
  _fdDialog({ title: '<i class="fa-solid fa-pen text-blue-500" aria-hidden="true"></i> Papka nomini o\u2019zgartirish', input: true, value: f.name, ok: 'Saqlash' }, name => {
    name = cleanName(name);
    if(!_folderNameOk(name, id)) return false;
    f.name = name; _saveFolders();
    customApps.forEach(a => { if(a.f === id) a.fn = name; });
    _saveCustomApps();
    const pt = $('pageTitle'); if(pt && myFolderOpen === id) pt.textContent = name;
    showToast('Papka nomi yangilandi');
    renderContent();
  });
};
window.deleteMyFolder = function(id){
  const f = _folderById(id); if(!f) return;
  const n = _folderItems(id).length;
  const extra = n ? `<div class="fd-choice">
      <button class="fd-choice-b" data-act="keep"><i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i><span><b>Faqat papkani o'chirish</b><small>${n} ta resurs "Asosiy ro'yxat"ga o'tadi</small></span></button>
      <button class="fd-choice-b fd-choice-danger" data-act="all"><i class="fa-solid fa-trash-can" aria-hidden="true"></i><span><b>Papka va ichidagilarni o'chirish</b><small>${n} ta resurs ham o'chadi</small></span></button>
    </div>` : '';
  const m = _fdDialog({ title: `<i class="fa-solid fa-trash text-red-500" aria-hidden="true"></i> "${escHtml(f.name)}" papkasini o'chirasizmi?`,
    text: n ? 'Ichidagi resurslar bilan nima qilamiz?' : "Papka bo'sh.", ok: "O'chirish", danger: true, extra }, act => {
    if(n && act === 'ok') act = 'keep';
    if(act === 'all'){
      const names = new Set(_folderItems(id).map(a => a.n));
      customApps = customApps.filter(a => !names.has(a.n));
      favorites = favorites.filter(x => !names.has(x));
      localStorage.setItem('lh_favs', JSON.stringify(favorites));
    } else {
      customApps.forEach(a => { if(a.f === id){ delete a.f; delete a.fn; } });
    }
    myFolders = myFolders.filter(x => x.id !== id); _saveFolders();
    _saveCustomApps();
    if(myFolderOpen === id) myFolderOpen = null;
    const pt = $('pageTitle'); if(pt && activeCat==='my_apps') pt.textContent = "Shaxsiy ro'yxat";
    showToast("Papka o'chirildi", 'fa-trash text-red-500');
    renderNav(); renderContent();
  });
  if(n){ const ok = m.querySelector('#fdDlgOk'); if(ok) ok.style.display = 'none'; }
};
window.shareMyFolder = function(id){
  const f = _folderById(id); if(!f) return;
  const items = _folderItems(id);
  if(!items.length || typeof openBuilderShareStep !== 'function') return;
  _builderSelected = new Map(items.map(i => [i.n, {...i}]));
  window._bsFolder = f.id;   // qabul qiluvchida "Sizga papka ulashildi" bo'lib chiqadi va papka qilib saqlanadi
  openBuilderShareStep();
  const t = document.getElementById('bsTitle'); if(t) t.value = f.name.slice(0, 40);
  const h = document.querySelector('#builderShareBox h3'); if(h) h.textContent = 'Papkani ulashish';
};

// Resursni papkaga ko'chirish menyusi
function _moveApp(name, fid){
  const a = customApps.find(x => x.n === name); if(!a) return;
  const f = fid ? _folderById(fid) : null;
  if(f){ a.f = f.id; a.fn = f.name; } else { delete a.f; delete a.fn; }
  _saveCustomApps();
  showToast(f ? `"${name}" → "${f.name}" papkasiga ko'chirildi` : `"${name}" asosiy ro'yxatga o'tkazildi`, 'fa-folder-open text-violet-400');
  renderContent();
}
window.openMoveFolder = function(name, btn){
  const old = document.getElementById('fdMoveMenu'); if(old){ old.remove(); if(old.dataset.for === name) return; }
  const a = customApps.find(x => x.n === name); if(!a) return;
  const cur = _folderOf(a);
  const menu = document.createElement('div');
  menu.id = 'fdMoveMenu'; menu.dataset.for = name;
  menu.className = 'fd-menu'; menu.setAttribute('role','menu');
  const opt = (fid, label, ic) => `<button role="menuitem" class="fd-menu-i ${fid===cur?'on':''}" data-fid="${escHtml(fid||'')}"><i class="fa-solid ${ic}" aria-hidden="true"></i><span>${label}</span>${fid===cur?'<i class="fa-solid fa-check fd-menu-ok" aria-hidden="true"></i>':''}</button>`;
  menu.innerHTML = `<p class="fd-menu-h">Qaysi papkaga?</p>
    ${opt(null, "Asosiy ro'yxat", 'fa-bars-staggered')}
    ${myFolders.map(f => opt(f.id, escHtml(f.name), 'fa-folder')).join('')}
    <button role="menuitem" class="fd-menu-i fd-menu-new" data-new="1"><i class="fa-solid fa-folder-plus" aria-hidden="true"></i><span>Yangi papka...</span></button>`;
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + 'px';
  menu.style.top = (r.bottom + mh + 8 < window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - mh - 6)) + 'px';
  menu.onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    e.stopPropagation(); menu.remove();
    if(b.dataset.new) return openNewFolder(fid => _moveApp(name, fid));
    _moveApp(name, b.dataset.fid || null);
  };
  setTimeout(() => {
    const off = e => { if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click', off, true); } };
    document.addEventListener('click', off, true);
  }, 0);
};

function saveHist(q){
q=q.replace(/\s+/g,' ').trim(); if(q.length<2) return;
const lq=q.toLowerCase();
// "sol" -> "soliq": yozish jarayonidagi bo'laklar (yangisining boshi bo'lganlar) tarixdan olib tashlanadi
srchHist=[q,...srchHist.filter(x=>{ const lx=x.toLowerCase(); return lx!==lq && !lq.startsWith(lx); })].slice(0,MAX_HIST);
localStorage.setItem('lh_hist',JSON.stringify(srchHist));
}
// Tarixga faqat "yakunlangan" qidiruv yoziladi: Enter, natijani ochish, qidiruv maydonidan chiqish yoki
// bosh sahifadagi qidiruv — va faqat katalogda kamida bitta natija topilsa (xato yozilgani saqlanmaydi)
function _qHasResults(q){
  return DATA.some(c => c.id !== 'my_apps' && (c.items || []).some(i => SEARCH.strict(i, c, q)))
      || (Array.isArray(customApps) && customApps.some(i => SEARCH.strict(i, null, q)));
}
function commitHist(q){
  q = String(q || '').replace(/\s+/g, ' ').trim();
  if (q.length < 2 || q.length > 80) return;
  try { if (!_qHasResults(q)) return; } catch(e) { return; }
  saveHist(q);
}
// Avvalgi versiya yozib qo'ygan bo'laklarni bir marta tozalash ("sol", "soli" ... "soliq" bor bo'lsa)
(function(){
  try {
    const low = srchHist.map(x => String(x).toLowerCase());
    const clean = srchHist.filter((x, i) => !low.some((y, j) => j !== i && y !== low[i] && y.startsWith(low[i])));
    if (clean.length !== srchHist.length) { srchHist = clean; localStorage.setItem('lh_hist', JSON.stringify(srchHist)); }
  } catch(e) {}
})();
window.removeHist=function(q){
srchHist=srchHist.filter(x=>x!==q);
localStorage.setItem('lh_hist',JSON.stringify(srchHist));
updateDrops($('deskSrc').value);
};
window.applySearch=function(q){
query=q; $('deskSrc').value=$('mobSrc').value=q;
$('deskClr').classList.toggle('opacity-0',!q);
$('deskClr').classList.toggle('pointer-events-none',!q);
$('mobClr').classList.toggle('opacity-0',!q);
$('mobClr').classList.toggle('pointer-events-none',!q);
hideDrop(); renderContent();
};


window.applyGlobalSearch=function(q){
  activeCat='all';
  $('pageTitle').textContent='Barcha resurslar';
  const catWrap=$('catSWrap');
  if(catWrap) catWrap.classList.add('hidden');
  query=q;
  $('deskSrc').value=$('mobSrc').value=q;
  if($('catSrc')){ $('catSrc').value=''; }
  $('deskClr').classList.remove('opacity-0','pointer-events-none');
  $('mobClr').classList.remove('opacity-0','pointer-events-none');
  hideDrop(); renderNav(); renderContent();
};

function buildDropHTML(q){
  const histFiltered = q
    ? srchHist.filter(h => h.toLowerCase().includes(q.toLowerCase()))
    : srchHist;

  const isGlobal = activeCat === 'all' || activeCat === 'home' || activeCat === 'favorites';
  let catSugg = [], otherSugg = [];

  if(q.length >= 1){
    if(false){ // my_apps da ham global suggest — bu blok endi ishlatilmaydi
      void 0;
    } else {
      DATA.forEach(c => {
        if(c.id === 'my_apps') return;
        c.items.forEach(i => {
          const score = SEARCH.score(i, c, q);
          if(!score) return;
          if(isGlobal || c.id === activeCat){
            catSugg.push({...i, _c:c, _score:score});
          } else {
            if(otherSugg.length < 3) otherSugg.push({...i, _c:c, _score:score});
          }
        });
      });
      catSugg.sort((a,b) => (b._score||0) - (a._score||0));
      catSugg = catSugg.slice(0, 8);
    }
  }

  const hasResults = catSugg.length || otherSugg.length || histFiltered.length;
  if(!hasResults) return '';

  let html = '';


  if(!isGlobal && activeCat !== 'my_apps' && (catSugg.length || otherSugg.length)){
    const cat = DATA.find(c => c.id === activeCat);
    html += `<div class="flex items-center gap-2 px-3 pt-2.5 pb-1">
      <i class="fa-solid ${cat?.icon||'fa-filter'} text-[9px] text-violet-400"></i>
      <span class="text-[10px] font-black text-violet-500 uppercase tracking-wider flex-1">${cat?.title||''} ichida</span>
    </div>`;
  }


  if(catSugg.length){
    html += `<div class="flex items-center gap-1.5 px-3 pt-2 pb-1">
      <i class="fa-solid fa-magnifying-glass text-[9px] text-slate-300 dark:text-slate-600"></i>
      <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Natijalar</span>
      <span class="ml-auto text-[10px] font-bold text-slate-300 dark:text-slate-600">${catSugg.length} ta</span>
    </div>`;

    const _ea = s => String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
    catSugg.forEach((i, idx) => {
      const nm    = _ea(i.n);
      const isMob = i.t?.includes('mobil');
      const isBep = i.t?.includes('bepul');
      const isPul = i.t?.includes('pullik');
      const hasW  = i.t?.includes('web') || i.isCustom || (i.u && !i.u.includes('play.google.com') && !i.u.includes('apps.apple.com'));
      const clk   = getClicks(i.n);

      const catLabel = isGlobal && i._c
        ? i._c.title.replace(/^\S+\s/, '').substring(0, 22)
        : '';

      html += `<button onclick="applySearch('${nm}')"
        class="s-row w-full text-left flex items-center gap-3 px-3 py-2.5 ${idx === 0 && q ? 'bg-violet-50/60 dark:bg-violet-500/8' : ''}">
        <div class="shrink-0 w-9 h-9 rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 flex items-center justify-center shadow-sm">
          ${iconHTML(i, 'w-7 h-7 object-contain')}
        </div>
        <div class="flex-1 min-w-0">
          ${catLabel ? `<div class="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">${catLabel}</div>` : ''}
          <div class="flex items-center gap-1.5 flex-wrap">
            <p class="text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors">${hl(i.n, q)}</p>
            ${i.v ? `<span class="verified-icon" title="Rasmiy platforma"><svg width="16" height="16" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.477-1.044.507-1.68.135-.636.08-1.3-.144-1.9.587-.274 1.087-.705 1.443-1.245.356-.54.555-1.17.574-1.817z" fill="#1D9BF0"/><path d="M9.662 14.854l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246-5.683 6.206z" fill="white"/></svg></span>` : ''}
          </div>
          ${i.d ? `<p class="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-snug">${hl(i.d, q)}</p>` : ''}
          <div class="flex items-center gap-1.5 mt-1 flex-wrap">
            ${isBep ? `<span class="badge-bepul">✓ Bepul</span>` : ''}
            ${isPul ? `<span class="badge-pullik">💎 Pullik</span>` : ''}
            ${hasW && isMob ? `<span class="badge-web" title="Veb-sayt"><i class="fa-solid fa-globe text-[9px]"></i></span>` : ''}
            ${isMob ? `<span class="badge-mob" title="Mobil ilova"><i class="fa-solid fa-mobile-screen-button text-[9px]"></i></span>` : ''}
            ${clk > 0 ? `<span class="inline-flex items-center gap-0.5 text-[9px] font-black text-orange-400"><i class="fa-solid fa-fire text-[8px]"></i>${clk}</span>` : ''}
          </div>
        </div>
      </button>`;
    });
  }


  if(!isGlobal && activeCat !== 'my_apps' && otherSugg.length){
    const qEsc = q.replace(/'/g, "\\'");
    html += `<div class="mx-2 my-1.5 border-t border-slate-100 dark:border-slate-700/50"></div>
    <button onclick="applyGlobalSearch('${qEsc}')"
      class="s-row w-full flex items-center gap-2 px-3 py-1.5 group">
      <i class="fa-solid fa-earth-asia text-[9px] text-slate-300 dark:text-slate-600 group-hover:text-violet-400 transition-colors"></i>
      <span class="text-[10px] font-black text-slate-400 group-hover:text-violet-500 uppercase tracking-wider transition-colors flex-1">Barcha resurslardan qidirish</span>
      <span class="text-[9px] font-bold bg-violet-100 dark:bg-violet-500/15 text-violet-500 px-1.5 py-0.5 rounded-md">${otherSugg.length}+</span>
    </button>`;

    otherSugg.slice(0, 2).forEach(i => {
      html += `<button onclick="applyGlobalSearch('${q.replace(/'/g,"\\'")}')"
        class="s-row w-full text-left flex items-center gap-2.5 px-3 py-2 opacity-55 hover:opacity-100 group">
        <div class="shrink-0 w-7 h-7 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-700/60 bg-white dark:bg-slate-800 flex items-center justify-center">
          ${iconHTML(i, 'w-5 h-5 object-contain')}
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-[12px] font-semibold text-slate-600 dark:text-slate-400 truncate">${hl(i.n, q)}</p>
          ${i.d ? `<p class="text-[10px] text-slate-400 dark:text-slate-500 truncate">${i.d}</p>` : ''}
        </div>
        <span class="text-[9px] text-slate-300 dark:text-slate-600 whitespace-nowrap shrink-0">${(i._c?.title||'').replace(/^\S+\s/, '').substring(0,16)}</span>
      </button>`;
    });
  }


  if(histFiltered.length){
    if(catSugg.length || otherSugg.length)
      html += `<div class="mx-2 my-1.5 border-t border-slate-100 dark:border-slate-700/50"></div>`;

    html += `<div class="flex items-center gap-1.5 px-3 pt-1.5 pb-1">
      <i class="fa-solid fa-clock-rotate-left text-[9px] text-slate-300 dark:text-slate-600"></i>
      <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Oxirgi qidiruvlar</span>
    </div>`;

    histFiltered.slice(0, 4).forEach(h => {
      const hEsc = h.replace(/'/g, "\\'");
      html += `<div class="s-row flex items-center gap-2 px-3 py-1.5 group">
        <button onclick="applySearch('${hEsc}')" class="flex-1 text-left flex items-center gap-2.5">
          <div class="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-clock-rotate-left text-[9px] text-slate-300 dark:text-slate-600"></i>
          </div>
          <span class="text-[12.5px] font-semibold text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">${hl(h, q)}</span>
        </button>
        <button onclick="event.stopPropagation();removeHist('${hEsc}')"
          class="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md flex items-center justify-center text-slate-300 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all text-[9px]">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>`;
    });
  }


  if(q.length >= 1 && (catSugg.length > 0 || otherSugg.length > 0)){
    html += `<div class="px-3 py-2 border-t border-slate-100 dark:border-slate-700/50 flex items-center gap-2">
      <span class="text-[10px] text-slate-300 dark:text-slate-600 flex items-center gap-1">
        <kbd class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 font-mono text-[9px]">↵</kbd>
        barcha natijalar
      </span>
      <span class="ml-auto text-[10px] text-slate-300 dark:text-slate-600 flex items-center gap-1">
        <kbd class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 font-mono text-[9px]">Esc</kbd>
        yopish
      </span>
    </div>`;
  }

  return html;
}

function updateDrops(q){
const h=buildDropHTML(q);
$('deskDropIn').innerHTML=h; $('mobDropIn').innerHTML=h;
$('deskDrop').classList.toggle('hidden',!h);
$('mobDrop').classList.toggle('hidden',!h);
}
function hideDrop(){ $('deskDrop').classList.add('hidden'); $('mobDrop').classList.add('hidden'); }

let sTimer;
function setupSearch(){

  const catSrcEl=$('catSrc'), catClrEl=$('catClr');
const handleCat=e=>{
  query=e.target.value;
  $('deskSrc').value=$('mobSrc').value=query;
  if(catClrEl){catClrEl.classList.toggle('opacity-0',!query);catClrEl.classList.toggle('pointer-events-none',!query);}
  $('deskClr').classList.toggle('opacity-0',!query);$('deskClr').classList.toggle('pointer-events-none',!query);
  $('mobClr').classList.toggle('opacity-0',!query);$('mobClr').classList.toggle('pointer-events-none',!query);
  clearTimeout(sTimer);
  sTimer=setTimeout(()=>{ renderContent(); },160);
};
const clearCat=()=>{
  query='';
  if(catSrcEl) catSrcEl.value='';
  $('deskSrc').value=$('mobSrc').value='';
  if(catClrEl){catClrEl.classList.add('opacity-0','pointer-events-none');}
  $('deskClr').classList.add('opacity-0','pointer-events-none');
  $('mobClr').classList.add('opacity-0','pointer-events-none');
  hideDrop(); renderContent();
  if(catSrcEl) catSrcEl.focus();
};
if(catSrcEl){catSrcEl.addEventListener('input',handleCat);catSrcEl.addEventListener('keydown',e=>{if(e.key==='Escape')clearCat();if(e.key==='Enter'){commitHist(query);renderContent();}});catSrcEl.addEventListener('blur',()=>commitHist(query));}
if(catClrEl) catClrEl.addEventListener('click',clearCat);

const handle=e=>{
  query=e.target.value;
  $('deskSrc').value=$('mobSrc').value=query;
  if(catSrcEl) catSrcEl.value=query;
  if(catClrEl){catClrEl.classList.toggle('opacity-0',!query);catClrEl.classList.toggle('pointer-events-none',!query);}
  $('deskClr').classList.toggle('opacity-0',!query);
  $('deskClr').classList.toggle('pointer-events-none',!query);
  $('mobClr').classList.toggle('opacity-0',!query);
  $('mobClr').classList.toggle('pointer-events-none',!query);
  /* Yuqori qidiruv DOIM global — my_apps yoki favorites da bo'lsa 'all' ga o'tkazamiz */
  if(query.trim() && (activeCat === 'my_apps' || activeCat === 'favorites')){
    activeCat = 'all';
    $('pageTitle').textContent = 'Barcha resurslar';
    const catWrap=$('catSWrap');
    if(catWrap) catWrap.classList.add('hidden');
    renderNav();
  }
  updateDrops(query);
  clearTimeout(sTimer);
  sTimer=setTimeout(()=>{ renderContent(); },160);
};
const clearS=()=>{
  query=''; $('deskSrc').value=$('mobSrc').value='';
  if(catSrcEl) catSrcEl.value='';
  if(catClrEl){catClrEl.classList.add('opacity-0','pointer-events-none');}
  $('deskClr').classList.add('opacity-0', 'pointer-events-none'); 
  $('mobClr').classList.add('opacity-0', 'pointer-events-none');
  hideDrop(); renderContent();
  (window.innerWidth>768?$('deskSrc'):$('mobSrc')).focus();
};
$('deskSrc').addEventListener('input',handle);
$('mobSrc').addEventListener('input',handle);
$('deskClr').addEventListener('click',clearS);
$('mobClr').addEventListener('click',clearS);
$('deskSrc').addEventListener('focus',()=>updateDrops($('deskSrc').value));
$('mobSrc').addEventListener('focus', ()=>updateDrops($('mobSrc').value));
[$('deskSrc'),$('mobSrc')].forEach(el=>el.addEventListener('keydown',e=>{
  if(e.key==='Escape') clearS();
  if(e.key==='Enter'){ commitHist(query); hideDrop(); renderContent(); }
}));
// maydondan chiqib ketish (natijalarni ko'rishga o'tish) ham yakunlangan qidiruv hisoblanadi
[$('deskSrc'),$('mobSrc')].forEach(el=>el.addEventListener('blur',()=>{ setTimeout(()=>commitHist(query), 250); }));
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='k'){ 
      e.preventDefault(); 
      const inp = window.innerWidth > 768 ? $('deskSrc') : $('mobSrc');
      inp.focus(); inp.select(); 
  }
});
document.addEventListener('click',e=>{
  if(!$('deskSWrap').contains(e.target)) $('deskDrop').classList.add('hidden');
  if(!$('mobSWrap').contains(e.target))  $('mobDrop').classList.add('hidden');

  const sd = $('sortDropMenu'), sw = $('sortDropWrap');
  if(sd && sw && !sw.contains(e.target)){ sd.classList.add('hidden'); const ch=$('sortChevron'); if(ch) ch.style.transform=''; }
  const td = $('topSortDropMenu'), tw = $('topSortDropWrap');
  if(td && tw && !tw.contains(e.target)){ td.classList.add('hidden'); const tc=$('topSortChevron'); if(tc) tc.style.transform=''; }
});

const handleSort=e=>{ sortMode=e.target.value; if($('sSort')) $('sSort').value=sortMode; if($('topSort')) $('topSort').value=sortMode; renderNav(); renderContent(); };
$('sSort')?.addEventListener('change',handleSort);
$('topSort')?.addEventListener('change',handleSort);
$('clrFilters')?.addEventListener('click',clearAll);
}

function setupTheme(){
const html=document.documentElement;
const iDesk = $('themeIco');
const iMob = $('themeIcoMob');
const iTop = $('themeIcoTop');
const tTxt = $('themeTxt');

const upd=dark=>{
  if(iDesk) { iDesk.className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon'; }
  if(iMob) { iMob.className = dark ? 'fa-solid fa-sun text-sm' : 'fa-solid fa-moon text-sm'; }
  if(iTop) { iTop.className = dark ? 'fa-solid fa-sun text-sm' : 'fa-solid fa-moon text-sm'; }
  if(tTxt) tTxt.textContent=dark?'Kunduzgi rejim':'Tungi rejim';
  // themeBtnTop dagi ko'rinadigan matnni ham yangilaymiz
  const tTxtTop = $('themeBtnTop')?.querySelector('span');
  if(tTxtTop) tTxtTop.textContent = dark ? 'Kunduzgi rejim' : 'Tungi rejim';
};
upd(html.classList.contains('dark'));
[$('themeBtn'),$('themeBtnMob'),$('themeBtnTop')].forEach(btn=>btn?.addEventListener('click',()=>{
  const dark=html.classList.toggle('dark');
  localStorage.lh_theme=dark?'dark':'light';
  upd(dark);
}));
}


window.shareCat = async function(title, url, btn) {
const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
if (isMobile && navigator.share) {
  try { await navigator.share({ title, text: title + ' — barcha resurslar!', url }); return; } catch(e) {}
}
try { await navigator.clipboard.writeText(url); }
catch(e) {
  const t=document.createElement('input');t.value=url;
  document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t);
}

if(btn){
  const orig = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-check text-[10px]"></i><span class="hidden sm:inline">Nusxalandi</span>';
  btn.classList.add('text-emerald-500','border-emerald-200');
  setTimeout(()=>{ btn.innerHTML=orig; btn.classList.remove('text-emerald-500','border-emerald-200'); }, 1800);
}
showToast(`"${title}" havolasi nusxalandi!`, 'fa-link text-violet-400');
};




window.shareCard = async function(name, url) {
const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const shareData = { title: name + ' — E-Link UZ', text: name + ' — E-Link UZ da toping!', url };
if (isMobile && navigator.share) {
  try { await navigator.share(shareData); return; } catch(e) {}
}
// Desktop: clipboard copy
try { await navigator.clipboard.writeText(url); }
catch(e) {
  const t=document.createElement('input');t.value=url;
  document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t);
}
showToast(`"${name}" havolasi nusxalandi!`, 'fa-link text-violet-400');
};

function setupShare(){
const fn=async()=>{
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const d={title:"E-Link UZ — O'zbekiston onlayn resurslar",text:"300+ resurs bitta joyda! O'zbekiston aholisi uchun mukammal platforma",url:'https://elink.uz'};
  if(isMobile && navigator.share){try{await navigator.share(d);return;}catch(e){}}
  try{await navigator.clipboard.writeText(location.href);}
  catch(e){const t=document.createElement('input');t.value=location.href;document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t);}
  showToast('Havola nusxalandi!','fa-link text-violet-400');
};
[$('shareBtn'),$('shareBtnDesk')].forEach(b=>b?.addEventListener('click',fn));
}

function setupScroll(){
const btn=$('scrollTop'), ms=$('mainContent'), prog=$('scrollProgress');
if(!btn||!ms) return;

ms.addEventListener('scroll',()=>{
  const st = ms.scrollTop;
  const max = ms.scrollHeight - ms.clientHeight;
  const pct = max > 0 ? (st / max) * 100 : 0;


  if(prog) prog.style.width = pct + '%';


  const show = st > 220;
  btn.classList.toggle('opacity-0', !show);
  btn.classList.toggle('translate-y-4', !show);
  btn.classList.toggle('pointer-events-none', !show);
}, {passive:true});

btn.addEventListener('click',()=> ms.scrollTo({top:0,behavior:'smooth'}));
}

function showToast(msg, ic='fa-circle-check text-emerald-400'){
const t=$('toast'), i=$('toastIco'), m=$('toastMsg');
if(!t||!i||!m) return;
m.textContent = msg; // textContent — XSS xavfsiz
// icon klassi faqat harf, raqam, '-' va bo'sh joy bo'lishi kerak
const safeIc = String(ic).replace(/[^a-zA-Z0-9\-_ ]/g,'');
i.className = `fa-solid ${safeIc}`;
t.classList.remove('opacity-0','pointer-events-none');
clearTimeout(t._toastTimer);
t._toastTimer = setTimeout(()=>t.classList.add('opacity-0','pointer-events-none'), 2500);
}




let _caEnabled = {web:true, android:false, ios:false};

window.caToggle = function(type){
  _caEnabled[type] = !_caEnabled[type];
  const map = {
    web:     {btn:'caToggleWeb',  field:'caWebField',     on:'border-violet-400 bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400', off:'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'},
    android: {btn:'caToggleAndroid', field:'caAndroidField', on:'border-emerald-400 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400', off:'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'},
    ios:     {btn:'caToggleIos',  field:'caIosField',     on:'border-slate-600 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300', off:'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'},
  };
  const cfg = map[type];
  const btn = $(cfg.btn), field = $(cfg.field);
  if(_caEnabled[type]){
    btn.className = btn.className.replace(/border-\S+|bg-\S+|text-\S+(?=\s|$)/g,'').trim();
    btn.className += ' flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all ' + cfg.on;
    field.classList.remove('hidden');
  } else {
    btn.className = btn.className.replace(/border-\S+|bg-\S+|text-\S+(?=\s|$)/g,'').trim();
    btn.className += ' flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all ' + cfg.off;
    field.classList.add('hidden');
  }
};

function _resetCaModal(){
  _caEnabled = {web:true, android:false, ios:false};
  $('caName').value=''; $('caDesc').value='';
  $('caUrl').value=''; $('caAndroidUrl').value=''; $('caIosUrl').value='';
  $('caEditName').value='';

  const map2 = {
    web:     {btn:'caToggleWeb',  field:'caWebField',     on:'border-violet-400 bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400'},
    android: {btn:'caToggleAndroid', field:'caAndroidField', off:'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'},
    ios:     {btn:'caToggleIos',  field:'caIosField',     off:'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'},
  };
  $('caToggleWeb').className = 'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all border-violet-400 bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400';
  $('caToggleAndroid').className = 'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500';
  $('caToggleIos').className = 'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-bold transition-all border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500';
  $('caWebField').classList.remove('hidden');
  $('caAndroidField').classList.add('hidden');
  $('caIosField').classList.add('hidden');
  $('caModalTitle').innerHTML = '<i class="fa-solid fa-circle-plus text-violet-500"></i> Yangi resurs';
  $('caSaveTxt').textContent = 'Saqlash';
  if($('caExtraUrls')){ $('caExtraUrls').innerHTML = ''; $('caMulti').checked = false; $('caMultiBox').classList.add('hidden'); _caMultiHint(); }
}

// ── Bir nechta havola: "Yana havola qo'shish" ──
const CA_MAX_URLS = 10;
function _caMultiHint(){
  const box = $('caExtraUrls'), btn = $('caAddUrlBtn');
  if(!box || !btn) return;
  btn.classList.toggle('hidden', box.children.length >= CA_MAX_URLS - 1);
}
// "Bir nechta havola" belgisi: avval asosiy havola kiritilishi kerak; belgi olinsa qo'shimchalar tozalanadi
window.caMultiChange = function(){
  const cb = $('caMulti'), box = $('caMultiBox'), extra = $('caExtraUrls');
  if(cb.checked){
    if(!$('caUrl').value.trim()){
      cb.checked = false;
      $('caUrl').focus();
      return showToast("Avval birinchi havolani kiriting", "fa-triangle-exclamation text-amber-500");
    }
    box.classList.remove('hidden');
    if(!extra.children.length) caAddUrl();
  } else {
    box.classList.add('hidden');
    extra.innerHTML = '';
  }
  _caMultiHint();
};
window.caAddUrl = function(val){
  const box = $('caExtraUrls'); if(!box) return;
  if(box.children.length >= CA_MAX_URLS - 1) return showToast(`Ko'pi bilan ${CA_MAX_URLS} ta havola`, "fa-triangle-exclamation text-amber-500");
  const row = document.createElement('div');
  row.className = 'flex gap-2 items-center';
  row.innerHTML = `<input type="url" class="ca-extra-url w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all" placeholder="https://..." aria-label="Qo'shimcha havola">
    <button type="button" class="shrink-0 w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center" aria-label="Havolani olib tashlash"><i class="fa-solid fa-xmark text-sm" aria-hidden="true"></i></button>`;
  const inp = row.querySelector('input');
  if(typeof val === 'string') inp.value = val;
  row.querySelector('button').onclick = () => { row.remove(); _caMultiHint(); };
  box.appendChild(row);
  _caMultiHint();
  if(typeof val !== 'string') inp.focus();
};

// Shaxsiy resursning barcha veb-havolalari (asosiy + qo'shimcha), takrorlarsiz
function _itemUrls(item){
  if(!item) return [];
  const list = [item.u].concat(Array.isArray(item.ul) ? item.ul : [])
    .map(s => String(s || '').trim()).filter(s => /^https?:\/\//i.test(s));
  return [...new Set(list)];
}
// Bir nechta havolali resursni ochadi. Bitta havola bo'lsa false (odatdagi ochish ishlaydi).
window.openItemUrls = function(name){
  const it = customApps.find(a => a.n === name);
  const urls = _itemUrls(it);
  if(urls.length < 2) return false;
  const blocked = _openUrls(urls);
  if(blocked.length) _multiBlocked(it, blocked);
  return true;
};
// Havolalarni yangi oynalarda ochadi, brauzer bloklaganlarini qaytaradi
function _openUrls(urls){
  const blocked = [];
  urls.forEach(u => {
    let w = null;
    try { w = window.open(u, '_blank'); if(w) w.opener = null; } catch(e) {}
    if(!w) blocked.push(u);
  });
  return blocked;
}
// Brauzer qolgan oynalarni bloklasa: ruxsat berish yo'li + har birini qo'lda ochish
function _multiBlocked(it, blocked){
  const old = document.getElementById('multiOpenModal'); if(old) old.remove();
  const isMob = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  // Har bir gap bitta matn bo'lagi — /ru/ va /en/ da lug'at (i18n/spa.json) butunligicha tarjima qiladi
  const how = isMob
    ? "Hammasi birdan ochilishi uchun brauzer sozlamalarida elink.uz uchun qalqib chiquvchi oynalarga (pop-up) ruxsat bering."
    : "Hammasi birdan ochilishi uchun manzil satridagi bloklangan oyna belgisini bosing va elink.uz uchun doim ruxsat bering. Bu bir marta qilinadi.";
  const m = document.createElement('div');
  m.id = 'multiOpenModal';
  m.className = 'fixed inset-0 z-[600] flex items-center justify-center px-4';
  m.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" data-close></div>
    <div class="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-sm p-6 border border-slate-200 dark:border-slate-700 max-h-[92vh] overflow-y-auto">
      <div class="flex items-start gap-3 mb-3">
        <div class="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center shrink-0" aria-hidden="true"><i class="fa-solid fa-window-restore text-amber-500 text-lg"></i></div>
        <div class="min-w-0">
          <h3 class="text-sm font-black text-slate-900 dark:text-white">${blocked.length} ta havola ochilmadi</h3>
          <p class="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">Brauzer bir bosishda faqat bitta oyna ochishga ruxsat berdi.</p>
          <p class="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">${how}</p>
        </div>
      </div>
      <div class="space-y-2 my-4" data-list></div>
      <div class="flex gap-2.5">
        <button data-close class="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">Yopish</button>
        <button data-retry class="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-sm font-bold shadow-lg shadow-violet-500/25 active:scale-[0.97]"><i class="fa-solid fa-layer-group mr-1.5 text-xs" aria-hidden="true"></i>Qayta ochish</button>
      </div>
    </div>`;
  const list = m.querySelector('[data-list]');
  blocked.forEach(u => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 text-left hover:border-violet-400 transition-colors';
    b.innerHTML = `<i class="fa-solid fa-arrow-up-right-from-square text-violet-500 text-[11px]" aria-hidden="true"></i><span class="text-[12px] font-bold text-slate-700 dark:text-slate-200 truncate"></span>`;
    b.querySelector('span').textContent = getDomain(u) || u;
    b.title = u;
    b.onclick = () => {
      const w = window.open(u, '_blank'); if(w) w.opener = null;
      b.classList.add('opacity-50'); b.querySelector('i').className = 'fa-solid fa-check text-emerald-500 text-[11px]';
    };
    list.appendChild(b);
  });
  const close = () => m.remove();
  m.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
  m.querySelector('[data-retry]').onclick = () => { close(); const left = _openUrls(blocked); if(left.length) _multiBlocked(it, left); };
  document.body.appendChild(m);
}

// Qo'shish/tahrirlash oynasidagi "Papka" tanlovi (papka bo'lmasa yashirin)
function _fillCaFolder(sel){
  const wrap = $('caFolderField'), s = $('caFolder');
  if(!wrap || !s) return;
  wrap.classList.toggle('hidden', !myFolders.length);
  s.innerHTML = `<option value="">Asosiy ro'yxat</option>` + myFolders.map(f => `<option value="${escHtml(f.id)}">${escHtml(f.name)}</option>`).join('');
  s.value = sel && _folderById(sel) ? sel : '';
}
window.openCustomModal = function() {
  _resetCaModal();
  _fillCaFolder(activeCat === 'my_apps' ? myFolderOpen : null);
  const m=$('caModal'), mc=$('caModalContent');
  m.classList.remove('hidden'); m.classList.add('flex');
  setTimeout(()=>{ mc.classList.remove('scale-95','opacity-0'); mc.classList.add('scale-100','opacity-100'); },10);
  $('caName').focus();
};

window.openEditModal = function(name){
  const app = customApps.find(a=>a.n===name);
  if(!app) return;
  _resetCaModal();
  $('caModalTitle').innerHTML = '<i class="fa-solid fa-pen text-blue-500"></i> Tahrirlash';
  $('caSaveTxt').textContent = 'Yangilash';
  $('caName').value = app.n;
  $('caDesc').value = unEnt(app.d||'');
  _fillCaFolder(_folderOf(app));
  $('caEditName').value = app.n;


  const hasWeb = app.t?.includes('web') || app.u;
  const hasMob = app.t?.includes('mobil') || app.androidUrl || app.iosUrl;

  if(hasWeb){ $('caUrl').value = app.u||''; if(Array.isArray(app.ul) && app.ul.length){ $('caMulti').checked = true; $('caMultiBox').classList.remove('hidden'); app.ul.forEach(x => caAddUrl(String(x||''))); } }
  else { _caEnabled.web=true; caToggle('web'); _caEnabled.web=false; caToggle('web'); }

  if(app.androidUrl){
    _caEnabled.android=false; caToggle('android');
    $('caAndroidUrl').value = app.androidUrl;
  }
  if(app.iosUrl){
    _caEnabled.ios=false; caToggle('ios');
    $('caIosUrl').value = app.iosUrl;
  }

  const m=$('caModal'), mc=$('caModalContent');
  m.classList.remove('hidden'); m.classList.add('flex');
  setTimeout(()=>{ mc.classList.remove('scale-95','opacity-0'); mc.classList.add('scale-100','opacity-100'); },10);
  $('caName').focus();
};

window.closeCustomModal = function() {
  const m=$('caModal'), mc=$('caModalContent');
  mc.classList.remove('scale-100','opacity-100'); mc.classList.add('scale-95','opacity-0');
  setTimeout(()=>{ m.classList.add('hidden'); m.classList.remove('flex'); },200);
};

function _applyCaFolder(item){
  const fid = $('caFolder') && !$('caFolderField').classList.contains('hidden') ? $('caFolder').value : '';
  const f = fid ? _folderById(fid) : null;
  if(f){ item.f = f.id; item.fn = f.name; } else { delete item.f; delete item.fn; }
}
window.saveCustomApp = function() {
  const n    = $('caName').value.trim();
  let   u    = $('caUrl').value.trim();
  const d    = $('caDesc').value.trim();
  let   aUrl = $('caAndroidUrl').value.trim();
  let   iUrl = $('caIosUrl').value.trim();
  const editName = $('caEditName').value.trim();
  const extraRaw = $('caMulti') && $('caMulti').checked ? [...document.querySelectorAll('#caExtraUrls .ca-extra-url')].map(x => x.value.trim()).filter(Boolean) : [];

  if(!n) return showToast("Nomi kiritilishi shart!", "fa-circle-xmark text-red-500");
  if(!u && extraRaw.length){ u = extraRaw.shift(); }
  if(!u && !aUrl && !iUrl) return showToast("Kamida bitta URL kiritilishi shart!", "fa-circle-xmark text-red-500");

  // URL tozalash va xavfli protokollarni bloklash
  const fixUrl = s => {
    if (!s) return '';
    s = s.trim();
    // javascript:, data:, vbscript: va boshqa xavfli protokollarni rad etish
    if (/^(javascript|data|vbscript|blob):/i.test(s)) return '';
    if (!s.startsWith('http://') && !s.startsWith('https://')) s = 'https://' + s;
    // Minimal URL tekshiruvi
    try { new URL(s); } catch(e) { return ''; }
    return s;
  };
  u = fixUrl(u); aUrl = fixUrl(aUrl); iUrl = fixUrl(iUrl);
  const extra = extraRaw.map(fixUrl);
  if(extra.some(x => !x)) return showToast("Qo'shimcha havolalardan biri noto'g'ri formatda!", "fa-circle-xmark text-red-500");
  const ul = [...new Set(extra)].filter(x => x !== u).slice(0, CA_MAX_URLS - 1);
  const _setUl = o => { if(u && ul.length) o.ul = ul; else delete o.ul; };

  // fixUrl dan keyin qayta tekshirish
  if (!u && !aUrl && !iUrl) return showToast("URL noto'g'ri formatda!", "fa-circle-xmark text-red-500");


  if(editName){
    const idx = customApps.findIndex(a=>a.n===editName);
    if(idx===-1) return;

    if(n!==editName && customApps.find(a=>a.n.toLowerCase()===n.toLowerCase()))
      return showToast("Bu nomdagi ilova allaqachon bor!", "fa-triangle-exclamation text-amber-500");

    const tags = ['shaxsiy'];
    if(u) tags.push('web');
    if(aUrl||iUrl) tags.push('mobil');
    const updated = {...customApps[idx], n, u, d, t:tags, isCustom:true};
    _applyCaFolder(updated);
    if(aUrl) updated.androidUrl=aUrl; else delete updated.androidUrl;
    if(iUrl) updated.iosUrl=iUrl;     else delete updated.iosUrl;
    _setUl(updated);
    customApps[idx]=updated;

    if(n!==editName){
      favorites=favorites.map(f=>f===editName?n:f);
      localStorage.setItem('lh_favs',JSON.stringify(favorites));
    }
  } else {
    if(customApps.find(a=>a.n.toLowerCase()===n.toLowerCase()))
      return showToast("Bu nomdagi ilova allaqachon bor!", "fa-triangle-exclamation text-amber-500");
    const tags=['shaxsiy'];
    if(u) tags.push('web');
    if(aUrl||iUrl) tags.push('mobil');
    const newItem={n, u, d, t:tags, isCustom:true};
    _applyCaFolder(newItem);
    if(aUrl) newItem.androidUrl=aUrl;
    if(iUrl) newItem.iosUrl=iUrl;
    _setUl(newItem);
    customApps.unshift(newItem);
  }

  localStorage.setItem('lh_custom_apps', JSON.stringify(customApps));
  saveUserDataToSupabase();
  const cat = DATA.find(c=>c.id==='my_apps');
  if(cat) cat.items=customApps;
  closeCustomModal();
  showToast(editName ? "Muvaffaqiyatli yangilandi!" : "Ilova muvaffaqiyatli qo'shildi!");
  if(activeCat!=='my_apps') setCat('my_apps');
  else { renderNav(); renderContent(); }
};

window.deleteCustomApp = function(name) {

  const existing = document.getElementById('deleteConfirmModal');
  if(existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'deleteConfirmModal';
  modal.className = 'fixed inset-0 z-[600] flex items-center justify-center px-4';
  modal.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" id="deleteModalBg"></div>
    <div class="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-xs p-6 border border-slate-200 dark:border-slate-700 transform scale-95 opacity-0 transition-all duration-200" id="deleteModalBox">
      <div class="flex flex-col items-center text-center">
        <div class="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mb-4" aria-hidden="true">
          <i class="fa-solid fa-trash-can text-red-500 text-2xl" aria-hidden="true"></i>
        </div>
        <h3 class="text-base font-black text-slate-900 dark:text-white mb-1">O'chirib tashlaysizmi?</h3>
        <p class="text-[12px] text-slate-400 leading-relaxed mb-5">
          <span class="font-bold text-slate-600 dark:text-slate-300">"${name}"</span> shaxsiy ro'yxatingizdan o'chiriladi
        </p>
        <div class="flex gap-2.5 w-full">
          <button id="deleteCancelBtn" class="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
            Bekor qilish
          </button>
          <button id="deleteConfirmBtn" class="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/25 active:scale-[0.97]">
            <i class="fa-solid fa-trash-can mr-1.5 text-xs" aria-hidden="true"></i> O'chirish
          </button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const box = document.getElementById('deleteModalBox');
  const close = () => {
    box.classList.add('scale-95','opacity-0');
    setTimeout(() => modal.remove(), 180);
  };

  setTimeout(() => {
    box.classList.remove('scale-95','opacity-0');
    box.classList.add('scale-100','opacity-100');
  }, 10);

  document.getElementById('deleteCancelBtn').onclick = close;
  document.getElementById('deleteModalBg').onclick = close;
  document.getElementById('deleteConfirmBtn').onclick = () => {
    close();
    setTimeout(() => {
      customApps = customApps.filter(a=>a.n!==name);
      localStorage.setItem('lh_custom_apps', JSON.stringify(customApps));
      const cat = DATA.find(c=>c.id==='my_apps');
      if(cat) cat.items = customApps;
      favorites = favorites.filter(n=>n!==name);
      localStorage.setItem('lh_favs', JSON.stringify(favorites));
      saveUserDataToSupabase();
      showToast("Ilova o'chirildi", "fa-trash text-red-500");
      renderNav(); renderContent();
    }, 200);
  };
};




function renderRecent(){
const wrap = document.getElementById('recentSection');
if(!wrap) return;
if(!recentlyVisited.length){ wrap.classList.add('hidden'); return; }
wrap.classList.remove('hidden');
  wrap.style.display = 'flex';
const grid = wrap.querySelector('#recentGrid');
if(!grid) return;
grid.innerHTML = recentlyVisited.map(item=>{
  function _escAttr(s){ return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }
  const esc=_escAttr(item.n);
  const rawUrl=(item.u||'').trim();
  const safeUrl=/^https?:\/\//i.test(rawUrl)?rawUrl:'';
  const isMob=item.t?.includes('mobil');
  const hasWeb=item.t?.includes('web');
  const clickAct=isMob
    ? `openPlatformModal('${esc}','${_escAttr(safeUrl)}',${hasWeb},true);addClick('${esc}')`
    : `addClick('${esc}');window.open('${_escAttr(safeUrl)}','_blank','noopener,noreferrer')`;
  return `
  <div onclick="${clickAct}" class="flex-shrink-0 glass rounded-xl p-2.5 flex items-center gap-3 min-w-[155px] max-w-[180px] hover:shadow-md transition-all group cursor-pointer">
    <div class="shrink-0">${iconHTML(item,'w-8 h-8 rounded-lg shadow-sm object-contain')}</div>
    <div class="min-w-0">
      <p class="text-[12px] font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">${item.n}</p>
      <p class="text-[9px] text-slate-400 truncate">${(item.d||'').slice(0,30)}</p>
    </div>
  </div>`;}).join('');

  if(_imgObserver) grid.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
}




function updateSidebarStats() {
  const el = document.getElementById('sidebarStats');
  if (!el) return;
  const total = DATA.reduce((a, c) => c.id !== 'my_apps' ? a + c.items.length : a, 0);
  const totalClicks = Object.values(globalClicks).reduce((a, b) => a + b, 0);
  el.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
        <span class="text-[10px] font-bold text-slate-500 dark:text-slate-400">Jonli statistika</span>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2 mt-1.5">
      <div class="bg-violet-50 dark:bg-violet-500/10 rounded-lg px-2.5 py-2 text-center">
        <div class="text-[15px] font-black text-violet-600 dark:text-violet-400">${total}</div>
        <div class="text-[9px] text-slate-400 font-bold">Resurs</div>
      </div>
      <div class="bg-fuchsia-50 dark:bg-fuchsia-500/10 rounded-lg px-2.5 py-2 text-center">
        <div class="text-[15px] font-black text-fuchsia-600 dark:text-fuchsia-400">${totalClicks}</div>
        <div class="text-[9px] text-slate-400 font-bold">Klik</div>
      </div>
    </div>`;
}



window.openPlatformModal = function(name, url, hasWeb, hasMobil){
  let item = null;
  DATA.forEach(c=>c.items.forEach(i=>{ if(i.n===name) item=i; }));
  const modal=$('platModal'), content=$('platModalContent'), body=$('platModalBody');
  if(!item){ addClick(name); window.open(url,'_blank','noopener,noreferrer'); return; }

  const escN  = name.replace(/'/g,"\'");
  const q     = encodeURIComponent(name);


  const isStoreUrl = u => u && (
    u.includes('play.google.com') ||
    u.includes('apps.apple.com') ||
    u.includes('appgallery.huawei')
  );


  const webUrl  = item.webUrl  || (!isStoreUrl(item.u) ? item.u  : null);

  const playUrl = item.androidUrl || (item.u?.includes('play.google.com') ? item.u : `https://play.google.com/store/search?q=${q}&c=apps`);

  const iosUrl  = item.iosUrl  || (item.u?.includes('apps.apple.com')    ? item.u : `https://apps.apple.com/search?term=${q}`);

  const showWeb = !!(webUrl && webUrl.trim());
  const showMob = !!(hasMobil || item.t?.includes('mobil'));
  const domain  = showWeb ? getDomain(webUrl) : '';
  const webEsc  = (webUrl  || '').replace(/'/g,"\'");
  const playEsc = playUrl.replace(/'/g, "\'");
  const iosEsc  = iosUrl.replace(/'/g,  "\'");

  body.innerHTML = `
    <div class="flex flex-col items-center mb-5">
      <div class="w-[72px] h-[72px] rounded-[20px] overflow-hidden border border-slate-100 dark:border-slate-700/60 shadow-xl mb-3 flex items-center justify-center bg-white dark:bg-slate-800">
        ${iconHTML(item,'w-[72px] h-[72px] object-contain')}
      </div>
      <h3 class="text-[17px] font-black text-slate-900 dark:text-white">${name}</h3>
      <p class="text-[11px] text-slate-400 text-center mt-1 max-w-[240px] leading-relaxed">${item.d||''}</p>
    </div>
    <div class="flex items-center gap-2 mb-3">
      <div class="flex-1 h-px bg-slate-100 dark:bg-slate-800"></div>
      <span class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Ochish usulini tanlang</span>
      <div class="flex-1 h-px bg-slate-100 dark:bg-slate-800"></div>
    </div>
    <div class="space-y-2">
      ${showWeb ? `
      <button onclick="addClick('${escN}');setTimeout(()=>rerenderClickFor('${escN}'),50);window.open('${webEsc}','_blank','noopener,noreferrer');closePlatformModal()"
        aria-label="${escN} — Veb-sayt orqali ochish"
        class="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
        <div class="w-11 h-11 rounded-[14px] bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/25 shrink-0" aria-hidden="true">
          <i class="fa-solid fa-globe text-[15px]" aria-hidden="true"></i>
        </div>
        <div class="text-left flex-1 min-w-0">
          <div class="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">Veb-sayt orqali kirish</div>
          <div class="text-[10px] text-slate-400 truncate mt-0.5">${domain}</div>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 group-hover:text-violet-400 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true"></i>
      </button>` : ''}
      ${showMob ? `
      <button onclick="addClick('${escN}');setTimeout(()=>rerenderClickFor('${escN}'),50);window.open('${playEsc}','_blank','noopener,noreferrer');closePlatformModal()"
        aria-label="${escN} — Google Play Store da ochish"
        class="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
        <div class="w-11 h-11 rounded-[14px] bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0" aria-hidden="true">
          <i class="fa-brands fa-google-play text-[15px]" aria-hidden="true"></i>
        </div>
        <div class="text-left flex-1 min-w-0">
          <div class="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">Android ilovasi</div>
          <div class="text-[10px] text-slate-400 mt-0.5">Google Play Store</div>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 group-hover:text-emerald-400 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true"></i>
      </button>
      <button onclick="addClick('${escN}');setTimeout(()=>rerenderClickFor('${escN}'),50);window.open('${iosEsc}','_blank','noopener,noreferrer');closePlatformModal()"
        aria-label="${escN} — App Store da ochish"
        class="plat-link flex items-center gap-3.5 w-full rounded-2xl px-4 py-3.5 group">
        <div class="w-11 h-11 rounded-[14px] bg-gradient-to-br from-slate-600 to-slate-900 flex items-center justify-center text-white shadow-lg shrink-0" aria-hidden="true">
          <i class="fa-brands fa-apple text-[18px]" aria-hidden="true"></i>
        </div>
        <div class="text-left flex-1 min-w-0">
          <div class="font-bold text-[13.5px] text-slate-800 dark:text-white group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">iPhone / iPad ilovasi</div>
          <div class="text-[10px] text-slate-400 mt-0.5">App Store</div>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 group-hover:text-slate-500 text-xs shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true"></i>
      </button>` : ''}
    </div>`
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  if(_imgObserver) body.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
  setTimeout(()=>{
    content.classList.remove('scale-95','opacity-0');
    content.classList.add('scale-100','opacity-100');
  },10);
};

window.closePlatformModal = function(){
  const modal=$('platModal'), content=$('platModalContent');
  content.classList.remove('scale-100','opacity-100');
  content.classList.add('scale-95','opacity-0');
  setTimeout(()=>{
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  },200);
};

function setupTrendingScroll(){
  const grid = $('trendingGrid');
  if(!grid) return;
  let raf = null;

  grid.parentElement.addEventListener('mousemove', e => {
    const rect = grid.parentElement.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const w = rect.width;
    const zone = 90; 
    const maxSpeed = 5; 

    cancelAnimationFrame(raf);

    if(x > w - zone) {

      const speed = maxSpeed * ((x - (w - zone)) / zone);
      const scroll = () => {
        grid.scrollLeft += speed;
        if(grid.scrollLeft < grid.scrollWidth - grid.clientWidth)
          raf = requestAnimationFrame(scroll);
      };
      raf = requestAnimationFrame(scroll);
    } else if(x < zone) {
      const speed = maxSpeed * ((zone - x) / zone);

      const scroll = () => {
        grid.scrollLeft -= speed;
        if(grid.scrollLeft > 0)
          raf = requestAnimationFrame(scroll);
      };
      raf = requestAnimationFrame(scroll);
    }
  });

  grid.parentElement.addEventListener('mouseleave', () => {
    cancelAnimationFrame(raf);
  });
}



window.openReportModal = function(name, url){
  const m=$('reportModal'), mc=$('reportModalContent');
  $('reportSiteName').textContent = name;
  $('reportSiteUrl').value = url;
  $('reportSiteNameHidden').value = name;
  $('reportReason').value = '';

  document.querySelectorAll('.reason-btn').forEach(b => {
    b.classList.remove('border-amber-400','text-amber-600','bg-amber-50','dark:bg-amber-500/10');
    b.classList.add('border-slate-200','dark:border-slate-700','text-slate-600','dark:text-slate-400');
  });

  const wrap = document.getElementById('otherReasonWrap');
  if(wrap){ wrap.style.maxHeight='0'; wrap.style.opacity='0'; wrap.classList.add('hidden'); }
  const ta = document.getElementById('otherReasonText');
  if(ta) ta.value = '';
  m.classList.remove('hidden'); m.classList.add('flex');
  setTimeout(()=>{ mc.classList.remove('scale-95','opacity-0'); mc.classList.add('scale-100','opacity-100'); },10);
};
window.closeReportModal = function(){
  const m=$('reportModal'), mc=$('reportModalContent');
  mc.classList.remove('scale-100','opacity-100'); mc.classList.add('scale-95','opacity-0');
  setTimeout(()=>{ m.classList.add('hidden'); m.classList.remove('flex'); },200);
};
window.submitReport = async function(){
  const name = $('reportSiteNameHidden').value;
  const url  = $('reportSiteUrl').value;
  let reason = $('reportReason').value.trim() || 'Sabab ko\'rsatilmagan';
  if(reason === 'Boshqa muammo'){
    const extra = ($('otherReasonText').value||'').trim();
    if(extra) reason = 'Boshqa muammo: ' + extra;
  }
  const btn = $('reportSubmitBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin mr-1.5"></i> Yuborilmoqda...';
  try {
    await fetch(SUPA_PROXY, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ path: '/rest/v1/reports', method: 'POST', prefer: 'return=minimal', body: { site_name: name, site_url: url, reason, created_at: new Date().toISOString() } })
    });
    sendTelegram({ type: 'report', name, url, reason });
    closeReportModal();
    showToast("Xabar yuborildi, rahmat! Ko'rib chiqamiz.", 'fa-circle-check text-emerald-400');
  } catch(e){
    showToast("Xato yuz berdi, qayta urining", 'fa-circle-xmark text-red-400');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-1.5"></i> Yuborish';
  }
};



window.openSuggestModal = function(){
  const m=$('suggestModal'), mc=$('suggestModalContent');
  ['suggestName','suggestUrl','suggestDesc','suggestContact'].forEach(id=>{ const el=$(id); if(el) el.value=''; });
  m.classList.remove('hidden'); m.classList.add('flex');
  setTimeout(()=>{ mc.classList.remove('scale-95','opacity-0'); mc.classList.add('scale-100','opacity-100'); },10);
  setTimeout(()=>$('suggestName')?.focus(), 150);
};
window.closeSuggestModal = function(){
  const m=$('suggestModal'), mc=$('suggestModalContent');
  mc.classList.remove('scale-100','opacity-100'); mc.classList.add('scale-95','opacity-0');
  setTimeout(()=>{ m.classList.add('hidden'); m.classList.remove('flex'); },200);
};
window.submitSuggest = async function(){
  const name    = $('suggestName').value.trim();
  let   url     = $('suggestUrl').value.trim();
  const desc    = $('suggestDesc').value.trim();
  const contact = $('suggestContact').value.trim();
  if(!name || !url) return showToast("Nomi va URL kiritilishi shart!", 'fa-circle-xmark text-red-400');
  if(!url.startsWith('http')) url = 'https://'+url;
  const btn = $('suggestSubmitBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin mr-1.5"></i> Yuborilmoqda...';
  try {
    await fetch(SUPA_PROXY, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ path: '/rest/v1/suggestions', method: 'POST', prefer: 'return=minimal', body: { name, url, description: desc, contact, created_at: new Date().toISOString(), status:'pending' } })
    });
    sendTelegram({ type: 'suggest', name, url, desc, contact });
    closeSuggestModal();
    showToast("Taklifingiz qabul qilindi! Tez orada ko'rib chiqamiz 🙏", 'fa-circle-check text-emerald-400');
  } catch(e){
    showToast("Xato yuz berdi, qayta urining", 'fa-circle-xmark text-red-400');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-1.5"></i> Taklif qilish';
  }
};

function init() {
  _imgObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const img = entry.target;
      const realSrc = img.dataset.src;
      if (realSrc && img.src !== realSrc) img.src = realSrc;
      obs.unobserve(img);
    });
  }, { rootMargin: '200px 0px' });

  const _mutObs = new MutationObserver(mutations => {
    mutations.forEach(m => {
      m.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        if (node.classList?.contains('lz-img')) _imgObserver.observe(node);
        node.querySelectorAll?.('.lz-img').forEach(img => _imgObserver.observe(img));
      });
    });
  });
  _mutObs.observe(document.body, { childList: true, subtree: true });

  async function _syncSiteResources() {
    try {
      const res = await fetch(SUPA_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/rest/v1/site_resources?select=*', method: 'GET' })
      });
      if (!res.ok) return false;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return false;

      rows.forEach(sr => {
        if (!sr.name || !sr.url) return;

        // is_active=false bo'lsa — resursni DATA dan olib tashlaymiz
        if (sr.is_active === false) {
          DATA.forEach(cat => {
            cat.items = cat.items.filter(i => i.n?.toLowerCase() !== sr.name?.toLowerCase());
          });
          return;
        }

        // Hozir qaysi kategoriyada turishini topamiz
        let foundCat = null;
        let foundIdx = -1;
        DATA.forEach(cat => {
          const idx = cat.items.findIndex(i => i.n?.toLowerCase() === sr.name?.toLowerCase());
          if (idx !== -1 && foundCat === null) {
            foundCat = cat;
            foundIdx = idx;
          }
        });

        // Yangilangan item obyekti
        const base = foundCat ? foundCat.items[foundIdx] : {};
        // /ru/, /en/: tavsif tarjimasi saqlansin — aks holda o'zbekcha matn qaytib, sahifa ikkinchi marta chizilardi
        const d0 = sr.description || base._d0 || base.d || '';
        const L = window.ELINK_LANG;   // admin kiritgan tarjima (description_ru / _en) — lug'atdan ustun
        const dT = (L && L !== 'uz' && sr.description && sr['description_' + L]) || (window.elinkD && window.elinkD(d0)) || null;
        const updatedItem = {
          ...base,
          n: sr.name,
          u: sr.url || base.u || '',
          d: dT || d0,
          ...(dT ? { _d0: d0 } : {}),
          t: sr.tags?.length ? sr.tags : (base.t || ['web']),
          v: sr.verified ?? base.v ?? true,
          _fromAdmin: true,
          ...(sr.logo_url ? { logoUrl: sr.logo_url } : {}),
          ...(sr.android  ? { androidUrl: sr.android } : {}),
          ...(sr.ios      ? { iosUrl:     sr.ios     } : {}),
        };

        // Admin belgilagan maqsad kategoriya
        const targetCat = sr.category_id
          ? DATA.find(c => c.id === sr.category_id)
          : null;

        if (foundCat) {
          // Kategoriya o'zgarganmi? — item ni ko'chiramiz
          if (targetCat && targetCat.id !== foundCat.id) {
            foundCat.items.splice(foundIdx, 1);          // eski kategoriyadan olib tashla
            targetCat.items.unshift(updatedItem);        // yangi kategoriyaga qo'sh
          } else {
            // Xuddi shu kategoriya — faqat yangilaymiz
            foundCat.items[foundIdx] = updatedItem;
          }
        } else {
          // DATA da yo'q — yangi resurs sifatida qo'shamiz
          const fallbackCat = DATA.find(c => c.id === 'uzbekistan') || DATA[1];
          const cat = targetCat || fallbackCat;
          if (cat) cat.items.unshift(updatedItem);
        }
      });

      return true;
    } catch (e) { console.warn('[sync] site_resources:', e.message); return false; }
  }

  initCustomApps();
  setupSearch();
  setupTheme();
  setupShare();
  setupScroll();
  setupTrendingScroll();

  const idle = typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : cb => setTimeout(cb, 80);

  // Katalog data.js dan DARHOL chiziladi. Supabase (admin o'zgarishlari, o'chirilganlar, foydalanuvchi
  // ma'lumotlari) va qo'llanmalar fonda keladi; kelgach ro'yxat o'zgargan bo'lsa — jimgina qayta chiziladi.
  // Avval loader shularni 2.5s gacha kutardi — birinchi ochilish shu sababli sekin edi.
  // Katalog va foydalanuvchi ma'lumotlari alohida solishtiriladi: faqat shaxsiy ro'yxat / saqlanganlar o'zgarsa,
  // boshqa bo'limdagi sahifa qaytadan chizilmaydi (aks holda yangilaganda sahifa 2 marta "yuklanayotgandek" ko'rinardi).
  const _items = c => (c.items || []).map(i => i.n + '|' + i.u + '|' + (i.d || '') + '|' + (i.logoUrl || '')).join('~');
  const _sigCat  = () => DATA.filter(c => c.id !== 'my_apps').map(c => c.id + ':' + _items(c)).join('#');
  const _sigUser = () => { const m = DATA.find(c => c.id === 'my_apps'); return (m ? _items(m) : '') + '#' + favorites.join('|'); };
  const _sig = () => _sigCat() + '##' + _sigUser();
  let _sigBefore = '', _sigCatBefore = '';

  // Qo'llanmalar boshqa so'rovlardan oldin kelsa — kartalardagi belgilar uchun darhol yangilaymiz
  const _guidesLoaded = loadGuides();
  let _guidesShown = false;

  const _rerender = () => {
    const main = $('mainContent'), top = main ? main.scrollTop : 0;
    renderNav();
    renderContent({ quiet: true });   // fonda yangilash: skelet ko'rsatilmaydi, eski kartalar yangisi tayyor bo'lguncha turadi
    if (main) main.scrollTop = top;
    if (typeof updateSidebarStats === 'function') updateSidebarStats();
  };

  // Server data.js ga admin o'zgarishlarini o'zi qo'shgan bo'lsa (DATA_MERGED) — katalog brauzerda qayta
  // o'zgartirilmaydi: aks holda sahifa ochilgach resurslar soni o'zgarib, ro'yxat ikkinchi marta chizilardi.
  // Server ularni ololmagan bo'lsa (belgi yo'q) — avvalgidek brauzerning o'zi qo'llaydi.
  const _catSync = window.DATA_MERGED ? [] : [_syncSiteResources()];
  Promise.allSettled([_syncUserData(), ..._catSync])
    .then(() => window.DATA_MERGED ? null : applyDeletedResources())
    .catch(() => {})
    .then(() => _guidesLoaded)
    .finally(() => {
      if (_sig() === _sigBefore && !(GUIDES.length && !_guidesShown)) return;
      const userView = ['my_apps', 'favorites', 'collections'].includes(activeCat);
      if (_sigCat() === _sigCatBefore && !(GUIDES.length && !_guidesShown) && !userView) {
        renderNav();   // faqat menyudagi sonlar yangilanadi — ko'rinib turgan bo'lim joyida qoladi
        return;
      }
      _rerender();
    });

  {
    // Havoladan kelgan bo'lim / qidiruv: elink.uz/?url=otmlar (eski: ?cat=ai_chat), elink.uz/?q=payme
    try {
      const sp = new URLSearchParams(location.search);
      const c = catFromSlug(sp.get('url') || sp.get('bolim') || sp.get('cat'));
      if (c) setCat(c);
      const q = (sp.get('q') || '').trim().slice(0, 100);
      if (q) { query = q; $('deskSrc').value = $('mobSrc').value = q; }
      // Statik sahifalar menyusidagi "Bepul / Ilova / Veb" tugmalari: elink.uz/?f=bepul
      const f = sp.get('f');
      if (['bepul', 'mobil', 'web'].includes(f) && typeof window.toggleFilter === 'function') window.toggleFilter(f);
    } catch (e) {}
    renderNav();
    renderContent();
    _sigBefore = _sig(); _sigCatBefore = _sigCat();
    _guidesShown = GUIDES.length > 0;
    if (typeof window._hideLoader === 'function') window._hideLoader();
    idle(() => {
      renderTrending();
      renderRecent();
      initGlobalClicks();
      updateSidebarStats();
    });
  }
}
init();


window.selectReason = function(btn, reason) {

  document.querySelectorAll('.reason-btn').forEach(b => {
    b.classList.remove('border-amber-400','text-amber-600','bg-amber-50','dark:bg-amber-500/10');
    b.classList.add('border-slate-200','dark:border-slate-700','text-slate-600','dark:text-slate-400');
  });

  btn.classList.add('border-amber-400','text-amber-600','bg-amber-50','dark:bg-amber-500/10');
  btn.classList.remove('border-slate-200','dark:border-slate-700');
  document.getElementById('reportReason').value = reason;


  const wrap = document.getElementById('otherReasonWrap');
  const ta   = document.getElementById('otherReasonText');
  if(reason === 'Boshqa muammo'){
    wrap.classList.remove('hidden');
  wrap.style.display = 'flex';
    requestAnimationFrame(()=>{ wrap.style.maxHeight='200px'; wrap.style.opacity='1'; });
    ta.focus();
  } else {
    wrap.style.maxHeight='0';
    wrap.style.opacity='0';
    setTimeout(()=>{ wrap.classList.add('hidden'); ta.value=''; }, 280);
  }
};

const SORT_LABELS = {
  def:     { label: 'Standart tartib', icon: 'fa-bars-staggered' },
  popular: { label: '🔥 Eng mashhur',  icon: null },
  az:      { label: 'A → Z',           icon: 'fa-arrow-down-a-z' },
  za:      { label: 'Z → A',           icon: 'fa-arrow-up-a-z' },
};

function updateSortDropLabel(val){
  const info = SORT_LABELS[val] || SORT_LABELS.def;
  const labelEl = document.getElementById('sortDropLabel');
  const iconEl  = document.getElementById('sortDropIcon');
  if(labelEl) labelEl.textContent = info.label;
  if(iconEl){
    if(info.icon){ iconEl.className = `fa-solid ${info.icon} text-violet-400 text-[10px]`; iconEl.textContent = ''; }
    else { iconEl.className = ''; iconEl.textContent = ''; }
  }

  document.querySelectorAll('.sort-opt').forEach(b => {
    const isActive = b.dataset.val === val;
    b.classList.toggle('bg-violet-50', isActive);
    b.classList.toggle('dark:bg-violet-500/10', isActive);
    b.classList.toggle('text-violet-600', isActive);
    b.classList.toggle('dark:text-violet-400', isActive);
    b.classList.toggle('font-bold', isActive);
  });
}

window.toggleSortDrop = function(){
  const menu = document.getElementById('sortDropMenu');
  const chevron = document.getElementById('sortChevron');
  if(!menu) return;
  const isOpen = !menu.classList.contains('hidden');
  if(isOpen){
    menu.classList.add('hidden');
    if(chevron) chevron.style.transform = '';
  } else {
    menu.classList.remove('hidden');
    if(chevron) chevron.style.transform = 'rotate(180deg)';
  }
};

window.setSortMode = function(val){
  sortMode = val;

  const ss = document.getElementById('sSort');
  if(ss) ss.value = val;
  const ts = document.getElementById('topSort');
  if(ts) ts.value = val;
  updateSortDropLabel(val);

  const menu = document.getElementById('sortDropMenu');
  const chevron = document.getElementById('sortChevron');
  if(menu) menu.classList.add('hidden');
  if(chevron) chevron.style.transform = '';
  renderNav(); renderContent();
};


document.addEventListener('click', function(e){
  const wrap = document.getElementById('sortDropWrap');
  if(wrap && !wrap.contains(e.target)){
    const menu = document.getElementById('sortDropMenu');
    const chevron = document.getElementById('sortChevron');
    if(menu) menu.classList.add('hidden');
    if(chevron) chevron.style.transform = '';
  }
});


const TOP_SORT_LABELS = {
  def:     'Standart',
  popular: '🔥 Mashhur',
  az:      'A → Z',
  za:      'Z → A',
};

function updateTopSortLabel(val){
  const lbl = document.getElementById('topSortDropLabel');
  if(lbl) lbl.textContent = TOP_SORT_LABELS[val] || 'Standart';
  const icon = document.getElementById('topSortDropIcon');
  const icons = { def:'fa-bars-staggered', az:'fa-arrow-down-a-z', za:'fa-arrow-up-a-z', popular:'' };
  if(icon){
    if(icons[val]) icon.className = `fa-solid ${icons[val]} text-violet-400 text-[10px]`;
    else { icon.className=''; icon.textContent=''; }
  }
  document.querySelectorAll('.top-sort-opt').forEach(b => {
    const active = b.dataset.top === val;
    b.classList.toggle('bg-violet-50', active);
    b.classList.toggle('dark:bg-violet-500/10', active);
    b.classList.toggle('text-violet-600', active);
    b.classList.toggle('font-bold', active);
  });
}

window.toggleTopSortDrop = function(){
  const menu = document.getElementById('topSortDropMenu');
  const chev = document.getElementById('topSortChevron');
  if(!menu) return;
  const open = !menu.classList.contains('hidden');
  menu.classList.toggle('hidden', open);
  if(chev) chev.style.transform = open ? '' : 'rotate(180deg)';
};


document.addEventListener('click', function(e){
  const wrap = document.getElementById('topSortDropWrap');
  if(wrap && !wrap.contains(e.target)){
    const menu = document.getElementById('topSortDropMenu');
    const chev = document.getElementById('topSortChevron');
    if(menu) menu.classList.add('hidden');
    if(chev) chev.style.transform = '';
  }
});


const _origSetSortMode = window.setSortMode;
window.setSortMode = function(val){
  _origSetSortMode(val);
  updateTopSortLabel(val);

  const menu = document.getElementById('topSortDropMenu');
  const chev = document.getElementById('topSortChevron');
  if(menu) menu.classList.add('hidden');
  if(chev) chev.style.transform = '';
};

/* ── ULASHILGAN RO'YXATLAR — helper funksiyalar ──────────────────── */

async function _loadShareViews(histSlice){
  const codes = histSlice.map((h,idx)=>({code:h.code,idx})).filter(x=>x.code);
  if(!codes.length) return;
  try{
    const ids = codes.map(x=>x.code).join(',');
    const res = await fetch(typeof SUPA_PROXY!=='undefined'?SUPA_PROXY:'/.netlify/functions/supabase',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({path:'/rest/v1/shared_lists?id=in.('+ids+')&select=id,views,item_clicks',method:'GET'})
    });
    if(!res.ok) return;
    const rows = await res.json();
    if(!Array.isArray(rows)) return;
    rows.forEach(row=>{
      const entry = codes.find(x=>x.code===row.id);
      if(!entry) return;
      const el = document.getElementById('shViews_'+entry.idx);
      if(!el) return;
      const v = row.views||0;
      const opens = Object.values(row.item_clicks || {}).reduce((s, n) => s + (+n || 0), 0);
      el.innerHTML = `<i class="fa-solid fa-eye text-violet-400 text-[9px]"></i><span class="text-violet-500 dark:text-violet-400 font-black">${v.toLocaleString()}</span><span class="text-slate-400 font-normal"> ko'rildi</span>`
        + (opens ? ` <span class="text-slate-300">·</span> <i class="fa-solid fa-arrow-pointer text-violet-400 text-[9px]"></i><span class="text-violet-500 dark:text-violet-400 font-black">${opens.toLocaleString()}</span><span class="text-slate-400 font-normal"> marta ochildi</span>` : '');
    });
  }catch(e){ console.warn('[shareViews]',e.message); }
}

window.copyShareHistUrl = async function(url, btn){
  try{ await navigator.clipboard.writeText(url); }
  catch(e){ const t=document.createElement('input');t.value=url;document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t); }
  showToast('Havola nusxalandi! 🎉','fa-link text-violet-400');
  if(btn){
    const orig=btn.innerHTML;
    btn.innerHTML='<i class="fa-solid fa-check text-[10px]"></i> Nusxalandi';
    btn.classList.add('bg-emerald-50','dark:bg-emerald-500/15','text-emerald-600','dark:text-emerald-400','border-emerald-200');
    btn.classList.remove('bg-violet-50','dark:bg-violet-500/15','text-violet-600','dark:text-violet-400','border-violet-100');
    setTimeout(()=>{
      btn.innerHTML=orig;
      btn.classList.remove('bg-emerald-50','dark:bg-emerald-500/15','text-emerald-600','dark:text-emerald-400','border-emerald-200');
      btn.classList.add('bg-violet-50','dark:bg-violet-500/15','text-violet-600','dark:text-violet-400','border-violet-100');
    },2200);
  }
};

window.deleteShareHistory = function(url){
  const existing = document.getElementById('_shareDelConfirm');
  if(existing) existing.remove();
  const dlg = document.createElement('div');
  dlg.id = '_shareDelConfirm';
  dlg.className = 'fixed inset-0 z-[700] flex items-center justify-center px-4';
  dlg.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" id="_sdcBg"></div>
    <div class="relative glass rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 w-full max-w-xs text-center animate-fade-up">
      <div class="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-3">
        <i class="fa-solid fa-trash text-red-500 text-sm"></i>
      </div>
      <p class="text-sm font-black text-slate-800 dark:text-white mb-1">O'chirilsinmi?</p>
      <p class="text-[11px] text-slate-400 mb-4">Bu ro'yxat tarixdan o'chiriladi</p>
      <div class="flex gap-2">
        <button id="_sdcCancel" class="flex-1 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
          Bekor
        </button>
        <button id="_sdcConfirm" class="flex-1 py-2 rounded-xl text-[12px] font-bold bg-red-500 hover:bg-red-600 text-white transition-all active:scale-95">
          O'chirish
        </button>
      </div>
    </div>`;
  document.body.appendChild(dlg);

  const close = () => dlg.remove();
  document.getElementById('_sdcBg').addEventListener('click', close);
  document.getElementById('_sdcCancel').addEventListener('click', close);
  document.getElementById('_sdcConfirm').addEventListener('click', () => {
    close();
    try {
      const h = JSON.parse(localStorage.getItem('lh_my_shares_v2') || '[]');
      localStorage.setItem('lh_my_shares_v2', JSON.stringify(h.filter(x => x.url !== url)));
    } catch(e) {}
    const d = document.getElementById('shareHistDrawer');
    if(d) d.remove();
    showToast("Ro'yxat o'chirildi", 'fa-trash text-slate-400');
    renderContent();
    setTimeout(openShareHistoryDrawer, 100);
  });
};

window.clearShareHistory = function(){
  const existing = document.getElementById('_shareDelConfirm');
  if(existing) existing.remove();
  const dlg = document.createElement('div');
  dlg.id = '_shareDelConfirm';
  dlg.className = 'fixed inset-0 z-[700] flex items-center justify-center px-4';
  dlg.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onclick="document.getElementById('_shareDelConfirm').remove()"></div>
    <div class="relative glass rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 w-full max-w-xs text-center animate-fade-up">
      <div class="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-3">
        <i class="fa-solid fa-trash-can text-red-500 text-sm"></i>
      </div>
      <p class="text-sm font-black text-slate-800 dark:text-white mb-1">Barchasi o'chirilsinmi?</p>
      <p class="text-[11px] text-slate-400 mb-4">Barcha ulashgan ro'yxatlar tarixdan o'chiriladi</p>
      <div class="flex gap-2">
        <button onclick="document.getElementById('_shareDelConfirm').remove()"
          class="flex-1 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
          Bekor
        </button>
        <button onclick="(function(){
          document.getElementById('_shareDelConfirm').remove();
          localStorage.removeItem('lh_my_shares_v2');
          const d=document.getElementById('shareHistDrawer'); if(d) d.remove();
          showToast('Tarix tozalandi','fa-trash text-slate-400');
          renderContent();
        })()"
          class="flex-1 py-2 rounded-xl text-[12px] font-bold bg-red-500 hover:bg-red-600 text-white transition-all active:scale-95">
          Tozalash
        </button>
      </div>
    </div>`;
  document.body.appendChild(dlg);
};

/* ── ULASHILGAN RO'YXATLAR DRAWER ──────────────────────────────── */
window.openShareHistoryDrawer = function(){
  const existing = document.getElementById('shareHistDrawer');
  if(existing) existing.remove();

  const hist = (()=>{ try{ return JSON.parse(localStorage.getItem('lh_my_shares_v2')||'[]'); }catch(e){ return []; } })();
  if(!hist.length) return;

  const drawer = document.createElement('div');
  drawer.id = 'shareHistDrawer';
  drawer.className = 'fixed inset-0 z-[580] flex items-end sm:items-center justify-center';

  const rows = hist.map((h,idx)=>{
    const d = new Date(h.ts);
    const dateStr = d.toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit',year:'2-digit'});
    const timeStr = d.toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'});
    const isShort = h.code && !h.url.includes('#s=');
    const safeUrl = h.url.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    const safeTitle = (h.title||'E-Link ro\'yxati').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    const tgUrl = 'https://t.me/share/url?url='+encodeURIComponent(h.url)+'&text='+encodeURIComponent((h.title||'E-Link ro\'yxati')+' — E-Link UZ');
    const waUrl = 'https://wa.me/?text='+encodeURIComponent((h.title||'E-Link ro\'yxati')+' — E-Link UZ\n'+h.url);
    return `
    <div class="flex items-center gap-3 px-4 py-3 hover:bg-violet-50/50 dark:hover:bg-violet-500/5 transition-colors group border-b border-slate-100 dark:border-slate-800/80 last:border-0">
      <!-- Icon -->
      <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
        <i class="fa-solid fa-share-nodes text-white text-[9px]"></i>
      </div>
      <!-- Info -->
      <div class="flex-1 min-w-0 cursor-pointer" onclick="openSharedListPreview('${safeUrl}')">
        <div class="flex items-center gap-1.5">
          <p class="text-[12px] font-black text-slate-800 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">${escHtml(h.title||"Ro'yxat")}</p>
          ${isShort
            ? `<span class="shrink-0 text-[8px] font-black bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">qisqa</span>`
            : `<span class="shrink-0 text-[8px] font-black bg-amber-50 dark:bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded-full">hash</span>`}
        </div>
        <p class="text-[10px] text-slate-400 leading-none mt-0.5 flex items-center gap-1">
          <i class="fa-solid fa-layer-group text-[8px]"></i>${h.count||0} resurs
          <span class="text-slate-200 dark:text-slate-700">·</span>${dateStr} ${timeStr}
          ${isShort ? `<span class="text-slate-200 dark:text-slate-700">·</span><span id="shViews_${idx}"><i class="fa-solid fa-eye text-[8px] opacity-40"></i> —</span>` : ''}
        </p>
      </div>
      <!-- Actions -->
      <div class="flex items-center gap-0.5 shrink-0">
        <button onclick="copyShareHistUrl('${safeUrl}',this)" aria-label="Havolani nusxalash"
          class="h-7 px-2.5 flex items-center gap-1 rounded-lg bg-violet-500 hover:bg-violet-600 text-white text-[10px] font-bold transition-all active:scale-95 shadow-sm shadow-violet-500/20">
          <i class="fa-solid fa-copy text-[9px]" aria-hidden="true"></i> <span class="hidden sm:inline text-[10px]">Nusxalash</span>
        </button>
        <button onclick="window.open('${tgUrl}','_blank')" aria-label="Telegram orqali ulashish"
          class="w-7 h-7 flex items-center justify-center rounded-lg text-[#2AABEE] hover:bg-[#2AABEE]/10 transition-all active:scale-95">
          <i class="fa-brands fa-telegram text-sm" aria-hidden="true"></i>
        </button>
        <button onclick="window.open('${waUrl}','_blank')" aria-label="WhatsApp orqali ulashish"
          class="w-7 h-7 flex items-center justify-center rounded-lg text-[#25D366] hover:bg-[#25D366]/10 transition-all active:scale-95">
          <i class="fa-brands fa-whatsapp text-sm" aria-hidden="true"></i>
        </button>
        <button onclick="deleteShareHistory('${safeUrl}')" aria-label="Ulashish tarixidan o'chirish"
          class="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all active:scale-95">
          <i class="fa-solid fa-trash text-[10px]" aria-hidden="true"></i>
        </button>
      </div>
    </div>`;
  }).join('');

  drawer.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onclick="document.getElementById('shareHistDrawer').remove()"></div>
    <div id="shareHistBox" class="relative glass w-full max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform translate-y-4 opacity-0 transition-all duration-200 overflow-hidden" style="max-height:80dvh">

      <!-- Header -->
      <div class="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-share-nodes text-white text-[10px]"></i>
          </div>
          <span class="text-[13px] font-black text-slate-800 dark:text-white">Ulashgan ro'yxatlarim</span>
          <span class="text-[10px] font-bold text-violet-500 bg-violet-50 dark:bg-violet-500/15 px-2 py-0.5 rounded-full">${hist.length}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="clearShareHistory()" aria-label="Barcha ulashish tarixini o'chirish" class="h-7 px-2.5 text-[10px] font-bold text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all flex items-center gap-1">
            <i class="fa-solid fa-trash-can text-[9px]" aria-hidden="true"></i> Hammasini o'chirish
          </button>
          <button onclick="document.getElementById('shareHistDrawer').remove()" aria-label="Yopish"
            class="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center transition-all text-sm">
            <i class="fa-solid fa-xmark text-sm" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <!-- List -->
      <div class="flex-1 overflow-y-auto">
        ${rows}
      </div>
    </div>`;

  document.body.appendChild(drawer);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const box = document.getElementById('shareHistBox');
    if(box){ box.style.transform='translateY(0)'; box.style.opacity='1'; }
  }));

  // Esc
  const _esc = e=>{ if(e.key==='Escape'){ document.getElementById('shareHistDrawer')?.remove(); document.removeEventListener('keydown',_esc); } };
  document.addEventListener('keydown', _esc);

  // Views async yuklash
  _loadShareViews(hist.slice(0,30));
};

window.openSharedListPreview = async function(url){
  // URL dan code ni ajratib olish
  const m = url.match(/\/share-([a-z0-9]{4,16})\/?$/i);
  if(m){
    const code = m[1];
    showToast('Yuklanmoqda...','fa-spinner fa-spin text-violet-400');
    try{
      const res = await fetch(typeof SUPA_PROXY!=='undefined'?SUPA_PROXY:'/.netlify/functions/supabase',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({path:'/rest/v1/shared_lists?id=eq.'+code+'&select=data,views,item_clicks',method:'GET'})
      });
      if(res.ok){
        const rows=await res.json();
        if(Array.isArray(rows)&&rows[0]){
          const raw=rows[0].data;
          const data=typeof raw==='string'?JSON.parse(raw):raw;
          if(data&&data.items) { data._clicks = rows[0].item_clicks || {}; showListPage(data,code,(rows[0].views||0)); return; }
        }
      }
    }catch(e){}
    showToast("Ro'yxat topilmadi",'fa-circle-xmark text-red-500');
    return;
  }
  // Hash URL fallback
  const hm = url.match(/#s=(.+)/);
  if(hm){
    const data=decodeShareList(hm[1]);
    if(data&&data.items){ showListPage(data,null,0); return; }
  }
  window.open(url,'_blank');
};