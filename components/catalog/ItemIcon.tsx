'use client';
// Resurs logotipi (asl core.js → iconHTML + _logoFail / _logoLoaded):
// avval gradient globus (data: SVG), ekranga yaqinlashganda favicon / logo yuklanadi; yuklanmasa yoki
// Google 16px "bo'sh" favicon qaytarsa — nomdan rang olingan gradient globus.
import { useEffect, useRef, useState } from 'react';
import type { Item } from '@/lib/types';
import { getDomain, globeSVG, paletteFor, unEnt } from '@/lib/catalog/util';
import { observeLazyImg } from '@/lib/catalog/hooks';

const GlobeShapes = ({ w = 2.4, w2 = 1.8 }: { w?: number; w2?: number }) => (
  <>
    <circle cx="32" cy="32" r="18" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth={w} />
    <line x1="14" y1="32" x2="50" y2="32" stroke="rgba(255,255,255,0.75)" strokeWidth={w2} />
    <line x1="32" y1="14" x2="32" y2="50" stroke="rgba(255,255,255,0.75)" strokeWidth={w2} />
    <path d="M32 14 Q20 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={w2} />
    <path d="M32 14 Q44 32 32 50" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={w2} />
  </>
);

export default function ItemIcon({ item, cls = 'w-10 h-10 object-contain drop-shadow-sm' }: { item: Item; cls?: string }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [fail, setFail] = useState<number | null>(null);   // avatar o'lchami (px)
  const domain = getDomain(item.u);
  const nm = String(item.n || '');
  const [c1, c2] = paletteFor(nm);
  // Logo manzili ulashilgan ro'yxatdan ham kelishi mumkin — faqat http(s)/data:image
  const lg = String(item.logoUrl || item.logo_url || '').trim();
  const customLogo = /^(https?:\/\/|\/|data:image\/)/i.test(lg) ? lg : '';
  const hasRealDomain = domain && domain.includes('.');
  const faviconSrc = customLogo || `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

  useEffect(() => {
    const img = imgRef.current;
    if (!img || fail !== null) return;
    return observeLazyImg(img);
  }, [faviconSrc, fail]);

  if (!hasRealDomain && !customLogo) {
    return (
      <div className={`${cls.replace('object-contain', '')} transition-transform group-hover:scale-110 flex items-center justify-center flex-shrink-0`}
        style={{ background: `linear-gradient(135deg,${c1},${c2})`, borderRadius: 'inherit', overflow: 'hidden' }}>
        <svg viewBox="0 0 64 64" style={{ width: '72%', height: '72%', minWidth: 0, minHeight: 0 }} xmlns="http://www.w3.org/2000/svg"><GlobeShapes /></svg>
      </div>
    );
  }

  const svgData = globeSVG(c1);
  const onFail = (img: HTMLImageElement) => {
    if (fail !== null) return;
    let sz = img.offsetWidth;
    if (!sz) {
      const m = (img.className || '').match(/\bw-(\d+)\b/);
      sz = m ? parseInt(m[1]) * 4 : 44;
    }
    setFail(sz);
  };

  return (
    <>
      <img ref={imgRef} src={svgData} data-src={faviconSrc} alt={unEnt(nm)} loading="lazy"
        className={`${cls} transition-transform group-hover:scale-110 lz-img`}
        data-domain={domain} data-svg={svgData} data-step={customLogo ? '2' : '1'}
        style={fail !== null ? { display: 'none' } : undefined}
        onLoad={e => {
          const img = e.currentTarget;
          if (img.src.startsWith('data:')) return;
          if (!customLogo && img.src.includes('google.com/s2/favicons') && img.naturalWidth > 0 && img.naturalWidth <= 16) onFail(img);
        }}
        onError={e => onFail(e.currentTarget)} />
      {fail !== null && (
        // O'lchov img bilan bir xil, kengaymaydi
        <div style={{ width: fail, height: fail, minWidth: fail, minHeight: fail, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg,${c1},${c2})`, borderRadius: 'inherit' }}>
          <svg viewBox="0 0 64 64" style={{ width: '72%', height: '72%' }}><GlobeShapes /></svg>
        </div>
      )}
    </>
  );
}
