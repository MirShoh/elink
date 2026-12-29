// Kategoriya manzillari (slug) va qisqa tavsiflar — asl seo.js dagi META. Server sahifalari va katalog ilovasi (?url=<slug>) uchun umumiy.
// Har kategoriya uchun manzil (slug) va qisqa noyob tavsif. Yangi kategoriya qo'shilsa, slug sarlavhadan
// avtomatik yasaladi; tavsifni bu yerga (ruscha/inglizchasini i18n.js ga) qo'shish tavsiya etiladi.
// Katalog bo'limi manzili: elink.uz/?url=<slug> (slug — /category/<slug>/ bilan bir xil so'z).
// Manzillar 2026-12-19 dan inglizcha; eski o'zbekcha so'zlar LEGACY_SLUG da — eski havolalar 301 bilan yangisiga o'tadi.
export const SPECIAL_SLUG: Record<string, string> = { all: 'all', my_apps: 'my-list', favorites: 'saved', collections: 'picks' };
export const catSlug = (id: string): string => SPECIAL_SLUG[id] || (META[id] || [])[0] || id;
export const META: Record<string, [string, string]> = {
  gov_uz:              ['government-services', "O'zbekiston davlat xizmatlari portallari va ilovalari: my.gov.uz, soliq, pensiya, hujjatlar, kommunal to'lovlar va boshqa elektron xizmatlar bir joyda."],
  startups_uz:         ['uzbek-startups', "O'zbekistonda yaratilgan startaplar va mahalliy onlayn servislar — yetkazib berish, taksi, ta'lim, moliya va kundalik hayot uchun ilovalar."],
  marketplace_uz:      ['online-marketplaces', "O'zbekistondagi onlayn do'konlar va marketpleyslar: Uzum Market, OLX va boshqa xarid platformalari."],
  banks_uz:            ['banking-apps', "O'zbekiston banklari va to'lov tizimlarining mobil ilovalari va internet-banking xizmatlari: Payme, Click, Uzum, bank kabinetlari."],
  telecom_uz:          ['mobile-operators', "O'zbekiston mobil operatorlari va internet provayderlarining shaxsiy kabinetlari, tariflari va ilovalari."],
  education:           ['education', "Onlayn ta'lim platformalari: universitet va maktab tizimlari (HEMIS, eMaktab), video darslar, kurslar va imtihonga tayyorgarlik saytlari."],
  otm_uz:              ['universities', "O'zbekiston oliy ta'lim muassasalari: davlat va xususiy universitetlar, Toshkentdagi xalqaro universitetlar va Mentalaba OTMlar katalogi."],
  tools:               ['useful-tools', "Har kuni kerak bo'ladigan bepul onlayn vositalar: fayl konvertorlari, PDF, rasm va video bilan ishlash, matn, hisoblagichlar va boshqalar."],
  languages:           ['language-learning', "Ingliz, rus, koreys va boshqa tillarni o'rganish uchun ilovalar va saytlar: lug'atlar, tarjimonlar, IELTS tayyorgarlik va suhbat amaliyoti."],
  news_uz:             ['news', "O'zbekiston yangiliklar saytlari va axborot portallari — mamlakat va dunyo yangiliklari o'zbek va rus tillarida."],
  social_entertainment:['social-networks', "Ijtimoiy tarmoqlar, messenjerlar va ko'ngilochar platformalar: Telegram, Instagram, YouTube, TikTok va boshqalar."],
  ai_chat:             ['ai-chatbots', "Sun'iy intellekt chatbotlari va AI yordamchilar: ChatGPT, Claude, Gemini va boshqa suhbat, yozish va tahlil vositalari."],
  productivity:        ['productivity', "Ish samaradorligini oshiruvchi vositalar: vazifalar, eslatmalar, kalendar, hujjatlar, jamoaviy ish va vaqtni boshqarish ilovalari."],
  business:            ['business-marketing', "Biznes va marketing uchun onlayn vositalar: SMM, reklama, CRM, email-marketing, SEO va tahlil servislari."],
  streaming_uz:        ['streaming-music', "Film, serial va musiqa tinglash uchun streaming xizmatlari — O'zbekistonda ishlaydigan onlayn kinoteatrlar va musiqa platformalari."],
  security:            ['security-vpn', "Internetda xavfsizlik vositalari: VPN, parol menejerlari, antiviruslar, ikki bosqichli himoya va maxfiylik servislari."],
  ai_image:            ['ai-image', "Sun'iy intellekt bilan rasm yaratish va tahrirlash: matndan rasm, fon olib tashlash, rasm sifatini oshirish va AI dizayn vositalari."],
  ai_media:            ['ai-media', "Video, ovoz va musiqa uchun AI vositalar: matndan video, ovoz sintezi, subtitr, montaj va avatar yaratish servislari."],
  ai_dev:              ['ai-coding', "Dasturchilar uchun AI yordamchilar: kod yozish, tushuntirish, xatolarni topish va ilova yaratish vositalari."],
  design:              ['design-creative', "Dizayn va kreativ ish uchun resurslar: grafik muharrirlar, shriftlar, ikonkalar, ranglar, mokaplar va bepul rasm banklari."],
  webdev:              ['web-development', "Web dasturlash uchun vositalar va resurslar: frameworklar, hosting, API, kod muharrirlari, test va deploy servislari."],
  dev_learning:        ['learn-programming', "Dasturlashni o'rganish platformalari: bepul kurslar, interaktiv mashqlar, hujjatlar va dasturchilar hamjamiyatlari."],
  presentations:       ['presentation-tools', "Taqdimot tayyorlash vositalari: slayd yaratish, AI taqdimot generatorlari, shablonlar va infografika servislari."],
  science_research:    ['research', "Ilmiy tadqiqot uchun resurslar: maqolalar bazalari, Google Scholar, iqtibos, ilmiy yozuv va ma'lumot qidirish vositalari."],
  crypto_finance:      ['finance-crypto', "Moliya, investitsiya va kriptovalyuta resurslari: birjalar, kurslar, hamyonlar, moliyaviy tahlil va shaxsiy byudjet ilovalari."],
  remote_work:         ['remote-work', "Masofaviy ish va frilans platformalari: vakansiyalar, frilans birjalar, rezyume yaratish va onlayn ishga yollash servislari."],
  nocode:              ['no-code', "Kod yozmasdan sayt, ilova va avtomatlashtirish yaratish vositalari: konstruktorlar, no-code va low-code platformalar."],
  data_analysis:       ['data-analysis', "Ma'lumotlar tahlili va vizualizatsiya vositalari: jadvallar, BI, statistika, Python va SQL uchun servislar."],
  games_uz:            ['games', "Onlayn o'yinlar va o'yin platformalari — brauzerda o'ynash, o'yin do'konlari va o'yinchilar hamjamiyatlari."],
  suggested:           ['suggested', "Foydalanuvchilar taklif qilgan va eLink tekshirgan foydali saytlar — butun dunyodan onlayn vositalar va servislar."],
  ui_components:       ['ui-components', "Web interfeys uchun tayyor UI komponentlar va kutubxonalar: Tailwind, React komponentlari, animatsiyalar va shablonlar."],
};
/** Eski (o'zbekcha) bo'lim so'zi → yangi inglizcha so'z: /kategoriya/<eski>/ va ?url=<eski> eski havolalar uchun */
export const LEGACY_SLUG: Record<string, string> = {
  'davlat-xizmatlari': 'government-services',
  'milliy-startaplar': 'uzbek-startups',
  'onlayn-bozorlar': 'online-marketplaces',
  'bank-ilovalari': 'banking-apps',
  'mobil-operatorlar': 'mobile-operators',
  'talim-resurslari': 'education',
  'otmlar': 'universities',
  'foydali-vositalar': 'useful-tools',
  'til-organish': 'language-learning',
  'yangiliklar': 'news',
  'ijtimoiy-tarmoqlar': 'social-networks',
  'ai-chatbotlar': 'ai-chatbots',
  'ish-samarasi': 'productivity',
  'biznes-va-marketing': 'business-marketing',
  'streaming-va-musiqa': 'streaming-music',
  'xavfsizlik-va-vpn': 'security-vpn',
  'ai-rasm': 'ai-image',
  'ai-dasturlash': 'ai-coding',
  'dizayn-va-kreativ': 'design-creative',
  'web-dasturlash': 'web-development',
  'dasturlash-organish': 'learn-programming',
  'taqdimot-vositalari': 'presentation-tools',
  'ilmiy-tadqiqot': 'research',
  'moliya-va-kripto': 'finance-crypto',
  'masofaviy-ish': 'remote-work',
  'kodsiz-sayt-yaratish': 'no-code',
  'malumotlar-tahlili': 'data-analysis',
  'oyinlar': 'games',
  'takliflar': 'suggested',
  'ui-komponentlar': 'ui-components',
  'barchasi': 'all',
  'shaxsiy': 'my-list',
  'saqlanganlar': 'saved',
  'tavsiyalar': 'picks',
};
export const stripEmoji = (s: unknown) => String(s || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim();
export const slugify = (s: unknown) => stripEmoji(s).toLowerCase()
  .replace(/[ʻʼ'`‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const safeUrl = (u: unknown) => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
export const host = (u: unknown) => { try { return new URL(String(u)).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
export const cut = (s: unknown, n: number) => { const v = String(s || '').trim(); if (v.length <= n) return v; const t = v.slice(0, n); return t.slice(0, Math.max(t.lastIndexOf(' '), n - 15)).replace(/[\s,.:;—-]+$/, '') + '…'; };
export const favicon = (h: string, sz = 64) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=${sz}`;
/** Admin panelda qo'yilgan logo manzili; yo'q bo'lsa '' — favicon. data.js'dagi `l` ishlatilmaydi: ularning yarmidan ko'pi ochilmaydi */
export const logoOf = (i: { logoUrl?: string }) => { const v = String(i.logoUrl || '').trim(); return /^(https?:\/\/|\/|data:image\/)/i.test(v) ? v : ''; };
export const SITE = 'https://elink.uz';
