let _lzReady = typeof LZString !== 'undefined';
function _ensureLZ(cb){
  if(_lzReady){ cb(); return; }
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lz-string/1.5.0/lz-string.min.js';
  s.onload = () => { _lzReady = true; cb(); };
  s.onerror = () => cb(); 
  document.head.appendChild(s);
}


function encodeShareList(data){
  try{
    const json = JSON.stringify(data);
    if(typeof LZString !== 'undefined')
      return LZString.compressToEncodedURIComponent(json);
    return btoa(unescape(encodeURIComponent(json)));
  }catch(e){ return null; }
}
function decodeShareList(str){
  try{
    let json;
    if(typeof LZString !== 'undefined')
      json = LZString.decompressFromEncodedURIComponent(str);
    if(!json) json = decodeURIComponent(escape(atob(str))); 
    return JSON.parse(json);
  }catch(e){ return null; }
}


function getAllCatalogItems(){
  const all = [];
  DATA.forEach(cat => {
    if(cat.id === 'my_apps') return; 
    cat.items.forEach(item => all.push({...item, _catId: cat.id, _catTitle: cat.title}));
  });
  return all;
}

function _enrichFromCatalog(item){
  if(item._enriched) return item;
  const all = getAllCatalogItems();
  const found = all.find(ci => ci.n === item.n);
  if(found){
    return {
      ...item,
      logoUrl:    found.logoUrl    || found.logo_url || item.logoUrl || '',
      androidUrl: found.androidUrl || item.androidUrl || '',
      iosUrl:     found.iosUrl     || item.iosUrl     || '',
      _enriched: true
    };
  }
  return {...item, _enriched: true};
}

const SHARE_HIST_KEY = 'lh_my_shares_v2';
function _getShareHistory(){
  try{ return JSON.parse(localStorage.getItem(SHARE_HIST_KEY)||'[]'); }catch(e){ return []; }
}
function _saveShareHistory(entries){
  try{ localStorage.setItem(SHARE_HIST_KEY, JSON.stringify(entries.slice(0,30))); }catch(e){}
}
function _addShareToHistory(entry){
  const hist = _getShareHistory().filter(h => h.url !== entry.url);
  hist.unshift(entry);
  _saveShareHistory(hist);
}


let _builderSelected = new Map(); 

// Ro'yxat tuzish oynasidagi bitta resurs kartasi (bo'limlarda ham, qidiruv natijalarida ham shu)
function _bItemHTML(item){
      const key = item.n;
      const hasMob  = item.t?.includes('mobil');
      const hasWeb  = item.t?.includes('web');
      const isBepul = item.t?.includes('bepul');
      const isChecked = _builderSelected.has(key);
      return `<div class="builder-item flex items-start gap-3 p-3 rounded-2xl border ${isChecked?'border-violet-400 bg-violet-50 dark:bg-violet-500/15 dark:border-violet-500/60':'border-transparent'} hover:border-violet-200 dark:hover:border-violet-600/40 hover:bg-violet-50/60 dark:hover:bg-violet-500/10 cursor-pointer transition-all group" data-name="${(item.n||'').toLowerCase()}" data-desc="${(item.d||'').toLowerCase()}" onclick="builderCardClick(this,'${key.replace(/'/g,"\\'")}')">
        <input type="checkbox" class="builder-chk sr-only" data-key="${key}" ${isChecked?'checked':''}>
        <div class="chk-box w-4 h-4 rounded border-2 ${isChecked?'bg-emerald-500 border-emerald-500':'border-slate-300 dark:border-slate-500 bg-white dark:bg-slate-800'} flex items-center justify-center shrink-0 mt-0.5 transition-all pointer-events-none">
          <i class="fa-solid fa-check text-white text-[9px] ${isChecked?'':'hidden'}"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 mb-0.5">
            <div class="card-logo-wrap w-8 h-8 rounded-xl shrink-0 overflow-hidden">
              ${iconHTML(item, 'w-8 h-8 rounded-xl object-contain')}
            </div>
            <p class="text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate leading-tight group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">${item.n}</p>
          </div>
          ${item.d ? `<p class="text-[11px] text-slate-400 truncate leading-snug mt-0.5">${item.d}</p>` : ''}
          <div class="flex gap-1 mt-1 flex-wrap">
            ${isBepul ? `<span class="text-[9px] font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">Bepul</span>` : ''}
            ${hasWeb  ? `<span class="text-[9px] font-bold bg-blue-100 dark:bg-blue-500/15 text-blue-500 dark:text-blue-400 px-2 py-0.5 rounded-full"><i class="fa-solid fa-globe text-[8px] mr-0.5"></i>Web</span>` : ''}
            ${hasMob  ? `<span class="text-[9px] font-bold bg-sky-100 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-full"><i class="fa-solid fa-mobile-screen-button text-[8px] mr-0.5"></i>Ilova</span>` : ''}
          </div>
        </div>
      </div>`;
}

