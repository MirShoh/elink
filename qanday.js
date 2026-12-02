// "Qanday qilinadi?" — vazifa qo'llanmalari: qanday/<slug>.md  →  /qanday/<slug>/
//
// Fayl tuzilishi (namuna: qanday/_namuna.md):
//   ---                                  ← sarlavha qismi (frontmatter)
//   title: Biometrik pasport olish
//   description: Google uchun 1–2 gaplik tavsif (150–160 belgi)
//   cluster: Shaxsiy hujjatlar           ← /qanday/ sahifasidagi guruh
//   short: Qisqa javob (2–3 gap)          ← sahifa tepasidagi "Qisqa javob" bloki
//   price: ...                            ← ixtiyoriy
//   duration: ...                         ← ixtiyoriy
//   where: ...                            ← ixtiyoriy (onlayn / markaz)
//   checked: 2026-11-27                   ← oxirgi tekshiruv sanasi
//   draft: true                           ← true = qoralama: Google'ga ko'rsatilmaydi, ro'yxatlarda yo'q
//   related: [slug-1, slug-2]
//   sources:
//     - Nomi | https://rasmiy.manba
//   ---
//   Markdown matn. ## sarlavhalar, ro'yxatlar, jadvallar.
//   "## Qadamma-qadam" ichidagi raqamli ro'yxat → Google uchun HowTo qadamlari.
//   "## Tez-tez beriladigan savollar" ichidagi "### Savol" + javob → FAQ.
//   [[My.gov.uz]] → katalogdagi resursga tugma;  [[OneID|https://id.egov.uz/]] → istalgan saytga tugma.
'use strict';
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

marked.setOptions({ mangle: false, headerIds: false });

function parseFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  let listKey = null;
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { meta[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === '') { meta[k] = []; listKey = k; continue; }
    listKey = null;
    if (/^\[.*\]$/.test(v)) meta[k] = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    else if (v === 'true' || v === 'false') meta[k] = v === 'true';
    else meta[k] = v.replace(/^["']|["']$/g, '');
  }
  return { meta, body: m[2] };
}

// Qidiruv uchun matnni bir xil ko'rinishga keltirish (brauzerdagi HUB_JS dagi norm() bilan bir xil bo'lishi shart)
const CYR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l',
  'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh',
  'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
const norm = s => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] || c)
  .replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const textOf = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// HowTo qadamlari va FAQ ni markdown tokenlaridan ajratib olish
