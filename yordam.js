/* eLink yordamchi — chat ko'rinishidagi qidiruv (AI'siz, bepul).
 * Savolni /api/yordam ga yuboradi va mos qo'llanmalar, kategoriyalar va saytlarni ko'rsatadi.
 * Ulash: <script src="/yordam.js" defer data-bottom="84"></script>  (data-bottom — pastdan masofa, px)
 */
(function () {
  'use strict';
  if (window.__elinkYordam) return;
  window.__elinkYordam = true;

  var script = document.currentScript;
  var BOTTOM = (script && +script.dataset.bottom) || 24;
  // Telefonda tashriflar vidjeti pastdan 72px da turadi — tugma uning ostiga tushadi va uni yopmaydi
  var BOTTOM_M = (script && script.dataset.bottomMobile != null && script.dataset.bottomMobile !== '') ? +script.dataset.bottomMobile : BOTTOM;
  var DRAFTS = /[?&]qoralama=1/.test(location.search);
  try { DRAFTS = DRAFTS || sessionStorage.getItem('elink_qoralama') === '1'; } catch (e) {}
  // Til: sahifaning <html lang> qiymati (uz / ru / en). Javoblar ham shu tilda keladi (/api/yordam?lang=..)
  var LANG = /^(ru|en)/.test(document.documentElement.lang || '') ? document.documentElement.lang.slice(0, 2) : 'uz';
  var PFX = LANG === 'uz' ? '' : '/' + LANG;
  var TR = {
    ru: { 'Yordamchi': 'Помощник', 'eLink yordamchini ochish': 'Открыть помощника eLink', 'eLink yordamchi': 'Помощник eLink',
      'Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman': 'Что нужно сделать? Найду инструкцию и нужный сайт',
      'Suhbatni tozalash': 'Очистить чат', 'Yopish': 'Закрыть', 'Masalan: zagranpasport qanday olinadi?': 'Например: как получить загранпаспорт?',
      'Savolingiz': 'Ваш вопрос', 'Yuborish': 'Отправить', 'Javoblar eLink qo\'llanmalari va katalogidan olinadi': 'Ответы берутся из инструкций и каталога eLink',
      'Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.': 'Здравствуйте! 👋 Я помощник eLink. Напишите, что нужно сделать или какой сайт ищете — подберу инструкции и сайты.',
      'Batafsil': 'Подробнее', 'Batafsil: ': 'Подробнее: ', 'Foydali bo\'lishi mumkin': 'Может пригодиться',
      'Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.': 'К сожалению, пока ничего не нашёл. 🙁 Я сохранил вопрос — добавим такую инструкцию в очередь.',
      'Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:': 'Попробуйте другими словами или поищите в каталоге:',
      'Katalogda qidirish': 'Искать в каталоге', 'Barcha qo\'llanmalar': 'Все инструкции',
      'Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:': 'Вот пошаговая инструкция:', 'Mana topganlarim:': 'Вот что я нашёл:',
      'Kerakli saytlar': 'Нужные сайты', 'Mos saytlar': 'Подходящие сайты', 'Bo\'limlar': 'Разделы', 'Qidirilmoqda': 'Ищу' },
    en: { 'Yordamchi': 'Assistant', 'eLink yordamchini ochish': 'Open the eLink assistant', 'eLink yordamchi': 'eLink assistant',
      'Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman': 'What do you need to do? I will find the guide and the site',
      'Suhbatni tozalash': 'Clear chat', 'Yopish': 'Close', 'Masalan: zagranpasport qanday olinadi?': 'e.g. how do I get a passport?',
      'Savolingiz': 'Your question', 'Yuborish': 'Send', 'Javoblar eLink qo\'llanmalari va katalogidan olinadi': 'Answers come from eLink guides and catalog',
      'Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.': 'Hi! 👋 I am the eLink assistant. Tell me what you need to do or which site you are looking for — I will find guides and sites.',
      'Batafsil': 'Details', 'Batafsil: ': 'More: ', 'Foydali bo\'lishi mumkin': 'You may also need',
      'Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.': 'Sorry, I could not find anything yet. 🙁 I saved your question — we will add a guide for it.',
      'Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:': 'Try other words or search the catalog:',
      'Katalogda qidirish': 'Search the catalog', 'Barcha qo\'llanmalar': 'All guides',
      'Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:': 'Here is a step-by-step guide:', 'Mana topganlarim:': 'Here is what I found:',
      'Kerakli saytlar': 'Useful sites', 'Mos saytlar': 'Matching sites', 'Bo\'limlar': 'Sections', 'Qidirilmoqda': 'Searching' }
  };
  function t(x) { return (TR[LANG] && TR[LANG][x]) || x; }
  var KEY = 'elink_yordam_chat' + (LANG === 'uz' ? '' : '_' + LANG);
  var QUICK = {
    uz: ['Pasport olish', 'Elektron imzo (ERI)', 'Soliq to\'lash', 'Kommunal to\'lov', 'Ingliz tili o\'rganish', 'Rasm chizadigan AI'],
    ru: ['Получить паспорт', 'Электронная подпись (ЭЦП)', 'Оплатить налог', 'Коммунальные платежи', 'Учить английский', 'AI для изображений'],
    en: ['Get a passport', 'E-signature (ERI)', 'Pay taxes', 'Utility bills', 'Learn English', 'AI image tools']
  }[LANG];

  var css = '' +
    '.ey-launch{position:fixed;right:20px;bottom:' + BOTTOM + 'px;z-index:950;display:flex;align-items:center;gap:9px;border:0;cursor:pointer;' +
    'font:700 14px/1 "Plus Jakarta Sans",system-ui,sans-serif;color:#fff;padding:13px 18px 13px 14px;border-radius:999px;' +
    'background:linear-gradient(135deg,#8b5cf6,#d946ef);box-shadow:0 10px 28px rgba(139,92,246,.4);transition:transform .15s}' +
    '.ey-launch:hover{transform:translateY(-2px)}.ey-launch i{font-size:16px}' +
    '.ey-launch.ey-hide{display:none}' +
    '.ey-panel{position:fixed;right:20px;bottom:' + BOTTOM + 'px;z-index:960;width:390px;max-width:calc(100vw - 32px);height:min(600px,calc(100vh - 40px));' +
    'display:flex;flex-direction:column;overflow:hidden;border-radius:22px;background:#fff;color:#0f172a;border:1px solid rgba(15,23,42,.08);' +
    'box-shadow:0 24px 70px rgba(15,23,42,.28);font:14px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;animation:eyIn .18s ease}' +
    '.ey-panel[hidden]{display:none}' +
    '@keyframes eyIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.ey-head{display:flex;align-items:center;gap:11px;padding:14px 14px 12px 16px;color:#fff;background:linear-gradient(135deg,#7c3aed,#c026d3)}' +
    '.ey-av{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.18);font-size:17px}' +
    '.ey-head b{display:block;font-size:15.5px;font-weight:800}.ey-head small{display:block;font-size:12px;opacity:.85}' +
    '.ey-x,.ey-clear{flex:none;width:32px;height:32px;border:0;border-radius:999px;cursor:pointer;color:#fff;background:rgba(255,255,255,.16)}' +
    '.ey-clear{margin-left:auto}.ey-x:hover,.ey-clear:hover{background:rgba(255,255,255,.28)}' +
    '.ey-log{flex:1;overflow-y:auto;padding:16px 14px;display:flex;flex-direction:column;gap:12px;background:#f6f7fb}' +
    '.ey-msg{max-width:88%;padding:10px 13px;border-radius:16px;word-wrap:break-word}' +
    '.ey-bot{align-self:flex-start;background:#fff;border:1px solid rgba(15,23,42,.07);border-top-left-radius:6px}' +
    '.ey-me{align-self:flex-end;color:#fff;background:linear-gradient(135deg,#8b5cf6,#d946ef);border-top-right-radius:6px}' +
    '.ey-bot p{margin:0 0 8px}.ey-bot p:last-child{margin:0}' +
    '.ey-sec{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin:10px 0 6px}' +
    '.ey-card{display:flex;gap:10px;align-items:flex-start;padding:10px 11px;margin:0 0 6px;border-radius:12px;border:1px solid #e2e8f0;' +
    'text-decoration:none;color:inherit;background:#fff;transition:border-color .15s}.ey-card:hover{border-color:#8b5cf6}' +
    '.ey-card .ic{flex:none;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:rgba(139,92,246,.1);color:#7c3aed;font-size:13px}' +
    '.ey-card img{flex:none;width:30px;height:30px;border-radius:9px;background:#f8fafc;border:1px solid #eef2f7;padding:3px;object-fit:contain}' +
    '.ey-card b{display:block;font-size:13.5px;line-height:1.3}.ey-card small{display:block;color:#64748b;font-size:12px;line-height:1.4;margin-top:2px}' +
    '.ey-card .ar{margin-left:auto;align-self:center;color:#8b5cf6;font-size:11px}' +
    '.ey-ans{border-left:3px solid #8b5cf6;padding:2px 0 2px 11px;margin:0 0 4px}.ey-ans b{display:block;font-size:13.5px;line-height:1.35;margin-bottom:4px}' +
    '.ey-ans b i{color:#f59e0b}.ey-ans p{margin:0 0 6px;color:#334155;font-size:13.5px}.ey-ans a{font-size:12.5px;font-weight:700;color:#7c3aed;text-decoration:none}' +
    '.dark .ey-ans p{color:#cbd5e1}.dark .ey-ans a{color:#c4b5fd}' +
    '.ey-chips{display:flex;flex-wrap:wrap;gap:6px}' +
    '.ey-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:999px;padding:6px 11px;' +
    'font:600 12.5px/1.2 inherit;cursor:pointer;text-decoration:none}.ey-chip:hover{border-color:#8b5cf6;color:#7c3aed}.ey-chip i{color:#8b5cf6;font-size:11px}' +
    '.ey-typing{display:inline-flex;gap:4px;padding:4px 2px}.ey-typing span{width:7px;height:7px;border-radius:50%;background:#a78bfa;animation:eyDot 1s infinite}' +
    '.ey-typing span:nth-child(2){animation-delay:.15s}.ey-typing span:nth-child(3){animation-delay:.3s}' +
    '@keyframes eyDot{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}' +
    '.ey-form{display:flex;gap:8px;padding:12px;border-top:1px solid #eef2f7;background:#fff}' +
    '.ey-form input{flex:1;min-width:0;font:inherit;font-size:14.5px;color:inherit;background:#f6f7fb;border:1px solid #e2e8f0;border-radius:14px;padding:11px 14px;outline:none}' +
    '.ey-form input:focus{border-color:#8b5cf6;box-shadow:0 0 0 3px rgba(139,92,246,.15)}' +
    '.ey-send{flex:none;width:44px;border:0;border-radius:14px;cursor:pointer;color:#fff;background:linear-gradient(135deg,#8b5cf6,#d946ef);font-size:15px}' +
    '.ey-note{padding:0 14px 10px;background:#fff;font-size:11px;color:#94a3b8;text-align:center}' +
    '.dark .ey-panel{background:#0d1326;color:#e8ecf5;border-color:rgba(255,255,255,.08)}.dark .ey-log{background:#080d1d}' +
    '.dark .ey-bot,.dark .ey-card,.dark .ey-chip{background:#121a31;border-color:#1e2a44;color:#e8ecf5}.dark .ey-card small,.dark .ey-sec{color:#8592aa}' +
    '.dark .ey-card img{background:#fff;border-color:#1e2a44}.dark .ey-form,.dark .ey-note{background:#0d1326;border-color:#1e2a44}' +
    '.dark .ey-form input{background:#121a31;border-color:#1e2a44}.dark .ey-chip{color:#cbd5e1}' +
    '@media (max-width:640px){.ey-panel{right:0;bottom:0;width:100%;max-width:none;height:100%;max-height:100dvh;border-radius:0}' +
    '.ey-launch{right:14px;padding:13px}.ey-launch span{display:none}}' +
    '@media (max-width:768px){.ey-launch{bottom:' + BOTTOM_M + 'px}}';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; }
  function favicon(h) { return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=64'; }
  function guideHref(slug) { return PFX + '/qanday/' + encodeURIComponent(slug) + '/'; }

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'ey-launch';
  launch.setAttribute('aria-label', t('eLink yordamchini ochish'));
  launch.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i><span>' + t('Yordamchi') + '</span>';
  document.body.appendChild(launch);

  var panel, log, input, history = [];
  try { history = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { history = []; }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-30))); } catch (e) {} }

  function build() {
    panel = document.createElement('section');
    panel.className = 'ey-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', t('eLink yordamchi'));
    panel.innerHTML =
      '<div class="ey-head"><span class="ey-av" aria-hidden="true"><i class="fa-solid fa-wand-magic-sparkles"></i></span>' +
      '<div><b>' + t('eLink yordamchi') + '</b><small>' + t('Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman') + '</small></div>' +
      '<button type="button" class="ey-clear" aria-label="' + t('Suhbatni tozalash') + '" title="' + t('Suhbatni tozalash') + '"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></button>' +
      '<button type="button" class="ey-x" aria-label="' + t('Yopish') + '"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>' +
      '<div class="ey-log" aria-live="polite"></div>' +
      '<form class="ey-form"><input type="text" maxlength="200" placeholder="' + t('Masalan: zagranpasport qanday olinadi?') + '" aria-label="' + t('Savolingiz') + '" autocomplete="off" enterkeyhint="send">' +
      '<button class="ey-send" type="submit" aria-label="' + t('Yuborish') + '"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button></form>' +
      '<div class="ey-note">' + t('Javoblar eLink qo\'llanmalari va katalogidan olinadi') + '</div>';
    document.body.appendChild(panel);
    log = panel.querySelector('.ey-log');
    input = panel.querySelector('input');
    panel.querySelector('.ey-x').addEventListener('click', close);
    panel.querySelector('.ey-clear').addEventListener('click', function () { history = []; save(); render(); input.focus(); });
    panel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    panel.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-ask]');
      if (chip) ask(chip.getAttribute('data-ask'));
    });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    render();
  }

  function greeting() {
    return '<p>' + t('Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.') + '</p>' +
      '<div class="ey-chips">' + QUICK.map(function (q) {
        return '<button type="button" class="ey-chip" data-ask="' + esc(q) + '"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' + esc(q) + '</button>';
      }).join('') + '</div>';
  }

  // Tezkor javob: savolga qisqa matnli javob (qo'llanmalardagi savollar va umumiy savollar bazasidan)
  function quickHtml(a) {
    return '<div class="ey-ans"><b><i class="fa-solid fa-lightbulb" aria-hidden="true"></i> ' + esc(a.q) + '</b><p>' + esc(a.a) + '</p>' +
      (a.link ? '<a href="' + esc(/^\//.test(a.link) || /^https?:\/\//.test(a.link) ? a.link : '#') + '"' + (/^https?:/.test(a.link) ? ' target="_blank" rel="noopener"' : '') + '>' +
        (a.title ? t('Batafsil: ') + esc(a.title) : t('Batafsil')) + ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' : '') + '</div>';
  }

  function answerHtml(q, r) {
    var g = r.guides || [], c = r.categories || [], s = r.resources || [], a = r.answers || [];
    // Oddiy suhbat (salom, nima qila olasan, rahmat...): matnli javob + kerak bo'lsa namunaviy savollar
    if (a.length && a[0].talk) {
      return '<p>' + esc(a[0].a).replace(/\n/g, '<br>') + '</p>' +
        (a[0].link && /^https:\/\//.test(a[0].link) ? '<div class="ey-chips"><a class="ey-chip" href="' + esc(a[0].link) + '" target="_blank" rel="noopener"><i class="fa-brands fa-telegram" aria-hidden="true"></i>' + esc(a[0].link.replace(/^https:\/\//, '')) + '</a></div>' : '') +
        (a[0].chips ? '<div class="ey-chips">' + QUICK.map(function (x) {
          return '<button type="button" class="ey-chip" data-ask="' + esc(x) + '"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' + esc(x) + '</button>';
        }).join('') + '</div>' : '');
    }
    if (a.length) {
      var rest = '';
      // Javob qo'llanmadan olingan bo'lsa, o'sha qo'llanma kartasini qayta ko'rsatmaymiz
      g = g.filter(function (x) { return a[0].link !== guideHref(x.slug); });
      if (g.length || s.length) rest = answerHtml(q, { guides: g, resources: s.slice(0, 3), categories: [] }).replace(/^<p>[^<]*<\/p>/, '<div class="ey-sec">' + t('Foydali bo\'lishi mumkin') + '</div>');
      return quickHtml(a[0]) + rest;
    }
    if (!g.length && !c.length && !s.length) {
      return '<p>' + t('Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.') + '</p>' +
        '<p>' + t('Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:') + '</p>' +
        '<div class="ey-chips"><a class="ey-chip" href="' + PFX + '/?q=' + encodeURIComponent(q) + '"><i class="fa-solid fa-grip" aria-hidden="true"></i>' + t('Katalogda qidirish') + '</a>' +
        '<a class="ey-chip" href="' + PFX + '/qanday/"><i class="fa-solid fa-book-open" aria-hidden="true"></i>' + t('Barcha qo\'llanmalar') + '</a></div>';
    }
    var h = '<p>' + (g.length ? t('Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:') : t('Mana topganlarim:')) + '</p>';
    if (g.length) {
      h += g.map(function (x) {
        return '<a class="ey-card" href="' + guideHref(x.slug) + '"><span class="ic" aria-hidden="true"><i class="fa-solid fa-book-open"></i></span>' +
          '<span><b>' + esc(x.title) + '</b>' + (x.duration ? '<small><i class="fa-solid fa-clock" aria-hidden="true"></i> ' + esc(x.duration) + '</small>' : '') + '</span>' +
          '<i class="fa-solid fa-arrow-right ar" aria-hidden="true"></i></a>';
      }).join('');
    }
    if (s.length) {
      h += '<div class="ey-sec">' + (g.length ? t('Kerakli saytlar') : t('Mos saytlar')) + '</div>' + s.map(function (x) {
        return '<a class="ey-card" href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener"><img src="' + favicon(x.host) + '" alt="" loading="lazy">' +
          '<span><b>' + esc(x.n) + '</b><small>' + esc(x.d || x.host) + '</small></span><i class="fa-solid fa-arrow-up-right-from-square ar" aria-hidden="true"></i></a>';
      }).join('');
    }
    if (c.length) {
      h += '<div class="ey-sec">' + t('Bo\'limlar') + '</div><div class="ey-chips">' + c.map(function (x) {
        return '<a class="ey-chip" href="' + PFX + '/kategoriya/' + encodeURIComponent(x.slug) + '/"><i class="fa-solid ' + esc(x.icon || 'fa-folder') + '" aria-hidden="true"></i>' +
          esc(x.name) + ' · ' + (+x.count || 0) + '</a>';
      }).join('') + '</div>';
    }
    return h;
  }

  function render() {
    var h = '<div class="ey-msg ey-bot">' + greeting() + '</div>';
    history.forEach(function (m) {
      h += m.me ? '<div class="ey-msg ey-me">' + esc(m.q) + '</div>' : '<div class="ey-msg ey-bot">' + answerHtml(m.q, m.r) + '</div>';
    });
    log.innerHTML = h;
    log.scrollTop = log.scrollHeight;
  }

  var busy = false;
  function ask(q) {
    q = String(q || '').trim().slice(0, 200);
    if (!q || busy) return;
    busy = true;
    input.value = '';
    history.push({ me: true, q: q });
    render();
    var typing = document.createElement('div');
    typing.className = 'ey-msg ey-bot';
    typing.innerHTML = '<span class="ey-typing" aria-label="' + t('Qidirilmoqda') + '"><span></span><span></span><span></span></span>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    var t0 = Date.now();
    fetch('/api/yordam?q=' + encodeURIComponent(q) + (DRAFTS ? '&qoralama=1' : '') + (LANG === 'uz' ? '' : '&lang=' + LANG))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return { guides: [], resources: [], categories: [], error: true }; })
      .then(function (r) {
        // Juda tez javob ham "o'ylayotgandek" ko'rinsin — o'qish qulay bo'ladi
        setTimeout(function () {
          history.push({ me: false, q: q, r: r });
          save();
          render();
          busy = false;
          input.focus();
        }, Math.max(0, 350 - (Date.now() - t0)));
      });
  }

  var lastFocus;
  function open() {
    lastFocus = document.activeElement;
    if (!panel) build(); else panel.hidden = false;
    launch.classList.add('ey-hide');
    log.scrollTop = log.scrollHeight;
    setTimeout(function () { input.focus(); }, 40);
  }
  function close() {
    if (panel) panel.hidden = true;
    launch.classList.remove('ey-hide');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  launch.addEventListener('click', open);
  window.openElinkYordam = function (q) { open(); if (q) ask(q); };
})();
