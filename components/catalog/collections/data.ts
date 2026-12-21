// Tavsiya to'plamlari (asl render.js → DEFAULT_COLLECTIONS, GROUP_META, _colAccentColor, _getColItems, saveCollectionAsFolder)
import type { StoreApi } from 'zustand/vanilla';
import type { Category, Item } from '@/lib/types';
import type { CatalogState, Folder } from '@/lib/catalog/store';
import { cleanName } from '@/lib/catalog/util';
import type { Collection } from '@/lib/catalog/lists';

export const DEFAULT_COLLECTIONS: Collection[] = [
  // Nomlar katalogdagi resurs nomi bilan aynan mos bo'lishi kerak (katta-kichik harf farqi muhim emas).
  // ── TA'LIM ──────────────────────────────────────────────────────
  {
    id:'c_school_student', faIcon:'fa-school', title:"Maktab o'quvchisi", emoji:'🏫',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-emerald-500 to-green-600',
    desc:"5–11 sinf o'quvchilari uchun: kundalik, darsliklar, matematika va til",
    items:['eMaktab','Kundalik.com','Maktab.uz','ZiyoNET','Khan Academy','Photomath','Brainly AI','Duolingo','Quizlet','Google Classroom','Canva','Zoom']
  },
  {
    id:'c_teacher', faIcon:'fa-chalkboard-teacher', title:"O'qituvchi vositalari", emoji:'👩‍🏫',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-teal-500 to-cyan-600',
    desc:"Dars tayyorlash, test o'tkazish, baholash va sinf boshqaruvi uchun",
    items:['eMaktab','Google Classroom','Google Forms','Kahoot','Mentimeter','Quizlet','Canva','Gamma App','Miro','Zoom','Microsoft Teams','ChatGPT']
  },
  {
    id:'c_professor', faIcon:'fa-user-tie', title:"Professor-o'qituvchi", emoji:'🎓',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-indigo-600 to-violet-700',
    desc:"Ilmiy tadqiqot, maqola nashri, dissertatsiya va ma'ruza tayyorlash uchun",
    items:['Google Scholar','Scopus','ScienceDirect','ResearchGate','diss.natlib.uz','Mendeley','Overleaf','Grammarly','Wolfram Alpha','Notion','Zoom','ChatGPT']
  },
  {
    id:'c_student', faIcon:'fa-book-open', title:"Talaba (oliy ta'lim)", emoji:'📚',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-blue-500 to-indigo-600',
    desc:"OTM talabasi uchun: Hemis, o'qish, referat yozish va loyiha ishlash",
    items:['Hemis','My.edu.uz','Notion','Google Docs','Google Drive','Grammarly','DeepL','Coursera','Khan Academy','Quizlet','Wolfram Alpha','Overleaf']
  },
  {
    id:'c_abitur', faIcon:'fa-graduation-cap', title:"Abituriyent to'plami", emoji:'🎯',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-lime-500 to-emerald-600',
    desc:"DTM imtihoni va universitetga kirishga tayyorlanish uchun",
    items:['UZBMB (DTM)','My.edu.uz','Khan Academy','Photomath','Brainly AI','Quizlet','Duolingo','IELTS Zone','ZiyoNET','Google Classroom']
  },
  {
    id:'c_languages', faIcon:'fa-language', title:"Til o'rganish va IELTS", emoji:'🗣️',
    group:'ta\'lim', groupIcon:'fa-graduation-cap',
    color:'from-cyan-500 to-sky-600',
    desc:"Ingliz va boshqa tillarni o'rganish, IELTS/CEFR imtihoniga tayyorlanish",
    items:['Duolingo','IELTS Zone','IELTS.org','IELTS Writing Mastery','British Council','Cambridge English','Cambridge Dictionary','Quizlet','DeepL','Google Translate','Tilmoch','Grammarly']
  },
  // ── IT & DASTURLASH ─────────────────────────────────────────────
  {
    id:'c_it_start', faIcon:'fa-seedling', title:"Dasturlashni o'zbekcha boshlash", emoji:'🌱',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-green-500 to-teal-600',
    desc:"Noldan dasturlashni o'rganish: o'zbek kurslari va bepul mashq saytlari",
    items:['Mohirdev',"Najot Ta'lim",'PDP University','IT Park Uzbekistan','Stepik','FreeCodeCamp','W3Schools','Solo Learn','Codeforces','LeetCode','Udemy','Coursera']
  },
  {
    id:'c_frontend', faIcon:'fa-code', title:"Frontend dasturchi", emoji:'💻',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-violet-500 to-purple-600',
    desc:"Zamonaviy frontend dasturlash uchun eng kerakli vositalar",
    items:['VS Code','GitHub','Figma','MDN Web Docs','Tailwind CSS','CodePen','StackOverflow','Vercel','Netlify','Postman','npm','W3Schools']
  },
  {
    id:'c_backend', faIcon:'fa-server', title:"Backend dasturchi", emoji:'⚙️',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-slate-600 to-zinc-700',
    desc:"Server, API, ma'lumotlar bazasi va infratuzilma uchun",
    items:['GitHub','Docker','Ubuntu','PostgreSQL','Redis','MongoDB Atlas','Nginx','Postman','Supabase','Railway','Vercel','StackOverflow']
  },
  {
    id:'c_ai_start', faIcon:'fa-robot', title:"AI boshlang'ich", emoji:'🤖',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-sky-500 to-blue-600',
    desc:"Sun'iy intellekt vositalarini birinchi marta ishlatuvchilar uchun",
    items:['ChatGPT','Google Gemini','Claude','Microsoft Copilot','DeepSeek','Perplexity','Gamma App','Midjourney','Canva','Grammarly','DeepL','Notion']
  },
  {
    id:'c_ai_code', faIcon:'fa-wand-magic-sparkles', title:"AI bilan dastur yaratish", emoji:'✨',
    group:'it', groupIcon:'fa-laptop-code',
    color:'from-pink-500 to-purple-600',
    desc:"Kod yozmasdan yoki AI yordamida sayt va ilova yaratish",
    items:['Cursor','GitHub Copilot','Claude','ChatGPT','Lovable','Bolt.new','v0 by Vercel','Replit','VS Code','GitHub','Vercel','Supabase']
  },
  // ── IJOD & DIZAYN ───────────────────────────────────────────────
  {
    id:'c_designer', faIcon:'fa-palette', title:"Dizayner vositalari", emoji:'🎨',
    group:'ijod', groupIcon:'fa-paintbrush',
    color:'from-pink-500 to-rose-500',
    desc:"Professional dizaynerlar uchun eng foydali vositalar",
    items:['Figma','Adobe Photoshop','Canva','Dribbble','Behance','Unsplash','Adobe Color','Coolors','Google Fonts','Framer','Blender','Spline']
  },
  // ── ISH & BIZNES ────────────────────────────────────────────────
  {
    id:'c_freelance', faIcon:'fa-briefcase', title:"O'zbek frilanser", emoji:'🚀',
    group:'biznes', groupIcon:'fa-chart-line',
    color:'from-orange-500 to-amber-500',
    desc:"Masofadan ishlash, mijoz topish va xorijdan to'lov olish uchun",
    items:['Upwork','Fiverr','Freelancer','Toptal','LinkedIn','HH.uz','Payoneer','Wise','Trello','Slack','Notion','Zoom']
  },
  // ── KUNDALIK ────────────────────────────────────────────────────
  {
    id:'c_uzb_daily', faIcon:'fa-flag', title:"O'zbek kundalik", emoji:'🇺🇿',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-blue-500 to-cyan-500',
    desc:"O'zbekistonda kundalik hayotda eng ko'p ishlatiladigan xizmatlar",
    items:['Payme','Click','Telegram','Uzum Market','OLX.uz','Yandex Go','Express24','Yandex Eats','2GIS','Yandex Maps','Korzinka','Kun.uz']
  },
  {
    id:'c_gov', faIcon:'fa-landmark', title:"Davlat xizmatlari onlayn", emoji:'🏛️',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-sky-500 to-indigo-600',
    desc:"Navbatsiz: hujjatlar, soliq, ERI, qonunlar va chiptalar — uydan turib",
    items:['My.gov.uz','OneID','E-imzo.uz','Soliq.uz','Soliq kabineti','Adliya.uz','Lex.uz','Railway.uz','Uzbekistan Airways','UZBMB (DTM)']
  },
  {
    id:'c_money', faIcon:'fa-wallet', title:"To'lovlar va bank", emoji:'💳',
    group:'kundalik', groupIcon:'fa-sun',
    color:'from-emerald-500 to-teal-600',
    desc:"Kommunal to'lov, pul o'tkazish, karta va onlayn banklar",
    items:['Payme','Click','PAYNET','Uzum Bank','Uzcard','Humo','Anorbank','TBC Bank Uzbekistan','Ipoteka Bank','Uzum Nasiya']
  },
];

