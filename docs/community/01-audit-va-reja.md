# Elink Community — 1-bosqich: audit va reja

Sana: 2026-12-14. Branch: `community` (main'ga tegilmagan, elink.uz ishlashda davom etadi).

## 1. Audit: hozirgi elink qanday qurilgan

| Qism | Haqiqiy holat |
|---|---|
| Framework | **Next.js 16.5.1**, React 19.3, TypeScript 5 |
| Routing | **App Router**: route group'lar `(catalog)`, `(seo)`, `(admin)`, `app/api/*`; manzillarni `proxy.ts` boshqaradi (www → elink.uz, `/ru/`, `/en/`, `/pentester`) |
| Styling | **Tailwind 3.4** (`tailwind.config.js`) + `styles/catalog.css`, `styles/seo.css`; Font Awesome 6; tungi/kunduzgi rejim |
| Holat (client) | zustand 5 |
| Ma'lumotlar | Katalog = `data.js` (shifrlangan, ~3500 resurs) + bazadagi `site_resources` (admin qo'shganlar) − `deleted_resources`. `lib/server/catalog.ts` birlashtiradi, Next Data Cache + `updateTag('catalog')` |
| Baza | **PostgreSQL 18** (serverdagi core Postgres), DB `elink`. Kod bazaga to'g'ridan-to'g'ri ulanmaydi: **PostgREST** (`rest` konteyner, faqat ichki tarmoq) orqali, `lib/server/db.ts` (`DB_REST_*`) |
| Jadvallar | clicks, clicks_daily, deleted_resources, link_checks, reports, shared_lists (+kunlik statistika), site_resources, site_visits, suggestions, user_data |
| Autentifikatsiya | **Oddiy foydalanuvchi akkaunti yo'q.** Faqat admin: parol → imzolangan httpOnly cookie `elink_admin` (SameSite=Strict). "Saqlanganlar" brauzerdagi anonim `user_id` bilan `user_data` jadvalida |
| API | Server Actions (`lib/actions/public.ts`, `admin.ts`) + `app/api/{clicks,health,live,miss,track,yordam}` |
| Integratsiyalar | Telegram bot (admin xabarlari), Cloudflare (tunnel, kesh, Edge Worker + statik nusxa), Google Translate (admin tarjima) |
| Tillar | uz / ru / en (`i18n/*.json`, `i18n/spa.json`) |
| Hosting | Uydagi server (WSL2 + Docker). Traefik ← Cloudflare Tunnel. Deploy: GitHub push → GHCR'siz, serverda build → **test.elink.uz** (`elink-staging`, o'z bazasi `elink_staging`) → tasdiq bilan `promote` → **elink.uz** (blue-green) |
| Resurslar | Server: 8 yadro, 11 GB RAM (band ~2.5 GB), disk 216 GB bo'sh. elink konteyneri 1 GB limit, ~350 MB ishlatadi |

