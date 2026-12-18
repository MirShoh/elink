// Aqlli qidiruvning kichik tekshiruvi: node lib/catalog/search.check.mjs  (Node 22.18+/24 — TS turlarini o'zi olib tashlaydi)
import assert from 'node:assert/strict';
import { score, strict, norm } from './search.ts';

const gov = { title: 'Davlat xizmatlari' };
const ai = { title: 'AI chatbotlar', _t0: 'AI chatbotlar' };
const soliq = { n: 'Soliq.uz', u: 'https://soliq.uz/', d: "Soliq to'lash va hisobotlar", t: ['uz', 'web'] };
const pasport = { n: 'Biometrik pasport', u: 'https://pasport.uz/', d: 'Pasport olish uchun ariza', t: ['uz'] };
const taxi = { n: 'Yandex Taxi', u: 'https://taxi.yandex.uz/', d: 'Taksi chaqirish', t: ['mobil'] };
const telegram = { n: 'Telegram', u: 'https://telegram.org/', d: 'Messenjer', t: ['web'] };
const chatgpt = { n: 'ChatGPT', u: 'https://chat.openai.com/', d: 'Suniy intellekt yordamchisi', _d0: "Sun'iy intellekt", t: ['web'] };

// Kirill → lotin
assert.equal(norm("Паспорт O'zbekiston"), 'pasport ozbekiston');
assert.ok(score(pasport, gov, 'паспорт') > 0, 'kirill yozuv topilishi kerak');
// Imlo xatosi (6+ harf, birinchi harf bir xil)
assert.ok(score(telegram, null, 'telegrm') > 0 && score(chatgpt, ai, 'chatgtp') > 0, '1 harf xato bilan topilishi kerak');
// Qo'shimcha: "soliqlar" → "soliq"
assert.ok(score(soliq, gov, 'soliqlar') > 0, "qo'shimcha olib tashlanishi kerak");
// Sinonim: "nalog" → soliq
assert.ok(score(soliq, gov, 'nalog') > 0, 'sinonim orqali topilishi kerak');
// "soliq" qidirsa taksi chiqmasin (tax → taxi emas)
assert.equal(score(taxi, null, 'soliq'), 0, "taksi 'soliq' bo'yicha chiqmasligi kerak");
// Nom aynan mos — eng oldinda
assert.ok(score(chatgpt, ai, 'chatgpt') > score(chatgpt, ai, 'chat'), 'aniq nom kuchliroq');
assert.ok(score(chatgpt, ai, 'chatgpt') >= 30);
// Bo'sh savol — hammasi mos
assert.equal(score(telegram, null, ''), 1);
// Mos emas
assert.equal(score(telegram, null, 'zzqqxx'), 0);
// strict: imlo xatosi hisobga olinmaydi, so'z boshi va sinonim olinadi
assert.equal(strict(chatgpt, ai, 'chatgtp'), false);
assert.equal(strict(telegram, null, 'teleg'), true);
assert.equal(strict(soliq, gov, 'nalog'), true);
// Ruscha sahifa: asl o'zbekcha tavsif (_d0) bo'yicha ham topiladi
assert.ok(score(chatgpt, ai, "sun'iy") > 0);
// Uzun savol so'zi qisqa so'zning davomi bo'lsa — mos emas ("livebrid" → "live" emas), 1–2 ortiq harf — mos
const twitch = { n: 'Twitch', u: 'https://twitch.tv/', d: "O'yin va live stream platforma", t: ['web'] };
assert.equal(score(twitch, null, 'livebrid'), 0, "'livebrid' Twitch'ni topmasligi kerak");
assert.ok(score(telegram, null, 'telegramm') > 0, "'telegramm' Telegram'ni topishi kerak");
// Qo'shib yozilgan ikki so'z: "livestream" → "live stream"
assert.ok(score(twitch, null, 'livestream') > 0, "'livestream' Twitch'ni topishi kerak");
// Nom ichida qisman: "vpn" → ProtonVPN tavsifda vpn bo'lgan boshqa resursdan oldin
const proton = { n: 'ProtonVPN', u: 'https://protonvpn.com/', d: 'Bepul VPN', t: ['web'] };
const other = { n: 'Hacksplaining', u: 'https://hacksplaining.com/', d: 'VPN va xavfsizlik darslari', t: ['web'] };
assert.ok(score(proton, null, 'vpn') > score(other, null, 'vpn'));
// Havola bilan qidirish — domen bo'yicha topiladi
const prisamor = { n: 'Prisamor: 12 сезонных палитр', u: 'https://prisamor.com/ru/photo/coloranalysis', d: 'Rang tahlili', t: ['web'] };
assert.ok(score(prisamor, null, 'https://prisamor.com/ru/photo/coloranalysis') > 0, 'havola bilan qidiruv domenni topishi kerak');
assert.ok(score(prisamor, null, 'www.prisamor.com/ru') > 0);
// Oxirgi bitta harf (hali yozilyapti) qidiruvni buzmaydi: "Arxiv o" → arXiv
const arxiv = { n: 'arXiv', u: 'https://arxiv.org', d: 'Ilmiy maqolalar arxivi', t: ['web'] };
assert.ok(score(arxiv, null, 'Arxiv o') > 0, "'Arxiv o' arXiv'ni topishi kerak");
// Ruscha imlo xatolari va sinonimlar: "как востаг", "взломали телеграм", "штраф"
const tgGuide = { n: "Telegram akkauntni tiklash", u: '', d: 'telegram, akkaunt, tiklash, vzlom, восстановить аккаунт', t: [] };
assert.ok(score(tgGuide, null, 'как востаг') > 0, "'как востаг' Telegram tiklash qo'llanmasini topishi kerak");
assert.ok(score(tgGuide, null, 'как востановить взлом телеграм') > 0);
const jarima = { n: 'YHXBB jarimalarini tekshirish', u: '', d: 'jarima, yhxbb', t: [] };
assert.ok(score(jarima, null, 'штраф') > 0, "'штраф' jarima qo'llanmasini topishi kerak");
assert.ok(score({ n: 'WhatsApp', u: 'https://whatsapp.com', d: 'Messenjer', t: ['web'] }, null, 'ватсап') > 0, "'ватсап' WhatsApp'ni topishi kerak");
console.log('search.check: OK');
