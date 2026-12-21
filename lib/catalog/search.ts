// ─── Aqlli qidiruv: o'zbek / rus / ingliz tillarida, kirill ↔ lotin, imlo xatolari, qo'shimchalar va sinonimlar ───
// Har bir resurs uchun so'zlar ro'yxati bir marta tuziladi (nom, domen, tavsif, bo'lim, teglar; ruscha/inglizcha
// sahifada o'zbekcha asl tavsif ham). Savol so'zlari: aniq mos → boshlanishi mos → 1–2 harf xato bilan mos.
// Natija: 0 (mos emas) yoki ball (qanchalik yuqori — shuncha oldinda).
// Asl render.js → SEARCH ning aynan o'zi (faqat savol endi doim parametr sifatida beriladi).
// Eslatma: bu fayl `node` da to'g'ridan-to'g'ri ishga tushadi (search.check.mjs) — faqat o'chiriladigan TS sintaksisi.

type SItem = { n?: string; u?: string; d?: string; _d0?: string; t?: string[] };
type SCat = { title?: string; _t0?: string } | null | undefined;
type Field = { w: number; words: string[]; pairs: string[] };
type Doc = { name: string; fields: Field[] };

const CYR: Record<string, string> = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o',
  'п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya',
  'ў':'o','қ':'q','ғ':'g','ҳ':'h'};
