// Tez o'tish (Chrome, Edge, Android): sahifalar bosilishidan oldin tayyorlanadi. Boshqa brauzerlar bu ro'yxatni o'tkazib yuboradi.
// Menyuning yuqori bandlari (.sb-pin, [data-pre]) sahifa ochilishi bilan yuklab qo'yiladi; qolgan havolalar ustiga borilganda tayyor bo'ladi.
const NOT = `{"not":{"href_matches":"/api/*"}},{"not":{"href_matches":"/*?*qoralama*"}},{"not":{"selector_matches":"[target=_blank],[download],[data-no-prerender]"}}`;
export const SPECULATION = `{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"selector_matches":":is(.sb-pin a,[data-pre]):not([aria-current])"}]},"eagerness":"immediate"}],`
  + `"prerender":[{"where":{"and":[{"href_matches":"/*"},{"selector_matches":"aside a"},${NOT}]},"eagerness":"eager"},{"where":{"and":[{"href_matches":"/*"},${NOT}]},"eagerness":"moderate"}]}`;