export const isUserCol = (c: Collection) => c.id.startsWith('uc_');
export const colGroupOf = (c: Collection) => (isUserCol(c) ? 'my' : (c.group || 'other'));
export const GROUP_ORDER = ["ta'lim", 'it', 'ijod', 'biznes', 'kundalik', 'my'];

export const GROUP_META: Record<string, { label: string; icon: string; color: string; bg: string; border: string }> = {
  "ta'lim":  { label:"Ta'lim",         icon:'fa-graduation-cap', color:'text-emerald-600 dark:text-emerald-400', bg:'bg-emerald-50 dark:bg-emerald-500/10', border:'border-emerald-200 dark:border-emerald-500/20' },
  'it':      { label:'IT & Dasturlash', icon:'fa-laptop-code',    color:'text-violet-600 dark:text-violet-400',   bg:'bg-violet-50 dark:bg-violet-500/10',   border:'border-violet-200 dark:border-violet-500/20' },
  'ijod':    { label:'Ijod & Dizayn',   icon:'fa-paintbrush',     color:'text-pink-600 dark:text-pink-400',       bg:'bg-pink-50 dark:bg-pink-500/10',       border:'border-pink-200 dark:border-pink-500/20' },
  'biznes':  { label:'Ish & Biznes',    icon:'fa-chart-line',     color:'text-orange-600 dark:text-orange-400',   bg:'bg-orange-50 dark:bg-orange-500/10',   border:'border-orange-200 dark:border-orange-500/20' },
  'kundalik':{ label:'Kundalik hayot',  icon:'fa-sun',            color:'text-sky-600 dark:text-sky-400',         bg:'bg-sky-50 dark:bg-sky-500/10',         border:'border-sky-200 dark:border-sky-500/20' },
  'my':      { label:'Mening tavsiyalarim', icon:'fa-folder-heart', color:'text-fuchsia-600 dark:text-fuchsia-400', bg:'bg-fuchsia-50 dark:bg-fuchsia-500/10', border:'border-fuchsia-200 dark:border-fuchsia-500/20' },
};

