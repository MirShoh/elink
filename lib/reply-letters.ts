// Taklif yuborganlarga javob xati: holatga (qo'shildi / to'lov / rad) va tilga mos tayyor matn.
// Sof funksiyalar — test: node --test tests/reply-letters.test.mjs. Narxlar lib/listing-plans.ts dan beriladi.
export type LetterLang = 'uz' | 'ru' | 'en';
export type LetterKind = 'added' | 'pay' | 'rejected';
export const LETTER_FROM = 'support@elink.uz';

export type Contact = { type: 'email' | 'telegram' | 'phone'; value: string; href: string } | null;
/** suggestions.contact: email, @username yoki +998... */
export function parseContact(raw: unknown): Contact {
  const s = String(raw || '').trim();
  if (/^[^\s@<>"',;?&]+@[^\s@<>"',;?&]+\.[^\s@<>"',;?&]{2,}$/.test(s)) return { type: 'email', value: s, href: 'mailto:' + s };
  const tg = s.match(/^(?:@|(?:https?:\/\/)?t\.me\/)([a-z]\w{3,31})\/?$/i);
  if (tg) return { type: 'telegram', value: '@' + tg[1], href: 'https://t.me/' + tg[1] };
  if (/^\+?[\d\s()-]{7,20}$/.test(s)) return { type: 'phone', value: s, href: 'tel:' + s.replace(/[^\d+]/g, '') };
  return null;
}

