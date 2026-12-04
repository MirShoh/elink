// Tillar: o'zbekcha (asosiy, /), ruscha (/ru/) va inglizcha (/en/).
// Statik sahifalar (kategoriyalar, resurs sahifalari) va katalog ilovasi shu lug'atdan foydalanadi.
// Resurs tavsiflarining tarjimalari i18n/ru.json va i18n/en.json da (tools/translate-catalog.js yaratadi).
'use strict';
const fs = require('fs');
const path = require('path');

const LANGS = ['uz', 'ru', 'en'];
const PREFIX = { uz: '', ru: '/ru', en: '/en' };
const LOCALE = { uz: 'uz_UZ', ru: 'ru_RU', en: 'en_US' };
const LABEL = { uz: "O'zbekcha", ru: 'Русский', en: 'English' };

// Kategoriya nomi va qisqa tavsifi: [ruscha nom, ruscha tavsif, inglizcha nom, inglizcha tavsif]
const CATS = {
  gov_uz: ['Госуслуги', 'Порталы и приложения государственных услуг Узбекистана: my.gov.uz, налоги, пенсия, документы, коммунальные платежи и другие электронные услуги в одном месте.',
    'Government services', 'Government service portals and apps of Uzbekistan: my.gov.uz, taxes, pensions, documents, utility payments and other e-services in one place.'],
  startups_uz: ['Узбекские стартапы', 'Стартапы и местные онлайн-сервисы, созданные в Узбекистане: доставка, такси, образование, финансы и приложения для повседневной жизни.',
    'Uzbek startups', 'Startups and local online services built in Uzbekistan: delivery, taxi, education, finance and everyday apps.'],
  marketplace_uz: ['Онлайн-маркетплейсы', 'Интернет-магазины и маркетплейсы Узбекистана: Uzum Market, OLX и другие площадки для покупок.',
    'Online marketplaces', 'Online stores and marketplaces in Uzbekistan: Uzum Market, OLX and other shopping platforms.'],
  banks_uz: ['Банковские приложения', 'Мобильные приложения и интернет-банкинг банков и платёжных систем Узбекистана: Payme, Click, Uzum, кабинеты банков.',
    'Banking apps', 'Mobile apps and online banking of Uzbek banks and payment systems: Payme, Click, Uzum and bank cabinets.'],
  telecom_uz: ['Мобильные операторы', 'Личные кабинеты, тарифы и приложения мобильных операторов и интернет-провайдеров Узбекистана.',
    'Mobile operators', 'Personal accounts, plans and apps of Uzbek mobile operators and internet providers.'],
  education: ['Образование', 'Онлайн-платформы обучения: системы вузов и школ (HEMIS, eMaktab), видеоуроки, курсы и подготовка к экзаменам.',
    'Education', 'Online learning platforms: university and school systems (HEMIS, eMaktab), video lessons, courses and exam preparation.'],
  otm_uz: ['Вузы', 'Университеты и институты Узбекистана: государственные и частные вузы, международные университеты в Ташкенте и каталог Mentalaba.',
    'Universities', 'Universities and institutes of Uzbekistan: state and private universities, international universities in Tashkent and the Mentalaba catalog.'],
  tools: ['Полезные инструменты', 'Бесплатные онлайн-инструменты на каждый день: конвертеры файлов, PDF, работа с фото и видео, текст, калькуляторы и другое.',
    'Useful tools', 'Free everyday online tools: file converters, PDF, photo and video editing, text, calculators and more.'],
  languages: ['Изучение языков', 'Приложения и сайты для изучения английского, русского, корейского и других языков: словари, переводчики, подготовка к IELTS и разговорная практика.',
    'Language learning', 'Apps and websites for learning English, Russian, Korean and other languages: dictionaries, translators, IELTS prep and speaking practice.'],
  news_uz: ['Новости', 'Новостные сайты и информационные порталы Узбекистана — новости страны и мира на узбекском и русском языках.',
    'News', 'News sites and information portals of Uzbekistan — national and world news in Uzbek and Russian.'],
  social_entertainment: ['Соцсети', 'Социальные сети, мессенджеры и развлекательные платформы: Telegram, Instagram, YouTube, TikTok и другие.',
    'Social networks', 'Social networks, messengers and entertainment platforms: Telegram, Instagram, YouTube, TikTok and more.'],
  ai_chat: ['AI-чатботы', 'Чатботы и AI-ассистенты: ChatGPT, Claude, Gemini и другие инструменты для общения, письма и анализа.',
    'AI chatbots', 'AI chatbots and assistants: ChatGPT, Claude, Gemini and other tools for chat, writing and analysis.'],
  productivity: ['Продуктивность', 'Инструменты продуктивности: задачи, напоминания, календарь, документы, командная работа и тайм-менеджмент.',
    'Productivity', 'Productivity tools: tasks, reminders, calendars, documents, teamwork and time management.'],
  business: ['Бизнес и маркетинг', 'Онлайн-инструменты для бизнеса и маркетинга: SMM, реклама, CRM, email-маркетинг, SEO и аналитика.',
    'Business & marketing', 'Online tools for business and marketing: SMM, ads, CRM, email marketing, SEO and analytics.'],
  streaming_uz: ['Стриминг и музыка', 'Стриминговые сервисы фильмов, сериалов и музыки — онлайн-кинотеатры и музыкальные платформы, работающие в Узбекистане.',
    'Streaming & music', 'Streaming services for movies, series and music — online cinemas and music platforms available in Uzbekistan.'],
  security: ['Безопасность и VPN', 'Инструменты безопасности в интернете: VPN, менеджеры паролей, антивирусы, двухфакторная защита и приватность.',
    'Security & VPN', 'Online security tools: VPNs, password managers, antivirus, two-factor protection and privacy services.'],
  ai_image: ['AI-изображения', 'Создание и редактирование изображений с помощью ИИ: картинки из текста, удаление фона, улучшение качества и AI-дизайн.',
    'AI images', 'AI image generation and editing: text-to-image, background removal, upscaling and AI design tools.'],
  ai_media: ['AI-медиа', 'AI-инструменты для видео, голоса и музыки: видео из текста, синтез речи, субтитры, монтаж и аватары.',
    'AI media', 'AI tools for video, voice and music: text-to-video, speech synthesis, subtitles, editing and avatars.'],
  ai_dev: ['AI для разработки', 'AI-помощники для программистов: написание и объяснение кода, поиск ошибок и создание приложений.',
    'AI for developers', 'AI assistants for developers: writing and explaining code, finding bugs and building apps.'],
  design: ['Дизайн и креатив', 'Ресурсы для дизайна: графические редакторы, шрифты, иконки, цвета, мокапы и бесплатные фотобанки.',
    'Design & creative', 'Design resources: graphic editors, fonts, icons, colors, mockups and free stock photos.'],
  webdev: ['Веб-разработка', 'Инструменты для веб-разработки: фреймворки, хостинг, API, редакторы кода, тестирование и деплой.',
    'Web development', 'Web development tools: frameworks, hosting, APIs, code editors, testing and deployment.'],
  dev_learning: ['Изучение программирования', 'Платформы для изучения программирования: бесплатные курсы, интерактивные задания, документация и сообщества.',
    'Learn to code', 'Platforms to learn programming: free courses, interactive exercises, documentation and developer communities.'],
  presentations: ['Презентации', 'Инструменты для презентаций: создание слайдов, AI-генераторы, шаблоны и инфографика.',
    'Presentations', 'Presentation tools: slide makers, AI generators, templates and infographics.'],
  science_research: ['Научные исследования', 'Ресурсы для исследований: базы статей, Google Scholar, цитирование, научное письмо и поиск данных.',
    'Science & research', 'Research resources: paper databases, Google Scholar, citations, academic writing and data search.'],
  crypto_finance: ['Финансы и крипто', 'Финансы, инвестиции и криптовалюты: биржи, курсы, кошельки, финансовый анализ и личный бюджет.',
    'Finance & crypto', 'Finance, investing and crypto: exchanges, rates, wallets, financial analysis and personal budgeting.'],
  remote_work: ['Удалённая работа', 'Платформы удалённой работы и фриланса: вакансии, фриланс-биржи, создание резюме и онлайн-найм.',
    'Remote work', 'Remote work and freelance platforms: jobs, freelance marketplaces, resume builders and online hiring.'],
  nocode: ['Сайты без кода', 'Создание сайтов, приложений и автоматизаций без кода: конструкторы, no-code и low-code платформы.',
    'No-code builders', 'Build websites, apps and automations without code: site builders, no-code and low-code platforms.'],
  data_analysis: ['Анализ данных', 'Инструменты анализа и визуализации данных: таблицы, BI, статистика, сервисы для Python и SQL.',
    'Data analysis', 'Data analysis and visualization tools: spreadsheets, BI, statistics, Python and SQL services.'],
  games_uz: ['Игры', 'Онлайн-игры и игровые платформы — игры в браузере, игровые магазины и сообщества игроков.',
    'Games', 'Online games and gaming platforms — browser games, game stores and player communities.'],
  ui_components: ['UI-компоненты', 'Готовые UI-компоненты и библиотеки для веб-интерфейсов: Tailwind, React-компоненты, анимации и шаблоны.',
    'UI components', 'Ready-made UI components and libraries for web interfaces: Tailwind, React components, animations and templates.'],
};