window.openListBuilderModal = function(){
  window._bsFolder = null;   // oddiy ro'yxat (papka emas)
  const existing = document.getElementById('listBuilderModal');
  if(existing) existing.remove();
  _builderSelected = new Map();

  const allItems = getAllCatalogItems();
  const cats = {};
  allItems.forEach(i => {
    if(!cats[i._catId]) cats[i._catId] = {title: i._catTitle, items:[]};
    cats[i._catId].items.push(i);
  });

  const modal = document.createElement('div');
  modal.id = 'listBuilderModal';
  modal.className = 'fixed inset-0 z-[550] flex items-end sm:items-center justify-center';
  modal.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="closeListBuilderModal()"></div>
    <div id="listBuilderBox" class="relative glass w-full max-w-3xl sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform translate-y-4 opacity-0 transition-all duration-200" style="max-height:92dvh">

      <!-- Header -->
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200/60 dark:border-slate-700/60 shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow shadow-violet-500/30 shrink-0">
            <i class="fa-solid fa-list-check text-sm"></i>
          </div>
          <div>
            <h3 class="text-sm font-black text-slate-900 dark:text-white">Ro'yxat tuzish va ulashish</h3>
            <p class="text-[10px] text-slate-400">Resurslarni tanlang yoki o'zinikini qo'shing</p>
          </div>
        </div>
        <button onclick="closeListBuilderModal()" class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700/80 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <!-- Search + count/select bar + "O'z resursimni qo'shish" -->
      <div class="px-4 pt-3 pb-2 shrink-0 space-y-2">
        <!-- Search with X clear button -->
        <div class="relative flex items-center">
          <i class="fa-solid fa-magnifying-glass absolute left-3 text-slate-300 text-xs pointer-events-none"></i>
          <input id="builderSearch" type="text" placeholder="Resurs qidirish..."
            class="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all"
            oninput="filterBuilderItems(this.value); builderSearchToggleX(this.value)">
          <button id="builderSearchX" onclick="clearBuilderSearch()" title="Tozalash"
            class="absolute right-2.5 hidden w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-300 hover:bg-red-100 hover:text-red-500 transition-all flex items-center justify-center">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </div>
        <!-- Select all / clear / count bar -->
        <div class="flex items-center justify-between px-0.5">
          <div class="flex gap-3">
            <button onclick="builderSelectAll(true)" class="text-[11px] font-bold text-violet-500 hover:text-violet-700 transition-colors">Barchasi</button>
            <span class="text-slate-300 dark:text-slate-600">|</span>
            <button onclick="builderSelectAll(false)" class="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">Tozalash</button>
          </div>
          <span id="builderCount" class="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">0 tanlandi</span>
        </div>
        <!-- Shaxsiy resurs qo'shish paneli -->
        <div id="builderAddWrap" class="rounded-2xl border border-dashed border-violet-300/60 dark:border-violet-600/40 overflow-hidden">
          <button onclick="toggleBuilderAddForm()" id="builderAddToggleBtn"
            class="w-full flex items-center gap-2 px-3.5 py-2 text-[11px] font-bold text-violet-500 hover:bg-violet-50/80 dark:hover:bg-violet-500/10 transition-all">
            <div class="w-5 h-5 rounded-md bg-violet-100 dark:bg-violet-500/20 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-plus text-[9px]"></i>
            </div>
            O'z resursimni qo'shish
            <i id="builderAddChevron" class="fa-solid fa-chevron-down text-[9px] ml-auto text-slate-400 transition-transform duration-200"></i>
          </button>
          <div id="builderAddForm" class="hidden px-3 pb-3 space-y-2">
            <!-- Nomi + Tavsif -->
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Nomi <span class="text-red-400">*</span></label>
                <input id="bcName" type="text" placeholder="Mening blogim" maxlength="40"
                  class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all">
              </div>
              <div>
                <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Tavsif</label>
                <input id="bcDesc" type="text" placeholder="Qisqacha..." maxlength="60"
                  class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all">
              </div>
            </div>
            <!-- Veb-sayt -->
            <div>
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5 block">
                <i class="fa-solid fa-globe text-blue-400 text-[9px]"></i> Veb-sayt URL
              </label>
              <input id="bcUrl" type="url" placeholder="https://sayt.uz"
                class="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-slate-800 dark:text-slate-200 transition-all">
            </div>
            <!-- Mobil ilovalar toggle -->
            <div>
              <button type="button" onclick="toggleBcMobile()" id="bcMobileToggleBtn"
                class="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-violet-500 transition-colors">
                <i id="bcMobileChevron" class="fa-solid fa-chevron-right text-[8px] transition-transform duration-200"></i>
                <i class="fa-solid fa-mobile-screen-button text-[9px]"></i>
                Mobil ilova (ixtiyoriy)
              </button>
              <div id="bcMobileFields" class="hidden mt-2 space-y-1.5">
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center shrink-0">
                    <i class="fa-brands fa-android text-emerald-600 dark:text-emerald-400 text-[11px]"></i>
                  </div>
                  <input id="bcAndroid" type="url" placeholder="https://play.google.com/store/apps/details?id=..."
                    class="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-slate-800 dark:text-slate-200 transition-all">
                </div>
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                    <i class="fa-brands fa-apple text-slate-700 dark:text-slate-300 text-[11px]"></i>
                  </div>
                  <input id="bcIos" type="url" placeholder="https://apps.apple.com/app/..."
                    class="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-slate-500/30 text-slate-800 dark:text-slate-200 transition-all">
                </div>
              </div>
            </div>
            <button onclick="addBuilderCustomItem()"
              class="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold rounded-xl py-2.5 text-xs transition-all hover:opacity-90 active:scale-[0.98] shadow-sm shadow-violet-500/25">
              <i class="fa-solid fa-plus-circle"></i> Ro'yxatga qo'shish
            </button>
          </div>
        </div>
      </div>

      <!-- Items list — 2 col grid -->
      <div id="builderList" class="flex-1 overflow-y-auto px-3 pb-2 space-y-3">
        <!-- Qidiruv natijalari: mosligi bo'yicha tartiblangan, bitta ro'yxat -->
        <div id="builderResults" class="hidden">
          <p id="builderResHead" class="b-res-h"></p>
          <div id="builderResItems" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>
        </div>
        <!-- Shaxsiy qo'shilgan resurslar -->
        <div id="builderCustomGroup" class="hidden">
          <p class="text-[10px] font-black text-violet-400 uppercase tracking-wider px-1 py-1.5 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10"><i class="fa-solid fa-star mr-1"></i>O'zim qo'shganlarim</p>
          <div id="builderCustomItems" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>
        </div>
        ${Object.entries(cats).map(([catId, cat])=>`
          <div class="builder-cat-group" data-cat="${catId}">
            <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1 py-2 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10 border-b border-slate-100 dark:border-slate-800/80 mb-1">${cat.title}</p>
            <div class="builder-cat-items grid grid-cols-2 sm:grid-cols-3 gap-2" data-cat-id="${catId}">
              <div class="col-span-2 sm:col-span-3 py-4 flex justify-center"><i class="fa-solid fa-spinner fa-spin text-slate-300"></i></div>
            </div>
          </div>`).join('')}
      </div>
      <!-- Footer — faqat "Davom etish" tugmasi -->
      <div class="shrink-0 border-t border-slate-200/60 dark:border-slate-700/60 px-4 py-3 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm sm:rounded-b-3xl rounded-b-none">
        <button onclick="openBuilderShareStep()" id="builderNextBtn"
          disabled
          class="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed">
          <i class="fa-solid fa-share-nodes text-sm"></i> Davom etish va ulashish
        </button>
      </div>
    </div>`;

  document.body.appendChild(modal);

  // Kategoriyalarni lazy render — tezlik uchun
  function _renderBuilderCat(catId, catItems){
    const grid = modal.querySelector(`.builder-cat-items[data-cat-id="${catId}"]`);
    if(!grid || grid.dataset.rendered) return;
    grid.dataset.rendered = '1';
    grid.innerHTML = catItems.map(item => _bItemHTML(item)).join('');
    // Lazy img
    if(typeof _imgObserver !== 'undefined' && _imgObserver){
      grid.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
    } else {
      grid.querySelectorAll('.lz-img').forEach(img => { if(img.dataset.src) img.src = img.dataset.src; });
    }
  }

  // Dastlab birinchi 3 kategoriyani darhol render qil, qolganlarni IntersectionObserver bilan
  const catEntries = Object.entries(cats);
  catEntries.slice(0, 3).forEach(([catId, cat]) => _renderBuilderCat(catId, cat.items));

  const lazyObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if(!e.isIntersecting) return;
      const catId = e.target.dataset.cat;
      if(catId && cats[catId]) _renderBuilderCat(catId, cats[catId].items);
      lazyObs.unobserve(e.target);
    });
  }, { root: modal.querySelector('#builderList'), rootMargin: '200px' });

  catEntries.slice(3).forEach(([catId]) => {
    const group = modal.querySelector(`.builder-cat-group[data-cat="${catId}"]`);
    if(group) lazyObs.observe(group);
  });

  // Qidiruv uchun barcha kategoriyalarni render qilish funksiyasi
  modal._renderAllCats = function(){
    catEntries.forEach(([catId, cat]) => _renderBuilderCat(catId, cat.items));
  };

  requestAnimationFrame(()=> requestAnimationFrame(()=>{
    const box = document.getElementById('listBuilderBox');
    if(box){ box.classList.remove('translate-y-4','opacity-0'); box.classList.add('translate-y-0','opacity-100'); }
  }));
};
window.builderCardClick = function(card, key){
  const chk = card.querySelector('.builder-chk');
  if(!chk) return;
  chk.checked = !chk.checked;
  builderToggle(chk, key);
  _bRepaintAll();
  // Kartochka rangini yangilash
  if(chk.checked){
    card.classList.remove('border-transparent');
    card.classList.add('border-violet-400','bg-violet-50','dark:bg-violet-500/15','dark:border-violet-500/60');
  } else {
    card.classList.add('border-transparent');
    card.classList.remove('border-violet-400','bg-violet-50','dark:bg-violet-500/15','dark:border-violet-500/60');
  }
};

window.builderToggle = function(chk, key){
  const allItems = getAllCatalogItems();
  const item = allItems.find(i => i.n === key);
  if(chk.checked && item) _builderSelected.set(key, item);
  else _builderSelected.delete(key);
  // Vizual chk-box ni yangilash
  const box = chk.nextElementSibling;
  if(box && box.classList.contains('chk-box')){
    const ico = box.querySelector('i');
    if(chk.checked){
      box.classList.remove('border-slate-300','dark:border-slate-500','bg-white','dark:bg-slate-800');
      box.classList.add('bg-emerald-500','border-emerald-500');
      if(ico) ico.classList.remove('hidden');
    } else {
      box.classList.add('border-slate-300','dark:border-slate-500','bg-white','dark:bg-slate-800');
      box.classList.remove('bg-emerald-500','border-emerald-500');
      if(ico) ico.classList.add('hidden');
    }
  }
  updateBuilderCount();
};

// Qidiruv: saytning asosiy qidiruvi (SEARCH) — imlo xatolari, sinonimlar, ruscha/inglizcha so'zlar ham topiladi;
// natijalar bo'limlarga bo'linmay, eng mosi birinchi bo'lib chiqadi
let _bSearchT = null;
window.filterBuilderItems = function(q){
  clearTimeout(_bSearchT);
  _bSearchT = setTimeout(() => _bFilterNow(q), 120);
};
function _bFilterNow(q){
  const term = String(q || '').replace(/\s+/g, ' ').trim();
  const lt = term.toLowerCase();
  const res = document.getElementById('builderResults');
  const groups = document.querySelectorAll('.builder-cat-group');
  document.querySelectorAll('#builderCustomItems .builder-item').forEach(el => {
    el.style.display = !lt || (el.dataset.name || '').includes(lt) || (el.dataset.desc || '').includes(lt) ? '' : 'none';
  });
  if(!term){
    if(res) res.classList.add('hidden');
    groups.forEach(g => g.style.display = '');
    _bRepaintAll();
    return;
  }
  groups.forEach(g => g.style.display = 'none');
  const seen = new Set(), out = [];
  DATA.forEach(c => {
    if(c.id === 'my_apps') return;
    (c.items || []).forEach(i => {
      if(seen.has(i.n)) return;
      const sc = typeof SEARCH !== 'undefined' ? SEARCH.score(i, c, term) : ((i.n + ' ' + (i.d || '')).toLowerCase().includes(lt) ? 1 : 0);
      if(sc > 0){ seen.add(i.n); out.push([sc, i]); }
    });
  });
  out.sort((a, b) => b[0] - a[0] || getClicks(b[1].n) - getClicks(a[1].n));
  const MAX = 60;
  const head = document.getElementById('builderResHead'), box = document.getElementById('builderResItems');
  if(head) head.textContent = out.length
    ? (out.length > MAX ? `${out.length} ta mos resurs · eng mos ${MAX} tasi` : `${out.length} ta mos resurs`)
    : `"${term}" bo'yicha hech narsa topilmadi`;
  if(box){
    box.innerHTML = out.slice(0, MAX).map(([, i]) => _bItemHTML(i)).join('');
    box.querySelectorAll('.lz-img').forEach(img => {
      if(typeof _imgObserver !== 'undefined' && _imgObserver) _imgObserver.observe(img); else if(img.dataset.src) img.src = img.dataset.src;
    });
  }
  if(res) res.classList.remove('hidden');
  if(!out.length && typeof _logMiss === 'function') _logMiss(term);
}
// Bitta resurs bir necha joyda (bo'lim + qidiruv) ko'rinishi mumkin — hammasining belgisi bir xil bo'lsin
function _bPaint(card, on){
  const chk = card.querySelector('.builder-chk'); if(chk) chk.checked = on;
  ['border-violet-400','bg-violet-50','dark:bg-violet-500/15','dark:border-violet-500/60'].forEach(c => card.classList.toggle(c, on));
  card.classList.toggle('border-transparent', !on);
  const box = card.querySelector('.chk-box');
  if(box){
    ['border-slate-300','dark:border-slate-500','bg-white','dark:bg-slate-800'].forEach(c => box.classList.toggle(c, !on));
    ['bg-emerald-500','border-emerald-500'].forEach(c => box.classList.toggle(c, on));
    const ico = box.querySelector('i'); if(ico) ico.classList.toggle('hidden', !on);
  }
}
function _bRepaintAll(){
  document.querySelectorAll('#listBuilderModal .builder-item').forEach(card => {
    const chk = card.querySelector('.builder-chk'); if(!chk) return;
    const on = _builderSelected.has(chk.dataset.key);
    if(chk.checked !== on) _bPaint(card, on);
  });
}