export function colAccentColor(color: string){
  if(color.includes('violet')||color.includes('purple')) return {text:'text-violet-600 dark:text-violet-400', bg:'bg-violet-50 dark:bg-violet-500/10', border:'border-violet-200 dark:border-violet-500/30'};
  if(color.includes('emerald')||color.includes('teal'))  return {text:'text-emerald-600 dark:text-emerald-400', bg:'bg-emerald-50 dark:bg-emerald-500/10', border:'border-emerald-200 dark:border-emerald-500/30'};
  if(color.includes('sky')||color.includes('blue')||color.includes('cyan')) return {text:'text-sky-600 dark:text-sky-400', bg:'bg-sky-50 dark:bg-sky-500/10', border:'border-sky-200 dark:border-sky-500/30'};
  if(color.includes('orange')||color.includes('amber'))  return {text:'text-orange-600 dark:text-orange-400', bg:'bg-orange-50 dark:bg-orange-500/10', border:'border-orange-200 dark:border-orange-500/30'};
  if(color.includes('pink')||color.includes('rose'))     return {text:'text-pink-600 dark:text-pink-400', bg:'bg-pink-50 dark:bg-pink-500/10', border:'border-pink-200 dark:border-pink-500/30'};
  if(color.includes('indigo'))                           return {text:'text-indigo-600 dark:text-indigo-400', bg:'bg-indigo-50 dark:bg-indigo-500/10', border:'border-indigo-200 dark:border-indigo-500/30'};
  return {text:'text-slate-600 dark:text-slate-400', bg:'bg-slate-50 dark:bg-slate-800', border:'border-slate-200 dark:border-slate-600'};
}

