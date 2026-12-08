// Shaxsiy ro'yxat amallari (asl render.js: openMyFolder, closeMyFolder, openNewFolder, renameMyFolder, deleteMyFolder,
// shareMyFolder, _moveApp, openMoveFolder, _itemUrls, openItemUrls, _openUrls, _slOpen)
import type { StoreApi } from 'zustand/vanilla';
import type { Item } from '@/lib/types';
import type { CatalogState, Folder } from '@/lib/catalog/store';
import { cleanName, unEnt } from '@/lib/catalog/util';
import { listsUi, nextN, openFd } from '@/lib/catalog/lists';
import { slCount, slIndex } from '../share/lib';

type Api = StoreApi<CatalogState>;

export const folderById = (s: CatalogState, id: string | null | undefined) => (id && s.myFolders.find(f => f.id === id)) || null;
export const folderOf = (s: CatalogState, a: Item | null | undefined) => (a && a.f && folderById(s, a.f) ? a.f : null);
export const folderItems = (s: CatalogState, id: string) => s.customApps.filter(a => folderOf(s, a) === id);

export function openMyFolder(api: Api, id: string) {
  const f = folderById(api.getState(), id);
  if (!f) return;
  if (api.getState().activeCat !== 'my_apps') api.getState().setCat('my_apps');   // setCat papkani yopadi — keyin ochamiz
  api.setState({ myFolderOpen: id, pageTitle: f.name });
  document.getElementById('mainContent')?.scrollTo({ top: 0, behavior: 'smooth' });
}
export function closeMyFolder(api: Api) {
  api.setState({ myFolderOpen: null, pageTitle: "Shaxsiy ro'yxat" });
}

function folderNameOk(api: Api, name: string, exceptId?: string) {
  const s = api.getState();
  if (!name) { s.showToast('Papka nomini yozing', 'fa-circle-xmark text-amber-500'); return false; }
  if (s.myFolders.some(f => f.id !== exceptId && f.name.toLowerCase() === name.toLowerCase())) {
    s.showToast('Bu nomdagi papka allaqachon bor', 'fa-triangle-exclamation text-amber-500'); return false;
  }
  return true;
}

// Yangi papka yaratadi; cb(id) — yaratilgandan keyin (masalan, resursni shu papkaga ko'chirish uchun)
export function openNewFolder(api: Api, cb?: (id: string) => void) {
  openFd({ icon: 'fa-folder-plus text-violet-500', title: 'Yangi papka', text: "Papka nomini yozing. Uni keyin istalgan vaqtda o'zgartirishingiz mumkin.", input: true, ok: 'Yaratish', cb: v => {
    const name = cleanName(v);
    if (!folderNameOk(api, name)) return false;
    const s = api.getState();
    const f: Folder = { id: s.newFolderId(), name, ts: Date.now() };
    s.saveFolders([...s.myFolders, f]);
    s.showToast(`"${name}" papkasi yaratildi`, 'fa-folder-plus text-violet-400');
    if (typeof cb === 'function') cb(f.id);
    else openMyFolder(api, f.id);
  } });
}

export function renameMyFolder(api: Api, id: string) {
  const f = folderById(api.getState(), id); if (!f) return;
  openFd({ icon: 'fa-pen text-blue-500', title: 'Papka nomini o’zgartirish', input: true, value: f.name, ok: 'Saqlash', cb: v => {
    const name = cleanName(v);
    if (!folderNameOk(api, name, id)) return false;
    const s = api.getState();
    s.saveFolders(s.myFolders.map(x => x.id === id ? { ...x, name } : x));
    s.saveCustomApps(s.customApps.map(a => a.f === id ? { ...a, fn: name } : a));
    if (s.myFolderOpen === id) api.setState({ pageTitle: name });
    s.showToast('Papka nomi yangilandi');
  } });
}

export function deleteMyFolder(api: Api, id: string) {
  const s0 = api.getState();
  const f = folderById(s0, id); if (!f) return;
  const n = folderItems(s0, id).length;
  openFd({ icon: 'fa-trash text-red-500', title: `"${f.name}" papkasini o'chirasizmi?`, text: n ? 'Ichidagi resurslar bilan nima qilamiz?' : "Papka bo'sh.", ok: "O'chirish", danger: true, choiceN: n, cb: act => {
    if (n && act === 'ok') act = 'keep';
    const s = api.getState();
    let apps: Item[];
    if (act === 'all') {
      const names = new Set(folderItems(s, id).map(a => a.n));
      apps = s.customApps.filter(a => !names.has(a.n));
      const favorites = s.favorites.filter(x => !names.has(x));
      try { localStorage.setItem('lh_favs', JSON.stringify(favorites)); } catch (e) { /* */ }
      api.setState({ favorites });
    } else {
      apps = s.customApps.map(a => { if (a.f !== id) return a; const c = { ...a }; delete c.f; delete c.fn; return c; });
    }
    s.saveFolders(s.myFolders.filter(x => x.id !== id));
    s.saveCustomApps(apps);
    if (api.getState().myFolderOpen === id) api.setState({ myFolderOpen: null });
    if (api.getState().activeCat === 'my_apps') api.setState({ pageTitle: "Shaxsiy ro'yxat" });
    s.showToast("Papka o'chirildi", 'fa-trash text-red-500');
  } });
}

