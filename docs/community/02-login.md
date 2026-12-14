# Elink Community — 2-bosqich: baza sxemasi va yagona login

Holat (2026-12-14): kod `community` branch'ida; migratsiyalar faqat **test bazasi** `elink_staging`'ga qo'llangan. elink.uz o'zgarmagan.

## Nima qilindi
- **Baza** (`docs/community/migrations/`): `001-community-core` (15 ta `cm_*` jadval: foydalanuvchi, login usullari, sessiya,
  resurs kaliti, post, obuna, like, izoh, saqlash, to'plam, bildirishnoma, shikoyat, moderatsiya logi, so'rov cheklovi;
  hisoblagich trigger'lari; `cm_login`, `cm_session_user`, `cm_hit` funksiyalari), `002-logout`. Har birining `.down.sql` qaytarishi bor.
  Hamma jadvalda RLS yoqilgan, faqat `service_role` (server) kira oladi.
- **Login** (`lib/server/auth.ts`, `lib/auth/core.ts`, `app/api/auth/*`):
  - sessiya tokeni faqat httpOnly cookie'da (`Secure`, `SameSite=Lax`, 30 kun, faollikda uzayadi), bazada uning SHA-256 xeshi;
  - Telegram Login Widget imzosi (1 soatdan eski imzo qabul qilinmaydi);
  - Google OAuth: `state` + PKCE, kod serverda almashtiriladi, `id_token`'ning iss/aud/exp/email_verified tekshiriladi;
  - qaytish manzili faqat ruxsat etilgan host'lar (open redirect yo'q), chiqish faqat POST va o'z saytidan (CSRF);
  - kirish urinishlari bazada cheklangan: IP bo'yicha 10 daqiqada 20 ta;
  - kirgan odam ikkinchi usul bilan kirsa, o'sha usul shu akkauntga ulanadi.
- **Sahifa** `/kirish/` (uz/ru/en, noindex). HTML hamma uchun bir xil (Cloudflare keshlaydi), shaxsiy holat `/api/auth/me` (no-store) dan.

## Sinovlar
- `node lib/auth/core.check.mjs` — imzo, token, qaytish manzili, Origin (birlik testlari).
- `scripts/27.10-community-migrate.sh test` — migratsiya + SQL sinovi tranzaksiyada, oxirida ROLLBACK.
- `scripts/27.12-community-auth-itest.sh` — serverda to'liq oqim: vaqtinchalik konteyner, test bazasi, bir martalik soxta bot tokeni.
  Tekshiradi: soxta/eski imzo, cookie bayroqlari, sessiya, buzilgan token, takror kirish, CSRF, chiqish, HTML'da shaxsiy ma'lumot yo'qligi.
  Natija 2026-12-14: hammasi OK. Oxirida konteyner, image va sinov foydalanuvchisi o'chiriladi.

## Sozlamalar (.env, root 600 — kalitlarni foydalanuvchi o'zi nano bilan yozadi)
| O'zgaruvchi | Production | Test (test-community.elink.uz) |
|---|---|---|
| `AUTH_BASE_URL` | `https://elink.uz` | `https://test-community.elink.uz` (compose'da) |
| `AUTH_COOKIE` | `elink_sid` | `elink_sid_ctest` (nomlar farqli — test va production sessiyalari aralashmaydi) |
| `AUTH_COOKIE_DOMAIN` | `.elink.uz` | yo'q (faqat shu sayt) |
| `AUTH_RETURN_HOSTS` | `elink.uz,community.elink.uz` | `test-community.elink.uz` |
| `TG_LOGIN_BOT_NAME` / `TG_LOGIN_BOT_TOKEN` | asosiy bot (domeni `elink.uz`) | test bot (domeni `test-community.elink.uz`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | bitta Google client, ikkala redirect URI bilan | xuddi shu |

Kalit yo'q bo'lsa, o'sha kirish usuli sahifada ko'rinmaydi (soxta tugma yo'q).

### Telegram bot (BotFather)
Bitta botga faqat bitta domen ulanadi, shuning uchun ikkita bot kerak: production va test.
1. `@BotFather` → `/newbot` → nom (masalan "Elink") → username (masalan `elink_login_bot`). Token chiqadi — uni hech kimga ko'rsatmang.
2. `/setdomain` → botni tanlang → `elink.uz` (test bot uchun `test-community.elink.uz`).
3. Token va bot nomini serverdagi `.env` ga nano bilan yozing: test uchun `/srv/myserver/projects/elink-community-test/.env`
   (`TG_LOGIN_BOT_NAME=` va `TG_LOGIN_BOT_TOKEN=` qatorlari), keyin `docker compose ... up -d` yoki keyingi deploy.

### Google
1. https://console.cloud.google.com → yangi loyiha "Elink".
2. **Google Auth Platform → Branding**: ilova nomi "Elink", support email, logo (ixtiyoriy), authorized domain `elink.uz`.
3. **Audience**: External → "Publish app" (oddiy email/profil ruxsatlari uchun Google tekshiruvi talab qilinmaydi).
4. **Clients → Create client → Web application**, Authorized redirect URIs:
   `https://elink.uz/api/auth/google/callback` va `https://test-community.elink.uz/api/auth/google/callback`.
5. Client ID va Client secret'ni `.env` ga nano bilan yozing.

## Test sayt
https://test-community.elink.uz — branch `community` har push'da avtomatik (loyiha `projects/elink-community-test`, noindex,
test bazasi `elink_staging` test saytining PostgREST'i orqali). Boshqarish: `scripts/27.13-community-test-site.sh check|install|verify|rollback`.