function extractStructured(body) {
  const tokens = marked.lexer(body);
  const steps = [], faq = [];
  let section = '', q = null;
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) { section = t.text.toLowerCase(); q = null; continue; }
    if (/^(qadamma-qadam|пошагово|step by step)/.test(section) && t.type === 'list' && t.ordered) {
      t.items.forEach(it => steps.push(textOf(marked.parseInline(it.text.split('\n')[0]))));
    }
    if (/^(tez-tez|частые вопросы|faq)/.test(section)) {
      if (t.type === 'heading' && t.depth === 3) { q = { q: textOf(marked.parseInline(t.text)), a: '' }; faq.push(q); }
      else if (q && t.raw.trim()) q.a += (q.a ? ' ' : '') + textOf(marked.parse(t.raw));
    }
  }
  return { steps: steps.map(s => s.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1')), faq };
}

// Bazaviy hisoblash miqdori (BHM). O'zgarganda faqat shu yerni yangilang — narxlar va kalkulyator shundan hisoblanadi.
const BHM = { value: 440000, since: '2026-09-01' };
const som = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
// "~0,8 BHM", "≈1 BHM", "≈ 35% BHM" → taxminiy so'm; son bo'lmasa (masalan "BHM ning kichik ulushi") → null
function bhmToSom(price) {
  const m = /(\d+(?:[.,]\d+)?)\s*(%)?\s*BHM/i.exec(price || '');
  if (!m) return null;
  const k = parseFloat(m[1].replace(',', '.')) / (m[2] ? 100 : 1);
  return k > 0 && k < 10000 ? BHM.value * k : null;
}

// Chop etiladigan ro'yxat uchun: "Kerakli narsalar" va "Qadamma-qadam" bandlari oddiy matn sifatida
function extractLists(body) {
  const tokens = marked.lexer(body.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1'));
  const need = [], steps = [];
  let section = '';
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) { section = t.text.toLowerCase().replace(/[ʻʼ‘’`]/g, "'"); continue; }
    if (t.type !== 'list') continue;
    const items = t.items.map(it => textOf(marked.parseInline(it.text.split('\n')[0])));
    if (/^(kerakli|что понадобится|what you need)/.test(section) && !need.length) need.push(...items);
    if (/^(qadamma-qadam|пошагово|step by step)/.test(section) && !steps.length) steps.push(...items);
  }
  return { need, steps };
}

// Ayrim qo'llanmalar ostida mos kalkulyatorga havola
const CALC_FOR = { 'ish-stajini-tekshirish': 'staj', 'pensiyaga-chiqish': 'staj', 'kredit-tarixini-tekshirish': 'kredit' };
const CALC_NAMES = { bhm: "BHM → so'm kalkulyatori", staj: 'Ish stajini hisoblash', kredit: "Kredit bo'yicha oylik to'lov" };

// lang: 'uz' (qanday/*.md) yoki 'ru' / 'en' (qanday/ru/*.md, qanday/en/*.md — o'sha nomli tarjimalar).
// Ruscha/inglizcha sahifalar o'sha shablondan quriladi, interfeys matnlari i18n/guides-ui.json bo'yicha almashtiriladi.
function build({ staticDir, site, esc, layout: layoutUz, catalogByName, catLinks, favicon, lang = 'uz' }) {
  const I = require('./i18n');
  const PFX = I.PREFIX[lang];
  const L = html => I.localizeGuide(html, lang, staticDir);
  const layout = o => {
    const p = String(o.canonical || '').replace(site, '');
    const alt = Object.fromEntries(I.LANGS.map(l => [l, I.PREFIX[l] + p]));
    const jsonld = lang === 'uz' ? o.jsonld : JSON.parse(L(JSON.stringify(o.jsonld)));
    return layoutUz(Object.assign({}, o, { lang, alt, title: L(o.title), description: L(o.description), body: L(o.body), crumbs: L(o.crumbs),
      canonical: lang === 'uz' ? o.canonical : site + PFX + p, jsonld }));
  };
  const dir = path.join(staticDir, 'qanday', lang === 'uz' ? '' : lang);
  if (!fs.existsSync(dir)) return { pages: new Map(), published: [], drafts: [], json: '[]', jsonAll: '[]' };

  const tasks = fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_') && (lang === 'uz' || fs.existsSync(path.join(staticDir, 'qanday', f))))
    .map(f => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { slug: f.replace(/\.md$/, ''), meta, body };
    })
    .filter(t => t.meta.title);
  const bySlug = new Map(tasks.map(t => [t.slug, t]));
  const CLUSTER_ICONS = {
    'Shaxsiy hujjatlar': 'fa-id-card', 'Raqamli kirish': 'fa-fingerprint', 'Soliq va biznes': 'fa-receipt', "Ta'lim": 'fa-graduation-cap',
    "Moliya va to'lovlar": 'fa-credit-card', 'Transport': 'fa-car', 'Ish va pensiya': 'fa-briefcase', "Sog'liq": 'fa-heart-pulse',
    'Xorij va migratsiya': 'fa-plane', 'Ijtimoiy yordam': 'fa-hand-holding-heart',
  };
  const pages = new Map();

  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
  const button = (name, url) => {
    const u = /^https?:\/\//.test(url || '') ? url : '';
    return u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener"><img src="${favicon(hostOf(u))}" alt="" width="24" height="24" loading="lazy">${esc(name)}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : esc(name);
  };

  // Bo'lim turini sarlavhasidan aniqlaymiz → har biriga mos ko'rinish va belgi
  const KINDS = [
    [/^qadamma-qadam|^пошагово|^step by step/, 'steps', 'fa-list-ol'], [/^kerakli|^что понадобится|^what you need/, 'need', 'fa-clipboard-check'],
    [/^ko'p uchraydigan xatolar|^xatolar|^частые ошибки|^common mistakes/, 'warns', 'fa-triangle-exclamation'],
    [/^tez-tez|^savol|^частые вопросы|^faq/, 'faq', 'fa-circle-question'], [/^kimga kerak|^кому нужно|^who needs/, 'prose', 'fa-user-check'],
    [/^narx|^стоимость|^цена|^price|^cost/, 'prose', 'fa-coins'], [/^amal qilish|^срок действия|^validity/, 'prose', 'fa-calendar-days'],
    [/^akkaunt|^tasdiq|^подтвержд|^verif/, 'prose', 'fa-shield-halved'],
  ];
  const kindOf = title => {
    const t = title.toLowerCase().replace(/[ʻʼ‘’`]/g, "'");
    for (const [re, kind, icon] of KINDS) if (re.test(t)) return { kind, icon };
    return { kind: 'prose', icon: 'fa-file-lines' };
  };
  const idOf = title => norm(title).replace(/ /g, '-') || 'bolim';   // kirill sarlavhalar ham lotin manzilga
  const parse = tokens => { const t = tokens.slice(); t.links = {}; return marked.parser(t); };

  function renderSections(md, slug) {
    const tokens = marked.lexer(md);
    const sections = [];
    let cur = { title: '', tokens: [] };
    for (const tk of tokens) {
      if (tk.type === 'heading' && tk.depth === 2) { if (cur.title || cur.tokens.length) sections.push(cur); cur = { title: tk.text, tokens: [] }; }
      else cur.tokens.push(tk);
    }
    sections.push(cur);
    const toc = [];
    const html = sections.map(sec => {
      if (!sec.title) return parse(sec.tokens);
      const { kind, icon } = kindOf(sec.title);
      const id = idOf(sec.title);
      toc.push({ id, title: sec.title });
      let inner;
      if (kind === 'steps' || kind === 'need' || kind === 'warns') {
        const listIdx = sec.tokens.findIndex(tk => tk.type === 'list');
        const list = sec.tokens[listIdx];
        const before = listIdx > 0 ? parse(sec.tokens.slice(0, listIdx)) : '';
        const after = listIdx >= 0 ? parse(sec.tokens.slice(listIdx + 1)) : parse(sec.tokens);
        let items = '';
        if (list) {
          const itemHtml = it => parse(it.tokens.length ? it.tokens : [{ type: 'paragraph', text: it.text, tokens: marked.lexer(it.text)[0]?.tokens || [] }]);
          if (kind === 'steps') items = `<p class="st-progress" hidden><span class="need-bar" aria-hidden="true"><i></i></span><span aria-live="polite"></span><button type="button" class="st-reset" hidden><i class="fa-solid fa-rotate-left" aria-hidden="true"></i>Qaytadan</button></p>
<ol class="steps" data-key="steps:${esc(slug)}">${list.items.map((it, i) => `<li><div class="st">${itemHtml(it)}<button type="button" class="st-done" data-i="${i}" aria-pressed="false"><i class="fa-solid fa-check" aria-hidden="true"></i><span>Bajardim</span></button></div></li>`).join('')}</ol>`;
          if (kind === 'warns') items = `<ul class="warns">${list.items.map(it => `<li><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><div>${itemHtml(it)}</div></li>`).join('')}</ul>`;
          if (kind === 'need') items = `<ul class="need" data-key="need:${esc(slug)}">${list.items.map((it, i) =>
            `<li><label class="card"><input type="checkbox" data-i="${i}"><span class="tx">${marked.parseInline(it.text)}</span></label></li>`).join('')}</ul>
<p class="need-progress"><span class="need-bar" aria-hidden="true"><i></i></span><span aria-live="polite"></span></p>`;
        }
        inner = before + items + after;
      } else if (kind === 'faq') {
        const qs = []; let q = null; const lead = [];
        for (const tk of sec.tokens) {
          if (tk.type === 'heading' && tk.depth === 3) { q = { q: tk.text, tokens: [] }; qs.push(q); }
          else if (q) q.tokens.push(tk); else lead.push(tk);
        }
        inner = parse(lead) + qs.map((x, i) => `<details class="faq card"${i === 0 ? ' open' : ''}><summary>${marked.parseInline(x.q)}</summary><div class="a">${parse(x.tokens)}</div></details>`).join('');
      } else inner = parse(sec.tokens);
      return `<section id="${id}"><h2><span class="ic-box" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>${esc(sec.title)}</h2>${inner}</section>`;
    }).join('\n');
    return { html, toc };
  }

  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  // 180 kundan ko'p tekshirilmagan qo'llanma sahifasida ogohlantirish chiqadi (server qayta ishga tushganda yangilanadi)
  const staleDays = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? Math.floor((Date.now() - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 864e5) : 0; };
  const uzDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${+m[3]}-${MONTHS[+m[2] - 1]}, ${m[1]}` : (d || ''); };

  // Sahifadagi kichik skript: mundarijada joriy bo'limni belgilash, "kerakli narsalar" belgilarini eslab qolish, fikr-mulohaza
  const PAGE_JS = `
(function(){
  var toc=[].slice.call(document.querySelectorAll('.toc a'));
  if('IntersectionObserver' in window&&toc.length){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){
    toc.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)});}})},{rootMargin:'-80px 0px -70% 0px'});
    document.querySelectorAll('.guide section[id]').forEach(function(s){io.observe(s)});}
  document.querySelectorAll('.need').forEach(function(ul){
    var key=ul.dataset.key,box=[].slice.call(ul.querySelectorAll('input')),p=ul.nextElementSibling,out=p.lastElementChild,bar=p.querySelector('.need-bar i'),saved=[];
    try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){}
    box.forEach(function(b){b.checked=saved.indexOf(+b.dataset.i)>-1});
    function upd(){var on=box.filter(function(b){return b.checked});
      out.textContent=on.length===box.length?'Hammasi tayyor — qadamlarga o\\'tishingiz mumkin':on.length+' / '+box.length+' tayyor';bar.style.width=(box.length?on.length/box.length*100:0)+'%';
      try{localStorage.setItem(key,JSON.stringify(on.map(function(b){return +b.dataset.i})))}catch(e){}}
    ul.addEventListener('change',upd);upd();});
  document.querySelectorAll('ol.steps[data-key]').forEach(function(ol){
    var key=ol.dataset.key,lis=[].slice.call(ol.children),p=ol.previousElementSibling,out=p.children[1],bar=p.querySelector('.need-bar i'),rs=p.querySelector('.st-reset'),saved=[];
    try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){}
    function set(li,on){li.classList.toggle('done',on);var b=li.querySelector('.st-done');b.setAttribute('aria-pressed',on?'true':'false');b.lastElementChild.textContent=on?'Bajarildi':'Bajardim'}
    lis.forEach(function(li,i){set(li,saved.indexOf(i)>-1)});
    function upd(save){var on=[];lis.forEach(function(li,i){if(li.classList.contains('done'))on.push(i)});
      var next=lis.filter(function(li){return !li.classList.contains('done')})[0];lis.forEach(function(li){li.classList.toggle('next',li===next&&on.length>0)});
      p.hidden=!on.length;rs.hidden=!on.length;bar.style.width=(on.length/lis.length*100)+'%';
      out.textContent=on.length===lis.length?'Barcha qadamlar bajarildi — tabriklaymiz!':on.length+' / '+lis.length+' qadam bajarildi';
      if(save)try{on.length?localStorage.setItem(key,JSON.stringify(on)):localStorage.removeItem(key)}catch(e){}}
    ol.addEventListener('click',function(e){var b=e.target.closest('.st-done');if(!b)return;var li=b.closest('li');set(li,!li.classList.contains('done'));upd(true)});
    rs.addEventListener('click',function(){lis.forEach(function(li){set(li,false)});upd(true)});
    upd(false);});
  // Ko'rishlar soni: katalogdagi "clicks" hisoblagichi, nomi "qanday/<slug>". Bir sessiyada bir marta qo'shiladi.
  var vw=document.getElementById('gViews');
  if(vw){var vk='elink_v_'+vw.dataset.name,seen=false;try{seen=sessionStorage.getItem(vk)==='1'}catch(e){}
    var show=function(n){if(typeof n==='number'&&n>0){vw.lastElementChild.textContent=n.toLocaleString('ru-RU').replace(/\\u00a0/g,' ')+' marta ko\\'rilgan';vw.hidden=false}};
    var sp=function(b){return fetch('/api/supabase',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.ok?r.json():null})};
    (seen?sp({path:'/rest/v1/clicks?select=count&name=eq.'+encodeURIComponent(vw.dataset.name),method:'GET'}).then(function(r){return r&&r[0]?r[0].count:null})
         :sp({path:'/rest/v1/rpc/increment_click',method:'POST',body:{p_name:vw.dataset.name}}).then(function(n){try{sessionStorage.setItem(vk,'1')}catch(e){}return n}))
      .then(show).catch(function(){});}
  var url=location.href.split('?')[0].split('#')[0],ttl=document.querySelector('h1').textContent;
  var sh=document.getElementById('gShare');
  if(sh)sh.addEventListener('click',function(){
    if(navigator.share){navigator.share({title:ttl,url:url}).catch(function(){});return}
    var done=function(){var s=sh.lastElementChild,o=s.textContent;s.textContent='Havola nusxalandi';setTimeout(function(){s.textContent=o},1800)};
    if(navigator.clipboard)navigator.clipboard.writeText(url).then(done,function(){prompt('Havolani nusxalang:',url)});else prompt('Havolani nusxalang:',url);});
  var tg=document.getElementById('gTg');if(tg)tg.href='https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(ttl);
  // QR kod oynasi: rasm faqat ochilganda yuklanadi; PNG qilib yuklab olish mumkin
  var qb=document.getElementById('gQr'),qd=document.getElementById('qrDlg');
  if(qb&&qd){var qi=qd.querySelector('img');
    qb.addEventListener('click',function(){if(!qi.getAttribute('src'))qi.src=qi.dataset.src;if(qd.showModal)qd.showModal();else qd.setAttribute('open','')});
    qd.addEventListener('click',function(e){if(e.target===qd||e.target.closest('[data-close]'))qd.close?qd.close():qd.removeAttribute('open')});
    qd.querySelector('[data-png]').addEventListener('click',function(){var im=new Image();im.onload=function(){
      var c=document.createElement('canvas');c.width=c.height=1024;var x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(im,0,0,1024,1024);
      c.toBlob(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=qd.dataset.file;document.body.appendChild(a);a.click();
        setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)},'image/png')};im.src=qi.dataset.src;});}
  var pr=document.getElementById('gPrint');if(pr)pr.addEventListener('click',function(){
    [].forEach.call(document.querySelectorAll('details.faq'),function(d){d.open=true});window.print()});
  var fb=document.getElementById('fb');
  if(fb)fb.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    fetch('/api/supabase',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:'/rest/v1/reports',method:'POST',
      body:{site_name:fb.dataset.name,site_url:location.href.split('?')[0].split('#')[0],reason:b.dataset.r}})}).catch(function(){});
    fb.innerHTML='<span><i class="fa-solid fa-circle-check" style="color:var(--ok);margin-right:8px"></i>Rahmat! Fikringiz qabul qilindi.</span>';});
})();`;

  // Bir varaqli chop etiladigan ro'yxat: /qanday/<slug>/royxat/ (A4, oq-qora, QR bilan; "PDF sifatida saqlash" ham shu)
  function printSheet(t, url, lists, facts, priceSom) {
    const m = t.meta;
    const box = s => `<li><span class="bx" aria-hidden="true"></span><span>${esc(s)}</span></li>`;
    return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(m.title)} — ro'yxat | eLink.uz</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${url}">
<style>
*{box-sizing:border-box}body{margin:0;background:#eef0f5;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#0f172a}
.bar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:14px}
.bar a,.bar button{font:inherit;font-size:14px;font-weight:700;border-radius:999px;padding:9px 18px;cursor:pointer;text-decoration:none;border:1px solid #cbd5e1;background:#fff;color:#334155}
.bar .pri{background:#7c3aed;border-color:#7c3aed;color:#fff}
.sheet{width:210mm;min-height:297mm;margin:0 auto 24px;background:#fff;padding:16mm 16mm 12mm;box-shadow:0 8px 30px rgba(15,23,42,.12);display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;border-bottom:2px solid #0f172a;padding-bottom:10px}
.brand{font-weight:900;font-size:13px;letter-spacing:.04em;color:#7c3aed}h1{font-size:23px;line-height:1.2;margin:4px 0 0}
.qr{text-align:center;flex:none}.qr img{width:30mm;height:30mm;display:block}.qr small{font-size:9px;color:#475569}
.facts{display:flex;flex-wrap:wrap;gap:6px 18px;margin:10px 0 4px;font-size:13px}.facts b{font-weight:800}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;margin:16px 0 8px}
ul,ol{margin:0;padding:0;list-style:none}ul li{display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-bottom:1px dashed #cbd5e1}
.bx{flex:none;width:15px;height:15px;border:1.6px solid #0f172a;border-radius:3px;margin-top:3px}
ol{counter-reset:s}ol li{counter-increment:s;display:flex;gap:10px;padding:5px 0}ol li::before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;border:1.6px solid #0f172a;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}
.notes{margin-top:16px;flex:1;min-height:30mm;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;font-size:12px;color:#64748b}
footer{margin-top:12px;font-size:10.5px;color:#475569;display:flex;justify-content:space-between;gap:12px}
@media (max-width:820px){.sheet{width:auto;min-height:0;margin:0 10px 20px;padding:20px}}
@media print{@page{size:A4;margin:0}body{background:#fff}.bar{display:none}.sheet{margin:0;box-shadow:none;width:210mm;min-height:297mm}}
</style></head><body>
<div class="bar"><button type="button" class="pri" onclick="window.print()">Chop etish / PDF saqlash</button><a href="/qanday/${t.slug}/">Qo'llanmaga qaytish</a></div>
<main class="sheet">
<header><div><div class="brand">ELINK.UZ · QANDAY QILINADI?</div><h1>${esc(m.title)}</h1></div>
<div class="qr"><img src="/qr.svg?u=${encodeURIComponent(url)}" alt="QR kod"><small>Batafsil — skanerlang</small></div></header>
${facts.length ? `<div class="facts">${facts.map(([, k, v]) => `<span><b>${k}:</b> ${esc(v)}${k === 'Narxi' && priceSom ? ` (≈ ${som(priceSom)})` : ''}</span>`).join('')}</div>` : ''}
${lists.need.length ? `<h2>Kerakli hujjatlar va narsalar</h2><ul>${lists.need.map(box).join('')}</ul>` : ''}
${lists.steps.length ? `<h2>Qadamlar</h2><ol>${lists.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>` : ''}
<div class="notes">Eslatmalar:</div>
<footer><span>${m.checked ? `Tekshirilgan: ${esc(uzDate(m.checked))}. ` : ''}Narx va talablar o'zgarishi mumkin — rasmiy saytda tekshiring.</span><span>${esc(url.replace(/^https?:\/\//, ''))}</span></footer>
</main></body></html>`;
  }

  for (const t of tasks) {
    const m = t.meta;
    const url = `${site}/qanday/${t.slug}/`;
    t.hosts = [];   // qo'llanmada tugma sifatida ishlatilgan saytlar (katalog kartalaridagi belgi uchun)
    const md = t.body.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (all, name, link) => {
      const n = name.trim();
      const u = link ? link.trim() : (catalogByName.get(n.toLowerCase()) || {}).u;
      const h = hostOf(u);
      if (h && !t.hosts.includes(h)) t.hosts.push(h);
      return button(n, u);
    });
    const { html, toc } = renderSections(md, t.slug);
    const { steps, faq } = extractStructured(t.body);
    const facts = [['fa-coins', 'Narxi', m.price], ['fa-clock', 'Muddati', m.duration], ['fa-location-dot', 'Qayerda', m.where]].filter(f => f[2]);
    const priceSom = bhmToSom(m.price);
    const factExtra = k => k === 'Narxi' && priceSom
      ? `<a class="som" href="/qanday/kalkulyator/#bhm" title="1 BHM = ${som(BHM.value)}">≈ ${som(priceSom)}</a>` : '';
    const calc = CALC_FOR[t.slug];
    const lists = extractLists(t.body);
    const related = (m.related || []).map(s => bySlug.get(s)).filter(r => r && (!r.meta.draft || m.draft));
    const sources = (m.sources || []).map(s => { const [n, u] = s.split('|').map(x => x.trim()); return { n, u }; })
      .filter(s => /^https?:\/\//.test(s.u || ''));
    const clusterChip = m.cluster ? `<a class="chip" href="/qanday/"><i class="fa-solid ${CLUSTER_ICONS[m.cluster] || 'fa-bookmark'}" aria-hidden="true"></i>${esc(m.cluster)}</a>` : '';
    const crumbs = `<a href="/">eLink</a> › <a href="/qanday/">Qanday qilinadi?</a> › ${esc(m.title)}`;

    const body = `${m.draft ? '<p class="draft"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>QORALAMA — ma\'lumotlar hali tekshirilmagan. Bu sahifa Google\'ga ko\'rsatilmaydi.</p>' : ''}
${!m.draft && staleDays(m.checked) > 180 ? `<p class="draft"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>Bu qo'llanma ${Math.floor(staleDays(m.checked) / 30)} oydan beri tekshirilmagan — ariza berishdan oldin rasmiy saytda tekshiring.</p>` : ''}
<div class="g-head">
<div class="g-top"><a class="g-back" href="/qanday/"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>Barcha qo'llanmalar</a>${clusterChip}</div>
<h1>${esc(m.title)}</h1>
${m.short ? `<div class="answer"><span class="ic-box" aria-hidden="true"><i class="fa-solid fa-lightbulb"></i></span><div><b>Qisqa javob</b>${esc(m.short)}</div></div>` : ''}
${facts.length ? `<div class="facts">${facts.map(([ic, k, v]) => `<div class="fact card"><span class="ic-box" aria-hidden="true"><i class="fa-solid ${ic}"></i></span><div><small>${k}</small><span>${esc(v)}</span>${factExtra(k)}</div></div>`).join('')}</div>` : ''}
<div class="g-actions">
${m.checked ? `<span class="checked"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>Tekshirilgan: ${esc(uzDate(m.checked))}</span>` : ''}
${m.draft ? '' : `<span class="views" id="gViews" data-name="${esc('qanday/' + t.slug)}" hidden><i class="fa-solid fa-eye" aria-hidden="true"></i><span></span></span>`}
<span class="spacer"></span>
<button type="button" class="g-act" id="gShare"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i><span>Ulashish</span></button>
<a class="g-act" id="gTg" href="https://t.me/share/url?url=${encodeURIComponent(url)}" target="_blank" rel="noopener"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i><span>Telegram</span></a>
<button type="button" class="g-act" id="gQr" aria-haspopup="dialog"><i class="fa-solid fa-qrcode" aria-hidden="true"></i><span>QR kod</span></button>
${lists.need.length || lists.steps.length ? `<a class="g-act" href="/qanday/${t.slug}/royxat/"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i><span>Ro'yxat (PDF)</span></a>` : ''}
<button type="button" class="g-act" id="gPrint"><i class="fa-solid fa-print" aria-hidden="true"></i><span>Chop etish</span></button>
</div>
</div>
<dialog class="qr-dlg card" id="qrDlg" data-file="elink-${esc(t.slug)}-qr.png" aria-labelledby="qrT">
<button type="button" class="qr-x" data-close aria-label="Yopish"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
<b id="qrT">${esc(m.title)}</b>
<img data-src="/qr.svg?u=${encodeURIComponent(url)}" alt="${esc(m.title)} — QR kod" width="240" height="240">
<small>${esc(url.replace(/^https?:\/\//, ''))}</small>
<p>Telefon kamerasi bilan skanerlang. Chop etib, devorga yoki stendga osib qo'yish mumkin.</p>
<div class="qr-btns"><button type="button" class="tb-btn" data-png><i class="fa-solid fa-download" aria-hidden="true"></i>PNG yuklab olish</button>${lists.need.length || lists.steps.length ? `<a class="tb-btn" href="/qanday/${t.slug}/royxat/"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>QR bilan ro'yxat</a>` : ''}</div>
</dialog>
<div class="g-layout">
${toc.length ? `<nav class="toc" aria-label="Mundarija"><b>Mundarija</b><ol>${toc.map(x => `<li><a href="#${x.id}">${esc(x.title)}</a></li>`).join('')}</ol></nav>` : '<div></div>'}
<article class="guide">
${html}
</article>
</div>
<div class="after">
${calc ? `<a class="calc-link card" href="/qanday/kalkulyator/#${calc}"><span class="ic-box" aria-hidden="true"><i class="fa-solid fa-calculator"></i></span><span><b>${esc(CALC_NAMES[calc])}</b><small>Kalkulyatorda hisoblab ko'ring</small></span><i class="fa-solid fa-arrow-right ar" aria-hidden="true"></i></a>` : ''}
${sources.length ? `<div class="src card"><b><i class="fa-solid fa-building-columns" aria-hidden="true"></i>Rasmiy manbalar</b><ul>${sources.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener"><img class="logo-img" style="width:22px;height:22px;padding:2px;border-radius:6px" src="${favicon(hostOf(s.u))}" alt="" loading="lazy">${esc(s.n)}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a></li>`).join('')}</ul></div>` : ''}
<p class="note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>eLink rasmiy davlat organi emas. Narx, muddat va talablar o'zgarishi mumkin — ariza berishdan oldin rasmiy saytda tekshiring.</span></p>
<div class="fb card" id="fb" data-name="${esc('qanday/' + t.slug)}"><span>Bu qo'llanma foydali bo'ldimi?</span>
<button data-r="Foydali: ha"><i class="fa-solid fa-thumbs-up" aria-hidden="true"></i>Ha</button><button data-r="Foydali: yo'q"><i class="fa-solid fa-thumbs-down" aria-hidden="true"></i>Yo'q</button><button data-r="Ma'lumot eskirgan"><i class="fa-solid fa-flag" aria-hidden="true"></i>Ma'lumot eskirgan</button></div>
${related.length ? `<h2>O'xshash qo'llanmalar</h2><ul class="rel">${related.map(r => `<li><a class="card" href="/qanday/${r.slug}/"><span class="ic-box" aria-hidden="true"><i class="fa-solid ${CLUSTER_ICONS[r.meta.cluster] || 'fa-book-open'}"></i></span><span>${esc(r.meta.title)}${r.meta.duration ? `<small><i class="fa-solid fa-clock" aria-hidden="true"></i> ${esc(r.meta.duration)}</small>` : ''}</span><i class="fa-solid fa-arrow-right ar" aria-hidden="true"></i></a></li>`).join('')}</ul>` : ''}
<h2>Katalog bo'limlari</h2>
<ul class="cats">${catLinks}</ul>
</div>
<script>${PAGE_JS}</script>`;

    const graph = [
      { '@type': 'Article', '@id': url + '#article', headline: m.title, description: m.description || m.short || '',
        inLanguage: 'uz', url, dateModified: m.checked || undefined,
        publisher: { '@id': `${site}/#organization` }, isPartOf: { '@id': `${site}/#website` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'eLink', item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: 'Qanday qilinadi?', item: `${site}/qanday/` },
        { '@type': 'ListItem', position: 3, name: m.title, item: url } ] },
    ];
    if (steps.length) graph.push({ '@type': 'HowTo', name: m.title, inLanguage: 'uz',
      step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) });
    if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq.map(f => ({
      '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

    pages.set(`${PFX}/qanday/${t.slug}/`, layout({
      title: `${m.title} — qadamma-qadam qo'llanma | eLink.uz`,
      description: m.description || m.short || m.title,
      canonical: url, body, robots: m.draft ? 'noindex, nofollow' : undefined, active: 'qanday', crumbs,
      jsonld: { '@context': 'https://schema.org', '@graph': graph },
    }));
    if (lists.need.length || lists.steps.length) pages.set(`${PFX}/qanday/${t.slug}/royxat/`, L(printSheet(t, url, lists, facts, priceSom)));
  }

  const published = tasks.filter(t => !t.meta.draft);
  const drafts = tasks.filter(t => t.meta.draft);

  // ── Qidiruv: o'zbekcha apostroflar va kirill harflari bir xil ko'rinishga keltiriladi ("o'" = "o‘" = "оʻ")
  const isFree = t => /bepul|бесплат|free/i.test(t.meta.price || '');
  const searchText = t => norm([t.meta.title, t.meta.short, t.meta.description, t.meta.cluster,
    ...(t.meta.keywords || []), ...(t.hosts || [])].join(' '));

  const HUB_JS = `
(function(){
  var CYR={'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o',
    'п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya',
    'ў':'o','қ':'q','ғ':'g','ҳ':'h'};
  function norm(s){return String(s||'').toLowerCase().replace(/[а-яёўқғҳ]/g,function(c){return CYR[c]||c})
    .replace(/[ʻʼ‘’'\`]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}
  var q=document.getElementById('gQ'),chips=[].slice.call(document.querySelectorAll('.g-chip[data-c]')),free=document.querySelector('.g-chip[data-free]'),
      items=[].slice.call(document.querySelectorAll('ul.tasks li[data-q]')),secs=[].slice.call(document.querySelectorAll('section.cluster')),
      count=document.getElementById('gCount'),empty=document.getElementById('gEmpty'),catLink=document.getElementById('gCat'),cat='',onlyFree=false;
  function apply(push){
    var words=norm(q.value).split(' ').filter(Boolean),shown=0;
    items.forEach(function(li){var sec=li.closest('section');
      var ok=(!cat||sec.dataset.c===cat)&&(!onlyFree||li.hasAttribute('data-free'))&&words.every(function(w){return li.dataset.q.indexOf(w)>-1});
      li.hidden=!ok;if(ok)shown++;});
    secs.forEach(function(s){s.hidden=!s.querySelector('li[data-q]:not([hidden])')});
    var filtered=words.length||cat||onlyFree;
    count.textContent=filtered?(shown?shown+' ta qo\\'llanma topildi':''):'';
    empty.hidden=shown>0;catLink.href='/?q='+encodeURIComponent(q.value.trim());
    if(push){var u=new URL(location.href);
      q.value.trim()?u.searchParams.set('q',q.value.trim()):u.searchParams.delete('q');
      cat?u.searchParams.set('bolim',cat):u.searchParams.delete('bolim');
      onlyFree?u.searchParams.set('bepul','1'):u.searchParams.delete('bepul');
      history.replaceState(null,'',u.pathname+u.search);}
  }
  function setCat(c){cat=c;chips.forEach(function(b){var on=b.dataset.c===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});}
  chips.forEach(function(b){b.addEventListener('click',function(){setCat(b.dataset.c===cat?'':b.dataset.c);apply(true)})});
  if(free)free.addEventListener('click',function(){onlyFree=!onlyFree;free.classList.toggle('on',onlyFree);free.setAttribute('aria-pressed',onlyFree?'true':'false');apply(true)});
  var t;q.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){apply(true)},120)});
  document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==q&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();q.focus()}
    if(e.key==='Escape'&&document.activeElement===q&&q.value){q.value='';apply(true)}});
  var p=new URLSearchParams(location.search);
  if(p.get('q'))q.value=p.get('q');
  if(p.get('bolim')&&chips.some(function(b){return b.dataset.c===p.get('bolim')}))setCat(p.get('bolim'));
  if(p.get('bepul')==='1'&&free){onlyFree=true;free.classList.add('on');free.setAttribute('aria-pressed','true')}
  apply(false);
  // Chiplar qatori: sichqoncha g'ildiragi bilan yon tomonga suriladi, chetlarda soya ko'rsatiladi
  var row=document.querySelector('.g-chips');
  if(row){var edge=function(){var m=row.scrollWidth-row.clientWidth;row.classList.toggle('fl',row.scrollLeft>4);row.classList.toggle('fr',m>4&&row.scrollLeft<m-4)};
    row.addEventListener('wheel',function(e){if(row.scrollWidth<=row.clientWidth||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();row.scrollLeft+=e.deltaY},{passive:false});
    row.addEventListener('scroll',edge,{passive:true});window.addEventListener('resize',edge);edge();
    var on=row.querySelector('.g-chip.on');if(on&&on.offsetLeft+on.offsetWidth>row.clientWidth)row.scrollLeft=on.offsetLeft-16;}
  // Kartalardagi ko'rishlar soni
  var vws=[].slice.call(document.querySelectorAll('ul.tasks .vw[data-v]'));
  if(vws.length)fetch('/api/supabase',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({path:'/rest/v1/clicks?select=name,count&name=like.qanday%2F*',method:'GET'})})
    .then(function(r){return r.ok?r.json():[]}).then(function(rows){var m={};(rows||[]).forEach(function(r){m[r.name]=r.count});
      vws.forEach(function(s){var n=m[s.dataset.v];if(n>0){s.lastElementChild.textContent=n.toLocaleString('ru-RU').replace(/\\u00a0/g,' ');s.title=n+' marta ko\\'rilgan';s.hidden=false}});}).catch(function(){});
})();`;

  // /qanday/ — barcha qo'llanmalar, guruhlab. ?qoralama=1 bilan qoralamalar ham ko'rinadi (tekshiruv uchun).
  const hub = (list, withDrafts) => {
    const groups = new Map();
    list.forEach(t => { const c = t.meta.cluster || 'Boshqa'; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(t); });
    const description = "O'zbekistonda davlat xizmatlari, hujjatlar, soliq, ta'lim va to'lovlarni onlayn qanday bajarish bo'yicha qadamma-qadam qo'llanmalar.";
    const short = s => { s = String(s || ''); const cut = s.indexOf('. '); return cut > 40 && cut < 170 ? s.slice(0, cut + 1) : (s.length > 170 ? s.slice(0, 167) + '…' : s); };
    const body = `${withDrafts ? '<p class="draft"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>Qoralamalar bilan birga ko\'rinish (faqat tekshiruv uchun).</p>' : ''}
<div class="hub-hero"><span class="chip"><i class="fa-solid fa-book-open" aria-hidden="true"></i>${list.length} ta qo'llanma</span> <a class="chip" href="/qanday/kalkulyator/"><i class="fa-solid fa-calculator" aria-hidden="true"></i>Kalkulyatorlar</a>
<h1>Qanday qilinadi?</h1>
<p class="lead">${esc(description)}</p></div>
${list.length ? `<div class="g-tools" role="search">
<label class="g-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
<input id="gQ" type="search" placeholder="Qaysi ishni bajarmoqchisiz? Masalan: pasport, soliq, ERI" aria-label="Qo'llanmalarni qidirish" autocomplete="off" enterkeyhint="search">
<kbd aria-hidden="true">/</kbd></label>
<div class="g-chips" role="group" aria-label="Bo'lim bo'yicha saralash">
<button type="button" class="g-chip on" data-c="" aria-pressed="true"><i class="fa-solid fa-border-all" aria-hidden="true"></i>Hammasi <em>${list.length}</em></button>
${[...groups].map(([c, ts]) => `<button type="button" class="g-chip" data-c="${esc(c)}" aria-pressed="false"><i class="fa-solid ${CLUSTER_ICONS[c] || 'fa-bookmark'}" aria-hidden="true"></i>${esc(c)} <em>${ts.length}</em></button>`).join('')}
${list.some(isFree) ? `<button type="button" class="g-chip g-toggle" data-free aria-pressed="false"><i class="fa-solid fa-gift" aria-hidden="true"></i>Bepul</button>` : ''}
</div>
<p class="g-count" id="gCount" aria-live="polite"></p>
</div>` : ''}
${list.length ? [...groups].map(([c, ts]) => `<section class="cluster" data-c="${esc(c)}"><h2><span class="ic-box" aria-hidden="true"><i class="fa-solid ${CLUSTER_ICONS[c] || 'fa-bookmark'}"></i></span>${esc(c)}</h2><ul class="tasks">${ts.map(t =>
      `<li data-q="${esc(searchText(t))}"${isFree(t) ? ' data-free' : ''}><a class="card" href="/qanday/${t.slug}/">${(t.hosts || []).length ? `<span class="logos">${t.hosts.slice(0, 3).map(h => `<img class="logo-img" src="${favicon(h)}" alt="" width="30" height="30" loading="lazy">`).join('')}</span>` : ''}<strong>${esc(t.meta.title)}</strong><p>${esc(short(t.meta.short || t.meta.description))}</p>
<span class="meta">${t.meta.duration ? `<span><i class="fa-solid fa-clock" aria-hidden="true"></i>${esc(t.meta.duration)}</span>` : ''}${t.meta.price ? `<span><i class="fa-solid fa-coins" aria-hidden="true"></i>${esc(t.meta.price.length > 28 ? t.meta.price.slice(0, 26) + '…' : t.meta.price)}</span>` : ''}${t.meta.draft ? '<span class="dr"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>qoralama</span>' : `<span class="vw" data-v="${esc('qanday/' + t.slug)}" hidden><i class="fa-solid fa-eye" aria-hidden="true"></i><b></b></span>`}</span><span class="go-ar">Qo'llanmani ochish <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></a></li>`).join('')}</ul></section>`).join('\n')
      : '<p class="lead">Qo\'llanmalar tez orada qo\'shiladi.</p>'}
${list.length ? `<div class="g-empty card" id="gEmpty" hidden>
<span class="ic-box" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>
<div><b>Bu bo'yicha qo'llanma hali yo'q</b><p>Katalogdan saytni qidirib ko'ring yoki bizga qaysi qo'llanma kerakligini yozing — navbatdagilardan qilamiz.</p>
<a class="tb-btn" id="gCat" href="/"><i class="fa-solid fa-grip" aria-hidden="true"></i>Katalogda qidirish</a>
<a class="tb-btn" href="https://t.me/elink_uz" target="_blank" rel="noopener"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i>Qo'llanma so'rash</a></div></div>
<script>${HUB_JS}</script>` : ''}
<h2>Katalog bo'limlari</h2><ul class="cats">${catLinks}</ul>`;
    return layout({ title: "Qanday qilinadi? — onlayn xizmatlar bo'yicha qo'llanmalar | eLink.uz", description, active: 'qanday', crumbs: '<a href="/">eLink</a> › Qanday qilinadi?',
      canonical: `${site}/qanday/`, body, robots: (withDrafts || !list.length) ? 'noindex, follow' : undefined,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Qanday qilinadi?', url: `${site}/qanday/`,
        inLanguage: 'uz', isPartOf: { '@id': `${site}/#website` } } });
  };
  // /qanday/kalkulyator/ — BHM → so'm, ish staji, kredit to'lovi (hammasi brauzerda hisoblanadi)
  const CALC_JS = `
(function(){
  var BHM=${BHM.value};
  function fmt(n){return Math.round(n).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,' ')}
  function num(el){var v=parseFloat(String(el.value).replace(/\\s/g,'').replace(',','.'));return isFinite(v)?v:0}
  // 1) BHM → so'm
  var bk=document.getElementById('bK'),bp=document.getElementById('bPct'),bo=document.getElementById('bOut'),sv=document.getElementById('sV'),so=document.getElementById('sOut');
  function bhm(){var k=num(bk)/(bp.checked?100:1);bo.textContent=fmt(k*BHM)+" so'm"}
  bk.addEventListener('input',bhm);bp.addEventListener('change',bhm);
  [].forEach.call(document.querySelectorAll('[data-k]'),function(b){b.addEventListener('click',function(){bk.value=b.dataset.k;bp.checked=false;bhm()})});
  sv.addEventListener('input',function(){var v=num(sv);so.textContent=v?(Math.round(v/BHM*1000)/1000).toString().replace('.',',')+' BHM':'—'});
  bhm();
  // 2) Ish staji: davrlar yig'indisi (yil/oy/kun), bir-birini qoplagan davrlar bir marta hisoblanadi
  var rows=document.getElementById('jRows'),jo=document.getElementById('jOut'),jt=document.getElementById('jTpl');
  function addRow(){var r=jt.content.firstElementChild.cloneNode(true);rows.appendChild(r);r.querySelector('input').focus();calc()}
  document.getElementById('jAdd').addEventListener('click',addRow);
  rows.addEventListener('input',calc);rows.addEventListener('click',function(e){var x=e.target.closest('[data-del]');if(x){x.closest('.j-row').remove();calc()}});
  function calc(){var ps=[];[].forEach.call(rows.querySelectorAll('.j-row'),function(r){var i=r.querySelectorAll('input');
      var a=i[0].value?new Date(i[0].value):null,b=i[1].value?new Date(i[1].value):(i[0].value?new Date():null);
      if(a&&b&&b>=a)ps.push([a.getTime(),b.getTime()+864e5])});
    ps.sort(function(x,y){return x[0]-y[0]});var days=0,end=-Infinity;
    ps.forEach(function(p){var s=Math.max(p[0],end);if(p[1]>s){days+=Math.round((p[1]-s)/864e5);end=p[1]}});
    if(!days){jo.textContent='—';return}
    var y=Math.floor(days/365.25),rest=days-Math.round(y*365.25),mo=Math.floor(rest/30.4375),d=Math.max(0,Math.round(rest-mo*30.4375));
    jo.textContent=y+' yil '+mo+' oy '+d+' kun';}
  addRow();
  // 3) Kredit: annuitet (har oy teng to'lov)
  var ka=document.getElementById('kA'),kr=document.getElementById('kR'),kn=document.getElementById('kN'),km=document.getElementById('kM'),kt=document.getElementById('kT'),kp=document.getElementById('kP');
  function kred(){var a=num(ka),r=num(kr)/1200,n=Math.round(num(kn));
    if(!a||!n){km.textContent=kt.textContent=kp.textContent='—';return}
    var m=r?a*r/(1-Math.pow(1+r,-n)):a/n;km.textContent=fmt(m)+" so'm";kt.textContent=fmt(m*n)+" so'm";kp.textContent=fmt(m*n-a)+" so'm"}
  [ka,kr,kn].forEach(function(e){e.addEventListener('input',kred)});kred();
})();`;
  const calcPage = layout({
    title: "Kalkulyatorlar: BHM, ish staji, kredit to'lovi | eLink.uz",
    description: `BHM ni so'mga o'girish (1 BHM = ${som(BHM.value)}), ish stajini hisoblash va kredit bo'yicha oylik to'lovni hisoblash — bepul onlayn kalkulyatorlar.`,
    canonical: `${site}/qanday/kalkulyator/`, active: 'qanday', crumbs: `<a href="/">eLink</a> › <a href="/qanday/">Qanday qilinadi?</a> › Kalkulyatorlar`,
    body: `<div class="g-head"><div class="g-top"><a class="g-back" href="/qanday/"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>Barcha qo'llanmalar</a></div>
<h1>Kalkulyatorlar</h1><p class="lead">Davlat to'lovlari, ish staji va kredit bo'yicha tez hisob-kitob. Natijalar taxminiy — aniq summa rasmiy portalda ko'rsatiladi.</p></div>
<div class="calcs">
<section class="calc card" id="bhm"><h2><span class="ic-box" aria-hidden="true"><i class="fa-solid fa-coins"></i></span>BHM → so'm</h2>
<p class="c-note">1 BHM = <b>${som(BHM.value)}</b> (${esc(uzDate(BHM.since))} dan). Boj, jarima va yig'imlar BHM da belgilanadi.</p>
<label class="c-f"><span>Necha BHM?</span><input id="bK" type="text" inputmode="decimal" value="1" autocomplete="off"></label>
<label class="c-chk"><input id="bPct" type="checkbox"> Foizda (masalan, 35% BHM)</label>
<div class="c-chips">${['0,25', '0,5', '0,8', '1', '5', '10'].map(k => `<button type="button" class="g-chip" data-k="${k}">${k} BHM</button>`).join('')}</div>
<p class="c-out"><small>Natija</small><b id="bOut" aria-live="polite"></b></p>
<label class="c-f"><span>Teskari: so'm → BHM</span><input id="sV" type="text" inputmode="numeric" placeholder="masalan, 1 000 000" autocomplete="off"></label>
<p class="c-out sm"><small>Natija</small><b id="sOut" aria-live="polite">—</b></p></section>
<section class="calc card" id="staj"><h2><span class="ic-box" aria-hidden="true"><i class="fa-solid fa-briefcase"></i></span>Ish staji</h2>
<p class="c-note">Har bir ish joyi uchun boshlanish va tugash sanasini kiriting. Hozir ishlayotgan bo'lsangiz, tugash sanasini bo'sh qoldiring.</p>
<div id="jRows"></div><template id="jTpl"><div class="j-row"><label class="c-f"><span>Boshlangan</span><input type="date"></label><label class="c-f"><span>Tugagan</span><input type="date"></label><button type="button" class="j-del" data-del aria-label="Davrni o'chirish"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div></template>
<button type="button" class="tb-btn" id="jAdd"><i class="fa-solid fa-plus" aria-hidden="true"></i>Yana ish joyi qo'shish</button>
<p class="c-out"><small>Jami staj</small><b id="jOut" aria-live="polite">—</b></p>
<p class="c-note">Rasmiy staj my.gov.uz dagi elektron mehnat daftarchasida: <a href="/qanday/ish-stajini-tekshirish/">ish stajini tekshirish</a>.</p></section>
<section class="calc card" id="kredit"><h2><span class="ic-box" aria-hidden="true"><i class="fa-solid fa-building-columns"></i></span>Kredit bo'yicha oylik to'lov</h2>
<p class="c-note">Annuitet usuli — har oy teng summa to'lanadi. Bank komissiyalari va sug'urta hisobga olinmagan.</p>
<label class="c-f"><span>Kredit summasi (so'm)</span><input id="kA" type="text" inputmode="numeric" value="10 000 000" autocomplete="off"></label>
<label class="c-f"><span>Yillik foiz stavkasi (%)</span><input id="kR" type="text" inputmode="decimal" value="24" autocomplete="off"></label>
<label class="c-f"><span>Muddati (oy)</span><input id="kN" type="text" inputmode="numeric" value="12" autocomplete="off"></label>
<p class="c-out"><small>Oylik to'lov</small><b id="kM" aria-live="polite"></b></p>
<p class="c-out sm"><small>Jami to'lanadi</small><b id="kT"></b></p><p class="c-out sm"><small>Ortiqcha to'lov (foizlar)</small><b id="kP"></b></p>
<p class="c-note">Kredit olishdan oldin: <a href="/qanday/kredit-tarixini-tekshirish/">kredit tarixini tekshirish</a>.</p></section>
</div>
<p class="note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Hisob-kitoblar ma'lumot uchun. Aniq summa va staj rasmiy portallarda ko'rsatiladi.</span></p>
<script>${CALC_JS}</script>`,
    jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Kalkulyatorlar', url: `${site}/qanday/kalkulyator/`, inLanguage: 'uz',
      isPartOf: { '@id': `${site}/#website` } },
  });
  pages.set(`${PFX}/qanday/kalkulyator/`, calcPage);

  pages.set(`${PFX}/qanday/`, hub(published, false));
  pages.set(`${PFX}/qanday/?qoralama`, hub(tasks, true));

  // Katalog ilovasi uchun qisqa ro'yxat (/qanday.json): menyu va resurs kartalaridagi "Qo'llanma" belgisi
  const indexOf = list => JSON.stringify(list.map(t => ({
    slug: t.slug, title: t.meta.title, cluster: t.meta.cluster || '', duration: t.meta.duration || '', href: `${PFX}/qanday/${t.slug}/`,
    hosts: t.hosts, draft: !!t.meta.draft, checked: t.meta.checked || '',
  })));

  return { pages, published, drafts, json: indexOf(published), jsonAll: indexOf(tasks) };
}

module.exports = { build, parseFrontmatter, extractStructured };
