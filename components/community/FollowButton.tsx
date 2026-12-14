'use client';
// Obuna tugmasi (profil sahifasida). Kirmagan bo'lsa — kirish sahifasiga.
import { useState } from 'react';
import { cmToggleFollow } from '@/lib/actions/community';
import { ct } from '@/lib/community/texts';
import type { Lang } from '@/lib/i18n/core';

export default function FollowButton({ lang, userId, following, signedIn, loginHref }: { lang: Lang; userId: number; following: boolean; signedIn: boolean; loginHref: string }) {
  const [on, setOn] = useState(following);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  const [err, setErr] = useState('');

  async function click() {
    if (!signedIn) { window.location.href = loginHref; return; }
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const r = await cmToggleFollow(userId);
      if (r.ok) {
        setOn(!!r.on);
        const el = document.getElementById('followers-n');
        if (el && typeof r.count === 'number') el.textContent = r.count.toLocaleString('ru-RU');
      } else setErr(ct(lang, r.error || 'eServer'));
    } catch { setErr(ct(lang, 'eServer')); }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className={'btn btn-sm ' + (on ? 'btn-on' : 'btn-acc')} onClick={click} disabled={busy} aria-pressed={on}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <i className={'fa-solid ' + (on ? (hover ? 'fa-user-minus' : 'fa-user-check') : 'fa-user-plus')} aria-hidden="true" />
        {on ? (hover ? ct(lang, 'unfollow') : ct(lang, 'followingBtn')) : ct(lang, 'follow')}
      </button>
      {err ? <span className="chip chip-warn" role="alert">{err}</span> : null}
    </>
  );
}
