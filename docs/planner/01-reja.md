# Kun tartibim: kirish, baza va Telegram eslatmasi rejasi

Holat (2026-12-23): faqat reja. Baza, Community va serverda hech narsa o'zgartirilmagan.
Har bosqich avval test saytda (`elink_staging`), productionga faqat foydalanuvchi ruxsati bilan.

## Asosiy qaror
- Kirish majburiy emas. Kirmagan odamda ishlar hozirgidek brauzerda turadi.
- Alohida ro'yxatdan o'tish yo'q: Community akkaunti ishlatiladi (`cm_users`, Telegram / Google / pochta).
- Brauzer nusxasi qoladi: sahifa darhol ochiladi, internet yoki server yo'q bo'lsa ham ishlaydi. Baza bilan fonda tenglashadi.

## 1-bosqich. Kirish
Hozir Community cookie'si faqat community.elink.uz da ko'rinadi, elink.uz uni o'qiy olmaydi.
1. Community sessiya cookie'si `.elink.uz` domeniga beriladi (`AUTH_COOKIE_DOMAIN`), yangi nom bilan: production `elink_sid`, test `elink_sid_t`.
   Nom eskicha qolsa, brauzerda bir xil nomli ikkita cookie turib qoladi va qaysi biri o'qilishi noaniq bo'ladi.
2. Hozir kirgan odamlar chiqib ketmasin: Community bir muddat eski cookie'ni ham o'qiydi va yangisiga almashtiradi.
3. `AUTH_RETURN_HOSTS` ga elink.uz (testda test.elink.uz) qo'shiladi: kirgandan keyin odam rejasiga qaytadi.
4. elink'da faqat o'qish: `GET /api/planner/me` cookie'ni `cm_session_user` orqali tekshiradi, no-store. HTML hamma uchun bir xil qoladi (Cloudflare keshi).
Eslatma: `.elink.uz` cookie'si shu domendagi hamma saytlarimizga boradi. U httpOnly, JavaScript o'qiy olmaydi.

## 2-bosqich. Baza
Migratsiya `015-planner` (yangi jadvallar, mavjudlariga tegilmaydi, `.down.sql` bilan qaytariladi):

`pl_items`: ishlar va odatlar
| ustun | ma'nosi |
|---|---|
| user_id, id | egasi va brauzerda yaratilgan id (birgalikda kalit); akkaunt o'chsa, ishlar ham o'chadi |
| kind | task yoki habit |
| data | ishning o'zi (jsonb, 4 KB gacha) |
| pos | tartibi |
| remind_at, reminded_at | qachon eslatish kerak va qachon yuborilgani |
| changed_at, deleted | oxirgi o'zgarish; o'chirilgani boshqa qurilmaga yetib borishi uchun belgi |

`pl_prefs`: user_id, digest (ertalabki xabar), before_min (0, 5, 15, 30 yoki o'chiq), digest_sent.

Tenglashtirish: `POST /api/planner/sync`, brauzer oxirgi marta olganidan keyingi o'zgarishlarni yuboradi va oladi.
- Bitta ish ikki joyda o'zgarsa, keyingi o'zgarish qoladi. Har ish alohida solishtiriladi, butun ro'yxat ustidan yozilmaydi.
- Birinchi kirishda brauzerdagi ishlar akkauntga qo'shiladi, hech narsa o'chmaydi. Namuna yuborilmaydi.
- Chiqishda "Ishlar shu brauzerda qolsinmi?" deb so'raladi (umumiy kompyuter uchun).
- Himoya: RLS, faqat service_role; user_id doim sessiyadan olinadi; Origin tekshiruvi; 1000 ta ish; so'rovlar cheklovi `cm_hit`.

## 3-bosqich. Telegram eslatmasi
- Yuboruvchi: Community (bot kaliti o'sha yerda, elink.uz ga kalit ko'chirilmaydi). Server har daqiqada Community'ning yopiq manzilini chaqiradi.
- Ishdan oldin (standart 15 daqiqa): ish nomi, vaqti, "Bajarildi" va "1 soatdan keyin" tugmalari.
- Ertalab 08:00 da bugungi ishlar ro'yxati. Ish bo'lmasa, xabar yuborilmaydi.
- Takror yuborilmaydi: bazada avval belgi qo'yiladi (`reminded_at`), keyin yuboriladi. 30 daqiqadan ko'p kechikkan eslatma tashlab yuboriladi.
- Vaqt: eslatma vaqti brauzerda hisoblanadi, ertalabki xabar Toshkent vaqti bilan.
- Google orqali kirganlarga Telegram ulash taklif qilinadi. Standart holat: o'chiq, odam o'zi yoqadi.

## 4-bosqich. Tillar va ochish
- Ruscha va inglizcha matnlar (lokalda).
- Maxfiylik sahifasiga: ishlar akkauntda saqlanishi, kim ko'rishi, qanday o'chirilishi.
- Test saytda PLANNER=1 (faqat server sozlamasi, yig'ishda emas), haqiqiy telefonda sinov, keyin production.

## Sinovlar
Ikki brauzerda tenglashish, oflayn o'zgarish, bir ishni ikki joyda o'zgartirish, birovning ishini o'qib bo'lmasligi, akkaunt o'chganda ishlar o'chishi,
eslatma bir marta kelishi, server o'chib yonganda takrorlanmasligi, eski cookie bilan kirganlar chiqib ketmasligi.

## Qaytarish
1: Community `.env`/compose'dagi eski cookie sozlamasi. 2: `015-planner.down.sql` (oldin zaxira nusxa). 3: timer o'chiriladi. 4: bayroqsiz qurish.