window.toggleBcMobile = function(){
  const fields = document.getElementById('bcMobileFields');
  const chev   = document.getElementById('bcMobileChevron');
  if(!fields) return;
  const hidden = fields.classList.contains('hidden');
  fields.classList.toggle('hidden', !hidden);
  if(chev) chev.style.transform = hidden ? 'rotate(90deg)' : '';
  if(hidden) setTimeout(()=> document.getElementById('bcAndroid')?.focus(), 80);
};

window.builderSelectAll = function(val){
  // Barcha kategoriyalarni render qil
  const m = document.getElementById('listBuilderModal');
  if(m && m._renderAllCats) { m._renderAllCats(); m._renderAllCats = null; }
  document.querySelectorAll('.builder-chk').forEach(chk=>{
    if(chk.closest('.builder-item')?.style.display === 'none') return;
    if(chk.closest('.builder-cat-group')?.style.display === 'none') return;
    if(chk.closest('#builderResults')?.classList.contains('hidden')) return;
    chk.checked = val;
    const key = chk.dataset.key;
    if(val){
      const allItems = getAllCatalogItems();
      const item = allItems.find(i=>i.n===key);
      if(item) _builderSelected.set(key, item);
    } else _builderSelected.delete(key);
    // Vizual yangilash
    const box = chk.nextElementSibling;
    if(box && box.classList.contains('chk-box')){
      const ico = box.querySelector('i');
      if(val){
        box.classList.remove('border-slate-300','dark:border-slate-500','bg-white','dark:bg-slate-800');
        box.classList.add('bg-emerald-500','border-emerald-500');
        if(ico) ico.classList.remove('hidden');
      } else {
        box.classList.add('border-slate-300','dark:border-slate-500','bg-white','dark:bg-slate-800');
        box.classList.remove('bg-emerald-500','border-emerald-500');
        if(ico) ico.classList.add('hidden');
      }
    }
  });
  updateBuilderCount();
};

function updateBuilderCount(){
  const n = _builderSelected.size;
  const el = document.getElementById('builderCount');
  if(el) el.textContent = `${n} tanlandi`;
  const btn = document.getElementById('builderNextBtn');
  if(btn) btn.disabled = n === 0;
}


window.builderSearchToggleX = function(val){
  const xBtn = document.getElementById('builderSearchX');
  if(!xBtn) return;
  if(val && val.trim()){
    xBtn.classList.remove('hidden'); xBtn.classList.add('flex');
  } else {
    xBtn.classList.add('hidden'); xBtn.classList.remove('flex');
  }
};
window.clearBuilderSearch = function(){
  const inp = document.getElementById('builderSearch');
  if(inp){ inp.value=''; inp.focus(); }
  filterBuilderItems('');
  const xBtn = document.getElementById('builderSearchX');
  if(xBtn){ xBtn.classList.add('hidden'); xBtn.classList.remove('flex'); }
};

window.toggleBuilderAddForm = function(){
  const form = document.getElementById('builderAddForm');
  const chev = document.getElementById('builderAddChevron');
  if(!form) return;
  const hidden = form.classList.contains('hidden');
  form.classList.toggle('hidden', !hidden);
  if(chev) chev.style.transform = hidden ? 'rotate(180deg)' : '';
  if(hidden) setTimeout(()=> document.getElementById('bcName')?.focus(), 80);
};

window.addBuilderCustomItem = function(){
  const nameEl    = document.getElementById('bcName');
  const urlEl     = document.getElementById('bcUrl');
  const descEl    = document.getElementById('bcDesc');
  const androidEl = document.getElementById('bcAndroid');
  const iosEl     = document.getElementById('bcIos');
  const name    = nameEl?.value.trim();
  const url     = urlEl?.value.trim()     || '';
  const desc    = descEl?.value.trim()    || '';
  const android = androidEl?.value.trim() || '';
  const ios     = iosEl?.value.trim()     || '';
  if(!name){ showToast("Nomi kiritilishi shart!", "fa-circle-xmark text-red-500"); nameEl?.focus(); return; }
  if(!url && !android && !ios){ showToast("Kamida bitta URL kiritilishi shart!", "fa-circle-xmark text-red-500"); urlEl?.focus(); return; }
  const key = '__c__' + name;
  if(_builderSelected.has(key)){ showToast("Bu resurs allaqachon qo'shilgan!", "fa-triangle-exclamation text-amber-500"); return; }

  const tags = [];
  if(url)     tags.push('web');
  if(android || ios) tags.push('mobil');
  const item = { n:name, u:url, d:desc, t:tags, isCustom:true,
    ...(android ? {android} : {}), ...(ios ? {ios} : {}) };
  _builderSelected.set(key, item);
  updateBuilderCount();

  const group = document.getElementById('builderCustomGroup');
  const list  = document.getElementById('builderCustomItems');
  if(group) group.classList.remove('hidden');
  if(list){
    const domain = getDomain(url||android||'');
    const row = document.createElement('div');
    row.className = 'builder-item flex items-start gap-2 p-2.5 rounded-2xl border border-violet-300 dark:border-violet-500/50 bg-violet-50 dark:bg-violet-500/15 animate-fade-up relative';
    row.dataset.customKey = key;
    row.innerHTML = `
      <i class="fa-solid fa-check-circle text-violet-500 text-xs mt-0.5 shrink-0"></i>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 mb-0.5">
          <div class="w-6 h-6 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-violet-200/60 dark:border-violet-600/30 flex items-center justify-center shrink-0">
            ${domain ? `<img src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" class="w-5 h-5 object-contain" onerror="this.style.display='none'">` : '<i class="fa-solid fa-star text-violet-400 text-[9px]"></i>'}
          </div>
          <p class="text-xs font-bold text-violet-700 dark:text-violet-300 truncate leading-tight">${name}</p>
        </div>
        ${desc ? `<p class="text-[9px] text-slate-400 truncate">${desc}</p>` : ''}
        <div class="flex gap-1 mt-1 flex-wrap">
          ${url     ? '<span class="text-[8px] font-black bg-blue-100 dark:bg-blue-500/15 text-blue-500 px-1.5 py-0.5 rounded-full"><i class="fa-solid fa-globe text-[7px] mr-0.5"></i>Web</span>' : ''}
          ${android ? '<span class="text-[8px] font-black bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 px-1.5 py-0.5 rounded-full"><i class="fa-brands fa-android text-[8px] mr-0.5"></i>Android</span>' : ''}
          ${ios     ? '<span class="text-[8px] font-black bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded-full"><i class="fa-brands fa-apple text-[8px] mr-0.5"></i>iOS</span>' : ''}
        </div>
      </div>
      <button onclick="removeBuilderCustomItem('${key.replace(/'/g,"\'")}',this.closest('[data-custom-key]'))"
        class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all">
        <i class="fa-solid fa-xmark text-[9px]"></i>
      </button>`;
    list.appendChild(row);
  }

  [nameEl,urlEl,descEl,androidEl,iosEl].forEach(el=>{ if(el) el.value=''; });
  showToast(`"${name}" qo'shildi ✨`, 'fa-circle-check text-violet-400');
};

