// Katalog ilovasi uchun katalog fayli: /catalog-data/<til>.js?v=<hash> → window.__ELINK_DATA=[...]
// Asl data.js kabi alohida, bir yilga keshlanadigan fayl — HTML kichik bo'ladi, katalog esa sahifalar orasida
// brauzer keshidan olinadi. Asl assets.js → scrambleData(): har bir ko'rinadigan ASCII belgi boshqasiga
// almashtiriladi (haqiqiy shifr emas — faqat "faylni ochib ro'yxatni ko'chirib olish"ni qiyinlashtiradi).
import 'server-only';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { getCatalog, catalogForLang, type CatalogState } from './catalog';
import { spaCats } from './spa-dict';
import type { Lang } from '@/lib/i18n/core';
import type { Category } from '@/lib/types';

function perm(seed: number) {
  const p: number[] = []; let s = seed >>> 0 || 1;
  for (let i = 0; i < 95; i++) p[i] = i;
  const n = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
  for (let i = 94; i > 0; i--) { const j = n() % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
  return p;
}
function scramble(json: string, seed: number) {
  const p = perm(seed);
  const enc = json.replace(/[ -~]/g, c => String.fromCharCode(32 + p[c.charCodeAt(0) - 32]));
  // Brauzerdagi ochuvchi: xuddi shu jadvalni quradi va teskarisini qo'llaydi
  const dec = 'function(e,s){var p=[],q=[],i,j,t;for(i=0;i<95;i++)p[i]=i;function n(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s}'
    + 'for(i=94;i>0;i--){j=n()%(i+1);t=p[i];p[i]=p[j];p[j]=t}for(i=0;i<95;i++)q[p[i]]=32+i;'
    + 'var l=e.length,a=new Uint16Array(l),o=[];for(i=0;i<l;i++){t=e.charCodeAt(i);a[i]=t>31&&t<127?q[t-32]:t}'
    + 'for(i=0;i<l;i+=8192)o.push(String.fromCharCode.apply(null,a.subarray(i,i+8192)));return JSON.parse(o.join(""))}';
  return 'window.__ELINK_DATA=(' + dec + ')(' + JSON.stringify(enc) + ',' + (seed >>> 0 || 1) + ');dispatchEvent(new Event("elink-data"));';
}

export type CatalogAsset = { lang: Lang; data: Category[]; hash: string; body: string };
// Oxirgi nusxalar xotirada: eski HTML (ISR keshida) o'zining ?v= li faylini olishi uchun
const BY_HASH = new Map<string, CatalogAsset>();
// Diskda ham turadi: takliflar ketma-ket tasdiqlansa, xotiradagi nusxalar tez almashadi, keshdagi sahifa esa hali eskisini so'raydi.
// Yangi katalog berilsa, sonlar sahifadagiga mos kelmay, React sahifani qaytadan chizardi (2026-12-30)
const DIR = path.join(process.cwd(), '.next', 'cache', 'el-catalog'), KEEP = 60;
async function store(name: string, body: string) {
  try {
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(path.join(DIR, name + '.tmp'), body); await fs.rename(path.join(DIR, name + '.tmp'), path.join(DIR, name));
    const all = await Promise.all((await fs.readdir(DIR)).map(async n => ({ n, t: (await fs.stat(path.join(DIR, n))).mtimeMs })));
    for (const x of all.sort((a, b) => b.t - a.t).slice(KEEP)) await fs.unlink(path.join(DIR, x.n));
  } catch { /* disk yozilmasa, xotiradagi nusxa bilan ishlayveradi */ }
}
const CURRENT = new Map<Lang, { version: string; asset: CatalogAsset }>();

export function buildAsset(st: CatalogState, lang: Lang): CatalogAsset {
  const cur = CURRENT.get(lang);
  if (cur && cur.version === st.version) return cur.asset;
  const data = catalogForLang(st, lang, spaCats(lang));
  const json = JSON.stringify(data);
  const sha = crypto.createHash('sha1').update(json).digest();
  const asset = { lang, data, hash: sha.toString('hex').slice(0, 10), body: scramble(json, sha.readUInt32LE(0)) };
  CURRENT.set(lang, { version: st.version, asset });
  BY_HASH.set(lang + ':' + asset.hash, asset);
  void store(`${lang}-${asset.hash}.js`, asset.body);
  if (BY_HASH.size > 12) BY_HASH.delete(BY_HASH.keys().next().value!);
  return asset;
}

export async function catalogAsset(lang: Lang) { return buildAsset(await getCatalog(), lang); }
export async function assetByHash(lang: Lang, hash: string): Promise<{ hash: string; body: string } | null> {
  if (!/^[0-9a-f]{10}$/.test(hash)) return null;
  return BY_HASH.get(lang + ':' + hash) || fs.readFile(path.join(DIR, `${lang}-${hash}.js`), 'utf8').then(body => ({ hash, body }), () => null);
}