export function shareMyFolder(api: Api, id: string) {
  const s = api.getState();
  const f = folderById(s, id); if (!f) return;
  const items = folderItems(s, id);
  if (!items.length) return;
  // qabul qiluvchida "Sizga papka ulashildi" bo'lib chiqadi va papka qilib saqlanadi
  listsUi.setState(st => ({ sel: new Map(items.map(i => [i.n, { ...i }])), selVer: st.selVer + 1, bsFolder: f.id, bsTitle: f.name.slice(0, 40), bs: nextN() }));
}

export function moveApp(api: Api, name: string, fid: string | null) {
  const s = api.getState();
  if (!s.customApps.some(x => x.n === name)) return;
  const f = folderById(s, fid);
  s.saveCustomApps(s.customApps.map(a => {
    if (a.n !== name) return a;
    const c = { ...a };
    if (f) { c.f = f.id; c.fn = f.name; } else { delete c.f; delete c.fn; }
    return c;
  }));
  s.showToast(f ? `"${name}" → "${f.name}" papkasiga ko'chirildi` : `"${name}" asosiy ro'yxatga o'tkazildi`, 'fa-folder-open text-violet-400');
}

export function openMoveFolder(api: Api, name: string, anchor: HTMLElement) {
  if (!api.getState().customApps.some(x => x.n === name)) return;
  listsUi.setState({ move: { name, anchor } });
}

// Shaxsiy resursning barcha veb-havolalari (asosiy + qo'shimcha), takrorlarsiz
export function itemUrls(item: Item | null | undefined): string[] {
  if (!item) return [];
  const list = [item.u].concat(Array.isArray(item.ul) ? item.ul as string[] : [])
    .map(s => String(s || '').trim()).filter(s => /^https?:\/\//i.test(s));
  return [...new Set(list)];
}
// Havolalarni yangi oynalarda ochadi, brauzer bloklaganlarini qaytaradi
export function openUrls(urls: string[]) {
  const blocked: string[] = [];
  urls.forEach(u => {
    let w: Window | null = null;
    try { w = window.open(u, '_blank'); if (w) w.opener = null; } catch (e) { /* */ }
    if (!w) blocked.push(u);
  });
  return blocked;
}
// Bir nechta havolali resursni ochadi. Bitta havola bo'lsa false (odatdagi ochish ishlaydi).
export function openItemUrls(api: Api, name: string) {
  const it = api.getState().customApps.find(a => a.n === name);
  const urls = itemUrls(it);
  if (urls.length < 2) return false;
  const blocked = openUrls(urls);
  if (blocked.length) listsUi.setState({ multi: { blocked, n: nextN() } });
  return true;
}

// Ulashilgan ro'yxatdan saqlangan resurs shaxsiy ro'yxatdan ochildi -> ro'yxat egasining statistikasiga qo'shiladi.
// Kuzatuvdan oldin saqlanganlar (sl/si yo'q) papkaning manbasi (src: share-<kod>) orqali nomi bo'yicha bir marta bog'lanadi.
export function slOpen(api: Api, name: string) {
  try {
    const s = api.getState();
    const it = s.customApps.find(a => a.n === name); if (!it) return;
    if (/^[a-z0-9_-]{4,32}$/i.test(String(it.sl || '')) && Number.isInteger(it.si)) return slCount(it.sl as string, it.si as number, 'saved');
    const f = s.myFolders.find(x => x.id === it.f);
    const m = /^share-([a-z0-9_-]{4,32})$/i.exec((f && f.src) || ''); if (!m) return;
    slIndex(m[1], unEnt).then(map => {
      const i = map[unEnt(name).trim().toLowerCase()];
      if (!Number.isInteger(i)) return;
      const st = api.getState();
      st.saveCustomApps(st.customApps.map(a => a.n === name ? { ...a, sl: m[1], si: i } : a));
      slCount(m[1], i, 'saved');
    });
  } catch (e) { /* */ }
}