window.removeBuilderCustomItem = function(key, rowEl){
  _builderSelected.delete(key);
  updateBuilderCount();
  if(rowEl){ rowEl.style.transition='all .15s'; rowEl.style.opacity='0'; rowEl.style.transform='scale(.95)'; setTimeout(()=>rowEl.remove(),150); }
  setTimeout(()=>{
    const list = document.getElementById('builderCustomItems');
    const group = document.getElementById('builderCustomGroup');
    if(list && group && list.querySelectorAll('[data-custom-key]').length===0) group.classList.add('hidden');
  },200);
};

window.closeListBuilderModal = function(){
  const modal = document.getElementById('listBuilderModal');
  if(!modal) return;
  const box = document.getElementById('listBuilderBox');
  box.classList.add('translate-y-4','opacity-0');
  setTimeout(()=>modal.remove(), 200);
};


window.openBuilderShareStep = function(){
  if(!_builderSelected.size) return;
  const existing = document.getElementById('builderShareModal');
  if(existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'builderShareModal';
  modal.className = 'fixed inset-0 z-[560] flex items-center justify-center px-4';
  modal.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onclick="closeBuilderShareModal()"></div>
    <div id="builderShareBox" class="relative glass rounded-3xl shadow-2xl w-full max-w-sm p-6 transform scale-95 opacity-0 transition-all duration-200 border border-slate-200 dark:border-slate-700">
      <button onclick="closeBuilderShareModal()" class="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors flex items-center justify-center">
        <i class="fa-solid fa-xmark text-sm"></i>
      </button>

      <!-- Back -->
      <button onclick="closeBuilderShareModal()" class="flex items-center gap-1.5 text-[11px] font-bold text-violet-500 hover:text-violet-700 mb-4 transition-colors">
        <i class="fa-solid fa-chevron-left text-[10px]"></i> Orqaga
      </button>

      <!-- Header -->
      <div class="flex items-center gap-3 mb-4">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/30 shrink-0">
          <i class="fa-solid fa-share-nodes text-base"></i>
        </div>
        <div>
          <h3 class="text-sm font-black text-slate-900 dark:text-white">Ro'yxatni ulashish</h3>
          <p class="text-[11px] text-slate-400">${_builderSelected.size} ta resurs tanlandi</p>
        </div>
      </div>

      <!-- Preview favicons -->
      <div class="flex items-center gap-1 mb-4 flex-wrap">
        ${[..._builderSelected.values()].slice(0,7).map(i=>{
          const enriched = _enrichFromCatalog(i);
          // logoUrl mavjud bo'lsa to'g'ridan-to'g'ri ko'rsat, aks holda favicon
          const domain = enriched.u ? (enriched.u.match(/^(?:https?:\/\/)?(?:www\.)?([^\/\?#]+)/)?.[1]||'') : '';
          const imgSrc = enriched.logoUrl || (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : '');
          return `<div class="w-8 h-8 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 shadow-sm">
            ${imgSrc
              ? `<img src="${imgSrc}" class="w-full h-full object-contain" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" loading="eager"><span class="hidden w-full h-full items-center justify-center text-slate-400 text-[10px] font-black">${(enriched.n||'?').slice(0,1).toUpperCase()}</span>`
              : `<span class="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-black bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-500/20 dark:to-fuchsia-500/20">${(enriched.n||'?').slice(0,1).toUpperCase()}</span>`
            }
          </div>`;
        }).join('')}
        ${_builderSelected.size > 7 ? `<span class="text-[11px] font-bold text-slate-400 ml-1">+${_builderSelected.size-7}</span>` : ''}
      </div>



      <!-- Form -->
      <div class="space-y-3 mb-4">
        <div>
          <label class="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Ro'yxat nomi</label>
          <input id="bsTitle" type="text" maxlength="40"
            placeholder="Masalan: Dev vositalarim 🚀"
            value="Mening tavsiyalarim"
            class="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Muallif <span class="font-normal normal-case">(ixtiyoriy)</span></label>
          <input id="bsAuthor" type="text" maxlength="30"
            placeholder="@telegram yoki ismingiz"
            class="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 text-slate-800 dark:text-slate-200 transition-all">
        </div>
      </div>

      <!-- Link output -->
      <div id="bsLinkWrap" class="hidden mb-4">
        <div class="flex items-center justify-between mb-1">
          <label class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tayyor havola</label>
          <span id="bsLinkBadge" class="text-[10px] font-bold text-emerald-500"></span>
        </div>
        <div class="flex gap-2 mb-2.5">
          <div class="flex-1 bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30 rounded-xl px-3 py-2.5 text-[11px] font-mono text-violet-700 dark:text-violet-300 truncate cursor-default select-text" id="bsLinkText"></div>
          <button onclick="copyBuilderLink()" id="bsCopyBtn"
            class="shrink-0 w-10 flex items-center justify-center bg-violet-600 hover:bg-violet-700 text-white rounded-xl transition-all active:scale-95">
            <i class="fa-solid fa-copy text-xs"></i>
          </button>
        </div>
        <!-- Ulashish tugmalari -->
        <div class="grid grid-cols-3 gap-1.5">
          <button onclick="shareVia('tg')" class="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#2AABEE]/10 hover:bg-[#2AABEE]/20 text-[#2AABEE] text-[11px] font-bold transition-all border border-[#2AABEE]/20 active:scale-95">
            <i class="fa-brands fa-telegram text-sm"></i> Telegram
          </button>
          <button onclick="shareVia('wa')" class="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] text-[11px] font-bold transition-all border border-[#25D366]/20 active:scale-95">
            <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp
          </button>
          <button onclick="shareVia('qr')" id="bsQrBtn" class="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 text-[11px] font-bold transition-all border border-slate-200 dark:border-slate-700 active:scale-95">
            <i class="fa-solid fa-qrcode text-sm"></i> QR kod
          </button>
        </div>
        <!-- QR panel -->
        <div id="bsQrWrap" class="hidden mt-2 items-center justify-center py-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700" style="display:none">
          <img id="bsQrImg" src="" class="rounded-lg" alt="QR kod" width="150" height="150">
        </div>
      </div>

      <!-- Buttons -->
      <div class="flex gap-2" id="bsBtnRow">
        <button onclick="generateBuilderLink()" id="bsGenBtn"
          class="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
          <i class="fa-solid fa-wand-magic-sparkles"></i> Havola yaratish
        </button>
        <button id="bsNativeBtn" onclick="nativeBuilderShare()" class="hidden shrink-0 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-500/20 hover:text-violet-600 transition-all items-center justify-center">
          <i class="fa-solid fa-share-nodes text-sm"></i>
        </button>
      </div>
    </div>`;

  document.body.appendChild(modal);
  setTimeout(()=>{
    document.getElementById('builderShareBox').classList.remove('scale-95','opacity-0');
    document.getElementById('builderShareBox').classList.add('scale-100','opacity-100');
    // History preview lz-img larni kuzatish
    if(typeof _imgObserver !== 'undefined' && _imgObserver){
      modal.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
    } else {
      modal.querySelectorAll('.lz-img').forEach(img => { if(img.dataset.src) img.src = img.dataset.src; });
    }
  },10);
  if(/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && navigator.share){
    const nb = document.getElementById('bsNativeBtn');
    nb.classList.remove('hidden'); nb.classList.add('flex');
  }
};

window.closeBuilderShareModal = function(){
  const m = document.getElementById('builderShareModal');
  if(!m) return;
  document.getElementById('builderShareBox').classList.add('scale-95','opacity-0');
  setTimeout(()=>m.remove(), 200);
};


function genShortCode(len){
  len = len||8;
  const ch='abcdefghijklmnopqrstuvwxyz0123456789';
  let s=''; for(let i=0;i<len;i++) s+=ch[Math.floor(Math.random()*ch.length)]; return s;
}

window.generateBuilderLink = async function(){
  const genBtn = document.getElementById('bsGenBtn');
  const title  = document.getElementById('bsTitle')?.value.trim() || "Mening tavsiyalarim";
  const author = document.getElementById('bsAuthor')?.value.trim() || '';
  if(genBtn){ genBtn.disabled=true; genBtn.innerHTML='<i class="fa-solid fa-spinner fa-spin mr-1"></i> Saqlanmoqda...'; }

  const items = [..._builderSelected.values()].map(i=>{
    const enriched = _enrichFromCatalog(i);
    return {
      n: enriched.n, u: enriched.u||'',
      ...(enriched.d?{d:enriched.d}:{}),
      ...(enriched.t&&enriched.t.length?{t:enriched.t}:{}),
      ...(enriched.isCustom?{c:1}:{}),
      ...(enriched.logoUrl?{logoUrl:enriched.logoUrl}:{}),
      ...(enriched.androidUrl?{androidUrl:enriched.androidUrl}:{}),
      ...(enriched.iosUrl?{iosUrl:enriched.iosUrl}:{})
    };
  });
  const data = {v:3, title, ...(author?{a:author}:{}), ...(window._bsFolder?{k:'folder'}:{}), items, ts:Date.now()};

  let shortCode=null;
  try{
    const code = genShortCode(8);
    const res = await fetch(SUPA_PROXY,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({path:'/rest/v1/shared_lists',method:'POST',body:{id:code,data:JSON.stringify(data),views:0}})
    });
    if(res.ok) shortCode=code;
  }catch(e){console.warn('[share]',e.message);}

  let url;
  if(shortCode){
    url='https://elink.uz/share-'+shortCode;
  } else {
    const enc=encodeShareList(data);
    if(!enc){showToast("Xato yuz berdi","fa-circle-xmark text-red-500");
      if(genBtn){genBtn.disabled=false;genBtn.innerHTML='<i class="fa-solid fa-wand-magic-sparkles"></i> Havola yaratish';} return;}
    url='https://elink.uz/#s='+enc;
  }
  window._bsUrl=url; window._bsTitle=title;

  // Tarixga saqlash
  _addShareToHistory({url, title, code: shortCode||null, ts: Date.now(), count: items.length});

  const wrap=document.getElementById('bsLinkWrap');
  const txt=document.getElementById('bsLinkText');
  if(wrap) wrap.classList.remove('hidden');
  if(txt)  txt.textContent=url;
  const badge=document.getElementById('bsLinkBadge');
  if(badge) badge.textContent = shortCode ? `✓ ${url.length} belgi` : '(offline)';
  if(genBtn){genBtn.disabled=false; genBtn.innerHTML='<i class="fa-solid fa-rotate-right mr-1"></i> Yangilash';}

  // Yaratilgandan keyin pastki tugmani "Nusxalash" ga o'zgartirish
  const btnRow = document.getElementById('bsBtnRow');
  if(btnRow){
    btnRow.innerHTML = `
      <button onclick="copyBuilderLink()" id="bsCopyMainBtn"
        class="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-lg shadow-violet-500/25 active:scale-[0.98]">
        <i class="fa-solid fa-copy"></i> Havolani nusxalash
      </button>
      <button id="bsNativeBtn2" onclick="nativeBuilderShare()" class="${/Mobi|Android|iPhone/i.test(navigator.userAgent)&&navigator.share?'flex':'hidden'} shrink-0 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-500/20 hover:text-violet-600 transition-all items-center justify-center">
        <i class="fa-solid fa-share-nodes text-sm"></i>
      </button>`;
  }


  if(/Mobi|Android|iPhone/i.test(navigator.userAgent)&&navigator.share){
    const nb=document.getElementById('bsNativeBtn');
    if(nb){nb.classList.remove('hidden');nb.classList.add('flex');}
  }
};
window.copyBuilderLink = async function(){
  const url = window._bsUrl;
  if(!url) return;
  try{ await navigator.clipboard.writeText(url); }
  catch(e){
    const t=document.createElement('input');t.value=url;
    document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t);
  }
  const btn = document.getElementById('bsCopyBtn');
  if(btn){ btn.innerHTML='<i class="fa-solid fa-check text-xs"></i>'; btn.classList.add('bg-emerald-500'); }
  showToast('Havola nusxalandi! 🎉', 'fa-link text-violet-400');
  setTimeout(()=>{
    const b = document.getElementById('bsCopyBtn');
    if(b){ b.innerHTML='<i class="fa-solid fa-copy text-xs"></i>'; b.classList.remove('bg-emerald-500'); }
  }, 2200);
};

window.nativeBuilderShare = async function(){
  if(!window._bsUrl){ generateBuilderLink(); }
  const url = window._bsUrl;
  const title = window._bsTitle || "Mening tavsiyalarim";
  try{ await navigator.share({ title: title + ' — E-Link UZ', text: `${_builderSelected.size} ta foydali resursni ko'ring!`, url }); }
  catch(e){}
};




window.shareVia = function(via){
  const url   = window._bsUrl;
  const title = window._bsTitle||"E-Link ro'yxati";
  if(!url){showToast('Avval havola yarating!','fa-circle-xmark text-amber-500');return;}
  if(via==='tg') window.open('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(title+' — E-Link UZ'),'_blank');
  else if(via==='wa') window.open('https://wa.me/?text='+encodeURIComponent(title+' — E-Link UZ\n'+url),'_blank');
  else if(via==='qr') toggleBuilderQr(url);
};

function toggleBuilderQr(url){
  const wrap = document.getElementById('bsQrWrap');
  const img  = document.getElementById('bsQrImg');
  const btn  = document.getElementById('bsQrBtn');
  if(!wrap) return;
  if(!wrap.classList.contains('hidden')){
    wrap.classList.add('hidden');
    if(btn) btn.classList.remove('bg-violet-100','dark:bg-violet-500/20','text-violet-600','dark:text-violet-400');
    return;
  }
  if(img) img.src='https://api.qrserver.com/v1/create-qr-code/?size=150x150&data='+encodeURIComponent(url)+'&color=6D28D9&bgcolor=FFFFFF&qzone=1&margin=8';
  wrap.classList.remove('hidden');
  wrap.style.display = 'flex';
  if(btn) btn.classList.add('bg-violet-100','dark:bg-violet-500/20','text-violet-600','dark:text-violet-400');
}


async function detectShareHash(){

  const pathMatch = location.pathname.match(/\/share-([a-z0-9]{4,16})\/?$/i);

  const hashLMatch = !pathMatch && location.hash.match(/^#l=([a-z0-9]{4,16})$/);

  const code = (pathMatch||hashLMatch)?.[1];
  if(code){

    if(pathMatch) history.replaceState(null,'', '/');
    else history.replaceState(null,'', location.pathname + location.search);


    try{ showListPage({title:'Yuklanmoqda...', items:[]}, code, 0); } catch(e){ console.error('[share] loading modal:', e.message); }

    try{
      const res = await fetch(SUPA_PROXY,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({path:'/rest/v1/shared_lists?id=eq.'+code+'&select=data,views,item_clicks',method:'GET'})
      });
      if(res.ok){
        const rows = await res.json();
        if(Array.isArray(rows)&&rows[0]){
          const _raw = rows[0].data;
          const data = typeof _raw === 'string' ? JSON.parse(_raw) : _raw;
          if(data&&Array.isArray(data.items)&&data.items.length){
            fetch(SUPA_PROXY,{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({path:'/rest/v1/rpc/increment_list_views',method:'POST',body:{p_id:code}})
            }).catch(()=>{});

            const existing = document.getElementById('importListModal');
            if(existing) existing.remove();
            data._clicks = (rows[0].item_clicks && typeof rows[0].item_clicks === 'object') ? rows[0].item_clicks : {};
            showListPage(data, code, (rows[0].views||0)+1);
            return;
          }
        }
      }
    }catch(e){console.error('[share] fetch/render:', e.message, e.stack);}

    const existing = document.getElementById('importListModal');
    if(existing) existing.remove();
    showToast("Ro'yxat topilmadi yoki muddati o'tgan","fa-circle-xmark text-red-500");
    return;
  }


  const hash = location.hash;
  if(!hash || hash.length < 3) return;
  history.replaceState(null,'', location.pathname + location.search);
  const fullMatch = hash.match(/^#s=(.+)/);
  if(!fullMatch) return;
  const data = decodeShareList(fullMatch[1]);
  if(!data||!Array.isArray(data.items)||!data.items.length) return;
  try{ showListPage(data, null, 0); } catch(e){ console.error('[share] hash modal:', e.message); }
}


// Ulashilgan ro'yxat ichidagi har bir resurs shu ro'yxat orqali necha marta ochilgani
function _slUsesHTML(n){
  return n > 0 ? `<span class="sl-uses" title="Shu ro'yxat orqali ${n} marta ochilgan"><i class="fa-solid fa-arrow-pointer" aria-hidden="true"></i> ${n} marta ochildi</span>` : '';
}
// Ro'yxatni shu brauzerda yaratgan odam (ulashgan ro'yxatlari tarixida bor) — sonlarni faqat u ko'radi
function _isMyShare(code){
  return !!code && _getShareHistory().some(h => h.code === code);
}
// Resurs ulashilgan ro'yxatdan (yoki undan saqlangan shaxsiy ro'yxatdan) ochildi: bir sessiyada bir marta,
// botlar va ro'yxat egasining o'zi sanalmaydi
function _slCount(code, idx, src){
  try{
    if(!/^[a-z0-9_-]{4,32}$/i.test(code || '') || !(idx >= 0 && idx < 500)) return;
    if(navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
    if(_isMyShare(code)) return;
    const key = 'slc:' + code + ':' + idx;
    if(sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    fetch(SUPA_PROXY, { method:'POST', headers:{'Content-Type':'application/json'}, keepalive:true,
      body: JSON.stringify({ path:'/rest/v1/rpc/increment_list_item_click', method:'POST', body:{ p_id: code, p_idx: idx | 0, p_src: src === 'saved' ? 'saved' : 'link' } }) }).catch(()=>{});
  }catch(e){}
}
window._slCount = _slCount;
// Ro'yxat papka qilib saqlandi: bir brauzerdan bir marta, egasining o'zi sanalmaydi
function _slSaved(code){
  try{
    if(!/^[a-z0-9_-]{4,32}$/i.test(code || '') || _isMyShare(code)) return;
    if(navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
    const key = 'sls:' + code;
    if(localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    fetch(SUPA_PROXY, { method:'POST', headers:{'Content-Type':'application/json'}, keepalive:true,
      body: JSON.stringify({ path:'/rest/v1/rpc/increment_list_saves', method:'POST', body:{ p_id: code } }) }).catch(()=>{});
  }catch(e){}
}

function showListPage(data, shortCode, viewCount){
  const existing = document.getElementById('importListModal');
  if(existing) existing.remove();
  const E = s => escHtml(unEnt(s == null ? '' : String(s)));
  const items    = (data.items||[]).map(_enrichFromCatalog);
  const loading  = !items.length && data.title === 'Yuklanmoqda...';
  const isFolder = data.k === 'folder';
  const title    = String(data.title||(isFolder ? 'Ulashilgan papka' : "Ulashilgan ro'yxat")).slice(0, 80);
  const author   = String(data.a||data.author||'').slice(0, 40);
  const ts       = data.ts ? new Date(data.ts).toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit',year:'numeric'}) : '';
  const shareUrl = shortCode ? `https://elink.uz/share-${shortCode}` : location.href;
  const urlA     = shareUrl.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  const safeUrl  = u => /^https?:\/\//i.test(String(u||'').trim()) ? String(u).trim() : '';
  const mine = new Set((Array.isArray(customApps) ? customApps : []).map(i=>(i.n||'').toLowerCase()));
  const savedFolder = shortCode && typeof myFolders !== 'undefined' ? myFolders.find(f => f.src === 'share-' + shortCode) : null;
  const clicks = (data._clicks && typeof data._clicks === 'object') ? data._clicks : {};
  const codeA = shortCode && /^[a-z0-9_-]{4,32}$/i.test(shortCode) ? shortCode : '';
  const isOwner = _isMyShare(codeA);   // "N marta ochildi" faqat ro'yxat egasiga
  const newCount = items.length;   // hammasi tanlanadi: sizda bor resurslar ham shu papkaga o'tkaziladi

  const modal = document.createElement('div');
  modal.id = 'importListModal';
  modal.className = 'fixed inset-0 z-[600] flex items-end sm:items-center justify-center sm:px-4';
  modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true'); modal.setAttribute('aria-labelledby','slTitle');
  modal.innerHTML = `
    <div class="absolute inset-0 bg-slate-900/75 backdrop-blur-md" onclick="closeImportModal()"></div>
    <div id="importListBox" class="sl-box relative glass w-full sm:rounded-3xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col transform translate-y-4 opacity-0 transition-all duration-200 overflow-hidden">

      <div class="sl-hero">
        <button onclick="closeImportModal()" class="sl-x" aria-label="Yopish"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        <div class="sl-hero-row">
          <div class="sl-hero-ic" aria-hidden="true"><i class="fa-solid ${isFolder ? 'fa-folder-open' : 'fa-list-check'}"></i></div>
          <div class="min-w-0">
            <p class="sl-kicker sl-dots"><span>${isFolder ? 'Sizga papka ulashildi' : "Sizga ro'yxat ulashildi"}</span>${author ? `<span>${E(author)}</span>` : ''}</p>
            <h2 id="slTitle" class="sl-title">${E(title)}</h2>
            <p class="sl-meta sl-dots">${loading ? '' : `<span>${items.length} ta resurs</span>`}${ts ? `<span>${ts}</span>` : ''}${viewCount ? `<span>${Number(viewCount)} marta ko'rilgan</span>` : ''}</p>
          </div>
        </div>
      </div>

      ${loading ? `<div class="sl-loading"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Ro'yxat yuklanmoqda...</div>` : `
      <ol class="sl-steps">
        <li><span class="sl-n">1</span><span><b>Ochish</b> — resursga o'tish uchun kartochkani bosing</span></li>
        <li><span class="sl-n">2</span><span><b>Saqlash</b> — keraklilarini belgilang va o'zingizga papka qilib oling</span></li>
      </ol>

      <div class="sl-lhead">
        <span>Resurslar <span class="sl-cnt">${items.length}</span></span>
        ${newCount ? `<label class="sl-all"><input type="checkbox" id="slAll" checked onchange="importToggleAll(this.checked)"> Hammasini tanlash</label>` : ''}
      </div>

      <div class="sl-list" id="importItemsList">
        ${items.map((item,idx)=>{
          const has = mine.has((item.n||'').toLowerCase());
          const t = Array.isArray(item.t) ? item.t : [];
          const openUrl = safeUrl(item.u) || safeUrl(item.androidUrl) || safeUrl(item.iosUrl);
          const domain = openUrl ? getDomain(openUrl) : '';
          return `<div class="sl-item ${has?'is-has':'is-on'}" data-idx="${idx}">
            <label class="sl-chk" title="${has ? "Sizda bor — saqlansa shu papkaga o'tadi" : 'Saqlash uchun belgilash'}">
              <input type="checkbox" class="import-chk" data-idx="${idx}" checked aria-label="${E(item.n)} — saqlash uchun belgilash">
              <span class="sl-tick" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
            </label>
            <div class="sl-logo card-logo-wrap">${iconHTML(item, 'w-full h-full object-contain')}</div>
            <div class="sl-body">
              <div class="sl-name">${E(item.n)}${has ? `<span class="sl-has"><i class="fa-solid fa-check" aria-hidden="true"></i> Sizda bor</span>` : ''}</div>
              ${item.d ? `<p class="sl-desc">${E(item.d)}</p>` : ''}
              <div class="sl-tags">
                ${domain ? `<span class="sl-dom">${E(domain)}</span>` : ''}
                ${isOwner ? _slUsesHTML(clicks[idx] | 0) : ''}
                ${t.includes('bepul') ? `<span class="badge-bepul">✓ Bepul</span>` : ''}
                ${t.includes('mobil') ? `<span class="badge-mob" title="Mobil ilova"><i class="fa-solid fa-mobile-screen-button text-[9px]" aria-hidden="true"></i></span>` : ''}
              </div>
            </div>
            ${openUrl ? `<a href="${escHtml(openUrl)}" target="_blank" rel="noopener noreferrer" class="sl-open"${codeA ? ` onclick="_slCount('${codeA}',${idx})"` : ''} aria-label="${E(item.n)} — ochish">Ochish <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
          </div>`;
        }).join('')}
      </div>

      <div class="sl-foot">
        ${savedFolder ? `<p class="sl-saved"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> <span>Bu ro'yxat <b>"${escHtml(savedFolder.name)}"</b> papkangizda saqlangan.</span>
          <button onclick="closeImportModal();setTimeout(()=>openMyFolder('${savedFolder.id}'),260)">Papkani ochish</button></p>` : ''}
        ${newCount ? `
        <div class="sl-save-row">
          <label class="sl-fname" title="Papka nomi">
            <i class="fa-solid fa-folder" aria-hidden="true"></i>
            <span class="sr-only">Papka nomi</span>
            <input id="slFolder" maxlength="40" value="${escHtml(savedFolder ? savedFolder.name : unEnt(title).slice(0,40))}" ${savedFolder?'disabled':''} placeholder="Papka nomi">
          </label>
          <button onclick="doImport()" id="doImportBtn" class="fd-btn fd-btn-main sl-save">
            <i class="fa-solid fa-folder-plus" aria-hidden="true"></i> <span id="doImportBtnTxt">Papka qilib saqlash</span>
          </button>
        </div>` : `<p class="sl-allhave"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Bu ro'yxatdagi hamma resurslar allaqachon shaxsiy ro'yxatingizda bor.</p>`}
        <div class="sl-share">
          <span class="sl-share-t">Boshqalarga yuborish:</span>
          <button onclick="copyImportUrl('${urlA}',this)" class="sl-sbtn sl-copy" aria-label="Havolani nusxalash"><i class="fa-solid fa-link" aria-hidden="true"></i><span>Havolani nusxalash</span></button>
          <button onclick="window.open('https://t.me/share/url?url='+encodeURIComponent('${urlA}'),'_blank','noopener')" class="sl-sbtn sl-tg" aria-label="Telegramda ulashish"><i class="fa-brands fa-telegram" aria-hidden="true"></i></button>
          <button onclick="window.open('https://wa.me/?text='+encodeURIComponent('${urlA}'),'_blank','noopener')" class="sl-sbtn sl-wa" aria-label="WhatsAppda ulashish"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i></button>
        </div>
      </div>`}
    </div>`;

  document.body.appendChild(modal);
  document.body.classList.add('sl-open-body');
  window._importData = {...data, items, _code: shortCode || null};
  requestAnimationFrame(()=> requestAnimationFrame(()=>{
    const box = document.getElementById('importListBox');
    if(box){box.classList.remove('translate-y-4','opacity-0');box.classList.add('translate-y-0','opacity-100');}
    if(typeof _imgObserver !== 'undefined' && _imgObserver){
      modal.querySelectorAll('.lz-img').forEach(img => _imgObserver.observe(img));
    } else {
      modal.querySelectorAll('.lz-img').forEach(img => { if(img.dataset.src) img.src = img.dataset.src; });
    }
  }));
  updateImportSelCount();
  modal.querySelectorAll('.import-chk').forEach(c=>c.addEventListener('change',updateImportSelCount));
  // Kartochkani bosish resursni ochadi (↗ tugmasi bilan bir xil); saqlash uchun tanlash — chapdagi belgi katagi
  const list = modal.querySelector('#importItemsList');
  if(list) list.addEventListener('click', e => {
    if(e.target.closest('a, label, input, button')) return;
    const card = e.target.closest('.sl-item'); if(!card) return;
    const a = card.querySelector('.sl-open'); if(a) a.click();
  });
  modal.addEventListener('keydown', e => { if(e.key === 'Escape') closeImportModal(); });
}


function showImportModal(data){ showListPage(data,null,0); }


window.copyImportUrl = async function(url, btn){
  try{ await navigator.clipboard.writeText(url); }
  catch(e){ const t=document.createElement('input');t.value=url;document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t); }
  showToast('Havola nusxalandi! 🎉','fa-link text-violet-400');
  if(btn && btn instanceof Element){
    const orig = btn.innerHTML;
    btn.innerHTML='<i class="fa-solid fa-check text-xs"></i>';
    btn.classList.add('bg-emerald-500');
    setTimeout(()=>{ btn.innerHTML=orig; btn.classList.remove('bg-emerald-500'); }, 2200);
  }
};

window.copyHistoryLink = async function(url, btn){
  try{ await navigator.clipboard.writeText(url); }
  catch(e){ const t=document.createElement('input');t.value=url;document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t); }
  showToast('Havola nusxalandi! 🎉','fa-link text-violet-400');
  if(btn){ btn.innerHTML='<i class="fa-solid fa-check text-[9px]"></i>'; setTimeout(()=>{ btn.innerHTML='<i class="fa-solid fa-copy text-[9px]"></i>'; },2000); }
};

window.reshareHistoryLink = function(url, title){
  if(!url) return;
  const tgUrl = 'https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent((title||"E-Link ro'yxati")+' — E-Link UZ');
  window.open(tgUrl,'_blank');
};


function updateImportSelCount(){
  const chks = [...document.querySelectorAll('.import-chk')];
  const free = chks.filter(c=>!c.disabled);
  const n = free.filter(c=>c.checked).length;
  chks.forEach(c => { const it = c.closest('.sl-item'); if(it && !c.disabled) it.classList.toggle('is-on', c.checked); });
  const all = document.getElementById('slAll');
  if(all){ all.checked = n === free.length && n > 0; all.indeterminate = n > 0 && n < free.length; }
  const btn = document.getElementById('doImportBtnTxt');
  if(btn) btn.textContent = n ? `${n} ta resursni papka qilib saqlash` : "Avval resurs belgilang";
  const b = document.getElementById('doImportBtn'); if(b) b.disabled = !n;
}

window.importToggleAll = function(val){
  document.querySelectorAll('.import-chk').forEach(c=>{ if(!c.disabled) c.checked=val; });
  updateImportSelCount();
};

window.closeImportModal = function(){
  const m = document.getElementById('importListModal');
  if(!m) return;
  const box = document.getElementById('importListBox');
  if(box){
    box.classList.remove('translate-y-0','opacity-100');
    box.classList.add('translate-y-4','opacity-0');
  }
  document.body.classList.remove('sl-open-body');
  setTimeout(()=>{ if(m.parentNode) m.remove(); }, 250);
};

window.doImport = function(){
  const data = window._importData;
  if(!data) return;
  const items = data.items||[];
  const chks  = document.querySelectorAll('.import-chk');
  const selected = [...chks].filter(c=>c.checked).map(c=>{ const it = items[+c.dataset.idx]; return it ? Object.assign({}, it, { _si: +c.dataset.idx }) : null; }).filter(Boolean);
  const slCode = data._code && /^[a-z0-9_-]{4,32}$/i.test(data._code) ? data._code : '';
  if(!selected.length){ showToast("Hech narsa tanlanmadi!", "fa-circle-xmark text-amber-500"); return; }

  // Papka: shu ro'yxatdan avval saqlangan bo'lsa — o'sha papka, aks holda yangi (nomi foydalanuvchi yozgani)
  const src = data._code ? 'share-' + data._code : null;
  let folder = src ? myFolders.find(f => f.src === src) : null;
  if(!folder){
    let name = cleanName(document.getElementById('slFolder')?.value || '') || cleanName(data.title || '') || "Ulashilgan ro'yxat";
    const base = name; let k = 2;
    while(myFolders.some(f => f.name.toLowerCase() === name.toLowerCase())) name = (base.slice(0, 36) + ' (' + (k++) + ')');
    folder = { id: _newFolderId(), name, ts: Date.now(), ...(src ? {src} : {}) };
    myFolders.push(folder); _saveFolders();
  }

  const safeUrl = u => /^https?:\/\//i.test(String(u||'').trim()) ? String(u).trim() : '';
  let added=0, skipped=0, moved=0;
  selected.forEach(item=>{
    const n = unEnt(item.n || '').trim().slice(0, 60);
    if(!n) return;
    // Sizda bor resurs — nusxa emas (nomi takrorlanmasin), shu papkaga o'tkaziladi: papkada ro'yxatdagi hammasi bo'ladi
    const own = customApps.find(a=>a.n.toLowerCase()===n.toLowerCase());
    if(own){
      if(slCode){ own.sl = slCode; own.si = item._si; }   // shaxsiy ro'yxatdan ochilsa ham shu ro'yxatga sanaladi
      if(own.f === folder.id){ skipped++; } else { own.f = folder.id; own.fn = folder.name; moved++; }
      return;
    }
    const t = (Array.isArray(item.t) ? item.t : []).filter(x => typeof x === 'string').slice(0, 8);
    const newApp = { n, u: safeUrl(item.u), d: unEnt(item.d||'').slice(0, 200), t, isCustom: true, f: folder.id, fn: folder.name };
    if(slCode){ newApp.sl = slCode; newApp.si = item._si; }
    const logo = safeUrl(item.logoUrl), aUrl = safeUrl(item.androidUrl || item.android), iUrl = safeUrl(item.iosUrl || item.ios);
    if(logo) newApp.logoUrl = logo;
    if(aUrl) newApp.androidUrl = aUrl;
    if(iUrl) newApp.iosUrl = iUrl;
    if(!newApp.u && !aUrl && !iUrl) return;
    customApps.push(newApp);
    added++;
  });
  if(!added && !moved){
    // Yangi papka bo'sh qolmasin
    if(!customApps.some(a => a.f === folder.id)){ myFolders = myFolders.filter(f => f.id !== folder.id); _saveFolders(); }
    showToast(skipped ? "Tanlangan resurslar allaqachon shu papkada bor" : "Hech narsa qo'shilmadi", "fa-circle-info text-blue-500");
    return;
  }
  _saveCustomApps();
  if(slCode) _slSaved(slCode);

  window.closeImportModal();
  setTimeout(()=>{
    const parts = [added ? `${added} ta qo'shildi` : '', moved ? `${moved} tasi sizda bor edi — papkaga o'tkazildi` : ''].filter(Boolean).join(', ');
    showToast(`🎉 "${folder.name}" papkasi: ${added + moved + skipped} ta resurs (${parts})`, 'fa-circle-check text-emerald-400');
    openMyFolder(folder.id);
    renderNav();
  }, 280);
};



detectShareHash();


(function initOnboarding(){
  if(localStorage.getItem('lh_onboarded')) return;
  if(location.hash && location.hash.startsWith('#import')) return;
  if(new URLSearchParams(location.search).get('list')) return;

  /* Oq SVG ikonalar — fa-solid Font Awesome */
  const _obi = (fa) => `<i class="fa-solid ${fa} text-white text-xl"></i>`;
  const STEPS = [
    {
      id:0, iconFA:'fa-link',
      title:"eLink ga\nxush kelibsiz!",
      subtitle:"O'zbekistonning eng katta onlayn resurslar katalogi. 3000+ foydali sayt va ilova — bitta joyda.",
      feats:[
        {faIco:'fa-layer-group',     bg:'from-violet-500 to-fuchsia-500', title:'3000+ resurs katalogi',     desc:"Ta'lim, davlat xizmatlari, AI vositalar va yana ko'plab sohalar"},
        {faIco:'fa-magnifying-glass',bg:'from-violet-400 to-purple-600',  title:'Tez va aqlli qidiruv',      desc:"Kategoriya bo'yicha yoki barcha resurslardan bir zumda toping"},
        {faIco:'fa-moon',            bg:'from-slate-600 to-slate-900',    title:'Qulay interfeys',           desc:"Tungi rejim, mobil va kompyuter uchun optimallashtirilgan"}
      ]
    },
    {
      id:1, iconFA:'fa-thumbtack',
      title:"Shaxsiy linklar\nqo'shing va saqlang",
      subtitle:"O'zingizning sevimli saytlaringizni qo'shing — istalgan vaqt 1 klik bilan kiring.",
      feats:[
        {faIco:'fa-plus',        bg:'from-sky-500 to-cyan-500',    title:"Har qanday saytni qo'shing", desc:"O'z shaxsiy resurslaringizni katalogga qo'shing va boshqaring"},
        {faIco:'fa-heart',       bg:'from-rose-500 to-pink-500',   title:"Sevimlilar ro'yxati",        desc:"Tez-tez foydalanayotgan resurslarni ♥ bilan belgilang"},
        {faIco:'fa-cloud',       bg:'from-blue-500 to-indigo-600', title:'Bulutda sinxronlanadi',      desc:"Ro'yxatingiz barcha qurilmalaringizda avtomatik saqlanadi"}
      ]
    },
    {
      id:2, iconFA:'fa-share-nodes',
      title:"Ro'yxat tuzing\nva ulashing",
      subtitle:"Telegram kanal yoki guruhingiz uchun foydali resurslar to'plamini tuzing va bitta qisqa URL orqali ulashing.",
      feats:[
        {faIco:'fa-rectangle-list', bg:'from-emerald-500 to-teal-600', title:"Maxsus to'plam yarating",   desc:"Kerakli resurslarni tanlang, sarlavha bering va kutubxona hosil qiling"},
        {faIco:'fa-link',           bg:'from-teal-500 to-cyan-600',    title:"1 ta qisqa URL",            desc:"Bir marta ulashing — barcha a'zolar tezda foydalansin"},
        {faIco:'fa-paper-plane',    bg:'from-cyan-500 to-blue-600',    title:"Telegram / WhatsApp orqali",desc:"Havola orqali do'stlar to'plamingizni bir bosishda import qilsin"}
      ]
    }
  ];

  let step=0;

  function render(dir){
    const s=STEPS[step];
    const box=document.getElementById('onboardBox');
    box.className=box.className.replace(/ob-step-\d/g,'').trim()+' ob-step-'+s.id;


    document.getElementById('obDots').innerHTML=
      STEPS.map((_,i)=>`<div class="ob-dot${i===step?' active':''}"></div>`).join('');


      let pb=box.querySelector('.ob-progress');
    if(!pb){pb=document.createElement('div');pb.className='ob-progress';box.querySelector('.ob-header').appendChild(pb);}
    pb.style.width=((step+1)/STEPS.length*100)+'%';

    const cls=dir>=0?'ob-slide-in':'ob-slide-in-left';
    const anim=el=>{el.classList.remove('ob-slide-in','ob-slide-in-left');void el.offsetWidth;el.classList.add(cls);};

    const ico=document.getElementById('obIcon');
    ico.innerHTML=`<i class="fa-solid ${s.iconFA} text-white text-2xl"></i>`; anim(ico);

    const ttl=document.getElementById('obTitle');
    const T=window.elinkT||(x=>x);   // /ru/, /en/ sahifalarida tarjima (i18n.js)
    ttl.innerHTML=T(s.title).replace('\n','<br>'); anim(ttl);

    const sub=document.getElementById('obSubtitle');
    sub.textContent=s.subtitle; anim(sub);

    const body=document.getElementById('obBody');
    body.innerHTML=s.feats.map((f,i)=>`
      <div class="ob-feat" style="animation-delay:${i*0.06}s">
        <div class="ob-feat-ico bg-gradient-to-br ${f.bg} flex items-center justify-center"><i class="fa-solid ${f.faIco} text-white text-base"></i></div>
        <div class="min-w-0">
          <p class="text-sm font-black text-slate-800 dark:text-white leading-snug">${f.title}</p>
          <p class="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">${f.desc}</p>
        </div>
      </div>`).join('');
    anim(body);

    const back=document.getElementById('obBack');
    back.classList.toggle('opacity-0',step===0);
    back.classList.toggle('pointer-events-none',step===0);

    document.getElementById('obNextTxt').textContent=step===STEPS.length-1?'Boshlash':'Davom etish';
    document.getElementById('obNextIco').className=step===STEPS.length-1?'fa-solid fa-rocket text-sm':'fa-solid fa-arrow-right text-sm';
  }

  window.obStep=function(dir){
    if(dir>0&&step<STEPS.length-1){step++;render(dir);}
    else if(dir<0&&step>0){step--;render(dir);}
    else if(dir>0&&step===STEPS.length-1){closeOnboard();}
  };

  window.closeOnboard=function(){
    localStorage.setItem('lh_onboarded','1');
    const modal=document.getElementById('onboardModal');
    const box=document.getElementById('onboardBox');
    box.style.transform='translateY(16px) scale(0.97)';
    box.style.opacity='0';
    setTimeout(()=>{modal.classList.add('hidden');modal.classList.remove('flex');enterAtmosphere();},300);
  };

  // Intro tugagach: sahifa yumshoq yorug'lik to'lqini bilan "ochiladi" — yangi muhitga kirgandek
  function enterAtmosphere(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glow=document.createElement('div');
    glow.className='el-glow';
    document.body.appendChild(glow);
    document.body.classList.add('el-enter');
    const cards=[...document.querySelectorAll('#mainContent .card, #mainContent [data-card], #mainContent article')].slice(0,18);
    cards.forEach((c,i)=>{c.style.animationDelay=(0.25+i*0.035)+'s';c.classList.add('el-rise');});
    setTimeout(()=>{glow.remove();document.body.classList.remove('el-enter');
      cards.forEach(c=>{c.classList.remove('el-rise');c.style.animationDelay='';});},1800);
  }

  document.addEventListener('keydown',e=>{
    const modal=document.getElementById('onboardModal');
    if(modal?.classList.contains('hidden')) return;
    if(e.key==='ArrowRight'||e.key==='Enter') obStep(1);
    if(e.key==='ArrowLeft') obStep(-1);
    if(e.key==='Escape') closeOnboard();
  });

  // Swipe
  let _tx=null;
  document.getElementById('onboardBox')?.addEventListener('touchstart',e=>{_tx=e.touches[0].clientX;},{passive:true});
  document.getElementById('onboardBox')?.addEventListener('touchend',e=>{
    if(_tx===null) return;
    const dx=e.changedTouches[0].clientX-_tx;
    if(Math.abs(dx)>50) obStep(dx<0?1:-1);
    _tx=null;
  });

  setTimeout(()=>{
    const modal=document.getElementById('onboardModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    render(1);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const box=document.getElementById('onboardBox');
      box.style.transform='translateY(0)';
      box.style.opacity='1';
    }));
  },900);
})();