**Muhim topilma:** katalog resurslarining doimiy ID'si yo'q (data.js'da faqat nom va URL). Community postlari resursga bog'lanishi uchun barqaror kalit kerak — quyida yechimi bor.

## 2. Arxitektura (taklif)

### 2.1 Bitta kod, ikki alohida ishga tushirish
- Community **shu repo'da**, yangi route group `app/(community)/` sifatida yoziladi: katalog kodi, dizayn, tarjima, baza qatlami qayta ishlatiladi, hech narsa nusxalanmaydi.
- `proxy.ts`: `community.elink.uz` host'idan kelgan so'rovlar → `(community)` sahifalariga; elink.uz manzillari o'zgarmaydi.
- **Deploy alohida konteynerda**: shu image'ning o'zi yangi loyiha `elink-community` sifatida ishlaydi (`community.elink.uz`). Community'da xato yoki yuklama bo'lsa, **elink.uz yiqilmaydi**. Test: `test-community.elink.uz` (staging bazasi bilan).

### 2.2 Yagona Elink akkaunti (elink.uz ↔ community.elink.uz)
- Login **serverda** saqlanadigan sessiya: jadval `community.sessions` (tasodifiy token'ning faqat SHA-256 xeshi saqlanadi).
- Cookie: `elink_sid`, `Domain=.elink.uz`, `HttpOnly`, `Secure`, `SameSite=Lax`, 30 kun, faollikda uzayadi. **localStorage ishlatilmaydi** — JavaScript token'ni ko'ra olmaydi.
- Kirish sahifasi bitta: `elink.uz/kirish` (ikkala sayt shu yerga yo'naltiradi, `?qaytish=` faqat `*.elink.uz` manzillariga ruxsat — open redirect yo'q).
- Chiqish = bazadagi sessiya o'chiriladi (ikkala saytda birdan chiqadi). "Barcha qurilmalardan chiqish" ham bor.
- CSRF: Server Actions (Next Origin tekshiradi) + SameSite=Lax; API route'larda `Origin` faqat `elink.uz` / `community.elink.uz`.
- Login usuli — **sizning qaroringiz** (pastda 5-bo'lim).
- Anonim "Saqlanganlar" login qilganda akkauntga ko'chiriladi (yo'qolmaydi).

### 2.3 Resurs bilan bog'lash (katalog dublikatsiz)
- Resurs kaliti = **normallashtirilgan URL** (`https`, `www.` va `utm_*` olib tashlangan, oxirgi `/` siz) — admin paneldagi `urlKey` qoidasi bilan bir xil.
- `community.resource_refs(url_key PK, name, category_id, first_seen)`: katalogdagi resursga barqaror ID beradi; katalog o'zi (`data.js` + `site_resources`) **yagona manba** bo'lib qoladi.
- Post yuborilganda: URL → kalit → katalogda bormi?
  - **bor** → post shu resursga bog'lanadi, yangi yozuv yaratilmaydi;
  - **yo'q** → post "yangi resurs taklifi" sifatida moderatsiyaga tushadi; moderator tasdiqlasa `site_resources`'ga **bitta** yozuv qo'shiladi (bugungi bir tugmali tasdiqlash mexanizmi qayta ishlatiladi: tavsif + ru/en tarjima).
- Dublikat tekshiruvi: URL kaliti (aniq) + domen bo'yicha (ogohlantirish) + nom o'xshashligi.

### 2.4 Baza sxemasi (alohida `community` schema, migratsiyalar bilan)
`users` (id, telegram/google id, username, display_name, avatar_url, bio, role: user/moderator/admin, status, created_at) ·
`sessions` · `resource_refs` · `posts` (user_id, url_key, title, body, category_id, tags[], status: pending/published/hidden/removed, metadata json) ·
`follows` · `likes` · `comments` (ota-izoh bilan, 1 daraja) · `bookmarks` · `collections` + `collection_items` ·
`notifications` · `reports` · `moderation_log` · `rate_limits`.
- Hisoblagichlar (like/comment soni) trigger bilan yangilanadi; feed so'rovlari indeksli, **cursor pagination**.
- Har bir migratsiya `docs/community/migrations/NNN-*.sql` + qaytarish (`down`) fayli; ishga tushirishdan oldin `pg_dump` zaxira.
- Kirish PostgREST orqali (hozirgidek); murakkab so'rovlar (feed, qidiruv) — SQL funksiyalar (RPC). Web konteyner bazaga to'g'ridan-to'g'ri ulanmaydi (xavfsizlik saqlanadi).

### 2.5 Sahifalar
Feed (Siz uchun / Obunalar / Eng yangi) · Explore (bo'limlar, trend) · Resurs yuborish (URL → sarlavha/tavsif/rasm avtomatik) · Resurs sahifasi (katalog ma'lumoti + postlar + izohlar) · Profil · Obuna · Like · Izoh · Saqlash · To'plamlar · Bildirishnomalar · Qidiruv · Moderatsiya paneli.
"Siz uchun" boshida oddiy va tushunarli formula: yangilik + like/izoh + obunalar + qiziqqan bo'limlar (ML yo'q).

### 2.6 Xavfsizlik va sifat
Zod'siz yengil validatsiya (har bir action'da) · rate limit (bazada, IP + user) · URL metadata olishda SSRF himoyasi (bugungi `publicUrl` tekshiruvi: ichki IP'lar yopiq, 4 ta redirect, 7 s, 120 KB) · `rel="nofollow ugc noopener"` · matn faqat text sifatida chiqadi (HTML yo'q) · rasm — faqat proxy orqali yoki yo'q · loading/empty/error holatlari · klaviatura va screen reader · mobil birinchi.

## 3. Bosqichlar

| # | Bosqich | Natija | Tekshiruv |
|---|---|---|---|
| 1 | Audit + reja | shu hujjat | ✅ |
| 2 | Sxema + login | migratsiyalar, `elink.uz/kirish`, sessiya, profil | staging bazada; elink.uz'da "Kirish" tugmasi faqat test saytda |
| 3 | UI tizimi + sahifalar | community layout, feed, resurs, profil (haqiqiy ma'lumot bilan) | test-community.elink.uz |
| 4 | Backend/API | post, like, izoh, obuna, saqlash, to'plam, bildirishnoma, qidiruv | avtomatik testlar + brauzer |
| 5 | Moderatsiya | navbat, shikoyat, yashirish, ban, log; admin paneldan ham | test |
| 6 | Testlar | `node --test` (server mantiqi), auth/CSRF/rate-limit testlari, brauzerda oqimlar | hisobot |
| 7 | Deploy | DNS + tunnel `community.elink.uz` (Cloudflare helper), loyiha `elink-community`, monitoring, zaxira; elink.uz'ga "Community" tugmasi | sizning ruxsatingiz bilan |

Har bosqich oxirida: test saytda tekshiruv → sizga hisobot → keyingi bosqich. elink.uz faqat 7-bosqichda va faqat sizning "Ha"ngiz bilan o'zgaradi.

## 4. Xavflar va cheklovlar (ochiq aytilgan)
- Katalog resurslarining ID'si yo'qligi — URL kaliti bilan hal qilinadi; nomi o'zgargan resurs URL bo'yicha topiladi.
- Server bitta uy kompyuteri: community yuklamasi uchun alohida konteyner (512 MB–1 GB). Yirik o'sishda keyinroq Redis kesh.
- Rasm yuklash (avatar, skrinshot) 1-versiyada yo'q: Telegram/Google avatari va sayt `og:image`'i ishlatiladi (disk va moderatsiya xavfi kamroq).
- Server o'chsa, Edge Worker community uchun faqat "texnik ishlar" sahifasini ko'rsatadi (statik nusxa ijtimoiy tarmoq uchun ma'nosiz).

## 5. Sizdan kerakli qarorlar
1. **Login usuli** (tavsiya: Telegram — O'zbekistonda deyarli hammada bor, parol yo'q, telefon raqami bizga kelmaydi; keyin Google qo'shiladi).
2. Kirish tugmasi elink.uz'da ham ko'rinsinmi (sevimlilar akkauntga bog'lanadi) yoki faqat community'da.
