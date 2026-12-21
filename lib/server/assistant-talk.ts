// eLink yordamchi: oddiy suhbat savollari (salom, nima qila olasan, rahmat, qalaysan, xayr...) — asl assistant-talk.js.
// AI'siz: savol butunligicha shu andozalardan biriga mos kelsa — tayyor javob (uz / ru / en).
// "salom, pasport olish" kabi savollarda qo'shimcha ma'noli so'z bor — ular odatdagi qidiruvga o'tadi.
// Matn assistant.ts dagi talkNorm() dan o'tgan bo'ladi: kichik harf, kirill → lotin, tutuq belgilarsiz.
import 'server-only';
import type { Lang } from '@/lib/i18n/core';

const P = (s: string) => new RegExp('^(?:' + s + ')$');
const FILL = '(?:\\s*(?:eLink|elink|yordamchi|bot|aka|opa|uka|do?st|brat|bratan|iltimos|po(?:zh|j)aluysta|please|sen|siz|ty|vy|ti|vi|you)\\s*)*';

const INTENTS = [
  { id: 'greet', re: P(FILL + '(?:salom|salem|assalom(?:u)?(?: ?alaykum)?|asalom(?:u)?(?: ?aleykum| ?alaykum)?|assalomu alekum|hayrli kun|xayrli kun|xayrli tong|hayrli tong|xayrli kech|privet|privetik|zdravstvuyte|zdravstvuy|dobr[iy]y den|dobroe utro|dobr[iy]y vecher|salam|hello|hi|hey|hiya|good (?:morning|afternoon|evening))' + FILL + '(?:\\s*!)?') },
  { id: 'how', re: P(FILL + '(?:(?:salom\\s+)?(?:qales(?:an|iz)|qalays(?:an|iz)|qandays(?:an|iz)|yaxshimis(?:an|iz)|ishlar qalay|ishlaring qalay|ahvol(?:lar|ing|ingiz)? qalay|kayfiyat qalay|nima gap|nma gap|kak dela|kak t[iy]|kak v[iy]|kak po[zj]h?ivaesh|how are you|how is it going|whats up|sup))' + FILL) },
  { id: 'can', re: P(FILL + '(?:nima(?:lar)? ?qil(?:a ?ol|ol)asan|nima(?:lar)? ?qil(?:a ?ol|ol)asiz|nima ?qila ?olas(?:an|iz)|nima ?qilas(?:an|iz)|nima ?ish ?qilas(?:an|iz)|nimaga ?qodirs(?:an|iz)|nima ?bilas(?:an|iz)|nimalarni bilas(?:an|iz)|qanday yordam ber(?:a ?ol|ol)as(?:an|iz)|nima ?yordam ber(?:a ?ol|ol)as(?:an|iz)|sen kims(?:an)?|siz kims(?:iz)?|kims(?:an|iz)|o?zing haqingda|ozing haqida|ozingiz haqingizda|imkoniyatlaring|imkoniyatlar(?:ing(?:iz)?)?|yordam|help|pomosh|pomogi|chto t[iy] umeesh|chto v[iy] umeete|chto umeesh|kto t[iy]|t[iy] kto|kto v[iy]|chem mo(?:zh|j)esh pomoch|chem t[iy] mo(?:zh|j)esh pomoch|what can you do|who are you|what are you|how can you help(?: me)?|what do you do)' + FILL + '(?:\\s*\\?)?') },
  { id: 'use', re: P(FILL + '(?:(?:sendan|saytdan|elinkdan|bundan) qanday foydalan(?:aman|ish kerak|ilad[iy])|qanday ishlaysan|qanday ishlaydi|qanday foydalanaman|kak (?:toboy|etim|im) polzovatsya|kak polzovatsya|kak t[iy] rabotaesh|how (?:do i )?use (?:it|this|you)|how does (?:it|this) work)' + FILL) },
  { id: 'thanks', re: P(FILL + '(?:(?:katta |kotta |kop |juda )?(?:rahmat|raxmat|rahmet|raxmet|tashakkur|minnatdorman)|spasibo(?: bolshoe)?|blagodaryu|thanks?(?: a lot| you(?: very much| so much)?)?|thx|ty|zor|ajoyib|super|klass|molodets|good job|great|cool|nice|awesome)' + FILL + '(?:\\s*!)?') },
  { id: 'ok', re: P('(?:ok|okey|okay|xop|xo?p|xorosh|xorosho|ponyatno|tushundim|tushunarli|mayli|bopti|boldi|ha|yoq|da|net|yes|no|got it|understood|alright)') },
  { id: 'bye', re: P(FILL + '(?:xayr|hayr|korishguncha|salomat boling|sog boling|poka|do svidaniya|vsego dobrogo|bye|goodbye|see you|good night|xayrli tun|hayrli tun|spokoynoy nochi)' + FILL) },
  { id: 'elink', re: P(FILL + '(?:elink nima|elink o?zi nima|bu qanday sayt|bu sayt nima|bu nima sayt|bu nima|chto takoe elink|chto eto za sayt|chto eto|what is elink|what is this(?: site)?)' + FILL + '(?:\\s*\\?)?') },
  { id: 'contact', re: P(FILL + '(?:admin(?:ga yozish| bilan boglanish)?|aloqa|boglanish|murojaat|shikoyat|taklif|kontakt|kontakty|svyaz|svyazatsya|napisat adminu|contact(?: us)?|support|feedback|telegram)' + FILL) },
];