export const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] ?? c)
  .replace(/[ʻʼ‘’'`´]/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();
const STOP = new Set(('va bilan uchun ham yoki bu shu qanday qilib nima qayerda kerak bor eng ' +
  'i v na s dlya ili kak gde chto eto po ot do iz za the a an and or for to of in on with best top free').split(' '));
const UZ_SUF = /(larning|larini|lardan|larga|larda|ning|lari|dagi|lar|dan|ga|ka|qa|da|ni|ini|si)$/;
const RU_SUF = /(iyami|yami|ami|ogo|ego|omu|emu|iyu|uyu|aya|yaya|iye|oye|iy|yy|oy|ey|ov|ev|am|yam|om|em|ax|yax|ix|ie|oe|ye|a|ya|o|e|i|u|yu)$/;
const EN_SUF = /(ing|ers|er|es|s)$/;
const stem = (w: string) => {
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
  'rezyume rezume resume cv', 'frilans freelance', 'savdo torgovlya shop magazin dokon store', 'kiyim odezhda clothes',
  // Ruscha so'rovlar (topilmagan qidiruvlardan): "как восстановить взлом телеграм", "штраф", "справка", "скачать"
  'tiklash tiklanish vosstanov restore recover recovery', 'buzish buzilgan vzlom vzlomal xak xaker hack hacked',
  'jarima shtraf penalty', 'parol password', 'yuklab skachat skachivan download', 'malumotnoma spravka certificate',
  'pensiya pension', 'nafaqa posobie allowance benefit', 'guvohnoma prava udostoveren license licence',
  'nikoh brak marriage', 'ajrashish ajralish razvod divorce', 'meros nasledstvo inheritance', 'akkaunt akkount account profil profile',
  'maqola statya stati article paper', 'royxat registratsiya registration propiska',
  'siqish kichraytirish szhat szhatie compress compressor resize razmer', 'valyuta dollar evro rubl currency exchange obmen',
  'shaxsiyat lichnost personality temperament xarakter mbti', 'navbat ochered queue', 'bogcha detsad sadik kindergarten', 'kontrakt kontrakta tuition'
].map(g => g.split(' ').map(stem));
// Sinonim so'z boshi sifatida faqat 4+ harfli bo'lsa ("nalog" → "nalogovaya"); qisqasi faqat aynan yoki ko'plikda
// ("tax" → "taxi" EMAS: aks holda "soliq" qidirsa taksi ilovalari chiqib qolardi; "car" → "career" ham)
const synHit = (w: string, x: string) => w === x || (x.length >= 4 ? w.startsWith(x) : w === x + 's');
const SYN_OF = new Map<string, Set<string>>();
SYN.forEach(g => g.forEach(w => { const s = SYN_OF.get(w) || new Set<string>(); g.forEach(x => s.add(x)); SYN_OF.set(w, s); }));

const words = (s: unknown) => norm(s).split(' ').filter(w => w && !STOP.has(w));
// Ko'p uchraydigan ruscha / translit imlo xatolari — savol so'zi to'g'ri shaklga keltiriladi ("востаг", "востановить" → "vosstanov...")
const FIX: [RegExp, string][] = [
  [/^vosta[ngk]\w*/, 'vosstanovit'], [/^vozstan\w*/, 'vosstanovit'], [/^vslom\w*/, 'vzlom'], [/^shtraph\w*/, 'shtraf'],
  [/^vat+s?ap+\w*/, 'whatsapp'], [/^vots?ap+\w*/, 'whatsapp'], [/^wats?ap+$/, 'whatsapp'], [/^insta(gram+)?$/, 'instagram'],
  [/^(yu|u)tu[bp]e?$/, 'youtube'], [/^telegra?m+a?$/, 'telegram'], [/^tele?gram+$/, 'telegram'], [/^paspa?rt\w*/, 'pasport'],
  [/^spravk\w*/, 'spravka'], [/^skac?hat\w*/, 'skachat'], [/^maqala\w*/, 'maqola'],
];
const fix = (w: string) => { for (const [re, to] of FIX) if (re.test(w)) return to; return w; };
const host = (u: unknown) => { try { return new URL(String(u)).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
// Qo'shimcha kalit so'zlar (tavsifda yo'q, lekin odamlar shu so'z bilan qidiradi). Kalit — resurs nomi (kichik harf).
// Topilmagan qidiruvlardan (admin "Qidiruvlar"): "pasport", "ID karta", "dollar kursi", "PDF kichraytirish"...
const KW: Record<string, string> = {
  'my.gov.uz': "pasport id karta biometrik shaxsiy guvohnoma haydovchilik prava propiska ro'yxatga olish ma'lumotnoma spravka jarima nafaqa tug'ilganlik",
  'oneid': 'login kirish parol akkaunt',
  'kurs.uz': 'dollar valyuta kursi evro rubl',
  'cbu.uz': 'dollar valyuta kursi markaziy bank',
  'xe currency': 'dollar valyuta kursi konvertor',
  'smallpdf': 'pdf kichraytirish resize birlashtirish',
  'pdf24': 'pdf kichraytirish resize birlashtirish',
  'ilovepdf': 'pdf kichraytirish siqish resize birlashtirish',
  'tinypng': 'rasm siqish resize',
  'adliya.uz': "nikoh ajrashish tug'ilganlik guvohnoma fhdyo zags",
  'e-notarius': 'notarius ishonchnoma doverennost',
  'mfa.uz': 'konsullik chet el pasport',
  'telegram': 'tg telega messenjer',
};
const docs = new WeakMap<object, Doc>();
function docOf(item: SItem, cat: SCat): Doc {
  let d = docs.get(item);
  if (d) return d;
  // pairs — yonma-yon ikki so'z qo'shib yozilgani: "livestream" → "live stream", "chatbot" → "chat bot"
  const f = (text: unknown, w: number): Field => {
    const raw = norm(text).split(' ').filter(Boolean);
    return { w, words: words(text).map(stem), pairs: raw.slice(1).map((x, k) => raw[k] + x) };
  };
  d = {
    name: norm(item.n),
    fields: [f(item.n, 6), f(host(item.u).replace(/\./g, ' '), 4), f(item.d, 2.2), f(item._d0, 1.6),
      f(cat ? cat.title : '', 1.4), f(cat ? cat._t0 : '', 1), f((item.t || []).join(' '), 0.6), f(KW[String(item.n || '').toLowerCase()], 5)]
  };
  docs.set(item, d);
  return d;
}
function lev1(a: string, b: string, max: number) {   // tahrir masofasi (max dan oshsa — max+1)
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
function tokScore(t: string, w: string) {
  if (w === t) return 1;
  if (t.length >= 2 && w.startsWith(t)) return t.length <= 3 && w.length > t.length ? 0.55 : 0.85;   // qisqa so'z boshqa so'zning boshi bo'lsa — kuchsizroq
  // Savol so'zi resurs so'zidan biroz uzun ("telegramm" → "telegram"); resurs so'zi savolning 60% idan qisqa bo'lsa — mos emas
  // ("livebrid" → "live" emas: aks holda nomida/tavsifida "live" bor hamma narsa chiqib qolardi)
  if (t.length >= 4 && w.length >= 4 && t.startsWith(w) && w.length >= t.length * 0.6) return 0.7;
  // Imlo xatosi: 6+ harfli so'zda 1 ta, 9+ harflida 2 ta xato; birinchi harf bir xil bo'lishi kerak
  if (t.length >= 6 && w[0] === t[0]) { const max = t.length >= 9 ? 2 : 1; const d = lev1(t, w.slice(0, t.length + max), max); if (d <= max) return d === 1 ? 0.6 : 0.45; }
  if (t.length >= 3 && w.length > t.length && w.endsWith(t)) return 0.3;   // kuchsiz: "nalog" → "Analog", "karta" → "Flipkart" oldinga chiqmasin   // qo'shma nom: "vpn" → "protonvpn"
  if (t.length >= 6 && w.length >= 5 && w.startsWith(t.slice(0, t.length - 2))) return 0.45;   // umumiy o'zak: "udalit" → "udalenie"
  return 0;
}
type QTok = { t: string; raw: string; syn: string[] };
let lastQ: string | null = null, qTokens: QTok[] = [], qNorm = '', cache = new WeakMap<object, number>();
// Havola bilan qidirsa ("https://prisamor.com/ru/photo/...") — faqat domen bo'yicha ("prisamor com")
const urlQuery = (q: string) => {
  const m = /^\s*(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:[\/?#:]\S*)?\s*$/i.exec(q);
  return m && (/^\s*https?:\/\//i.test(q) || /[\/?#]/.test(q)) ? m[1] : q;
};
function prepare(q: string) {
  if (q === lastQ) return;
  lastQ = q; cache = new WeakMap();
  const q2 = urlQuery(q);
  qNorm = norm(q2);
  let ws = words(q2).map(fix);
  // Oxirgi so'z hali yozilyapti va bitta harf ("Arxiv o") — uni hisobga olmaymiz
  if (ws.length > 1 && ws[ws.length - 1].length === 1) { ws = ws.slice(0, -1); qNorm = ws.join(' '); }
  qTokens = ws.map(raw => { const t = stem(raw); return { t, raw, syn: [...(SYN_OF.get(t) || [])].filter(x => x !== t) }; });
}
/** Moslik bali (0 — mos emas). cat — bo'lim (nomi ham qidiriladi) */
export function score(item: SItem, cat: SCat, q: string): number {
  prepare(q || '');
  if (!qTokens.length && !qNorm) return 1;
  if (cache.has(item)) return cache.get(item)!;
  const d = docOf(item, cat);
  let total = 0, hit = 0;
  for (const { t, raw, syn } of qTokens) {
    let best = 0;
    for (const fl of d.fields) for (const w of fl.words) {
      let s = tokScore(t, w);
      // Nomdagi 5+ harfli so'z savol so'zining boshi bo'lsa — kuchsiz moslik ("prezentatsiya" → Prezi, Prezo)
      if (!s && fl === d.fields[0] && w.length >= 5 && t.startsWith(w)) s = 0.5;
      if (s < 0.85) for (const x of syn) { if (synHit(w, x)) { s = Math.max(s, 0.35); break; } }   // sinonim — aniq so'zdan pastroq ("to'lov": avval Click/Payme, keyin Apple Pay)
      if (s * fl.w > best) best = s * fl.w;
    }
    if (raw.length >= 5) for (const fl of d.fields) if (0.9 * fl.w > best && fl.pairs.includes(raw)) best = 0.9 * fl.w;
    // Qo'shib yozilgan savol: "livestream" — resursda "stream" va "live" alohida bo'lsa ham (ikkala qismi ham bo'lishi shart)
    if (!best && raw.length >= 7) {
      const all = d.fields.flatMap(fl => fl.words.map(w => ({ w, fw: fl.w })));
      for (const { w, fw } of all) {
        if (w.length < 3 || !raw.startsWith(w)) continue;
        const rest = raw.slice(w.length);
        if (rest.length >= 3 && all.some(x => x.w === rest || x.w === stem(rest) || (rest.length >= 4 && x.w.startsWith(rest)))) { best = Math.max(best, 0.8 * fw); }
      }
    }
    if (best > 0) hit++;
    total += best;
  }
  let s = 0;
  if (qTokens.length && hit === qTokens.length) s = total;                      // hamma so'z topildi
  else if (qTokens.length >= 3 && hit >= qTokens.length - 1) s = total * 0.5;   // uzun savolda bitta so'z yetmasa ham
  // Nomning o'zi bilan moslik — eng oldinga
  if (qNorm && d.name === qNorm) s += 30;
  // 1–2 harfli savol ("id") — nom boshlanishi bonusi yo'q: aks holda "id" → Idea, Ideogram chiqib, ID karta xizmatlari pastda qolardi
  else if (qNorm.length >= 3 && d.name.startsWith(qNorm)) s += 15;
  else if (qNorm.length >= 3 && (' ' + d.name + ' ').includes(' ' + qNorm + ' ')) s += 8;
  else if (s > 0 && qNorm.length >= 3 && d.name.replace(/ /g, '').includes(qNorm.replace(/ /g, ''))) s += 4;   // "vpn" → ProtonVPN, NordVPN
  cache.set(item, s);
  return s;
}
// "To'g'ri yozilgan" qidiruv: har bir so'z biror resursda aynan, so'z boshi sifatida yoki sinonim orqali bor
// (imlo xatosiga chidamli moslik bu yerda hisobga olinmaydi) — tarixga faqat shunday qidiruv yoziladi
export function strict(item: SItem, cat: SCat, q: string): boolean {
  prepare(q);
  if (!qTokens.length) return !!qNorm && docOf(item, cat).name.includes(qNorm);
  const d = docOf(item, cat);
  return qTokens.every(({ t, syn }) => d.fields.some(fl => fl.words.some(w =>
    w === t || (t.length >= 2 && w.startsWith(t)) || syn.some(x => synHit(w, x)))));
}

export const SEARCH = { score, norm, strict };
