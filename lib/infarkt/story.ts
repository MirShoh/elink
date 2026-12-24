// "Infarktga qizil kartochka" hikoya-o'yini (/infarkt/): matnlar va ball hisobi. Brauzer ham, server ham shundan o'qiydi:
// server ballni brauzerga ishonmay, javoblardan qaytadan hisoblaydi. Tibbiy matnlar o'zgarsa, shifokor ko'rib chiqsin.

export type Opt = { t: string; ok?: boolean; hp?: number; min?: number; r: string };
export type Scene = { id: string; time: string; art: Art; say?: string; q: string; opts: Opt[] };
export type Art = "morning" | "street" | "campus" | "cafe" | "study" | "evening" | "night" | "father" | "phone" | "wait" | "door" | "granny";

const YN = ["Ha", "Yoʻq", "Bilmayman"];
export const TEST: { q: string; o: string[]; a: number; r: string }[] = [
  { q: "Infarkt xavfini kamaytirish mumkinmi?", o: YN, a: 0, r: "Sogʻlom turmush tarzi infarkt xavfini kamaytiradi." },
  { q: "Tamaki infarkt xavfini oshiradimi?", o: YN, a: 0, r: "Tamaki yurak uchun asosiy xavf omillaridan biri." },
  { q: "Yuqori qon bosimi doim alomat beradimi?", o: YN, a: 1, r: "Yoʻq, koʻpincha sezilmaydi. Shuning uchun oʻzingizni yaxshi his qilsangiz ham, bosimni oʻlchatib turing." },
  { q: "Yurakni asrash uchun jismoniy harakatdan saqlanish kerakmi?", o: YN, a: 1, r: "Yoʻq, aksincha: har kuni faol boʻlish yurakni asrashga yordam beradi." },
  { q: "Koʻkrakdagi bosuvchi ogʻriq infarkt belgisi boʻlishi mumkinmi?", o: YN, a: 0, r: "Bosuvchi, siquvchi ogʻriq yoki noqulaylik infarkt alomati boʻlishi mumkin." },
  { q: "Infarktga shubha boʻlsa, nima qilamiz?", o: ["Oʻtib ketishini kutamiz", "Darhol 103 yoki 112 ga qoʻngʻiroq qilamiz", "Bemor oʻzi mashinada shifoxonaga boradi"], a: 1, r: "Kutmaymiz, darhol 103 yoki 112 ga qoʻngʻiroq qilamiz. Bemor mashina haydamaydi." },
];