const L: Record<Lang, Record<string, string>> = {
  uz: {
    greet: 'Va alaykum assalom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchisiz yoki qanday sayt kerak? Masalan, "pasport olish" yoki "soliq to\'lash" deb yozing.',
    how: 'Rahmat, yaxshi! 😊 Sizga qanday yordam bera olaman? Bajarmoqchi bo\'lgan ishingizni yozing — qo\'llanma va kerakli saytni topaman.',
    can: 'Men quyidagilarda yordam beraman:\n• davlat xizmatlarini onlayn bajarish bo\'yicha qadamma-qadam qo\'llanmalar (pasport, ERI, soliq, jarimalar...);\n• katalogdan kerakli sayt yoki ilovani topish (banklar, AI vositalar, ta\'lim, bozorlar...);\n• tez-tez beriladigan savollarga qisqa javoblar (OneID, BHM, STIR...).\nSavolingizni oddiy so\'z bilan yozing, masalan: "zagranpasport qanday olinadi?"',
    use: 'Savolingizni oddiy so\'z bilan yozing — masalan, "kommunal to\'lov" yoki "ingliz tili o\'rganish". Men mos qo\'llanma, saytlar va bo\'limlarni ko\'rsataman; havolani bossangiz, o\'sha sahifa ochiladi.',
    thanks: 'Arzimaydi! 😊 Yana savol bo\'lsa, yozavering.',
    ok: 'Yaxshi! Yana biror narsa kerak bo\'lsa, yozing. 🙂',
    bye: 'Xayr, salomat bo\'ling! 👋 Kerak bo\'lsa, men shu yerdaman.',
    elink: 'eLink — O\'zbekistondagi foydali saytlar, ilovalar va davlat xizmatlari katalogi hamda ularni qadamma-qadam ishlatish bo\'yicha bepul qo\'llanmalar.',
    contact: 'Taklif, savol yoki xatoni support@elink.uz manziliga yozib yuborishingiz mumkin. Yangi sayt qo\'shish uchun menyudagi "Resurs taklif qilish" tugmasini bosing.',
  },
  ru: {
    greet: 'Здравствуйте! 👋 Я помощник eLink. Что нужно сделать или какой сайт ищете? Например, напишите «получить паспорт» или «оплатить налог».',
    how: 'Спасибо, всё хорошо! 😊 Чем могу помочь? Напишите, что нужно сделать, — найду инструкцию и нужный сайт.',
    can: 'Я помогаю:\n• пошаговыми инструкциями по госуслугам онлайн (паспорт, ЭЦП, налоги, штрафы...);\n• найти нужный сайт или приложение в каталоге (банки, AI-инструменты, обучение, маркетплейсы...);\n• короткими ответами на частые вопросы (OneID, БРВ, ИНН...).\nНапишите вопрос простыми словами, например: «как получить загранпаспорт?»',
    use: 'Напишите вопрос простыми словами — например, «коммунальные платежи» или «учить английский». Я покажу подходящие инструкции, сайты и разделы; нажмите на ссылку — откроется нужная страница.',
    thanks: 'Пожалуйста! 😊 Если будут ещё вопросы — пишите.',
    ok: 'Хорошо! Если что-то понадобится — пишите. 🙂',
    bye: 'До свидания! 👋 Если понадоблюсь — я здесь.',
    elink: 'eLink — каталог полезных сайтов, приложений и госуслуг Узбекистана и бесплатные пошаговые инструкции по ним.',
    contact: 'Предложения, вопросы и ошибки можно отправить на почту support@elink.uz. Чтобы добавить сайт, нажмите «Предложить ресурс» в меню.',
  },
  en: {
    greet: 'Hi! 👋 I am the eLink assistant. What do you need to do, or which site are you looking for? For example, type "get a passport" or "pay taxes".',
    how: 'I am fine, thanks! 😊 How can I help? Tell me what you need to do and I will find the guide and the right site.',
    can: 'I can help with:\n• step-by-step guides for Uzbek government services online (passport, e-signature, taxes, fines...);\n• finding a site or app in the catalog (banks, AI tools, education, marketplaces...);\n• short answers to common questions (OneID, BCA, TIN...).\nJust ask in plain words, e.g. "how do I get a passport?"',
    use: 'Type your question in plain words, e.g. "utility bills" or "learn English". I will show matching guides, sites and sections; tap a link to open the page.',
    thanks: 'You are welcome! 😊 Ask any time.',
    ok: 'Great! Let me know if you need anything else. 🙂',
    bye: 'Bye! 👋 I am here if you need me.',
    elink: 'eLink is a catalog of useful sites, apps and government services in Uzbekistan, with free step-by-step guides.',
    contact: 'You can send ideas, questions or bug reports to support@elink.uz. To add a site, tap "Suggest a resource" in the menu.',
  },
};
const LINK: Record<string, string> = { contact: 'mailto:support@elink.uz' };
const CHIPS = new Set(['greet', 'how', 'can', 'use']);   // bu javoblardan keyin namunaviy savollar ko'rsatiladi

export type TalkAnswer = { talk: true; q: string; a: string; link: string; title: string; chips: boolean; intent: string };

/** normQ: talkNorm() dan o'tgan savol. Mos kelsa — tayyor javob, aks holda null */
export function smallTalk(normQ: string, lang: Lang): TalkAnswer | null {
  const q = String(normQ || '').replace(/\s+/g, ' ').trim();
  if (!q || q.length > 60) return null;
  const hit = INTENTS.find(x => x.re.test(q));
  if (!hit) return null;
  const T = L[lang] || L.uz;
  return { talk: true, q: '', a: T[hit.id], link: LINK[hit.id] || '', title: '', chips: CHIPS.has(hit.id), intent: hit.id };
}
