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

const textOf = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// HowTo qadamlari va FAQ ni markdown tokenlaridan ajratib olish
function extractStructured(body) {
  const tokens = marked.lexer(body);
  const steps = [], faq = [];
  let section = '', q = null;
  for (const t of tokens) {
    if (t.type === 'heading' && t.depth === 2) { section = t.text.toLowerCase(); q = null; continue; }
    if (section.startsWith('qadamma-qadam') && t.type === 'list' && t.ordered) {
      t.items.forEach(it => steps.push(textOf(marked.parseInline(it.text.split('\n')[0]))));
    }
    if (section.startsWith('tez-tez')) {
      if (t.type === 'heading' && t.depth === 3) { q = { q: textOf(marked.parseInline(t.text)), a: '' }; faq.push(q); }
      else if (q && t.raw.trim()) q.a += (q.a ? ' ' : '') + textOf(marked.parse(t.raw));
    }
  }
  return { steps: steps.map(s => s.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1')), faq };
}

function build({ staticDir, site, esc, layout, catalogByName, catLinks }) {
  const dir = path.join(staticDir, 'qanday');
  if (!fs.existsSync(dir)) return { pages: new Map(), published: [], drafts: [], json: '[]', jsonAll: '[]' };

  const tasks = fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { slug: f.replace(/\.md$/, ''), meta, body };
    })
    .filter(t => t.meta.title);
  const bySlug = new Map(tasks.map(t => [t.slug, t]));
  const pages = new Map();

  const button = (name, url) => {
    const u = /^https?:\/\//.test(url || '') ? url : '';
    return u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener">${esc(name)} — ochish</a>` : esc(name);
  };

  // Bo'lim turini sarlavhasidan aniqlaymiz → har biriga mos ko'rinish va belgi
  const KINDS = [
    [/^qadamma-qadam/, 'steps', '🧭'], [/^kerakli/, 'need', '📋'], [/^ko'p uchraydigan xatolar|^xatolar/, 'warns', '⚠️'],
    [/^tez-tez|^savol/, 'faq', '💬'], [/^kimga kerak/, 'prose', '👤'], [/^narx/, 'prose', '💰'], [/^amal qilish/, 'prose', '📅'],
    [/^akkaunt|^tasdiq/, 'prose', '✅'],
  ];
  const kindOf = title => {
    const t = title.toLowerCase().replace(/[ʻʼ‘’`]/g, "'");
    for (const [re, kind, icon] of KINDS) if (re.test(t)) return { kind, icon };
    return { kind: 'prose', icon: '📄' };
  };
  const idOf = title => title.toLowerCase().replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bolim';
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
          if (kind === 'steps') items = `<ol class="steps">${list.items.map(it => `<li><div class="st">${itemHtml(it)}</div></li>`).join('')}</ol>`;
          if (kind === 'warns') items = `<ul class="warns">${list.items.map(it => `<li><div>${itemHtml(it)}</div></li>`).join('')}</ul>`;
          if (kind === 'need') items = `<ul class="need" data-key="need:${esc(slug)}">${list.items.map((it, i) =>
            `<li><label class="card"><input type="checkbox" data-i="${i}"><span class="tx">${marked.parseInline(it.text)}</span></label></li>`).join('')}</ul>
<p class="need-progress" aria-live="polite"></p>`;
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
      return `<section id="${id}"><h2><span class="ic" aria-hidden="true">${icon}</span>${esc(sec.title)}</h2>${inner}</section>`;
    }).join('\n');
    return { html, toc };
  }

  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const uzDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${+m[3]}-${MONTHS[+m[2] - 1]}, ${m[1]}` : (d || ''); };

  // Sahifadagi kichik skript: mundarijada joriy bo'limni belgilash, "kerakli narsalar" belgilarini eslab qolish, fikr-mulohaza
  const PAGE_JS = `
(function(){
  var toc=[].slice.call(document.querySelectorAll('.toc a'));
  if('IntersectionObserver' in window&&toc.length){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){
    toc.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)});}})},{rootMargin:'-80px 0px -70% 0px'});
    document.querySelectorAll('.guide section[id]').forEach(function(s){io.observe(s)});}
  document.querySelectorAll('.need').forEach(function(ul){
    var key=ul.dataset.key,box=[].slice.call(ul.querySelectorAll('input')),out=ul.nextElementSibling,saved=[];
    try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){}
    box.forEach(function(b){b.checked=saved.indexOf(+b.dataset.i)>-1});
    function upd(){var on=box.filter(function(b){return b.checked});
      out.textContent=on.length===box.length?'✓ Hammasi tayyor — qadamlarga o\\'tishingiz mumkin':on.length+' / '+box.length+' tayyor';
      try{localStorage.setItem(key,JSON.stringify(on.map(function(b){return +b.dataset.i})))}catch(e){}}
    ul.addEventListener('change',upd);upd();});
  var fb=document.getElementById('fb');
  if(fb)fb.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    fetch('/api/supabase',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:'/rest/v1/reports',method:'POST',
      body:{site_name:fb.dataset.name,site_url:location.href.split('?')[0].split('#')[0],reason:b.dataset.r}})}).catch(function(){});
    fb.innerHTML='<span>Rahmat! Fikringiz qabul qilindi 🙏</span>';});
})();`;

  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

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
    const facts = [['💰', 'Narxi', m.price], ['⏱️', 'Muddati', m.duration], ['📍', 'Qayerda', m.where]].filter(f => f[2]);
    const related = (m.related || []).map(s => bySlug.get(s)).filter(r => r && (!r.meta.draft || m.draft));
    const sources = (m.sources || []).map(s => { const [n, u] = s.split('|').map(x => x.trim()); return { n, u }; })
      .filter(s => /^https?:\/\//.test(s.u || ''));
    const clusterChip = m.cluster ? `<a class="chip" href="/qanday/">${esc(m.cluster)}</a>` : '';

    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › <a href="/qanday/">Qanday qilinadi?</a> › ${esc(m.title)}</nav>
${m.draft ? '<p class="draft">📝 QORALAMA — ma\'lumotlar hali tekshirilmagan. Bu sahifa Google\'ga ko\'rsatilmaydi.</p>' : ''}
<div class="g-head">
${clusterChip}
<h1>${esc(m.title)}</h1>
${m.short ? `<div class="answer"><span class="ic" aria-hidden="true">💡</span><div><b>Qisqa javob</b>${esc(m.short)}</div></div>` : ''}
${facts.length ? `<div class="facts">${facts.map(([ic, k, v]) => `<div class="fact card"><span class="ic" aria-hidden="true">${ic}</span><div><small>${k}</small><span>${esc(v)}</span></div></div>`).join('')}</div>` : ''}
${m.checked ? `<span class="checked">✓ Tekshirilgan: ${esc(uzDate(m.checked))}</span>` : ''}
</div>
<div class="g-layout">
${toc.length ? `<nav class="toc" aria-label="Mundarija"><b>Mundarija</b><ol>${toc.map(x => `<li><a href="#${x.id}">${esc(x.title)}</a></li>`).join('')}</ol></nav>` : '<div></div>'}
<article class="guide">
${html}
</article>
</div>
<div class="after">
${sources.length ? `<div class="src card"><b>Rasmiy manbalar</b><ul>${sources.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.n)}</a></li>`).join('')}</ul></div>` : ''}
<p class="note">eLink rasmiy davlat organi emas. Narx, muddat va talablar o'zgarishi mumkin — ariza berishdan oldin rasmiy saytda tekshiring.</p>
<div class="fb card" id="fb" data-name="${esc('qanday/' + t.slug)}"><span>Bu qo'llanma foydali bo'ldimi?</span>
<button data-r="Foydali: ha">👍 Ha</button><button data-r="Foydali: yo'q">👎 Yo'q</button><button data-r="Ma'lumot eskirgan">⚠️ Ma'lumot eskirgan</button></div>
${related.length ? `<h2>O'xshash qo'llanmalar</h2><ul class="rel">${related.map(r => `<li><a class="card" href="/qanday/${r.slug}/">${esc(r.meta.title)}${r.meta.duration ? `<small>⏱️ ${esc(r.meta.duration)}</small>` : ''}</a></li>`).join('')}</ul>` : ''}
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

    pages.set(`/qanday/${t.slug}/`, layout({
      title: `${m.title} — qadamma-qadam qo'llanma | eLink.uz`,
      description: m.description || m.short || m.title,
      canonical: url, body, robots: m.draft ? 'noindex, nofollow' : undefined, active: 'qanday',
      jsonld: { '@context': 'https://schema.org', '@graph': graph },
    }));
  }

  const CLUSTER_ICONS = {
    'Shaxsiy hujjatlar': '🪪', 'Raqamli kirish': '🔐', 'Soliq va biznes': '🧾', "Ta'lim": '🎓', "Moliya va to'lovlar": '💳',
    'Transport': '🚗', 'Ish va pensiya': '💼', "Sog'liq": '🩺', 'Xorij va migratsiya': '✈️',
  };
  const published = tasks.filter(t => !t.meta.draft);
  const drafts = tasks.filter(t => t.meta.draft);

  // /qanday/ — barcha qo'llanmalar, guruhlab. ?qoralama=1 bilan qoralamalar ham ko'rinadi (tekshiruv uchun).
  const hub = (list, withDrafts) => {
    const groups = new Map();
    list.forEach(t => { const c = t.meta.cluster || 'Boshqa'; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(t); });
    const description = "O'zbekistonda davlat xizmatlari, hujjatlar, soliq, ta'lim va to'lovlarni onlayn qanday bajarish bo'yicha qadamma-qadam qo'llanmalar.";
    const short = s => { s = String(s || ''); const cut = s.indexOf('. '); return cut > 40 && cut < 170 ? s.slice(0, cut + 1) : (s.length > 170 ? s.slice(0, 167) + '…' : s); };
    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › Qanday qilinadi?</nav>
${withDrafts ? '<p class="draft">📝 Qoralamalar bilan birga ko\'rinish (faqat tekshiruv uchun).</p>' : ''}
<div class="hub-hero"><span class="chip">${list.length} ta qo'llanma</span>
<h1>Qanday qilinadi?</h1>
<p class="lead">${esc(description)}</p></div>
${list.length ? [...groups].map(([c, ts]) => `<section class="cluster"><h2><span class="ic" aria-hidden="true">${CLUSTER_ICONS[c] || '📌'}</span>${esc(c)}</h2><ul class="tasks">${ts.map(t =>
      `<li><a class="card" href="/qanday/${t.slug}/"><strong>${esc(t.meta.title)}</strong><p>${esc(short(t.meta.short || t.meta.description))}</p>
<span class="meta">${t.meta.duration ? `<span>⏱️ ${esc(t.meta.duration)}</span>` : ''}${t.meta.price ? `<span>💰 ${esc(t.meta.price.length > 28 ? t.meta.price.slice(0, 26) + '…' : t.meta.price)}</span>` : ''}${t.meta.draft ? '<span class="dr">qoralama</span>' : ''}</span></a></li>`).join('')}</ul></section>`).join('\n')
      : '<p class="lead">Qo\'llanmalar tez orada qo\'shiladi.</p>'}
<h2>Katalog bo'limlari</h2><ul class="cats">${catLinks}</ul>`;
    return layout({ title: "Qanday qilinadi? — onlayn xizmatlar bo'yicha qo'llanmalar | eLink.uz", description, active: 'qanday',
      canonical: `${site}/qanday/`, body, robots: (withDrafts || !list.length) ? 'noindex, follow' : undefined,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Qanday qilinadi?', url: `${site}/qanday/`,
        inLanguage: 'uz', isPartOf: { '@id': `${site}/#website` } } });
  };
  pages.set('/qanday/', hub(published, false));
  pages.set('/qanday/?qoralama', hub(tasks, true));

  // Katalog ilovasi uchun qisqa ro'yxat (/qanday.json): menyu va resurs kartalaridagi "Qo'llanma" belgisi
  const indexOf = list => JSON.stringify(list.map(t => ({
    slug: t.slug, title: t.meta.title, cluster: t.meta.cluster || '', duration: t.meta.duration || '',
    hosts: t.hosts, draft: !!t.meta.draft,
  })));

  return { pages, published, drafts, json: indexOf(published), jsonAll: indexOf(tasks) };
}

module.exports = { build, parseFrontmatter };