/** 1-bob: bitta tanlov, oqibati bilan davom etadi (hp — yurak quvvati) */
export const DAY: Scene[] = [
  { id: "d1", time: "07:00", art: "morning", q: "Uygʻondingiz. Darsga bir yarim soat bor. Nonushtaga nima olasiz?", opts: [
    { t: "Energetik ichimlik va chips", hp: -8, r: "Shakar va tuz koʻp. Bir soatdan keyin yana ochqaysiz." },
    { t: "Tuxum, sabzavot va choy", ok: true, hp: 6, r: "Kun yaxshi boshlandi. Yurak sabzavotli, tuzi kam ovqatni yoqtiradi." },
    { t: "Hech narsa, vaqtim yoʻq", hp: -4, r: "Och qoringa tushgacha chidash qiyin, keyin fastfudga qoʻl uzatasiz." }] },
  { id: "d2", time: "08:10", art: "street", q: "Universitet uch bekat narida. Qanday borasiz?", opts: [
    { t: "Piyoda, yoʻl-yoʻlakay musiqa eshitib", ok: true, hp: 6, r: "Yigirma daqiqa yurish. Har kungi harakat yurakka foydali." },
    { t: "Taksi chaqiraman", hp: -4, r: "Qulay, lekin bugungi harakat imkoniyati ketdi." },
    { t: "Avtobus, bir bekat oldin tushib qolaman", ok: true, hp: 4, r: "Yaxshi yechim: harakatni kun tartibiga shunday qoʻshsa boʻladi." }] },
  { id: "d3", time: "11:00", art: "campus", say: "Tortib koʻr, bu sigaret emas-ku, shunchaki veyp!", q: "Tanaffusda kursdoshingiz veyp uzatdi.", opts: [
    { t: "Bir marta tortib koʻraman", hp: -12, r: "Elektron sigaret ham yurakka zarar yetkazadi. “Bir marta” koʻpincha odatga aylanadi." },
    { t: "“Yoʻq, rahmat. Yur, choy ichamiz”", ok: true, hp: 8, r: "Qisqa, qat’iy va doʻstona. Veypga qizil kartochka!" },
    { t: "Indamay yonida turaman", hp: -5, r: "Tutunni siz ham yutdingiz. Chetga oʻtish yoki “yoʻq” deyish yaxshiroq." }] },
  { id: "d4", time: "13:00", art: "cafe", q: "Tushlik. Doʻstlar bilan oshxonadasiz.", opts: [
    { t: "Lavash, kartoshka fri va kola", hp: -9, r: "Bitta tushlikda ortiqcha tuz, yogʻ va shakar." },
    { t: "Shoʻrva, salat va suv", ok: true, hp: 7, r: "Sabzavot bor, shirin ichimlik yoʻq. Yurak rahmat aytadi." },
    { t: "Lavash, lekin suv bilan", hp: -2, r: "Kola oʻrniga suv yaxshi. Tuz va yogʻ esa hali ham koʻp." }] },
  { id: "d5", time: "16:00", art: "study", q: "Kurs ishi uchun uch soatdan beri kompyuter oldidasiz.", opts: [
    { t: "Tugatmaguncha turmayman", hp: -6, r: "Uzoq oʻtirish kamharakatlikning eng koʻp uchraydigan koʻrinishi." },
    { t: "Turib, besh daqiqa yuraman va choʻzilaman", ok: true, hp: 6, r: "Faol tanaffus yurakka ham, diqqatga ham foyda." },
    { t: "Telefonda video koʻrib dam olaman", hp: -3, r: "Koʻz ham, tana ham dam olmadi: siz hali ham oʻtiribsiz." }] },
  { id: "d6", time: "19:00", art: "evening", say: "Bosimim 155 ekan. Mayli, boshim ogʻrimayapti-ku.", q: "Uyda otangiz bosimini oʻlchadi va qoʻl siltadi. Nima deysiz?", opts: [
    { t: "“Ogʻrimasa, demak hammasi joyida”", hp: -8, r: "Yuqori bosim koʻpincha alomatsiz kechadi. E’tiborsiz qoldirish xavfli." },
    { t: "“Dada, ertaga birga shifokorga boramiz”", ok: true, hp: 8, r: "Toʻgʻri. Yuqori bosimni shifokor bilan nazorat qilish kerak." },
    { t: "“Qoʻshnining dorisidan iching”", hp: -8, r: "Birovning dorisi mos kelmasligi mumkin. Dorini faqat shifokor belgilaydi." }] },
  { id: "d7", time: "23:30", art: "night", q: "Ertaga oraliq nazorat. Hali ikki mavzu qoldi.", opts: [
    { t: "Tonggacha oʻtiraman, 4 soat uxlasam boʻldi", hp: -8, r: "Kam uyqu yurakka ham, xotiraga ham zarar. Kattalarga odatda kamida 7 soat kerak." },
    { t: "Asosiysini takrorlab, uxlayman", ok: true, hp: 7, r: "Dam olgan miya yaxshi eslaydi, yurak ham tiklanadi." },
    { t: "Qahva ichib, serial ham koʻraman", hp: -8, r: "Uyqu ham, tayyorgarlik ham qolmadi." }] },
];

/** 2-bob: otasini ko'zdan kechirish nuqtalari */
export const LOOK: { id: string; t: string; r: string; x: number; y: number }[] = [
  { id: "ter", t: "Peshona", r: "Sovuq ter bosgan, rangi oqargan.", x: 50, y: 25 },
  { id: "kokrak", t: "Koʻkrak", r: "“Ustimga tosh qoʻyib qoʻyganday, bosyapti.”", x: 50, y: 56 },
  { id: "qol", t: "Chap qoʻl", r: "Ogʻriq chap qoʻli va yelkasiga tarqalyapti.", x: 71, y: 58 },
  { id: "nafas", t: "Nafas", r: "Nafasi qisilyapti, gapirishga qiynalyapti.", x: 34, y: 44 },
];
export const LOOK_NOTE = "Infarktda ogʻriq boʻyin, jagʻ yoki orqaga ham tarqalishi, holsizlik, bosh aylanishi, koʻngil aynishi ham boʻlishi mumkin. Alomatlarning hammasi birga boʻlishi shart emas.";

