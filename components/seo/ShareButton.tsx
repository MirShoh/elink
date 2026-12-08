'use client';
// Resurs sahifasidagi "Ulashish": navigator.share, bo'lmasa havola nusxalanadi (toast)
import type { ReactNode } from 'react';
import { useShell } from './shell-store';

export default function ShareButton({ copied, children }: { copied: string; children: ReactNode }) {
  const onClick = () => {
    const u = location.href.split('#')[0];
    if (navigator.share) { navigator.share({ title: document.title, url: u }).catch(() => {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject())
      .then(() => useShell.getState().showToast(copied, 2500))
      .catch(() => { prompt('', u); });
  };
  return <button className="g-act" type="button" data-share onClick={onClick}>{children}</button>;
}
