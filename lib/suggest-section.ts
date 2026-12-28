// Taklifga mos bo'limni topish: katalogdagi resurslarning nomi va tavsifi (uz/ru/en) dan o'rganadi — tashqi xizmat yo'q.
// Naive Bayes (so'z → bo'lim) va eng o'xshash resurslar (kNN, TF-IDF) natijasi qo'shiladi. Faqat maslahat: qarorni admin beradi.
export type Doc = { id: string; text: string };          // id — bo'lim, text — nom + tavsif(lar)
export type Guess = { id: string; p: number };            // p — 0..1, birinchi uchtasi

const STOP = new Set(('the and for with your you from that this are can its our free online tool website site app web page pages without use using into any all more one new not have has bepul uchun bilan orqali sayt sayti onlayn yoki ham eng bir hamda kerak bo\'lgan beradi qilish uz com www https http '
  + 'для или это как все без что онлайн сайт бесплатный бесплатно бесплатные сервис вам ваш его она они при также').split(' '));
/** So'zlar: kichik harf, belgilarsiz; uzun so'z 6 harfgacha qisqartiriladi (o'zbek va rus qo'shimchalari uchun) */
export function words(s: string): string[] {
  const out: string[] = [];
  for (const w of String(s || '').toLowerCase().replace(/[ʻʼ‘’`´]/g, "'").match(/[\p{L}\p{N}']+/gu) || []) {
    const x = w.replace(/^'+|'+$/g, '');
    if (x.length < 2 || STOP.has(x) || /^\d+$/.test(x)) continue;
    out.push(x.length > 6 ? x.slice(0, 6) : x);
  }
  return out;
}

// Aniq belgilar (uz/ru/en). Og'irlik ball sifatida qo'shiladi; nomda uchrasa ikki baravar.
const RULES: [string, number, RegExp][] = [
  ['games_uz', .7, /\b(video ?games?|browser games?|puzzles?|gameplay|arcade|roguelike|rpg|loot|racing|solitaire|sudoku|minigames?|word games?|clicker|play(?:able)? (?:free )?(?:online )?game|game (?:guide|wiki))\b|boshqotirma|o'yin(?!chi)|мини-?игр|головоломк|(?:^|[^\p{L}])игр(?:а|ы|у|е)(?!\p{L})/iu],
  ['security', .7, /\bvpn\b|\bproxy\b|antivirus|malware|phishing|password manager|fingerprint(?:ing)?|leaks?\b|xavfsizlik|parol(?:lar)? (?:sax|yar)|антивирус|(?:менеджер|генератор) парол/iu],
  ['telecom_uz', .9, /\be-?sims?\b|mobil (?:internet|operator|aloqa)|roaming|роуминг|мобильн\p{L}+ (?:интернет|связ|оператор)/iu],
  ['languages', .65, /(?:learn(?:ing)?|practi[sc]e|speak(?:ing)?|study) (?:\p{L}+ )?(?:english|french|german|spanish|korean|japanese|chinese|polish|arabic|russian|italian|turkish|uzbek)|(?:english|french|german|spanish|korean|japanese|chinese|polish|arabic|russian|italian|turkish) (?:learn|speaking|vocab|phrase|words|grammar|practice)|vocabulary|flashcards?|til o'rgan|so'z(?:lar)?ni yodla|изучени\p{L}+ (?:\p{L}+ )?(?:язык|слов)|(?:английск|немецк|корейск|польск|французск)\p{L}+ язык/iu],
  ['education', .55, /worksheets?|classroom|teachers?|students?|\bielts\b|\bmath\b|geometry|quiz|\bexams?\b|o'quvchi|o'qituvchi|maktab|imtihon|abituriyent|\bdtm\b|учител|школьн|ученик|\bегэ\b|геометри|столиц/iu],
  ['crypto_finance', .65, /crypto|bitcoin|wallet|stocks?\b|invest(?:ing|ment|or)|trading|forex|blockchain|budget(?:ing)? (?:app|tracker)|personal finance|kripto|aksiya(?:lar)? (?:bozor|sotib)|investits|инвестиц|криптовалют|акци[йяи] (?:рынк|компан)/iu],
  ['banks_uz', .7, /кредитн\p{L}+ (?:калькул|карт)|bank ilova|\bkredit\b|ipoteka|ипотек/iu],
  ['ai_dev', .7, /(?:ai|llm|model)\p{L}* (?:api|gateway|agents? (?:platform|framework))|api gateway|openai[- ]compatible|coding (?:agent|assistant)|\bmcp\b|нейросет\p{L}+ api/iu],
  ['ai_image', .6, /ai (?:image|photo|picture|headshot|art|portrait)|(?:image|photo|picture)s? (?:generator|with ai)|text[- ]to[- ]image|ai (?:rasm|surat)|генератор (?:картин|изображен)/iu],
  ['ai_media', .65, /ai (?:video|voice|music|song|avatar|audio|dubbing)|text[- ]to[- ](?:video|speech)|image[- ]to[- ]video|\btts\b|voice cloning|ai (?:musiqa|ovoz)|нейросет\p{L}+ (?:видео|музык)/iu],
  ['ai_chat', .5, /ai (?:chat|companion|assistant|girlfriend|tutor)|chatbot|чат-?бот/iu],
  ['tools', .55, /\bpdf\b|convert(?:er|s|ir)\b|compress|resize|\bqr[- ]?(?:kod|code|код)|file (?:sharing|transfer)|merge|random (?:name )?picker|generator of|units? convert|watermark|calculator|\bgif\b|utility|windows (?:app|desktop)|kalkulyator|o'giradi|конверт(?:ер|ир)|калькулятор|сжат/iu],
  ['design', .55, /\blogos?\b|\bfonts?\b|palettes?|color (?:scheme|palette)|interior|typograph|mockups?|illustrat|signature|3d (?:model|materials?)|interyer|shrift|палитр|шрифт|интерьер|дизайн/iu],
  ['streaming_uz', .7, /\bradio\b|stream(?:ing)? (?:music|movies?|tv)|movies?\b|karaoke|\bkino|radio(?:lar)|lyrics|радио|фильм|сериал|караоке/iu],
  ['business', .55, /\bcrm\b|\bb2b\b|\bseo\b|marketing|outreach|leads?\b|e-?commerce|pricing|shopify|amazon seller|\bsales\b|tadbirkor|biznes|marketing|тендер|маркетинг|продаж|бизнес/iu],
  ['productivity', .5, /to-?do|task manager|planner|calendar|habit|note-?taking|\bnotes\b|pomodoro|travel (?:rules|guide|plan)|vazifalar|eslatma|планировщик|заметк|привыч/iu],
  ['nocode', .65, /no-?code|website builder|app builder|build (?:a )?(?:website|app)s? without|sayt yarat|конструктор (?:сайт|магаз)|создат\p{L}+ (?:сайт|интернет-магазин)/iu],
  ['webdev', .5, /developers?\b|\bjson\b|\bcss\b|\bhtml\b|\bapi\b|regex|hosting|domain name|localhost|debug|dasturchi|разработчик/iu],
  ['remote_work', .65, /freelanc|remote (?:work|jobs?)|job (?:board|search)|vacanc|\bcv\b|resume builder|ish (?:top|o'rin)|vakansiya|ваканси|фриланс|резюме/iu],
  ['news_uz', .6, /\bnews (?:site|agency|radar|feed)|yangiliklar|новост/iu],
  ['presentations', .65, /slides?\b|presentations?\b|taqdimot|презентаци/iu],
  ['science_research', .6, /research papers?|citations?|scientific|scholar|ilmiy|научн/iu],
  ['data_analysis', .5, /data (?:analysis|visuali|analytics)|dashboards?|spreadsheets?|\bsql\b|csv/iu],
  ['dev_learning', .55, /learn (?:to code|python|javascript|programming)|coding (?:course|lessons?)|dasturlashni o'rgan|уроки программир/iu],
  ['social_entertainment', .5, /\bmemes?\b|instagram|tiktok|social network|telegram (?:bot|kanal)|мем(?:ы|ов)/iu],
  ['gov_uz', .7, /davlat (?:xizmat|organ)|vazirlig|hokimi|\.gov\.uz|министерств/iu],
  ['marketplace_uz', .6, /onlayn (?:do'kon|bozor)|marketplace|маркетплейс|интернет-магазин/iu],
  // O'zbekistondagi xizmat: davlat, bank, aloqa emas bo'lsa — milliy startap
  ['startups_uz', .6, /o'?zbekiston|toshkent|tashkent|uzbekistan|узбекистан|ташкент|https?:\/\/[\w.-]+\.uz(?:\/|\s|$)/iu],
];

export function trainer(docs: Doc[]) {
  const sets = docs.map(d => new Set(words(d.text)));
  const df = new Map<string, number>(), cat = new Map<string, { n: number; w: Map<string, number>; sum: number }>(), post = new Map<string, number[]>();
  sets.forEach((s, i) => {
    let c = cat.get(docs[i].id); if (!c) cat.set(docs[i].id, c = { n: 0, w: new Map(), sum: 0 });
    c.n++;
    for (const w of s) { df.set(w, (df.get(w) || 0) + 1); c.w.set(w, (c.w.get(w) || 0) + 1); c.sum++; let p = post.get(w); if (!p) post.set(w, p = []); p.push(i); }
  });
  const N = docs.length, V = df.size;
  const idf = (w: string) => Math.log(1 + N / (df.get(w) || 1));
  const len = sets.map(s => Math.sqrt([...s].reduce((a, w) => a + idf(w) ** 2, 0)) || 1);
  /** text — birinchi qatori nom, keyin havola va tavsif. skip — sinov uchun: shu hujjat hisobga olinmaydi */
  return (text: string, skip = -1): Guess[] => {
    const q = [...new Set(words(text))].filter(w => df.has(w));
    if (!q.length) return [];
    const mine = skip >= 0 ? sets[skip] : null;
    // Bayes: har bo'limda so'z uchrash ehtimoli
    const nb = [...cat].map(([id, c]) => {
      const own = mine && docs[skip].id === id;
      let s = .5 * Math.log(Math.max(1, c.n - (own ? 1 : 0)));
      for (const w of q) s += Math.min(1, idf(w) / 5) * Math.log(((c.w.get(w) || 0) - (own && mine!.has(w) ? 1 : 0) + .15) / (c.sum + .15 * V));
      return [id, s] as const;
    });
    const top = Math.max(...nb.map(x => x[1])), T = 1 + q.length / 12;
    const e = nb.map(([id, s]) => [id, Math.exp((s - top) / T)] as const), es = e.reduce((a, x) => a + x[1], 0);
    const score = new Map(e.map(([id, v]) => [id, NB_W * v / es]));
    // kNN: eng o'xshash 12 ta resurs
    const sim = new Map<number, number>();
    for (const w of q) for (const i of post.get(w)!) if (i !== skip) sim.set(i, (sim.get(i) || 0) + idf(w) ** 2);
    const near = [...sim].map(([i, v]) => [i, v / len[i]] as const).sort((a, b) => b[1] - a[1]).slice(0, 12), ks = near.reduce((a, x) => a + x[1] ** 2, 0) || 1;
    for (const [i, v] of near) score.set(docs[i].id, (score.get(docs[i].id) || 0) + (1 - NB_W) * v ** 2 / ks);
    const low = text.replace(/[ʻʼ‘’`´]/g, "'"), head = low.split('\n')[0], ids = new Set(cat.keys());
    for (const [id, w, re] of RULES) if (ids.has(id) && re.test(low)) score.set(id, (score.get(id) || 0) + w * (re.test(head) ? 1.5 : 1));
    const all = [...score.values()].reduce((a, v) => a + v, 0) || 1;
    for (const [id, v] of score) score.set(id, v / all);
    return [...score].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, p]) => ({ id, p: Math.round(p * 100) / 100 }));
  };
}
const NB_W = .6;