/** 2–3-boblar: bitta tanlov, xatosi vaqt oladi (min); to'g'risi izohda ko'rsatiladi */
export const CALL: Scene = { id: "call", time: "", art: "father", say: "Hozir oʻtib ketadi, bolam...", q: "Birinchi boʻlib nima qilasiz?", opts: [
  { t: "Choy damlab, biroz kutaman", min: 10, r: "Oʻn daqiqa oʻtdi. Ogʻriq kuchaydi. Kutish yurak mushagining koʻproq zararlanishiga olib keladi." },
  { t: "Tez yordam chaqiraman", ok: true, r: "Toʻgʻri. Infarktga shubha boʻlsa, har bir daqiqa muhim." },
  { t: "Mashinada oʻzimiz boramiz", min: 8, r: "Yoʻlda ahvoli ogʻirlashsa, yordam bera olmaysiz. Mashinagacha yetaklash ham yurakka yuk. Qaytdingiz, 8 daqiqa ketdi." },
  { t: "Internetdan alomatlarni qidiraman", min: 5, r: "Besh daqiqa oʻtdi. Alomatlar allaqachon yetarli: bosuvchi ogʻriq, sovuq ter, nafas qisilishi." }] };
export const DISP: Scene[] = [
  { id: "s1", time: "", art: "phone", say: "103, eshitaman. Nima boʻldi?", q: "Dispetcherga nima deysiz?", opts: [
    { t: "“Tezroq keling, dadam yomon!”", min: 1, r: "Dispetcher qayta soʻradi: “Aynan nima bezovta qilyapti?” Bir daqiqa ketdi." },
    { t: "“Otam 52 yoshda, koʻkragi bosib ogʻriyapti, qoʻliga tarqalyapti, sovuq ter bosgan”", ok: true, r: "Aniq. Dispetcher ahvol jiddiyligini darhol tushundi." },
    { t: "“Bilmadim, mazasi yoʻq shekilli”", min: 1, r: "Dispetcher qoʻshimcha savollar berishga majbur boʻldi. Bir daqiqa ketdi." }] },
  { id: "s2", time: "", art: "phone", say: "Manzilingiz? Qachon boshlandi?", q: "Javob bering.", opts: [
    { t: "“Maktab yonidagi uy, topasiz”", min: 3, r: "Bunday uylar koʻp. Aniqlashtirishga uch daqiqa ketdi." },
    { t: "Koʻcha, uy, podyezd, qavat va ogʻriq boshlangan vaqtni aytaman", ok: true, r: "Aniq manzil va boshlangan vaqt yordamni tezlashtiradi." },
    { t: "“Manzilni keyin yozib yuboraman”", min: 3, r: "Brigada manzilsiz yoʻlga chiqa olmaydi. Uch daqiqa ketdi." }] },
  { id: "s3", time: "", art: "phone", say: "Brigada yoʻlga chiqdi. Aloqada qoling.", q: "Nima qilasiz?", opts: [
    { t: "Goʻshakni qoʻyib, qarindoshlarga qoʻngʻiroq qilaman", min: 1, r: "Dispetcher aytmoqchi boʻlgan koʻrsatmalar qolib ketdi. Qayta bogʻlanishga bir daqiqa ketdi." },
    { t: "Goʻshakni qoʻymay, koʻrsatmalarni tinglayman", ok: true, r: "Toʻgʻri. Dispetcher ruxsat bermaguncha aloqani uzmang." }] },
];
export const WAIT: Scene[] = [
  { id: "w1", time: "", art: "wait", q: "Otangiz xonada u yoqdan bu yoqqa yuribdi. Nima qilasiz?", opts: [
    { t: "Harakatni toʻxtatib, qulay holatda oʻtqazaman", ok: true, r: "Tinch holatda yurakka yuk kamayadi. Yoqasini ham boʻshatdingiz." },
    { t: "“Yuring, yursangiz ochiladi”", min: 2, r: "Harakat yurakka yuk. Ogʻriq kuchaydi, darhol oʻtqazish kerak." }] },
  { id: "w2", time: "", art: "wait", say: "Menda yurak dorisi bor, shundan bering!", q: "Qoʻshni dori olib chiqdi.", opts: [
    { t: "Beraman, zarari yoʻq-ku", min: 2, r: "Birovning dorisi zarar qilishi mumkin. Buni avval dispetcherdan soʻrash kerak edi." },
    { t: "Bermayman, avval dispetcherdan soʻrayman", ok: true, r: "Toʻgʻri. Faqat dispetcher koʻrsatmasiga amal qiling." }] },
  { id: "w3", time: "", art: "wait", say: "Yaxshiman, mashinani oʻzim haydab bora qolay.", q: "Otangiz kalitni oldi.", opts: [
    { t: "“Mayli, sekin haydang”", min: 4, r: "Eshikkacha borib, boshi aylandi. Qaytarib oʻtqazdingiz. Bemor hech qachon mashina haydamasin." },
    { t: "“Yoʻq, dada. Tez yordam yoʻlda, kutamiz”", ok: true, r: "Alomat kamaysa ham, xavf oʻtgan boʻlmaydi." }] },
  { id: "w4", time: "", art: "door", q: "Brigada yetib kelay dedi. Hovli darvozasi yopiq.", opts: [
    { t: "Oʻzim yuguraman, otam yolgʻiz tursin", min: 1, r: "Shu payt ahvoli oʻzgarsa, yonida hech kim boʻlmaydi. Bemorni yolgʻiz qoldirmang." },
    { t: "Ukamni yuboraman, oʻzim nafasi va hushini kuzataman", ok: true, r: "Darvoza ochildi, otangiz ham nazoratda." }] },
];
export const FAST: { t: string; ask: string; r: string }[] = [
  { t: "Yuzini tekshiring", ask: "“Jilmayib koʻring”", r: "Yuzining bir tomoni osilib qoldi." },
  { t: "Qoʻlini tekshiring", ask: "“Ikki qoʻlingizni koʻtaring”", r: "Bir qoʻli pastga tushib ketdi." },
  { t: "Nutqini tekshiring", ask: "“Ismingizni ayting”", r: "Gapi tushunarsiz, soʻzlari chalkash." },
];
export const STROKE: Scene = { id: "f1", time: "", art: "granny", q: "Uchala belgi ham bor. Nima qilasiz?", opts: [
  { t: "Yotib dam olsin, ertaga koʻramiz", min: 0, r: "Insultda ham kutish mumkin emas. Bitta belgi boʻlsa ham, darhol 103 yoki 112." },
  { t: "Darhol 103 ga qoʻngʻiroq qilaman", ok: true, r: "Toʻgʻri. Tez yordam kelguncha yarim oʻtirgan holatda yotqizing, toza havo kirsin, xotirjam saqlang." }] };
