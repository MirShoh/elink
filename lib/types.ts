// Katalog ma'lumot turlari (data.js tuzilishi)
export type Item = {
  /** nomi */
  n: string;
  /** manzil */
  u: string;
  /** tavsif */
  d?: string;
  /** teglar: uz, dunyo, bepul, pullik, web, mobil + kalit so'zlar */
  t?: string[];
  /** tekshirilgan */
  v?: boolean;
  /** logo manzili */
  l?: string;
  logoUrl?: string;
  androidUrl?: string;
  iosUrl?: string;
  _fromAdmin?: boolean;
  /** "Yangi" belgisi (lib/news.ts) */
  nw?: import('./news').News;
  /** "Homiy" (Featured) oxirgi kuni, YYYY-MM-DD (lib/sponsored.ts) */
  sp?: string;
  /** "Homiy" bosh sahifada ham (Bosh sahifa tarifi) */
  spH?: boolean;
  /** Yopilgan / yaqinda yopiladigan xizmat (lib/closed.ts) */
  cl?: import('./closed').Closed;
  /** /ru/, /en/ da asl o'zbekcha tavsif */
  _d0?: string;
  // Shaxsiy ro'yxat (my_apps) maydonlari
  isCustom?: boolean;
  /** papka id */
  f?: string;
  /** papka nomi */
  fn?: string;
  [k: string]: unknown;
};

export type Category = {
  id: string;
  title: string;
  icon: string;
  /** Tailwind gradient: "from-blue-700 to-blue-500" */
  gr: string;
  items: Item[];
  /** manzil so'zi (?url=<sl>) */
  sl?: string;
  /** /ru/, /en/ da asl o'zbekcha nom */
  _t0?: string;
};

export type SiteResourceRow = {
  name: string;
  url: string;
  description?: string;
  description_ru?: string;
  description_en?: string;
  tags?: string[];
  verified?: boolean;
  is_active?: boolean;
  logo_url?: string;
  android?: string;
  ios?: string;
  category_id?: string;
  news?: string | null;
  news_ru?: string | null;
  news_en?: string | null;
  news_until?: string | null;
  sponsored_until?: string | null;
  sponsored_home?: boolean | null;
  news_at?: string | null;
  /** "Takliflar"dagi resurs "Yangi" muddati tugagach shu bo'limga ko'chadi (server: myserver-takliflar, har kecha) */
  move_to?: string | null;
  [k: string]: unknown;
};

/** Qo'llanma (qanday/*.md) ro'yxatdagi yozuvi — /qanday.json va katalog ilovasi uchun */
export type GuideListItem = {
  slug: string;
  title: string;
  cluster: string;
  duration: string;
  href: string;
  hosts: string[];
  draft: boolean;
  checked: string;
  /** "Yangi" — shu sanagacha (YYYY-MM-DD) qo'llanmalar ro'yxatida eng oldinda va belgisi bilan (md: new_until) */
  nw?: string;
  /** "Yangi" bo'lib turganda hammasidan oldin turadi (md: top: true) */
  top?: boolean;
  /** Qidiruv uchun: kalit so'zlar (md: keywords) */
  kw?: string;
  /** Qidiruv uchun: qisqa tavsif (md: description) */
  ds?: string;
};