// Asosiy teglar (qolganlari texnik kalit so'zlar — ko'rsatilmaydi)
const TAGS = {
  uz:     { uz: "O'zbek servisi", ru: 'Узбекский сервис', en: 'Uzbek service' },
  dunyo:  { uz: 'Xalqaro', ru: 'Международный', en: 'International' },
  bepul:  { uz: 'Bepul', ru: 'Бесплатно', en: 'Free' },
  pullik: { uz: 'Pullik', ru: 'Платно', en: 'Paid' },
  web:    { uz: 'Veb-sayt', ru: 'Веб-сайт', en: 'Website' },
  mobil:  { uz: 'Mobil ilova', ru: 'Мобильное приложение', en: 'Mobile app' },
};

// Statik sahifalardagi matnlar
const UI = {
  uz: {
    menu: 'Asosiy menyu', resources: 'ta resurs', search: 'Qidirish... (Ctrl+K)', searchLabel: 'Resurslarni qidirish',
    free: 'Bepul', app: 'Ilova', web: 'Veb', home: 'Bosh sahifa', myList: "Shaxsiy ro'yxat", saved: 'Saqlanganlar', picks: 'Tavsiyalar',
    guides: 'Qanday qilinadi?', allGuides: "Barcha qo'llanmalar", isNew: 'Yangi', cats: 'Kategoriyalar', all: 'Barchasi', suggest: 'Resurs taklif qilish',
    openMenu: 'Menyuni ochish', dark: 'Tungi rejim', light: 'Kunduzgi rejim', toDark: "Tungi rejimga o'tish", toLight: "Kunduzgi rejimga o'tish",
    footer: "O'zbekiston uchun onlayn resurslar katalogi", allCats: 'Barcha kategoriyalar',
    sgSub: "Foydali sayt yoki ilovani bilsangiz, katalogga qo'shamiz", sgName: 'Sayt / ilova nomi', sgNamePh: 'Masalan: Zoodpay',
    sgUrl: 'URL manzil', sgDesc: 'Qisqacha tavsif', sgDescPh: 'Bu sayt nima uchun foydali?', sgContact: 'Telegram / telefon',
    optional: '(ixtiyoriy)', sgContactPh: '@username yoki +998...', send: 'Yuborish', sending: 'Yuborilmoqda...', close: 'Yopish',
    sgNeed: 'Nomi va URL kiritilishi shart', sgOk: "Taklifingiz qabul qilindi! Tez orada ko'rib chiqamiz.", sgFail: "Yuborib bo'lmadi, birozdan keyin qayta urinib ko'ring",
    lang: 'Til',
    // kategoriya sahifasi
    catTitle: (n, k) => `${n} — ${k} ta onlayn resurs | eLink.uz`,
    catH1: (n, k) => `${n} — ${k} ta sayt va ilova`,
    catChip: k => `${k} ta resurs`,
    catOpen: (id) => ` Qidiruv, saralash va saqlash uchun <a href="/?url=${encodeURIComponent(id)}">eLink katalogida oching</a>.`,
    catDesc: (n, k, top) => `${n}: ${k} ta foydali sayt va ilova — ${top} va boshqalar.`,
    catLead: n => `${n} bo'yicha eng foydali onlayn resurslar bir joyda.`,
    otherCats: 'Boshqa kategoriyalar', crumbCats: 'Kategoriyalar',
    listTitle: t => `Barcha kategoriyalar — ${t}+ onlayn resurs | eLink.uz`,
    listDesc: (c, t) => `O'zbekiston uchun onlayn resurslar katalogi: ${c} ta kategoriya, ${t} ta sayt va ilova — davlat xizmatlari, banklar, ta'lim, AI vositalar, dizayn, dasturlash va boshqalar.`,
    listH1: 'Onlayn resurslar kategoriyalari', count: k => `${k} ta`,
    // resurs sahifasi
    visit: "Saytga o'tish", openCatalog: 'Katalogda ochish', share: 'Ulashish', copied: 'Havola nusxalandi',
    resTitle: (n, d) => `${n} — ${d} | eLink.uz`,
    resDesc: (n, d, c) => `${n}: ${d}. «${c}» bo'limidagi resurs — manzil, narxi va o'xshash saytlar eLink katalogida.`,
    category: 'Bo\'lim', address: 'Manzil', price: 'Narxi', type: 'Turi',
    guidesFor: n => `${n} bo'yicha qo'llanmalar`, guideNote: '',
    similar: n => `«${n}» bo'limidagi boshqa resurslar`, allInCat: (n, k) => `${n} — barcha ${k} ta resurs`,
    external: 'Tashqi sayt: eLink faqat havolani ko\'rsatadi, sayt egasi emas.', details: 'Batafsil', openSite: 'Saytni ochish',
  },
  ru: {
    menu: 'Главное меню', resources: 'ресурсов', search: 'Поиск... (Ctrl+K)', searchLabel: 'Поиск ресурсов',
    free: 'Бесплатно', app: 'Приложение', web: 'Веб', home: 'Главная', myList: 'Мой список', saved: 'Избранное', picks: 'Подборки',
    guides: 'Как сделать?', allGuides: 'Все инструкции', isNew: 'Новое', cats: 'Категории', all: 'Все', suggest: 'Предложить ресурс',
    openMenu: 'Открыть меню', dark: 'Тёмная тема', light: 'Светлая тема', toDark: 'Включить тёмную тему', toLight: 'Включить светлую тему',
    footer: 'Каталог онлайн-ресурсов для Узбекистана', allCats: 'Все категории',
    sgSub: 'Знаете полезный сайт или приложение? Добавим его в каталог', sgName: 'Название сайта / приложения', sgNamePh: 'Например: Zoodpay',
    sgUrl: 'URL-адрес', sgDesc: 'Краткое описание', sgDescPh: 'Чем полезен этот сайт?', sgContact: 'Telegram / телефон',
    optional: '(необязательно)', sgContactPh: '@username или +998...', send: 'Отправить', sending: 'Отправка...', close: 'Закрыть',
    sgNeed: 'Укажите название и URL', sgOk: 'Спасибо! Мы скоро рассмотрим ваше предложение.', sgFail: 'Не удалось отправить, попробуйте чуть позже',
    lang: 'Язык',
    catTitle: (n, k) => `${n} — ${k} онлайн-ресурсов | eLink.uz`,
    catH1: (n, k) => `${n} — ${k} сайтов и приложений`,
    catChip: k => `${k} ресурсов`,
    catOpen: (id) => ` Для поиска, сортировки и сохранения <a href="/ru/?url=${encodeURIComponent(id)}">откройте в каталоге eLink</a>.`,
    catDesc: (n, k, top) => `${n}: ${k} полезных сайтов и приложений — ${top} и другие.`,
    catLead: n => `Самые полезные онлайн-ресурсы в категории «${n}» в одном месте.`,
    otherCats: 'Другие категории', crumbCats: 'Категории',
    listTitle: t => `Все категории — ${t}+ онлайн-ресурсов | eLink.uz`,
    listDesc: (c, t) => `Каталог онлайн-ресурсов для Узбекистана: ${c} категорий, ${t} сайтов и приложений — госуслуги, банки, образование, AI-инструменты, дизайн, программирование и другое.`,
    listH1: 'Категории онлайн-ресурсов', count: k => `${k}`,
    visit: 'Перейти на сайт', openCatalog: 'Открыть в каталоге', share: 'Поделиться', copied: 'Ссылка скопирована',
    resTitle: (n, d) => `${n} — ${d} | eLink.uz`,
    resDesc: (n, d, c) => `${n}: ${d}. Ресурс из категории «${c}» — адрес, стоимость и похожие сайты в каталоге eLink.`,
    category: 'Категория', address: 'Адрес', price: 'Стоимость', type: 'Тип',
    guidesFor: n => `Инструкции: ${n}`, guideNote: '',
    similar: n => `Другие ресурсы в категории «${n}»`, allInCat: (n, k) => `${n} — все ${k} ресурсов`,
    external: 'Внешний сайт: eLink только даёт ссылку и не является его владельцем.', details: 'Подробнее', openSite: 'Открыть сайт',
  },
  en: {
    menu: 'Main menu', resources: 'resources', search: 'Search... (Ctrl+K)', searchLabel: 'Search resources',
    free: 'Free', app: 'App', web: 'Web', home: 'Home', myList: 'My list', saved: 'Saved', picks: 'Picks',
    guides: 'How-to guides', allGuides: 'All guides', isNew: 'New', cats: 'Categories', all: 'All', suggest: 'Suggest a resource',
    openMenu: 'Open menu', dark: 'Dark mode', light: 'Light mode', toDark: 'Switch to dark mode', toLight: 'Switch to light mode',
    footer: 'Catalog of online resources for Uzbekistan', allCats: 'All categories',
    sgSub: 'Know a useful website or app? We will add it to the catalog', sgName: 'Website / app name', sgNamePh: 'e.g. Zoodpay',
    sgUrl: 'URL', sgDesc: 'Short description', sgDescPh: 'Why is this site useful?', sgContact: 'Telegram / phone',
    optional: '(optional)', sgContactPh: '@username or +998...', send: 'Send', sending: 'Sending...', close: 'Close',
    sgNeed: 'Name and URL are required', sgOk: 'Thank you! We will review your suggestion soon.', sgFail: 'Could not send, please try again later',
    lang: 'Language',
    catTitle: (n, k) => `${n} — ${k} online resources | eLink.uz`,
    catH1: (n, k) => `${n} — ${k} websites and apps`,
    catChip: k => `${k} resources`,
    catOpen: (id) => ` To search, sort and save, <a href="/en/?url=${encodeURIComponent(id)}">open it in the eLink catalog</a>.`,
    catDesc: (n, k, top) => `${n}: ${k} useful websites and apps — ${top} and more.`,
    catLead: n => `The most useful ${n.toLowerCase()} resources in one place.`,
    otherCats: 'Other categories', crumbCats: 'Categories',
    listTitle: t => `All categories — ${t}+ online resources | eLink.uz`,
    listDesc: (c, t) => `Catalog of online resources for Uzbekistan: ${c} categories, ${t} websites and apps — government services, banks, education, AI tools, design, programming and more.`,
    listH1: 'Online resource categories', count: k => `${k}`,
    visit: 'Visit website', openCatalog: 'Open in catalog', share: 'Share', copied: 'Link copied',
    resTitle: (n, d) => `${n} — ${d} | eLink.uz`,
    resDesc: (n, d, c) => `${n}: ${d}. A resource in the “${c}” category — address, pricing and similar websites in the eLink catalog.`,
    category: 'Category', address: 'Address', price: 'Price', type: 'Type',
    guidesFor: n => `Guides for ${n}`, guideNote: '',
    similar: n => `More in “${n}”`, allInCat: (n, k) => `${n} — all ${k} resources`,
    external: 'External website: eLink only links to it and does not own it.', details: 'Details', openSite: 'Open website',
  },
};