export const PROMISES = ["Har kuni koʻproq harakat qilaman", "Suv ichaman, foydali ovqatlarni tanlayman", "Tamaki va veypdan voz kechaman", "Yaqinlarimga infarkt belgilari va 103 haqida aytaman"];

/** Ta'lim bosqichi va undagi kurslar soni */
export const LEVELS: Record<string, number> = { Bakalavriat: 5, Magistratura: 2 };
export const levelOk = (b: unknown, k: unknown) => typeof b === "string" && Object.hasOwn(LEVELS, b) && Number.isInteger(k) && (k as number) >= 1 && (k as number) <= LEVELS[b];
const FIL = ["oʻzbek", "ingliz", "rus", "nemis", "arab", "turk", "fransuz", "xitoy", "koreys"], LING = ["oʻzbek", "rus", "ingliz", "fransuz", "nemis"];
/** Turon universiteti yo'nalishlari (2026-yil 24-dekabrdagi ro'yxat) */
export const DIRS: Record<string, string[]> = {
  Bakalavriat: ["Iqtisodiyot", "Bank ishi", "Buxgalteriya hisobi", "Psixologiya", "Tarix", "Xalqaro munosabatlar", "Davolash ishi", "Pediatriya ishi", "Kimyo", "Biologiya", "Geografiya", ...FIL.map(t => `Filologiya va tillarni oʻqitish (${t})`)],
  Magistratura: ["Tarix", "Iqtisodiyot", "Biologiya", "Pedagogika nazariyasi va tarixi", "Adabiyotshunoslik", ...LING.map(t => `Lingvistika (${t} tili)`)],
};
export const dirOk = (b: string, y: string) => Object.hasOwn(DIRS, b) && DIRS[b].includes(y);
/** Qidiruv: apostrof turi va so'zlar tartibi ahamiyatsiz */
const plain = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’'`´]/g, "");
export const findDirs = (b: string, q: string) => (DIRS[b] || []).filter(d => plain(q).split(/\s+/).every(w => plain(d).includes(w)));

