// Katalog komponentlari uchun umumiy hook'lar
import { useEffect, useState } from 'react';

/**
 * Modal ochilish/yopilish animatsiyasi (asl: hidden → flex, 10 ms dan keyin scale-95/opacity-0 → scale-100/opacity-100;
 * yopilganda teskari va 200 ms dan keyin hidden). [ko'rinadimi (flex), animatsiya holati]
 */
export function useAnimOpen(open: boolean, delayIn = 10, delayOut = 200): [boolean, boolean] {
  const [vis, setVis] = useState(open);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) {
      setVis(true);
      const t = setTimeout(() => setShown(true), delayIn);
      return () => clearTimeout(t);
    }
    setShown(false);
    const t = setTimeout(() => setVis(false), delayOut);
    return () => clearTimeout(t);
  }, [open, delayIn, delayOut]);
  return [vis, shown];
}

// Rasmlar faqat ekranga yaqinlashganda yuklanadi (asl init() → _imgObserver, rootMargin 200px)
let _imgObserver: IntersectionObserver | null = null;
export function observeLazyImg(img: HTMLImageElement) {
  if (typeof IntersectionObserver === 'undefined') { if (img.dataset.src) img.src = img.dataset.src; return () => {}; }
  if (!_imgObserver) {
    _imgObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLImageElement;
        const realSrc = el.dataset.src;
        if (realSrc && el.src !== realSrc) el.src = realSrc;
        obs.unobserve(el);
      });
    }, { rootMargin: '200px 0px' });
  }
  const o = _imgObserver;
  o.observe(img);
  return () => o.unobserve(img);
}
