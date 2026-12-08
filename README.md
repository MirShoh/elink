# eLink — O'zbekiston Onlayn Resurslar Katalogi

> O'zbek foydalanuvchilari uchun foydali veb-saytlar, ilovalar va onlayn resurslarning yagona katalogi.

🌐 **Sayt:** [elink.uz](https://elink.uz)

---

## 📖 Loyiha haqida

**eLink** — O'zbekistondagi foydalanuvchilar uchun mo'ljallangan onlayn resurslar katalogi. Sayt orqali turli kategoriyalardagi foydali veb-saytlar, Android va iOS ilovalarni topish, saralash va taklif qilish mumkin.

---

## ✨ Asosiy imkoniyatlar

- 🔍 **Qidiruv** — Resurslarni nom yoki tavsif bo'yicha tez qidirish
- 📂 **Kategoriyalar** — Resurslarni mavzu bo'yicha filtrlash
- 🔥 **Mashhurlik tartibi** — Eng ko'p ishlatiladigan resurslarni ko'rish
- 🔤 **Alfavit tartibi** — A→Z yoki Z→A bo'yicha saralash
- 🌙 **Tungi rejim** — Ko'zni himoya qiluvchi qoʻngʻir tema
- 📱 **Platformalar** — Veb, Android va iOS ilovalarni qo'llab-quvvatlash
- ➕ **Resurs taklif qilish** — Jamiyatga yangi foydali resurslarni qo'shish imkoniyati
- 🐛 **Muammo bildirish** — Ishlamayotgan yoki xato saytlar haqida xabar berish

---

## 🗂️ Resurs turlari

| Platform | Tavsif |
|----------|--------|
| 🌐 Veb | Brauzerda ishlaydigan saytlar |
| 🤖 Android | Google Play ilovalar |
| 🍎 iOS | App Store ilovalar |

---

## 📬 Resurs taklif qilish

Foydali sayt yoki ilovani katalogga qo'shish uchun:

1. Saytga o'ting: [elink.uz](https://elink.uz)
2. **"Resurs taklif qilish"** tugmasini bosing
3. Quyidagi ma'lumotlarni kiriting:
   - Sayt / Ilova nomi
   - URL manzil
   - Qisqacha tavsif
   - Telegram yoki telefon (ixtiyoriy)
4. **"Taklif qilish"** tugmasini bosing

> Taklifingiz ko'rib chiqilgach, ma'qullansa katalogga qo'shiladi.

---

## 🐛 Muammo bildirish

Agar biror resurs ishlamasa:

1. Resurs sahifasini oching
2. **"Muammo bildirish"** bo'limiga o'ting
3. Muammo turini tanlang:
   - 🔴 Sayt ochilmayapti
   - 🐢 Sekin ishlayapti
   - 🔗 Xato URL
   - ❓ Boshqa muammo
4. Izoh qoldiring va yuboring

---

## 🤝 Hissa qo'shish

Loyihaga hissa qo'shmoqchimisiz? Quyidagi yo'llar bilan yordam bera olasiz:

- 💡 Yangi foydali resurslar taklif qiling
- 🐛 Xato yoki muammolar haqida xabar bering
- 📢 Saytni do'stlaringizga tavsiya qiling

---

## 🛠️ Dasturchilar uchun (Next.js)

Sayt **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 3** da yozilgan.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
node scripts/qanday-check.js   # qo'llanmalarni tekshirish
```

Muhit o'zgaruvchilari (`.env`): `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_PATH_STRIP` (ixtiyoriy), `TG_BOT_TOKEN`, `TG_CHAT_ID`, `ADMIN_PASS`, `ADMIN_SECRET` (ixtiyoriy: admin sessiya imzosi uchun qo'shimcha kalit), `CANONICAL_HOST`, `TRUST_CF_IP`.

| Papka | Vazifasi |
|-------|----------|
| `app/(catalog)/[lang]` | Katalog ilovasi: `/`, `/ru/`, `/en/`, `/share-<id>` |
| `app/(seo)/[lang]` | Statik sahifalar: `/kategoriya/`, `/r/<slug>/`, `/qanday/` |
| `app/(admin)/pentester` | Admin panel (`/pentester.html`) |
| `lib/actions/*` | Server Actions: takliflar, shikoyatlar, shaxsiy ro'yxat, ulashish (`public.ts`); admin panel (`admin.ts`) |
| `app/api/*` | Fon so'rovlari: `live` (tashrif/onlayn), `track` (hisoblagichlar), `clicks` (CDN keshida), `yordam`, `miss` |
| `components/` | React komponentlar |
| `lib/` | Katalog, i18n, server yordamchilari |
| `data.js`, `i18n/`, `qanday/` | Katalog, tarjimalar, qo'llanmalar (o'zgarmagan) |
| `tools/` | Katalogga resurs qo'shish, havolalarni tekshirish skriptlari |

**Supabase va kesh.** Supabase kaliti faqat serverda. Brauzer Supabase yo'lini yubora olmaydi — faqat aniq amallar (Server Actions) va tekshiriladigan route'lar. Admin sessiyasi — httpOnly cookie. Sahifalar statik (ISR, 1 kun); admin resursni saqlasa `updateTag('catalog')` keshni darhol tozalaydi va sahifalar keyingi so'rovda yangi ma'lumot bilan yig'iladi.

---

## 📄 Litsenziya

© 2026 eLink UZ. Barcha huquqlar himoyalangan.

---

<p align="center">
  <a href="https://elink.uz">🔗 elink.uz</a> — O'zbekiston uchun, o'zbek tilidagi resurslar
</p>
