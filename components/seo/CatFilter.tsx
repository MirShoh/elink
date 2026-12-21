'use client';
// /category/ sahifasidagi bo'lim qidiruvi: kartalarni nomi va ichidagi saytlar bo'yicha darhol saralaydi (server HTML o'zgarmaydi)
import { useState } from 'react';

export default function CatFilter({ placeholder, none }: { placeholder: string; none: string }) {
  const [q, setQ] = useState('');
  const [empty, setEmpty] = useState(false);
  const run = (v: string) => {
    setQ(v);
    const w = v.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll<HTMLElement>('#cxGrid .cx-card').forEach(el => {
      const ok = !w || (el.dataset.q || '').includes(w);
      el.hidden = !ok; if (ok) shown++;
    });
    setEmpty(!!w && !shown);
  };
  return <>
    <label className="cx-f"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
      <input type="search" value={q} onChange={e => run(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoComplete="off" />
    </label>
    {empty ? <p className="cx-none" role="status">{none}</p> : null}
  </>;
}
