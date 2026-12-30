'use client';
// Telegram bilan kirish oqimi (oyna qanday ko'rinishidan qat'i nazar): start → bot havolasi, holat → bot START bilan tasdiqladimi.
// Akkaunt va bot Community'da (login — uning manzili), sessiya cookie'sini u .elink.uz uchun qo'yadi.
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';

export type TgState = 'busy' | 'ready' | 'wait' | 'expired' | 'off' | 'error';

export function useTgLogin(login: string, lang: Lang, onDone: () => void, news = false) {
  const newsRef = useRef(news); newsRef.current = news;
  const [st, setSt] = useState<TgState>('busy'), [link, setLink] = useState(''), [ttl, setTtl] = useState(300), [n, setN] = useState(0);

  // Havola oyna ochilishi bilan tayyorlanadi: tugma oddiy havola bo'ladi, brauzer uni to'smaydi
  useEffect(() => {
    if (!login) return;
    let live = true;
    setSt('busy');
    fetch(login + '/api/auth/telegram/start', { method: 'POST', credentials: 'include', body: JSON.stringify({ lang }) }).then(r => r.json())
      .then((r: { ok: boolean; link?: string; ttl?: number; error?: string }) => {
        if (!live) return;
        if (r.ok && r.link && r.link.startsWith('https://t.me/')) { setLink(r.link); setTtl(r.ttl || 300); setSt('ready'); } else setSt(r.error === 'telegram_off' ? 'off' : 'error');
      }).catch(() => { if (live) setSt('error'); });
    return () => { live = false; };
  }, [login, lang, n]);

  const on = st === 'ready' || st === 'wait';
  useEffect(() => {
    if (!on) return;
    let live = true, busy = false;
    const until = Date.now() + ttl * 1000;
    const ask = async () => {
      if (busy || document.hidden) return;
      if (Date.now() > until) { setSt('expired'); return; }
      busy = true;
      const r = await fetch(login + '/api/auth/telegram/holat' + (newsRef.current ? '?news=1' : ''), { credentials: 'include', cache: 'no-store' }).then(x => x.json()).catch(() => ({ state: 'wait' })) as { state: string };
      busy = false;
      if (!live) return;
      if (r.state === 'ok') { live = false; onDone(); } else if (r.state === 'expired') setSt('expired'); else if (r.state === 'error') setSt('error');
    };
    const t = setInterval(ask, 2000);
    document.addEventListener('visibilitychange', ask);      // Telegram'dan qaytganda kutmasin
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', ask); };
  }, [on, login, ttl, onDone]);

  return { st, link, on, opened: () => setSt('wait'), retry: () => setN(x => x + 1) };
}
