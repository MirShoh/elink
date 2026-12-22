// "Qanday qilinadi?" qatori: bosh sahifada — eng kerakli qo'llanmalar; kategoriyada — shu kategoriya saytlari bilan bog'liqlari
import type { Category, GuideListItem } from '@/lib/types';
import { SEARCH } from './search';
import { hostOf } from './util';
import { tashkentToday } from '@/lib/news';

export const GUIDE_TOP = ['yhxbb-jarimalarini-tekshirish', 'bogchaga-navbatga-qoyish', 'eri-olish', 'biometrik-pasport-olish', 'kredit-tarixini-tekshirish', 'mol-mulk-solig-ini-tolash'];
export const GUIDE_ICONS: Record<string, string> = { 'Shaxsiy hujjatlar': 'fa-id-card', 'Raqamli kirish': 'fa-fingerprint', 'Soliq va biznes': 'fa-receipt', "Ta'lim": 'fa-graduation-cap',
  "Moliya va to'lovlar": 'fa-credit-card', 'Transport': 'fa-car', 'Ish va pensiya': 'fa-briefcase', "Sog'liq": 'fa-heart-pulse', 'Ijtimoiy yordam': 'fa-hand-holding-heart', 'Tanlovlar': 'fa-trophy' };
// Qaysi bo'limda qaysi qo'llanmalar chiqadi: null = shu bo'lim saytlari bilan bog'liq hammasi; ro'yxat = faqat shu mavzular.
// Bu yerda yo'q bo'limlarda "Qanday qilinadi?" qatori chiqmaydi.
const GUIDE_CAT_CLUSTERS: Record<string, string[] | null> = {
  gov_uz: null,
  banks_uz: ["Moliya va to'lovlar"],
  education: ["Ta'lim"],
  otm_uz: ["Ta'lim"],
};

type GDoc = { n: string; u: string; d: string; _d0: string; t: string[] };
const _gDocs = new WeakMap<GuideListItem, GDoc>();   // qo'llanma → qidiruv uchun "resurs" ko'rinishi (bir marta tuziladi)
export function guideDoc(g: GuideListItem) {
  let d = _gDocs.get(g);
  // sarlavha (eng kuchli), kalit so'zlar ("zagranpasport", "загранпаспорт"), tavsif; guruh nomi bo'yicha emas
  if (!d) { d = { n: g.title, u: '', d: g.kw || '', _d0: g.ds || '', t: [] }; _gDocs.set(g, d); }
  return d;
}
// Faqat tavsifdagi bitta umumiy so'z ("onlayn", "ariza") bilan mos kelsa — qo'llanma chiqmaydi
const GUIDE_MIN = 2;

/** So'rovga mos qo'llanmalar: sarlavha, kalit so'zlar va tavsif bo'yicha ("pasport" → "Biometrik pasport olish") */
export function matchGuides(guides: GuideListItem[], q: string, max: number) {
  return guides.map(g => ({ g, sc: SEARCH.score(guideDoc(g), null, q) })).filter(x => x.sc >= GUIDE_MIN)
    .sort((a, b) => b.sc - a.sc).slice(0, max);
}

/** Qo'llanmalar qatori ro'yxati (asl _buildGuideStrip): null — qator chiqmaydi */
/** "Yangi" qo'llanmalar (new_until bugundan kech emas) — eng yangisi birinchi */
const freshFirst = (list: GuideListItem[]) => {
  const today = tashkentToday();
  const on = list.filter(g => g.nw && g.nw >= today).sort((a, b) => Number(!!b.top) - Number(!!a.top) || (b.checked || '').localeCompare(a.checked || ''));
  return on.length ? [...on, ...list.filter(g => !on.includes(g))] : list;
};
export const guideIsNew = (g: GuideListItem) => !!g.nw && g.nw >= tashkentToday();

export function guideStripList(guides: GuideListItem[], q: string, activeCat: string, data: Category[]): GuideListItem[] | null {
  if (!guides.length) return null;
  let list: GuideListItem[];
  if (q) {
    list = matchGuides(guides, q, 6).map(x => x.g);
  } else if (activeCat === 'all' || activeCat === 'home') {
    // Yangi qo'llanmalar eng oldinda, keyin tanlanganlar (GUIDE_TOP)
    list = freshFirst(guides).filter(guideIsNew).slice(0, 6);
    GUIDE_TOP.forEach(s => { const g = guides.find(x => x.slug === s); if (g && list.length < 6 && !list.includes(g)) list.push(g); });
    guides.forEach(g => { if (list.length < 6 && !list.includes(g)) list.push(g); });
  } else {
    // Faqat qo'llanmalar tegishli bo'limlarda: boshqa bo'limlarda (masalan, Milliy startaplar) ko'rsatilmaydi,
    // hatto o'sha bo'limda qo'llanmada tilga olingan sayt (click.uz, play.google.com...) bo'lsa ham
    const clusters = GUIDE_CAT_CLUSTERS[activeCat];
    if (clusters === undefined) return null;
    const cat = data.find(c => c.id === activeCat);
    if (!cat) return null;
    const hosts = new Set(cat.items.map(i => hostOf(i.u)));
    list = freshFirst(guides.filter(g => clusters ? clusters.includes(g.cluster) : (g.hosts || []).some(h => hosts.has(h)))).slice(0, 6);
  }
  return list.length ? list : null;
}
