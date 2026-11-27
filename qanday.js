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
  if (!fs.existsSync(dir)) return { pages: new Map(), published: [], drafts: [] };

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
    return u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener">${esc(name)} — ochish ↗</a>` : esc(name);
  };

  for (const t of tasks) {
    const m = t.meta;
    const url = `${site}/qanday/${t.slug}/`;
    const md = t.body.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (all, name, link) => {
      const n = name.trim();
      return button(n, link ? link.trim() : (catalogByName.get(n.toLowerCase()) || {}).u);
    });
    const html = marked.parse(md);
    const { steps, faq } = extractStructured(t.body);
    const facts = [['Narxi', m.price], ['Muddati', m.duration], ['Qayerda', m.where]].filter(([, v]) => v);
    const related = (m.related || []).map(s => bySlug.get(s)).filter(r => r && !r.meta.draft);
    const sources = (m.sources || []).map(s => { const [n, u] = s.split('|').map(x => x.trim()); return { n, u }; })
      .filter(s => /^https?:\/\//.test(s.u || ''));

    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › <a href="/qanday/">Qanday qilinadi?</a> › ${esc(m.title)}</nav>
${m.draft ? '<p class="draft">QORALAMA — ma\'lumotlar hali tekshirilmagan. Bu sahifa Google\'ga ko\'rsatilmaydi.</p>' : ''}
<h1>${esc(m.title)}</h1>
${m.short ? `<div class="answer"><b>Qisqa javob.</b> ${esc(m.short)}</div>` : ''}
${facts.length ? `<table class="facts">${facts.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
<article class="guide">
${html}
</article>
${sources.length ? `<h2>Rasmiy manbalar</h2><ul>${sources.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.n)}</a></li>`).join('')}</ul>` : ''}
<p class="note">Oxirgi tekshiruv: <b>${esc(m.checked || '—')}</b>. eLink rasmiy davlat organi emas: narx, muddat va talablar o'zgarishi mumkin — ariza berishdan oldin rasmiy saytda tekshiring.</p>
<div class="fb" id="fb"><span>Bu qo'llanma foydali bo'ldimi?</span>
<button data-r="Foydali: ha">👍 Ha</button><button data-r="Foydali: yo'q">👎 Yo'q</button><button data-r="Ma'lumot eskirgan">⚠️ Ma'lumot eskirgan</button></div>
${related.length ? `<h2>O'xshash vazifalar</h2><ul class="cats">${related.map(r => `<li><a href="/qanday/${r.slug}/">${esc(r.meta.title)}</a></li>`).join('')}</ul>` : ''}
<h2>Katalog bo'limlari</h2>
<ul class="cats">${catLinks}</ul>
<script>
document.getElementById('fb').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  fetch('/api/supabase', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: '/rest/v1/reports', method: 'POST',
      body: { site_name: ${JSON.stringify('qanday/' + t.slug).replace(/</g, '\\u003c')}, site_url: location.href.split('?')[0], reason: b.dataset.r } }) }).catch(function () {});
  this.innerHTML = '<span>Rahmat! Fikringiz qabul qilindi.</span>';
});
</script>`;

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
      canonical: url, body, robots: m.draft ? 'noindex, nofollow' : undefined,
      jsonld: { '@context': 'https://schema.org', '@graph': graph },
    }));
  }

  const published = tasks.filter(t => !t.meta.draft);
  const drafts = tasks.filter(t => t.meta.draft);

  // /qanday/ — barcha qo'llanmalar, guruhlab. ?qoralama=1 bilan qoralamalar ham ko'rinadi (tekshiruv uchun).
  const hub = (list, withDrafts) => {
    const groups = new Map();
    list.forEach(t => { const c = t.meta.cluster || 'Boshqa'; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(t); });
    const description = "O'zbekistonda davlat xizmatlari, hujjatlar, soliq, ta'lim va to'lovlarni onlayn qanday bajarish bo'yicha qadamma-qadam qo'llanmalar.";
    const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="/">eLink</a> › Qanday qilinadi?</nav>
${withDrafts ? '<p class="draft">Qoralamalar bilan birga ko\'rinish (faqat tekshiruv uchun).</p>' : ''}
<h1>Qanday qilinadi?</h1>
<p class="lead">${esc(description)}</p>
${list.length ? [...groups].map(([c, ts]) => `<h2>${esc(c)}</h2><ul class="tasks">${ts.map(t =>
      `<li><a href="/qanday/${t.slug}/">${esc(t.meta.title)}</a>${t.meta.draft ? ' <span class="h">qoralama</span>' : ''}<p>${esc(t.meta.short || t.meta.description || '')}</p></li>`).join('')}</ul>`).join('\n')
      : '<p class="lead">Qo\'llanmalar tez orada qo\'shiladi.</p>'}
<h2>Katalog bo'limlari</h2><ul class="cats">${catLinks}</ul>`;
    return layout({ title: "Qanday qilinadi? — onlayn xizmatlar bo'yicha qo'llanmalar | eLink.uz", description,
      canonical: `${site}/qanday/`, body, robots: (withDrafts || !list.length) ? 'noindex, follow' : undefined,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Qanday qilinadi?', url: `${site}/qanday/`,
        inLanguage: 'uz', isPartOf: { '@id': `${site}/#website` } } });
  };
  pages.set('/qanday/', hub(published, false));
  pages.set('/qanday/?qoralama', hub(tasks, true));

  return { pages, published, drafts };
}

module.exports = { build, parseFrontmatter };
