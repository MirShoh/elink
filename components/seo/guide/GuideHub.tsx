'use client';
// /qanday/ — qidiruv, bo'lim chiplari, "Bepul" filtri va kartalardagi ko'rishlar soni (asl qanday.js → HUB_JS)
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n/core';
import { Ljs } from '../guide-i18n';

export type HubItem = {
  slug: string; href: string; q: string; free: boolean; title: string; short: string; duration: string; price: string;
  draft: boolean; /** "Yangi" belgisi */ nw?: boolean; /** favicon manzillari */ logos: string[]; view: string;
};
export type HubGroup = { c: string; label: string; icon: string; chip: string; items: HubItem[] };
export type HubText = {
  ph: string; searchLabel: string; chipsLabel: string; all: string; free: string; draft: string; open: string;
  emptyTitle: string; emptyText: string; catSearch: string; ask: string; catHome: string; newBadge?: string;
};

// Qidiruv uchun matnni bir xil ko'rinishga keltirish (serverdagi searchNorm bilan bir xil)
const CYR: Record<string, string> = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
  'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
  'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
const norm = (s: string) => String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, c => CYR[c] || c).replace(/[ʻʼ‘’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export default function GuideHub({ lang, groups, total, text }: { lang: Lang; groups: HubGroup[]; total: number; text: HubText }) {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');   // 120 ms kechikish bilan
  const [cat, setCat] = useState('');
  const [onlyFree, setOnlyFree] = useState(false);
  const [views, setViews] = useState<Record<string, number>>({});
  const [edge, setEdge] = useState({ l: false, r: false });
  const inp = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const [mounted, setMounted] = useState(false);
  const anyFree = groups.some(g => g.items.some(i => i.free));

  const words = useMemo(() => norm(query).split(' ').filter(Boolean), [query]);
  const ok = (g: HubGroup, i: HubItem) => (!cat || g.c === cat) && (!onlyFree || i.free) && words.every(w => i.q.indexOf(w) > -1);
  const shown = groups.reduce((n, g) => n + g.items.filter(i => ok(g, i)).length, 0);
  const filtered = words.length || cat || onlyFree;

  // URL: ?q=, ?bolim=, ?bepul=1 (sahifa ochilganda o'qiladi, o'zgarganda yoziladi)
  useEffect(() => {
    setMounted(true);
    const p = new URLSearchParams(location.search);
    if (p.get('q')) { setQ(p.get('q')); setQuery(p.get('q')); }
    if (p.get('bolim') && groups.some(g => g.c === p.get('bolim'))) setCat(p.get('bolim'));
    if (p.get('bepul') === '1' && anyFree) setOnlyFree(true);
    // Kartalardagi ko'rishlar soni
    // Hamma uchun umumiy keshdagi kliklar ro'yxati (CDN) — faqat qo'llanmalar olinadi
    fetch('/api/clicks')
      .then(r => (r.ok ? r.json() : [])).then((rows: { name: string; count: number }[]) => {
        const m: Record<string, number> = {};
        (Array.isArray(rows) ? rows : []).forEach(r => { if (r.name.startsWith('qanday/')) m[r.name] = r.count; });
        setViews(m);
      }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!ready.current) { ready.current = true; return; }
    const u = new URL(location.href);
    const v = q.trim();
    if (v) u.searchParams.set('q', v); else u.searchParams.delete('q');
    if (cat) u.searchParams.set('bolim', cat); else u.searchParams.delete('bolim');
    if (onlyFree) u.searchParams.set('bepul', '1'); else u.searchParams.delete('bepul');
    history.replaceState(null, '', u.pathname + u.search);
  }, [query, cat, onlyFree]);
  useEffect(() => { const t = setTimeout(() => setQuery(q), 120); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = document.activeElement as HTMLElement;
      if (e.key === '/' && a !== inp.current && !/input|textarea/i.test(a?.tagName || '')) { e.preventDefault(); inp.current?.focus(); }
      if (e.key === 'Escape' && a === inp.current && inp.current.value) { setQ(''); setQuery(''); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // Chiplar qatori: sichqoncha g'ildiragi bilan yon tomonga suriladi, chetlarda soya ko'rsatiladi
  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const upd = () => { const m = r.scrollWidth - r.clientWidth; setEdge({ l: r.scrollLeft > 4, r: m > 4 && r.scrollLeft < m - 4 }); };
    const wheel = (e: WheelEvent) => { if (r.scrollWidth <= r.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); r.scrollLeft += e.deltaY; };
    r.addEventListener('wheel', wheel, { passive: false });
    r.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    return () => { r.removeEventListener('wheel', wheel); r.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, []);
  useEffect(() => {
    const r = row.current, on = r?.querySelector<HTMLElement>('.g-chip.on');
    if (r && on && on.offsetLeft + on.offsetWidth > r.clientWidth) r.scrollLeft = on.offsetLeft - 16;
  }, [cat]);

  const chip = (c: string) => setCat(c === cat ? '' : c);
  return <>
    <div className="g-tools" role="search">
      <label className="g-search"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input id="gQ" ref={inp} type="search" placeholder={text.ph} aria-label={text.searchLabel} autoComplete="off" enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} />
        <kbd aria-hidden="true">/</kbd></label>
      <div className={'g-chips' + (edge.l ? ' fl' : '') + (edge.r ? ' fr' : '')} role="group" aria-label={text.chipsLabel} ref={row}>
        <button type="button" className={'g-chip' + (cat === '' ? ' on' : '')} data-c="" aria-pressed={cat === '' ? 'true' : 'false'} onClick={() => chip('')}><i className="fa-solid fa-border-all" aria-hidden="true" />{text.all}<em>{total}</em></button>
        {groups.map(g => (
          <button key={g.c} type="button" className={'g-chip' + (cat === g.c ? ' on' : '')} data-c={g.c} aria-pressed={cat === g.c ? 'true' : 'false'} onClick={() => chip(g.c)}><i className={'fa-solid ' + g.icon} aria-hidden="true" />{g.chip} <em>{g.items.length}</em></button>
        ))}
        {anyFree ? <button type="button" className={'g-chip g-toggle' + (onlyFree ? ' on' : '')} data-free aria-pressed={onlyFree ? 'true' : 'false'} onClick={() => setOnlyFree(!onlyFree)}><i className="fa-solid fa-gift" aria-hidden="true" />{text.free}</button> : null}
      </div>
      <p className="g-count" id="gCount" aria-live="polite">{filtered ? (shown ? shown + Ljs(lang, " ta qo'llanma topildi") : '') : ''}</p>
    </div>
    {groups.map(g => {
      const vis = g.items.filter(i => ok(g, i));
      return (
        <section key={g.c} className="cluster" data-c={g.c} hidden={!vis.length}><h2><span className="ic-box" aria-hidden="true"><i className={'fa-solid ' + g.icon} /></span>{g.label}</h2><ul className="tasks">
          {g.items.map(i => {
            const n = views[i.view];
            return (
              <li key={i.slug} data-q={i.q} data-free={i.free ? '' : undefined} hidden={!vis.includes(i)}><a className="card" href={i.href}>
                {i.logos.length ? <span className="logos">{i.logos.map(h => <img key={h} className="logo-img" src={h} alt="" width={30} height={30} loading="lazy" />)}</span> : null}
                <strong>{i.nw ? <span className="rc-new g-new"><i className="fa-solid fa-bolt" aria-hidden="true" />{text.newBadge}</span> : null}{i.title}</strong><p>{i.short}</p>
                <span className="meta">{i.duration ? <span><i className="fa-solid fa-clock" aria-hidden="true" />{i.duration}</span> : null}{i.price ? <span><i className="fa-solid fa-coins" aria-hidden="true" />{i.price}</span> : null}
                  {i.draft ? <span className="dr"><i className="fa-solid fa-pen-to-square" aria-hidden="true" />{text.draft}</span>
                    : <span className="vw" data-v={i.view} hidden={!(n > 0)} title={n > 0 ? n + Ljs(lang, " marta ko'rilgan") : undefined}><i className="fa-solid fa-eye" aria-hidden="true" /><b>{n > 0 ? n.toLocaleString('ru-RU').replace(/ /g, ' ') : null}</b></span>}</span>
                <span className="go-ar">{text.open} <i className="fa-solid fa-arrow-right" aria-hidden="true" /></span></a></li>
            );
          })}
        </ul></section>
      );
    })}
    <div className="g-empty card" id="gEmpty" hidden={shown > 0}>
      <span className="ic-box" aria-hidden="true"><i className="fa-solid fa-magnifying-glass" /></span>
      <div><b>{text.emptyTitle}</b><p>{text.emptyText}</p>
        <a className="tb-btn" id="gCat" href={mounted ? text.catHome + '?q=' + encodeURIComponent(query.trim()) : text.catHome}><i className="fa-solid fa-grip" aria-hidden="true" />{text.catSearch}</a>
        <a className="tb-btn" href="https://t.me/elink_uz" target="_blank" rel="noopener"><i className="fa-solid fa-paper-plane" aria-hidden="true" />{text.ask}</a></div></div>
  </>;
}
