# Elink Community — 6-bosqich: testlar (2026-12-14)

Hamma testlar faqat **test** muhitida ishlaydi: baza `elink_staging`, sayt `https://test-community.elink.uz`.
Production (`elink.uz`, baza `elink`) ga tegmaydi; jonli test fayli `test-` bilan boshlanmagan manzilda ishlashdan bosh tortadi.

## Qanday ishga tushiriladi

| Qatlam | Buyruq | Natija (2026-12-14) |
|---|---|---|
| 1. Mantiq (baza va tarmoqsiz) | `npm test` | 10/10 ✔ |
| 2. Baza (tranzaksiya + ROLLBACK) | `wsl -d myserver -u root -- bash /mnt/d/MyServer/scripts/27.24-community-db-test.sh` | 41/41 ✔, bazada iz yo'q |
| 3. Jonli sayt (mehmon) | `npm run test:live` | 6/6 ✔ |
| 3. Jonli sayt (to'liq) | quyida | 12/12 ✔ |

To'liq jonli test vaqtinchalik ikki foydalanuvchi bilan (`e2e_ali` — moderator, `e2e_vali` — oddiy):

```
wsl -d myserver -u root -- bash /mnt/d/MyServer/scripts/27.22-community-e2e-users.sh setup mod
wsl -d myserver -u root -- bash /mnt/d/MyServer/scripts/27.22-community-e2e-users.sh tokens /mnt/c/<vaqtinchalik papka>/e2e-tokens.txt
CM_TOKENS=C:/<vaqtinchalik papka>/e2e-tokens.txt npm run test:live
wsl -d myserver -u root -- bash /mnt/d/MyServer/scripts/27.22-community-e2e-users.sh cleanup
```

`cleanup` sinov foydalanuvchilarini (va ularning hamma postlari, izohlari, sessiyalari), ularning moderatsiya jurnalini
va sinov vaqtida katalogga qo'shilgan `example.com` yozuvini o'chiradi. Token fayli ham o'chirilishi kerak.

## Nimalar tekshiriladi

**Mantiq** (`tests/community/unit.test.mjs`, `checks.test.mjs`)
- Resurs kaliti (URL normallashtirish, `javascript:`/`localhost`/parolli havolalar rad etiladi).
- Login: Telegram imzosi (soxta, eski, boshqa bot), Google id_token (boshqa client, muddati o'tgan, tasdiqlanmagan email),
  qaytish manzili (ochiq redirect urinishlari), Origin, token formati, PKCE (RFC 7636 namunasi), Google ismidan username.
- Qidiruv so'zi PostgREST filtrini buzolmaydi; izoh/post matni normallashuvi; teglar; id tekshiruvi.
- "Siz uchun" reytingi (yangilik, izoh > like, obuna ×1.6, bo'lim ×1.3, kelajakdagi sana bonus bermaydi).
- Matnlar: har kalit uch tilda, bo'sh emas, `{n}` o'rinbosarlari hamma tilda bir xil, inglizchada kirill harfi yo'q.

**Baza** (`tests/community/db.test.sql`)
- Login/sessiya: yangi akkaunt, qayta kirish, band username → `_2`, http avatar rad, ikkinchi usulni ulash,
  bir akkauntga ikki Google yo'q, noma'lum/muddati o'tgan/chiqilgan sessiya, ban → sessiya ham, qayta login ham yo'q.
- Rate limit (`cm_hit`): oyna ichida chegaradan keyin blok, kalitlar alohida.
- Cheklovlar: `javascript:` havola, 1 harfli sarlavha, 9 teg, noma'lum status/rol/bildirishnoma turi, resurs yozuvisiz post,
  o'ziga obuna, ikki marta like/obuna, shikoyatda 0 yoki 2 nishon, juda qisqa sabab.
- Hisoblagichlar (triggerlar): like/saqlash/izoh soni oshadi va kamayadi, yashirilgan izoh sanalmaydi, qaytarilsa sanaladi.
- O'chirish zanjiri: akkaunt o'chsa — postlari, sessiyalari, obunalari ham.
- Tashqi rollar: `anon` va `authenticated` Community jadvallari va funksiyalarini umuman ko'rmaydi
  (`public` sxemasiga kirish huquqi yo'q) — faqat server (`service_role`) ishlaydi.

**Jonli sayt** (`tests/community/live.e2e.mjs`) — brauzer yuboradigan so'rovlarning o'zi
- HSTS, `nosniff`, test sayt `noindex`; `/api/auth/me` keshlanmaydi.
- Marshrutlar: slashsiz → yo'naltirish, yo'q sahifa/post/foydalanuvchi → 404, `/moderatsiya/` mehmonga va oddiy
  foydalanuvchiga 404, moderatorga 200; katalog saytida `/cm/` ochilmaydi.
- Qidiruvga filtr/SQL buzish urinishlari → oddiy 200.
- Mehmon hech bir server amalini bajara olmaydi (`eAuth` / `mNoAccess`).
- **CSRF:** boshqa saytdan (Origin) kelgan server amali 500 bilan rad etiladi, o'z saytidan kelgani ishlaydi.
- Oddiy foydalanuvchi moderator amallarini bajara olmaydi.
- Like yoqish/qaytarish va son; noto'g'ri id.
- **XSS:** izohdagi `<script>` va `<img onerror>` sahifada qochirilgan matn bo'lib chiqadi.
- Cheklovlar: 1001 belgilik/bo'sh izoh, qisqa sabab, ikki nishonli shikoyat, o'ziga shikoyat va obuna.
- Rate limit: 21-izoh bloklanadi.
- Ban: moderator o'zini ban qila olmaydi; ban qilingan foydalanuvchining sessiyasi darhol tugaydi.

**Brauzer** (4–5-bosqichlarda qo'lda va shu bosqichda): like, saqlash, izoh/javob, obuna, bildirishnomalar va
"o'qildi", qidiruv, shikoyat oynasi, navbat (tasdiqlash / katalogga qo'shish / sabab bilan rad etish), yashirish va
qaytarish, ban. Ruscha va inglizcha sahifalarda o'zbekcha so'z qolmagan.

## Testlar topgan va tuzatilgan xatolar
- Teglar: o'zbekcha tutuq belgisi bor teglar (`ta'lim`, `o'qish`) jimgina tashlab yuborilardi → endi qabul qilinadi
  (`ʻ ʼ ‘ ’` → `'`).
- (4–5-bosqich tekshiruvlarida) noaniq PostgREST bog'lanishi hamma post ro'yxatlarini bo'sh qaytarardi; yashirilgan
  post sahifasida moderatorga noto'g'ri "moderatsiyada" izohi chiqardi; qidiruvda bo'lim sarlavhasi noto'g'ri edi.

## Ma'lum cheklovlar / keyinga
- Ban qilingan foydalanuvchining eski postlari avtomatik yashirilmaydi (moderator alohida yashiradi).
- To'plamlar (saqlanganlarni nomli ro'yxatlarga ajratish) va asosiy elink admin panelidan moderatsiya hali yo'q.
- Jonli testlar Next'ning ichki server-amal formatiga tayanadi; Next yangilansa `live.e2e.mjs` dagi amal qidiruvini
  yangilash kerak bo'lishi mumkin.