/** Ism: kamida 2 harf, raqam va begona belgilarsiz */
export const nameOk = (s: string) => /^[\p{L}\p{M}][\p{L}\p{M} .ʻʼ‘’'`´-]*$/u.test(s) && (s.match(/\p{L}/gu) || []).length >= 2;

// ── Javoblar va hisob ──
export const RETRY: Scene[] = [CALL, ...DISP, ...WAIT, STROKE];
/** log: sahna → tanlovlar tartibi (faqat birinchisi hisobga olinadi) */
export type Answers = { pre: (number | null)[]; post: (number | null)[]; log: Record<string, number[]>; prom: number[] };
export const emptyAnswers = (): Answers => ({ pre: [], post: [], log: {}, prom: [] });

export type Result = { pre: number; post: number; day: number; sos: number; hp: number; delay: number; total: number; max: number; pct: number; end: 0 | 1 | 2; done: boolean };
export function evaluate(a: Answers): Result {
  const test = (x: (number | null)[]) => TEST.filter((q, i) => x[i] === q.a).length;
  const first = (s: Scene) => s.opts[a.log[s.id]?.[0]];
  const day = DAY.filter(s => first(s)?.ok).length, sos = RETRY.filter(s => first(s)?.ok).length;
  const hp = Math.max(5, Math.min(100, DAY.reduce((n, s) => n + (first(s)?.hp || 0), 55)));
  const delay = RETRY.reduce((n, s) => n + (first(s)?.min || 0), 0);
  const pre = test(a.pre), post = test(a.post), total = day + sos + post, max = DAY.length + RETRY.length + TEST.length;
  const done = TEST.every((_, i) => a.pre[i] != null && a.post[i] != null) && [...DAY, ...RETRY].every(s => first(s)) && a.prom.length > 0;
  return { pre, post, day, sos, hp, delay, total, max, pct: Math.round(total / max * 100), end: delay <= 3 ? 0 : delay <= 12 ? 1 : 2, done };
}

/** Tashqaridan kelgan javoblarni tozalaydi: noto'g'ri raqam, begona sahna, takror tanlov o'tmaydi */
export function cleanAnswers(x: unknown): Answers {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, out = emptyAnswers();
  const int = (v: unknown, n: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
  for (const k of ["pre", "post"] as const) out[k] = TEST.map((q, i) => { const v = Array.isArray(o[k]) ? (o[k] as unknown[])[i] : null; return int(v, q.o.length) ? v as number : null; });
  const log = (o.log && typeof o.log === "object" ? o.log : {}) as Record<string, unknown>;
  for (const s of [...DAY, ...RETRY]) {
    const v = Object.hasOwn(log, s.id) ? log[s.id] : null;
    if (Array.isArray(v)) { const l = [...new Set(v.filter(j => int(j, s.opts.length)) as number[])]; if (l.length) out.log[s.id] = l.slice(0, 1); }
  }
  if (Array.isArray(o.prom)) out.prom = [...new Set(o.prom.filter(j => int(j, PROMISES.length)) as number[])].sort();
  return out;
}
export const cleanText = (v: unknown, n: number) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
