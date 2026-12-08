// Katalog ilovasi uchun katalog fayli: /catalog-data/<til>.js?v=<hash> → window.__ELINK_DATA=[...]
// Asl data.js kabi alohida, bir yilga keshlanadigan fayl — HTML kichik bo'ladi, katalog esa sahifalar orasida
// brauzer keshidan olinadi. Asl assets.js → scrambleData(): har bir ko'rinadigan ASCII belgi boshqasiga
// almashtiriladi (haqiqiy shifr emas — faqat "faylni ochib ro'yxatni ko'chirib olish"ni qiyinlashtiradi).
import 'server-only';
import crypto from 'crypto';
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
  if (BY_HASH.size > 12) BY_HASH.delete(BY_HASH.keys().next().value!);
  return asset;
}

export async function catalogAsset(lang: Lang) { return buildAsset(await getCatalog(), lang); }
export const assetByHash = (lang: Lang, hash: string) => BY_HASH.get(lang + ':' + hash) || null;