// Tavsif tarjimalari (i18n/<til>.json). Yo'q bo'lsa — o'zbekcha matn qoladi.
const DESC = { ru: {}, en: {} };
function loadDesc(dir) {
  for (const l of ['ru', 'en']) {
    try { DESC[l] = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', l + '.json'), 'utf8')).d || {}; }
    catch { DESC[l] = {}; }
  }
}
const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
// Admin paneldan kiritilgan (yoki avtomatik o'girilgan) tarjimalar: site_resources.description_ru / description_en
function addSiteDesc(rows) {
  if (!Array.isArray(rows)) return;
  for (const r of rows) {
    const d = r && norm(r.description);
    if (!d) continue;
    for (const l of ['ru', 'en']) { const t = norm(r['description_' + l]); if (t) DESC[l][d] = t; }
  }
}
const desc = (d, lang) => lang === 'uz' ? d : (DESC[lang][norm(d)] || d);
const hasDesc = (d, lang) => lang === 'uz' || !d || !!DESC[lang][norm(d)];
const catName = (id, uzName, lang) => lang === 'uz' || !CATS[id] ? uzName : CATS[id][lang === 'ru' ? 0 : 2];
const catIntro = (id, uzIntro, lang) => lang === 'uz' || !CATS[id] ? uzIntro : CATS[id][lang === 'ru' ? 1 : 3];

// ── Katalog ilovasi (index.html + render.js) uchun tarjimon: /ru/ va /en/ sahifalarida data.js dan keyin yuklanadi.
// 1) window.DATA dagi kategoriya nomlari va resurs tavsiflarini almashtiradi (qidiruv ham shu tilda ishlaydi);
// 2) sahifadagi o'zbekcha matnlarni (tugmalar, sarlavhalar, placeholder, aria-label) lug'at bo'yicha almashtiradi —
//    render.js ga tegmasdan, chizilgan har yangi qismda (MutationObserver) ham;
// 3) ichki havolalarni (/?cat=..., /kategoriya/...) shu til manzillariga o'giradi.
// Lug'at: i18n/spa.json → { "o'zbekcha matn": ["ruscha", "inglizcha"] } va "re" — raqamli andozalar.
let SPA = { ui: {}, re: [] };
function loadSpa(dir) {
  try { SPA = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'spa.json'), 'utf8')); } catch { SPA = { ui: {}, re: [] }; }
  SPA.ui = SPA.ui || {}; SPA.re = SPA.re || [];
}
function clientScript(lang, cats) {
  const k = lang === 'ru' ? 0 : 1;
  const ui = {}; for (const [uz, tr] of Object.entries(SPA.ui)) if (tr && tr[k]) ui[norm(uz)] = tr[k];
  const re = SPA.re.filter(r => r && r[0] && r[k + 1]).map(r => [r[0], r[k + 1]]);
  const cn = {}; for (const id of Object.keys(CATS)) cn[id] = CATS[id][lang === 'ru' ? 0 : 2];
  Object.assign(cn, (SPA.cats || {})[lang] || {});
  const payload = JSON.stringify({ L: lang, P: PREFIX[lang], U: ui, R: re, C: cn, D: DESC[lang] }).replace(/</g, '\\u003c');
  return `(function(){var X=${payload};
var N=function(s){return String(s||'').replace(/\\s+/g,' ').trim()};

// Asl o'zbekcha matn _t0/_d0 da qoladi — qidiruv o'zbekcha so'z bilan ham topadi
if(window.DATA&&window.DATA.forEach)window.DATA.forEach(function(c){c._t0=c.title;if(X.C[c.id])c.title=X.C[c.id];
  (c.items||[]).forEach(function(i){var t=X.D[N(i.d)];if(t){i._d0=i.d;i.d=t;}});});
var RE=X.R.map(function(r){return[new RegExp('^'+r[0]+'$'),r[1]]});
// "ресурс|ресурса|ресурсов" — songa qarab kerakli shakl (ruscha ko'plik)
function pl(v,num){if(v.indexOf('|')<0)return v;var f=v.split('|'),n=Math.abs(parseInt(String(num).replace(/\\D/g,''),10))||0,
  k=X.L!=='ru'?(n===1?0:1):(n%10===1&&n%100!==11?0:(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?1:2));return f[Math.min(k,f.length-1)]}
function tr(s){var n=N(s);if(!n)return null;var t=X.U[n];if(t)return pl(t,1);
  // Andoza: "$1" ichidagi qism ham lug'atda bo'lsa tarjima qilinadi ("Saqlanganlar ichida qidirish..." → "Поиск: Избранное...")
  for(var i=0;i<RE.length;i++){var r=RE[i][0].exec(n);if(r)return RE[i][1].replace(/\\$(\\d)/g,function(_,k){var g=r[+k]||'';return X.U[N(g)]?pl(X.U[N(g)],1):g});}
  var m=/^([^\\w\\s]*\\s*)([\\d][\\d\\s.,]*\\+?)\\s+(.+)$/.exec(n);if(m&&X.U[m[3]])return m[1]+m[2].trim()+' '+pl(X.U[m[3]],m[2]);
  m=/^(.+?)\\s*\\((\\d+)(?: ta)?\\)$/.exec(n);if(m){var a=X.U[m[1]];if(a||/ ta\\)$/.test(n))return (a?pl(a,1):m[1])+' ('+m[2]+')';}
  m=/^(\\d[\\d\\s]*) ta$/.exec(n);if(m)return m[1];
  return null}
function txt(node){var v=node.nodeValue;if(!v||!/[A-Za-zʻʼ'‘’]/.test(v))return;var t=tr(v);if(t===null||t===N(v))return;
  var m=/^(\\s*)[\\s\\S]*?(\\s*)$/.exec(v);node.nodeValue=m[1]+t+m[2];}
var ATTR=['placeholder','title','aria-label','alt','data-tooltip'];
function el(e){for(var i=0;i<ATTR.length;i++){var a=e.getAttribute(ATTR[i]);if(a){var t=tr(a);if(t!==null&&t!==a)e.setAttribute(ATTR[i],t);}}
  if(e.tagName==='A'&&!e.hasAttribute('data-lang')){var h=e.getAttribute('href');
    if(h&&(h==='/'||/^\\/(\\?|kategoriya\\/|r\\/|qanday\\/)/.test(h)))e.setAttribute('href',X.P+h);
    else if(h&&/^https?:\\/\\/(www\\.)?elink\\.uz\\/?$/.test(h))e.setAttribute('href',X.P+'/');}}
function walk(root){if(root.nodeType===3){txt(root);return}if(root.nodeType!==1)return;
  var tag=root.tagName;if(tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA'||(tag==='INPUT'&&false))return;
  el(root);var w=document.createTreeWalker(root,5,null),n;
  while((n=w.nextNode())){if(n.nodeType===3){var p=n.parentNode&&n.parentNode.tagName;if(p!=='SCRIPT'&&p!=='STYLE'&&p!=='TEXTAREA')txt(n);}else el(n);}}
var busy=false;
var mo=new MutationObserver(function(list){if(busy)return;busy=true;try{list.forEach(function(m){
  if(m.type==='characterData')txt(m.target);else if(m.type==='attributes')el(m.target);else m.addedNodes.forEach(walk);});}finally{busy=false}});
function start(){walk(document.documentElement);mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR.concat(['href'])});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
var t0=document.title;Object.defineProperty(document,'title',{configurable:true,get:function(){return Object.getOwnPropertyDescriptor(Document.prototype,'title').get.call(document)},
  set:function(v){var t=tr(v);Object.getOwnPropertyDescriptor(Document.prototype,'title').set.call(document,t||v)}});
window.ELINK_LANG=X.L;window.elinkT=function(s){return tr(s)||s};
window.elinkD=function(s){return X.D[N(s)]||null};   // resurs tavsifi tarjimasi (admin paneldan kelgan yangilanishlar uchun)
})();`;
}

