// Kategoriya manzillari (slug) va qisqa tavsiflar — asl seo.js dagi META. Server sahifalari va katalog ilovasi (?url=<slug>) uchun umumiy.
// Har kategoriya uchun manzil (slug) va qisqa noyob tavsif. Yangi kategoriya qo'shilsa, slug sarlavhadan
// avtomatik yasaladi; tavsifni bu yerga (ruscha/inglizchasini i18n.js ga) qo'shish tavsiya etiladi.
// Katalog bo'limi manzili: elink.uz/?url=<slug> (slug — /kategoriya/<slug>/ bilan bir xil so'z)
export const SPECIAL_SLUG: Record<string, string> = { all: 'barchasi', my_apps: 'shaxsiy', favorites: 'saqlanganlar', collections: 'tavsiyalar' };
export const catSlug = (id: string): string => SPECIAL_SLUG[id] || (META[id] || [])[0] || id;
export const META: Record<string, [string, string]> = {
  gov_uz:              ['davlat-xizmatlari', "O'zbekiston davlat xizmatlari portallari va ilovalari: my.gov.uz, soliq, pensiya, hujjatlar, kommunal to'lovlar va boshqa elektron xizmatlar bir joyda."],
  startups_uz:         ['milliy-startaplar', "O'zbekistonda yaratilgan startaplar va mahalliy onlayn servislar — yetkazib berish, taksi, ta'lim, moliya va kundalik hayot uchun ilovalar."],
  marketplace_uz:      ['onlayn-bozorlar', "O'zbekistondagi onlayn do'konlar va marketpleyslar: Uzum Market, OLX va boshqa xarid platformalari."],
  banks_uz:            ['bank-ilovalari', "O'zbekiston banklari va to'lov tizimlarining mobil ilovalari va internet-banking xizmatlari: Payme, Click, Uzum, bank kabinetlari."],
  telecom_uz:          ['mobil-operatorlar', "O'zbekiston mobil operatorlari va internet provayderlarining shaxsiy kabinetlari, tariflari va ilovalari."],
  education:           ['talim-resurslari', "Onlayn ta'lim platformalari: universitet va maktab tizimlari (HEMIS, eMaktab), video darslar, kurslar va imtihonga tayyorgarlik saytlari."],
  otm_uz:              ['otmlar', "O'zbekiston oliy ta'lim muassasalari: davlat va xususiy universitetlar, Toshkentdagi xalqaro universitetlar va Mentalaba OTMlar katalogi."],
  tools:               ['foydali-vositalar', "Har kuni kerak bo'ladigan bepul onlayn vositalar: fayl konvertorlari, PDF, rasm va video bilan ishlash, matn, hisoblagichlar va boshqalar."],
  languages:           ['til-organish', "Ingliz, rus, koreys va boshqa tillarni o'rganish uchun ilovalar va saytlar: lug'atlar, tarjimonlar, IELTS tayyorgarlik va suhbat amaliyoti."],
  news_uz:             ['yangiliklar', "O'zbekiston yangiliklar saytlari va axborot portallari — mamlakat va dunyo yangiliklari o'zbek va rus tillarida."],
  social_entertainment:['ijtimoiy-tarmoqlar', "Ijtimoiy tarmoqlar, messenjerlar va ko'ngilochar platformalar: Telegram, Instagram, YouTube, TikTok va boshqalar."],
  ai_chat:             ['ai-chatbotlar', "Sun'iy intellekt chatbotlari va AI yordamchilar: ChatGPT, Claude, Gemini va boshqa suhbat, yozish va tahlil vositalari."],
  productivity:        ['ish-samarasi', "Ish samaradorligini oshiruvchi vositalar: vazifalar, eslatmalar, kalendar, hujjatlar, jamoaviy ish va vaqtni boshqarish ilovalari."],
  business:            ['biznes-va-marketing', "Biznes va marketing uchun onlayn vositalar: SMM, reklama, CRM, email-marketing, SEO va tahlil servislari."],
  streaming_uz:        ['streaming-va-musiqa', "Film, serial va musiqa tinglash uchun streaming xizmatlari — O'zbekistonda ishlaydigan onlayn kinoteatrlar va musiqa platformalari."],
  security:            ['xavfsizlik-va-vpn', "Internetda xavfsizlik vositalari: VPN, parol menejerlari, antiviruslar, ikki bosqichli himoya va maxfiylik servislari."],
  ai_image:            ['ai-rasm', "Sun'iy intellekt bilan rasm yaratish va tahrirlash: matndan rasm, fon olib tashlash, rasm sifatini oshirish va AI dizayn vositalari."],
  ai_media:            ['ai-media', "Video, ovoz va musiqa uchun AI vositalar: matndan video, ovoz sintezi, subtitr, montaj va avatar yaratish servislari."],
  ai_dev:              ['ai-dasturlash', "Dasturchilar uchun AI yordamchilar: kod yozish, tushuntirish, xatolarni topish va ilova yaratish vositalari."],
  design:              ['dizayn-va-kreativ', "Dizayn va kreativ ish uchun resurslar: grafik muharrirlar, shriftlar, ikonkalar, ranglar, mokaplar va bepul rasm banklari."],
  webdev:              ['web-dasturlash', "Web dasturlash uchun vositalar va resurslar: frameworklar, hosting, API, kod muharrirlari, test va deploy servislari."],
  dev_learning:        ['dasturlash-organish', "Dasturlashni o'rganish platformalari: bepul kurslar, interaktiv mashqlar, hujjatlar va dasturchilar hamjamiyatlari."],
  presentations:       ['taqdimot-vositalari', "Taqdimot tayyorlash vositalari: slayd yaratish, AI taqdimot generatorlari, shablonlar va infografika servislari."],
  science_research:    ['ilmiy-tadqiqot', "Ilmiy tadqiqot uchun resurslar: maqolalar bazalari, Google Scholar, iqtibos, ilmiy yozuv va ma'lumot qidirish vositalari."],
  crypto_finance:      ['moliya-va-kripto', "Moliya, investitsiya va kriptovalyuta resurslari: birjalar, kurslar, hamyonlar, moliyaviy tahlil va shaxsiy byudjet ilovalari."],
  remote_work:         ['masofaviy-ish', "Masofaviy ish va frilans platformalari: vakansiyalar, frilans birjalar, rezyume yaratish va onlayn ishga yollash servislari."],
  nocode:              ['kodsiz-sayt-yaratish', "Kod yozmasdan sayt, ilova va avtomatlashtirish yaratish vositalari: konstruktorlar, no-code va low-code platformalar."],
  data_analysis:       ['malumotlar-tahlili', "Ma'lumotlar tahlili va vizualizatsiya vositalari: jadvallar, BI, statistika, Python va SQL uchun servislar."],
  games_uz:            ['oyinlar', "Onlayn o'yinlar va o'yin platformalari — brauzerda o'ynash, o'yin do'konlari va o'yinchilar hamjamiyatlari."],
  suggested:           ['takliflar', "Foydalanuvchilar taklif qilgan va eLink tekshirgan foydali saytlar — butun dunyodan onlayn vositalar va servislar."],
  ui_components:       ['ui-komponentlar', "Web interfeys uchun tayyor UI komponentlar va kutubxonalar: Tailwind, React komponentlari, animatsiyalar va shablonlar."],
};
export const stripEmoji = (s: unknown) => String(s || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim();
export const slugify = (s: unknown) => stripEmoji(s).toLowerCase()
  .replace(/[ʻʼ'`‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const safeUrl = (u: unknown) => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
export const host = (u: unknown) => { try { return new URL(String(u)).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
export const cut = (s: unknown, n: number) => { const v = String(s || '').trim(); if (v.length <= n) return v; const t = v.slice(0, n); return t.slice(0, Math.max(t.lastIndexOf(' '), n - 15)).replace(/[\s,.:;—-]+$/, '') + '…'; };
export const favicon = (h: string, sz = 64) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=${sz}`;
export const SITE = 'https://elink.uz';
