// Ulashilganda chiqadigan alohida rasm (og:image, 1200×630):
//   /og/r/<slug>.png                → resurs: nomi va sayti (matn tilga bog'liq emas, uch tilga bitta rasm)
//   /og/how-to/<uz|ru|en>-<slug>.png → qo'llanma: sarlavhasi
// Shrift public/fonts/og.ttf (Noto Sans, OFL; lotin + kirill). Boshqa yozuvdagi nom (masalan, xitoycha) o'rniga sayt nomi chiqadi.
import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

import { host, safeUrl } from '@/lib/catalog-meta';
import { isLang, type Lang } from '@/lib/i18n/core';
import { Ls } from '@/components/seo/guide-i18n';
import { getGuideView } from '@/lib/server/guides';
import { getSeo } from '@/lib/server/seo-data';

export const dynamic = 'force-dynamic';

const HOW: Record<Lang, string> = { uz: "Qadamma-qadam qo'llanma", ru: 'Пошаговая инструкция', en: 'Step-by-step guide' };
const readable = (s: string) => /^[\x20-\x7e\u00a0-\u017f\u02b9-\u02bf\u0400-\u052f\u2010-\u2026\u20ac\u2116\u2122]+$/.test(s);
const short = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…');

let files: { logo: string; font: Buffer } | null = null;
const assets = () => files ||= {
  logo: 'data:image/png;base64,' + fs.readFileSync(path.join(process.cwd(), 'public/images/eLink_Logo-128.png')).toString('base64'),
  font: fs.readFileSync(path.join(process.cwd(), 'public/fonts/og.ttf')),
};

async function content(kind: string, name: string) {
  if (kind === 'r') {
    const r = (await getSeo()).res.get(name);
    if (!r) return null;
    const site = host(safeUrl(r.i.u)).replace(/^www\./, '');
    const title = readable(r.i.n) ? r.i.n : site;
    return { title, sub: title === site ? '' : site, letter: (title.match(/[\p{L}\p{N}]/u)?.[0] || 'e').toUpperCase() };
  }
  const m = kind === 'how-to' ? /^(uz|ru|en)-(.+)$/.exec(name) : null;
  if (!m || !isLang(m[1])) return null;
  const v = await getGuideView(m[1], m[2]);
  return v ? { title: Ls(m[1], v.guide.meta.title), sub: HOW[m[1]], letter: '' } : null;
}

export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; file: string }> }) {
  const { kind, file } = await ctx.params;
  const c = file.endsWith('.png') ? await content(kind, file.slice(0, -4)) : null;
  if (!c) return new Response('not found', { status: 404 });
  const { logo, font } = assets(), title = short(c.title, 90);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 80px',
        background: 'linear-gradient(135deg,#1e1b4b 0%,#4c1d95 45%,#86198f 100%)', color: '#fff', fontFamily: 'Noto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 40 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={64} height={64} style={{ borderRadius: 16 }} alt="" />
          elink.uz
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
          {c.letter ? (
            <div style={{ width: 176, height: 176, flexShrink: 0, borderRadius: 44, background: '#fff', color: '#4c1d95', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 100 }}>{c.letter}</div>
          ) : null}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 16 }}>
            <div style={{ display: 'flex', fontSize: title.length > 44 ? 58 : title.length > 20 ? 70 : 92, lineHeight: 1.15 }}>{title}</div>
            {c.sub ? <div style={{ display: 'flex', fontSize: 38, color: '#e9d5ff' }}>{short(c.sub, 45)}</div> : null}
          </div>
        </div>
        <div style={{ display: 'flex', width: 120, height: 8, borderRadius: 4, background: '#c4b5fd' }} />
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Noto', data: font, style: 'normal', weight: 400 }],
      headers: { 'Cache-Control': 'public, max-age=604800, stale-while-revalidate=2592000' } },
  );
}
