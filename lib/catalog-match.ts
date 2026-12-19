// Taklif qilingan sayt katalogda bormi: nom (katta-kichik harfsiz) yoki manzil bo'yicha.
// Manzil: www/protokol/oxirgi "/" siz; katalogdagi manzil faqat domen bo'lsa (yo'lsiz) — domen mos kelishi yetadi.
import type { Category, Item } from './types';

const key = (u: string) => {
  const s = String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
  const [host, ...rest] = s.split('/');
  return { host, path: rest.join('/') };
};

export function findInCatalog(data: Category[], name: string, url: string): Item | null {
  const n = String(name || '').trim().toLowerCase();
  const k = url ? key(/^[a-z]+:\/\//i.test(url) ? url : 'https://' + url) : null;
  let byHost: Item | null = null;
  for (const c of data) {
    if (c.id === 'my_apps') continue;
    for (const i of c.items || []) {
      if (n && String(i.n || '').trim().toLowerCase() === n) return i;
      if (!k || !k.host || !i.u) continue;
      const ik = key(i.u);
      if (ik.host !== k.host) continue;
      if (ik.path === k.path) return i;
      if (!ik.path && !byHost) byHost = i;
    }
  }
  return byHost;
}
