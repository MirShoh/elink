// /og-image.png — ijtimoiy tarmoqlarda ulashilganda ko'rinadigan rasm (1200×630). Meta teglar shu manzilni ko'rsatadi.
import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

import { getSeo } from '@/lib/server/seo-data';
import { withTotal } from '@/lib/round-total';

// Kuniga bir marta qayta chiziladi: "3000+" o'rniga katalogdagi son (500 ga yaxlitlangan)
export const revalidate = 86400;

export async function GET() {
  const total = await getSeo().then(s => s.total, () => 0);
  const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(process.cwd(), 'public/images/eLink_Logo.png')).toString('base64');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '72px 88px',
        background: 'linear-gradient(135deg,#1e1b4b 0%,#4c1d95 45%,#86198f 100%)', color: '#fff', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={120} height={120} style={{ borderRadius: 28 }} alt="" />
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 800, letterSpacing: -2 }}>
            e<span style={{ color: '#c4b5fd' }}>Link</span><span style={{ color: '#e9d5ff', fontSize: 48, marginLeft: 18, marginTop: 34 }}>.uz</span>
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 40, fontSize: 52, fontWeight: 800, lineHeight: 1.15, maxWidth: 1000 }}>
          Onlayn resurslar katalogi
        </div>
        <div style={{ display: 'flex', marginTop: 20, fontSize: 30, color: '#e9d5ff', lineHeight: 1.35, maxWidth: 1000 }}>
          {withTotal("3000+ sayt va ilova bitta joyda: davlat xizmatlari, banklar, ta'lim, AI vositalar va ko'proq", total)}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } },
  );
}
