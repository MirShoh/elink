// Taklif qilingan sayt katalogda bormi: nom (katta-kichik harfsiz) yoki manzil bo'yicha.
// Manzil: www/protokol/oxirgi "/" siz; katalogdagi manzil faqat domen bo'lsa (yo'lsiz) — domen mos kelishi yetadi
// (umumiy platformalardan tashqari, SHARED_HOSTS).
import type { Category, Item } from './types';

// Umumiy platformalar: har bir yo'l — boshqa odamning sahifasi/ilovasi, shuning uchun domen mosligi yetmaydi
// (github.com/men/ilova ≠ GitHub, instagram.com/men ≠ Instagram)
const SHARED_HOSTS = new Set(['github.com', 'gitlab.com', 'bitbucket.org', 'huggingface.co', 'npmjs.com', 'pypi.org', 'kaggle.com', 'replit.com', 'codepen.io',
  'instagram.com', 'facebook.com', 'fb.com', 'linkedin.com', 'x.com', 'twitter.com', 'threads.net', 'threads.com', 'tiktok.com', 'youtube.com', 'youtu.be', 'vk.com', 'ok.ru',
  'pinterest.com', 'reddit.com', 'twitch.tv', 'discord.com', 'discord.gg', 't.me', 'telegram.me', 't.co', 'bit.ly', 'linktr.ee', 'medium.com', 'dev.to', 'patreon.com',
  'docs.google.com', 'drive.google.com', 'sites.google.com', 'play.google.com', 'chrome.google.com', 'chromewebstore.google.com', 'apps.apple.com', 'apps.microsoft.com',
  'marketplace.visualstudio.com', 'addons.mozilla.org', 'store.steampowered.com', 'chatgpt.com', 'notion.so', 'notion.com', 'figma.com', 'canva.com', 'behance.net', 'dribbble.com', 'producthunt.com']);
/** Manzilning sahifani belgilaydigan so'rov qismi (Play Market ?id=, YouTube ?v=, VS Marketplace ?itemName=) — boshqalari (utm, hl) hisobga olinmaydi */
const ID_PARAM: Record<string, string[]> = { 'play.google.com': ['id'], 'youtube.com': ['v', 'list'], 'marketplace.visualstudio.com': ['itemname'] };
export function idQuery(host: string, query: string): string {
  const want = ID_PARAM[host.toLowerCase().replace(/^(www|m)\./, '')];
  if (!want || !query) return '';
  const q = new URLSearchParams(query.toLowerCase());
  const got = want.filter(k => q.get(k)).map(k => k + '=' + q.get(k));
  return got.length ? '?' + got.join('&') : '';
}

const key = (u: string) => {
  const s = String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
  const [host, ...rest] = s.split('/');
  const query = String(u || '').trim().split('#')[0].split('?').slice(1).join('?');
  return { host, path: rest.join('/') + idQuery(host, query) };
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
      if (!ik.path && !byHost && !SHARED_HOSTS.has(k.host)) byHost = i;
    }
  }
  return byHost;
}
