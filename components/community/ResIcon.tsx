'use client';
// Resurs ikonkasi: katalog logotipi yoki sayt favicon'i (katalogdagidek), yuklanmasa — nomdan rangli harf.
import { useState } from 'react';
import { paletteFor } from '@/lib/catalog/util';

export default function ResIcon({ name, domain, logo, size = 44 }: { name: string; domain: string; logo?: string; size?: number }) {
  const [bad, setBad] = useState(false);
  const src = logo || (domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : '');
  if (!src || bad) {
    const [a, b] = paletteFor(name);
    return <span className="ri" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(135deg,${a},${b})`, border: 0 }}>{(name.trim()[0] || '?').toUpperCase()}</span>;
  }
  return (
    <span className="ri" aria-hidden="true" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)}
        onLoad={e => { if (!logo && e.currentTarget.naturalWidth <= 16) setBad(true); }} />
    </span>
  );
}