module.exports = { LANGS, PREFIX, LOCALE, LABEL, CATS, TAGS, UI, DESC, loadDesc, addSiteDesc, loadSpa, clientScript, desc, hasDesc, catName, catIntro, norm };

// ── Qo'llanma sahifalari (qanday.js): o'zbekcha shablondan qurilgan HTML dagi interfeys matnlari va manzillarni almashtiradi
let GUIDE = null;
function guidePairs(dir) {
  if (GUIDE) return GUIDE;
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'guides-ui.json'), 'utf8'));
  const mk = k => {
    const list = [];
    for (const [uz, tr] of Object.entries(raw.ui)) {
      const t = tr[k];
      list.push([uz, t]);
      if (uz.includes("'")) {
        list.push([uz.replace(/'/g, "\'"), t.replace(/'/g, "\'")]);   // JS satr ichida
        list.push([uz.replace(/'/g, '&#39;'), t.replace(/'/g, '&#39;')]); // esc() dan o'tgan
      }
    }
    return list.sort((a, b) => b[0].length - a[0].length);
  };
  GUIDE = { ru: mk(0), en: mk(1), months: raw.months };
  return GUIDE;
}
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
function localizeGuide(html, lang, dir) {
  if (lang === 'uz' || !html) return html;
  const g = guidePairs(dir);
  let s = String(html);
  for (const [a, b] of g[lang]) if (s.includes(a)) s = s.split(a).join(b);
  const mi = lang === 'ru' ? 0 : 1;
  s = s.replace(new RegExp('(\\d{1,2})-(' + UZ_MONTHS.join('|') + '), (\\d{4})', 'g'), (_, d, m, y) => {
    const mn = g.months[mi][UZ_MONTHS.indexOf(m)];
    return lang === 'ru' ? `${d} ${mn} ${y}` : `${mn} ${d}, ${y}`;
  });
  const P = PREFIX[lang];
  return s.replace(/(["'(])\/qanday\//g, `$1${P}/qanday/`).replace(/elink\.uz\/qanday\//g, `elink.uz${P}/qanday/`)
    .replace(/id="gCat" href="\/"/g, `id="gCat" href="${P}/"`).replace(/'\/\?q='/g, `'${P}/?q='`)
    .replace(/"inLanguage":"uz"/g, `"inLanguage":"${lang}"`).replace(/<html lang="uz">/, `<html lang="${lang}">`);
}
module.exports.localizeGuide = localizeGuide;