// To'plamdagi resurslar — to'plamda yozilgan tartibda, katta-kichik harfga qaramay, takrorlarsiz
// (bir resurs bir nechta kategoriyada bo'lsa ham bir marta chiqadi).
export type ColItem = Item & { _cat: Category };
let _colIndex: Map<string, ColItem> | null = null, _colIndexData: Category[] | null = null;
export function getColItems(data: Category[], col: Collection): ColItem[] {
  if (!_colIndex || _colIndexData !== data) {
    const idx = new Map<string, ColItem>(); _colIndex = idx; _colIndexData = data;
    data.forEach(cat => { if (cat.id === 'my_apps') return; cat.items.forEach(i => { const k = String(i.n || '').toLowerCase(); if (k && !idx.has(k)) idx.set(k, { ...i, _cat: cat }); }); });
  }
  const seen = new Set<string>(), found: ColItem[] = [];
  (col.items || []).forEach(name => {
    const k = String(name || '').toLowerCase();
    if (seen.has(k)) return; seen.add(k);
    const it = _colIndex!.get(k);
    if (it) found.push(it);
  });
  return found;
}

/** To'plamni "Shaxsiy ro'yxat"ga alohida papka qilib saqlash (bir bosishda hammasi). Hammasi bor bo'lsa — null */
export function saveCollectionAsFolder(api: StoreApi<CatalogState>, col: Collection): { folder: Folder; fresh: number; skipped: number } | null {
  const s = api.getState();
  const items = getColItems(s.data, col);
  const fresh = items.filter(it => !s.customApps.some(a => String(a.n || '').toLowerCase() === String(it.n).toLowerCase()));
  if (!fresh.length) { s.showToast("Bu to'plamdagi barcha resurslar ro'yxatingizda allaqachon bor", 'fa-circle-info text-blue-500'); return null; }
  const base = cleanName(col.title) || 'Tavsiya'; let name = base, k = 2;
  while (s.myFolders.some(f => f.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 36) + ' (' + (k++) + ')';
  const folder: Folder = { id: s.newFolderId(), name, ts: Date.now() };
  s.saveFolders([...s.myFolders, folder]);
  const add = fresh.map(it => {
    const a: Item = { n: it.n, u: it.u || '', d: it.d || '', t: Array.isArray(it.t) ? it.t.slice(0, 8) : [], isCustom: true, f: folder.id, fn: folder.name };
    if (it.logoUrl) a.logoUrl = it.logoUrl;
    if (it.androidUrl) a.androidUrl = it.androidUrl;
    if (it.iosUrl) a.iosUrl = it.iosUrl;
    return a;
  });
  s.saveCustomApps([...s.customApps, ...add]);
  return { folder, fresh: fresh.length, skipped: items.length - fresh.length };
}
