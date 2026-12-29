'use client';
// Resurs logosi: admin panelda qo'yilgan logo bo'lsa — o'sha, bo'lmasa (yoki u ochilmasa) — Google favicon.
import { useEffect, useRef, useState } from 'react';
import { favicon } from '@/lib/catalog-meta';

type Props = { h: string; logo?: string; sz?: number; px: number; alt?: string; className?: string; lazy?: boolean };

export default function Logo({ h, logo, sz = 64, px, alt = '', className, lazy }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [bad, setBad] = useState('');      // ochilmagan logo manzili
  const own = logo && bad !== logo ? logo : '';
  const fav = favicon(h, sz);
  // Rasm React ulanishidan oldin xato bergan bo'lsa, onError kelmaydi — shu yerda tekshiriladi.
  // (O'lchamsiz SVG'da ham naturalWidth 0 bo'lishi mumkin, shuning uchun decode() bilan aniqlanadi.)
  useEffect(() => {
    const im = ref.current;
    if (own && im && im.complete && !im.naturalWidth) im.decode().catch(() => setBad(own));
  }, [own]);
  // data-fb: zaxira ikonka; oflayn nusxa skripti (myserver-edge-snapshot) sahifa domenini ham shundan o'qiydi
  return <img ref={ref} className={className} data-fb={own ? fav : undefined} src={own || fav} alt={alt} width={px} height={px}
    loading={lazy ? 'lazy' : undefined} onError={own ? () => setBad(own) : undefined} />;
}