const PUBLIC_MAIL = /@(gmail|googlemail|mail|inbox|bk|list|yandex|ya|umail|outlook|hotmail|icloud|yahoo)\./i;
const UZ_WORDS = /[og][ʻʼ‘’'`]|\b(va|uchun|bilan|sayt|saytlar|orqali|bepul|xizmati|yaratish|onlayn)\b/i;
/** Xat tili (taxmin, oynada almashtirsa bo'ladi): .uz yoki o'zbekcha kirill → uz; ruscha matn → ru; o'zbekcha matn + oddiy pochta/Telegram → uz; qolgani → en.
 *  O'z domenidagi chet el pochtasi bilan kelgan o'zbekcha matn odatda avtomatik tarjima bo'ladi — inglizcha yoziladi. */
export function guessLang(s: { name?: string; url?: string; description?: string; contact?: string }): LetterLang {
  const text = `${s.name || ''} ${s.description || ''}`, contact = String(s.contact || '');
  let host = ''; try { host = new URL(String(s.url)).hostname; } catch { /* manzil noto'g'ri */ }
  if (/[ўқғҳ]/i.test(text)) return 'uz';
  if ((text.match(/[а-яё]/gi) || []).length > 15) return 'ru';
  if (/\.uz$/i.test(host) || /\.uz$/i.test(contact) || /^\+?998/.test(contact)) return 'uz';
  if (/\.(ru|by|kz|su)$/i.test(host) || /\.(ru|by|kz)$/i.test(contact) && !UZ_WORDS.test(text)) return 'ru';
  if (UZ_WORDS.test(text) && (!contact.includes('@') || contact.startsWith('@') || PUBLIC_MAIL.test(contact))) return 'uz';
  return 'en';
}

export function guessKind(s: { status?: string | null; plan?: string | null }, live: { inCatalog: boolean; sponsored: boolean }): LetterKind {
  if (s.status === 'rejected') return 'rejected';
  if ((s.plan === 'fast' || s.plan === 'featured') && !live.sponsored) return 'pay';
  return 'added';
}

export type LetterInput = {
  kind: LetterKind; lang: LetterLang; name: string;
  /** resursning eLink'dagi sahifasi (topilmasa — umumiy sayt manzili) */
  slug?: string | null;
  plan?: string | null;
  /** "added" xatiga pullik imkoniyat haqida qisqa xabar qo'shilsinmi */
  promo: boolean;
  /** tayyor yozilgan narxlar: "49 000 so'm" / "$3.99" */
  price: { fast: string; featured: string };
};

export function buildLetter(i: LetterInput): { subject: string; body: string } {
  const name = i.name.replace(/\s+/g, ' ').trim(), base = 'https://elink.uz' + (i.lang === 'uz' ? '' : '/' + i.lang);
  const page = i.slug ? `${base}/r/${i.slug}/` : `${base}/`, ads = `${base}/advertise/`;
  const home = i.plan === 'featured', price = home ? i.price.featured : i.price.fast;
  const T = {
    uz: {
      hi: 'Assalomu alaykum!', bye: 'Hurmat bilan,\neLink jamoasi',
      added: {
        s: `${name} endi eLink katalogida 🎉`,
        p: [`${name} resursini eLink'ga taklif qilganingiz uchun rahmat. Ko'rib chiqdik va katalogga qo'shdik.`, i.slug ? `Sahifasi:\n${page}` : `Katalog:\n${page}`, 'Nomi, tavsifi yoki havolasida tuzatish kerak bo\'lsa, shu xatga javob yozing.', "Saytingiz yoki ijtimoiy tarmoqlaringizda eLink'ni ham eslatib o'tsangiz, xursand bo'lamiz. Bu ixtiyoriy, joylashuvingizga ta'sir qilmaydi."],
        promo: `Resursingizni ko'proq odam ko'rishini xohlasangiz, uni 30 kunga ajratib ko'rsatish mumkin:\n• Bo'lim tepasi: ${i.price.fast}\n• Bosh sahifa va bo'lim tepasi: ${i.price.featured}\nIkkalasida ham ko'rishlar va bosishlar hisoboti beriladi. Batafsil: ${ads}\n\nBu ixtiyoriy, bepul joylashtirish o'z kuchida qoladi.`,
      },
      pay: {
        s: `${name}: eLink'da joylashtirish bo'yicha`,
        p: [`${name} uchun so'rovingizni oldik, rahmat.`, `Tanlovingiz: ${home ? "bosh sahifa va bo'lim tepasi" : "bo'lim tepasi"}, 30 kun, ${price}.`, "Davom etishga tayyor bo'lsangiz, shu xatga javob yozing, to'lov usulini yuboramiz. To'lovdan keyin resurs yuqoriga chiqadi va sizga ko'rishlar hamda bosishlar hisoboti havolasini beramiz.", "Resurs tekshiruvdan o'tmasa, to'lov to'liq qaytariladi."],
      },
      rejected: {
        s: `${name}: eLink'ga taklifingiz haqida`,
        p: [`${name} resursini taklif qilganingiz uchun rahmat. Ko'rib chiqdik, lekin hozircha katalogga qo'sha olmadik.`, "Katalogga ochiq ishlaydigan, foydasi aniq va hali ro'yxatda yo'q resurslarni qo'shamiz.", "Saytda o'zgarish bo'lsa yoki biz nimanidir noto'g'ri tushungan bo'lsak, shu xatga javob yozing, qayta ko'rib chiqamiz."],
      },
    },
    ru: {
      hi: 'Здравствуйте!', bye: 'С уважением,\nкоманда eLink',
      added: {
        s: `${name} теперь в каталоге eLink 🎉`,
        p: [`Спасибо, что предложили ${name} для eLink. Мы посмотрели ресурс и добавили его в каталог.`, i.slug ? `Его страница:\n${page}` : `Каталог:\n${page}`, 'Если нужно исправить название, описание или ссылку, просто ответьте на это письмо.', 'Если захотите упомянуть eLink на своём сайте или в соцсетях, будем рады. Это необязательно и никак не влияет на ваше размещение.'],
        promo: `Если хотите, чтобы ресурс увидело больше людей, его можно выделить на 30 дней:\n• Вверху раздела: ${i.price.fast}\n• На главной странице и вверху раздела: ${i.price.featured}\nВ обоих вариантах вы получаете отчёт о показах и переходах. Подробнее: ${ads}\n\nЭто необязательно, бесплатное размещение сохраняется.`,
      },
      pay: {
        s: `${name}: размещение на eLink`,
        p: [`Спасибо, мы получили вашу заявку на ${name}.`, `Ваш выбор: ${home ? 'главная страница и верх раздела' : 'верх раздела'}, 30 дней, ${price}.`, 'Если готовы продолжить, ответьте на это письмо, и мы пришлём способ оплаты. После оплаты ресурс поднимется наверх, а вы получите ссылку на отчёт о показах и переходах.', 'Если ресурс не пройдёт проверку, оплата возвращается полностью.'],
      },
      rejected: {
        s: `${name}: о вашем предложении для eLink`,
        p: [`Спасибо, что предложили ${name}. Мы посмотрели ресурс, но пока не смогли добавить его в каталог.`, 'Мы добавляем открытые работающие ресурсы с понятной пользой, которых ещё нет в списке.', 'Если на сайте что-то изменится или мы что-то поняли неверно, ответьте на это письмо, и мы посмотрим ещё раз.'],
      },
    },
    en: {
      hi: 'Hello,', bye: 'Best regards,\nThe eLink team',
      added: {
        s: `${name} is now listed on eLink 🎉`,
        p: [`Thank you for suggesting ${name} to eLink. We reviewed it and added it to our catalog.`, i.slug ? `Its page:\n${page}` : `Catalog:\n${page}`, 'If the name, description or link needs a correction, just reply to this email.', 'If you would like to mention eLink on your site or social media, we would be glad. It is entirely optional and does not affect your listing.'],
        promo: `If you would like more people to see it, you can feature it for 30 days:\n• Top of its category: ${i.price.fast}\n• Homepage and top of its category: ${i.price.featured}\nBoth include a report of views and clicks. Details: ${ads}\n\nThis is optional. Your free listing stays either way.`,
      },
      pay: {
        s: `${name}: your eLink listing`,
        p: [`Thank you, we received your request for ${name}.`, `Your choice: ${home ? 'homepage and top of its category' : 'top of its category'}, 30 days, ${price}.`, 'If you are ready to go ahead, reply to this email and we will send you the payment details. After payment, your resource moves to the top and you get a link to a report of views and clicks.', 'If the resource does not pass our review, you get a full refund.'],
      },
      rejected: {
        s: `${name}: your suggestion to eLink`,
        p: [`Thank you for suggesting ${name}. We reviewed it but could not add it to the catalog for now.`, 'We list publicly available, working resources that are clearly useful and not already in the catalog.', 'If something changes on the site, or if we misunderstood something, reply to this email and we will take another look.'],
      },
    },
  }[i.lang];
  const k = T[i.kind], parts = [T.hi, ...k.p];
  if (i.kind === 'added' && i.promo) parts.push(T.added.promo);
  parts.push(`${T.bye}\nhttps://elink.uz`);
  return { subject: k.s, body: parts.join('\n\n') };
}

/** Homiylik tugashidan oldin (yoki endi tugaganda) homiyga: hisobot havolasi, kodi va uzaytirish narxi */
export function renewalLetter(i: { lang: LetterLang; name: string; until: string; ended: boolean; home: boolean; price: string; page: string; code: string }): { subject: string; body: string } {
  const [y, m, d] = i.until.split('-'), day = `${d}.${m}.${y}`, link = `${i.page}?c=${i.code}`;
  const x = {
    uz: { s: i.ended ? `${i.name}: eLink'dagi homiylik tugadi` : `${i.name}: eLink'dagi homiylik ${day} da tugaydi`,
      p: ['Assalomu alaykum!', `«${i.name}» eLink'da ${i.home ? "bosh sahifada va bo'lim tepasida" : "bo'lim tepasida"} turishi ${day} ${i.ended ? 'kuni tugadi' : 'gacha davom etadi'}.`, `Necha marta ko'rsatilgani va bosilgani:\n${link}\nHisobot kodi: ${i.code}`, `Yana 30 kunga davom ettirish: ${i.price}. Xohlasangiz, shu xabarga javob yozing, to'lov usulini yuboramiz.`, "Davom ettirmasangiz ham, resursingiz katalogda bepul qoladi.", 'Hurmat bilan,\neLink jamoasi\nhttps://elink.uz'] },
    ru: { s: i.ended ? `${i.name}: размещение на eLink завершилось` : `${i.name}: размещение на eLink заканчивается ${day}`,
      p: ['Здравствуйте!', `Размещение «${i.name}» на eLink (${i.home ? 'главная страница и верх раздела' : 'верх раздела'}) ${i.ended ? `завершилось ${day}` : `действует до ${day} включительно`}.`, `Отчёт о показах и переходах:\n${link}\nКод отчёта: ${i.code}`, `Продление ещё на 30 дней: ${i.price}. Если хотите продолжить, ответьте на это сообщение, и мы пришлём способ оплаты.`, 'Если не продлевать, ресурс останется в каталоге бесплатно.', 'С уважением,\nкоманда eLink\nhttps://elink.uz'] },
    en: { s: i.ended ? `${i.name}: your featured spot on eLink has ended` : `${i.name}: your featured spot on eLink ends on ${day}`,
      p: ['Hello,', `The featured placement of ${i.name} on eLink (${i.home ? 'homepage and top of its category' : 'top of its category'}) ${i.ended ? `ended on ${day}` : `runs through ${day}`}.`, `Report of views and clicks:\n${link}\nReport code: ${i.code}`, `Another 30 days: ${i.price}. If you would like to continue, reply to this message and we will send the payment details.`, 'If you decide not to renew, your free listing stays in the catalog.', 'Best regards,\nThe eLink team\nhttps://elink.uz'] },
  }[i.lang];
  return { subject: x.s, body: x.p.join('\n\n') };
}

/** Gmail'ning "yangi xat" oynasi: manzil, mavzu va matn tayyor, yuborish tugmasini odam o'zi bosadi */
export const gmailUrl = (to: string, subject: string, body: string) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
