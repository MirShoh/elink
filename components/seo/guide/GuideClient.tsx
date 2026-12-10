'use client';
// Qo'llanma sahifasining brauzer qismi (asl qanday.js → PAGE_JS): mundarija, "kerakli narsalar" va qadamlar belgilari
// (localStorage), ko'rishlar soni, ulashish, QR kod oynasi, chop etish, fikr-mulohaza
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import type { Lang } from '@/lib/i18n/core';
import { Ljs } from '../guide-i18n';
import { submitGuideFeedback } from '@/lib/actions/public';

// Ko'rishlar: birinchi ochilishda +1 (/api/track), keyin — hamma uchun umumiy keshdagi ro'yxatdan (/api/clicks)
const addView = (name: string) => fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ e: 'click', name }) })
  .then(r => (r.ok ? r.json() : null));
const getViews = (name: string) => fetch('/api/clicks').then(r => (r.ok ? r.json() : []))
  .then((rows: { name: string; count: number }[]) => (Array.isArray(rows) ? rows.find(r => r.name === name)?.count ?? null : null));
const loadIdx = (key: string): number[] => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const pageUrl = () => location.href.split('?')[0].split('#')[0];

/** Mundarija: ekrandagi bo'lim belgilanadi */
export function Toc({ label, items }: { label: string; items: { id: string; title: string }[] }) {
  const [on, setOn] = useState('');
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setOn(e.target.id); }), { rootMargin: '-80px 0px -70% 0px' });
    document.querySelectorAll('.guide section[id]').forEach(s => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <nav className="toc" aria-label={label}><b>{label}</b><ol>
      {items.map(x => <li key={x.id}><a href={'#' + x.id} className={on === x.id ? 'on' : undefined}>{x.title}</a></li>)}
    </ol></nav>
  );
}

/** "Kerakli narsalar" — belgilar eslab qolinadi */
export function NeedList({ lang, slug, items }: { lang: Lang; slug: string; items: string[] }) {
  const key = 'need:' + slug;
  const [on, setOn] = useState<number[] | null>(null);
  useEffect(() => { setOn(loadIdx(key).filter(i => i >= 0 && i < items.length)); }, [key, items.length]);
  const toggle = (i: number, v: boolean) => {
    const next = items.map((_, k) => k).filter(k => (k === i ? v : (on || []).includes(k)));
    setOn(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* */ }
  };
  const n = on ? on.length : 0;
  return <>
    <ul className="need" data-key={key}>
      {items.map((html, i) => (
        <li key={i}><label className="card"><input type="checkbox" data-i={i} checked={!!on && on.includes(i)} onChange={e => toggle(i, e.target.checked)} /><span className="tx" dangerouslySetInnerHTML={{ __html: html }} /></label></li>
      ))}
    </ul>
    <p className="need-progress"><span className="need-bar" aria-hidden="true"><i style={on ? { width: (items.length ? n / items.length * 100 : 0) + '%' } : undefined} /></span>
      <span aria-live="polite">{on ? (n === items.length ? Ljs(lang, "Hammasi tayyor — qadamlarga o'tishingiz mumkin") : n + ' / ' + items.length + Ljs(lang, ' tayyor')) : null}</span></p>
  </>;
}

/** Qadamlar: "Bajardim" tugmalari, jarayon va "Qaytadan" */
export function StepsList({ lang, slug, items, resetLabel }: { lang: Lang; slug: string; items: string[]; resetLabel: string }) {
  const key = 'steps:' + slug;
  const [done, setDone] = useState<number[] | null>(null);
  useEffect(() => { setDone(loadIdx(key).filter(i => i >= 0 && i < items.length)); }, [key, items.length]);
  const save = (next: number[]) => {
    setDone(next);
    try { if (next.length) localStorage.setItem(key, JSON.stringify(next)); else localStorage.removeItem(key); } catch { /* */ }
  };
  const d = done || [];
  const next = d.length ? items.findIndex((_, i) => !d.includes(i)) : -1;
  const btn = (i: number, on: boolean) => `<button type="button" class="st-done" data-i="${i}" aria-pressed="${on}"><i class="fa-solid fa-check" aria-hidden="true"></i><span>${Ljs(lang, on ? 'Bajarildi' : 'Bajardim')}</span></button>`;
  return <>
    <p className="st-progress" hidden={!d.length}><span className="need-bar" aria-hidden="true"><i style={done ? { width: (d.length / items.length * 100) + '%' } : undefined} /></span>
      <span aria-live="polite">{done ? (d.length === items.length ? Ljs(lang, 'Barcha qadamlar bajarildi — tabriklaymiz!') : d.length + ' / ' + items.length + Ljs(lang, ' qadam bajarildi')) : null}</span>
      <button type="button" className="st-reset" hidden={!d.length} onClick={() => save([])}><i className="fa-solid fa-rotate-left" aria-hidden="true" />{resetLabel}</button></p>
    <ol className="steps" data-key={key} onClick={e => {
      const b = (e.target as Element).closest('.st-done');
      if (!b) return;
      const i = +b.getAttribute('data-i');
      save(d.includes(i) ? d.filter(x => x !== i) : [...d, i].sort((a, z) => a - z));
    }}>
      {items.map((html, i) => {
        const cls = [d.includes(i) && 'done', i === next && 'next'].filter(Boolean).join(' ');
        return <li key={i} className={cls || undefined}><div className="st" dangerouslySetInnerHTML={{ __html: html + btn(i, d.includes(i)) }} /></li>;
      })}
    </ol>
  </>;
}

// QR oynasini ochish (tugma va oyna sahifaning turli joyida)
const useQr = create<{ open: boolean; set: (v: boolean) => void }>(set => ({ open: false, set: v => set({ open: v }) }));

/** Ko'rishlar soni: katalogdagi "clicks" hisoblagichi, nomi "qanday/<slug>". Bir sessiyada bir marta qo'shiladi. */
export function Views({ lang, name }: { lang: Lang; name: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const vk = 'elink_v_' + name;
    let seen = false;
    try { seen = sessionStorage.getItem(vk) === '1'; } catch { /* */ }
    (seen ? getViews(name)
      : addView(name).then(v => { try { sessionStorage.setItem(vk, '1'); } catch { /* */ } return v; }))
      .then(v => { if (typeof v === 'number' && v > 0) setN(v); }).catch(() => {});
  }, [name]);
  return (
    <span className="views" id="gViews" data-name={name} hidden={!n} title={n ? n + Ljs(lang, " marta ko'rilgan") : undefined}><i className="fa-solid fa-eye" aria-hidden="true" />
      <span>{n ? n.toLocaleString('ru-RU').replace(/ /g, ' ') : null}</span></span>
  );
}

export function ShareBtn({ lang, title, label }: { lang: Lang; title: string; label: string }) {
  const [txt, setTxt] = useState(label);
  const onClick = () => {
    const url = pageUrl();
    if (navigator.share) { navigator.share({ title, url }).catch(() => {}); return; }
    const done = () => { setTxt(Ljs(lang, 'Havola nusxalandi')); setTimeout(() => setTxt(label), 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => { prompt(Ljs(lang, 'Havolani nusxalang:'), url); });
    else prompt(Ljs(lang, 'Havolani nusxalang:'), url);
  };
  return <button type="button" className="g-act" id="gShare" onClick={onClick}><i className="fa-solid fa-share-nodes" aria-hidden="true" /><span>{txt}</span></button>;
}

export function TgLink({ initial, title }: { initial: string; title: string }) {
  const [href, setHref] = useState(initial);
  useEffect(() => { setHref('https://t.me/share/url?url=' + encodeURIComponent(pageUrl()) + '&text=' + encodeURIComponent(title)); }, [title]);
  return <a className="g-act" id="gTg" href={href} target="_blank" rel="noopener"><i className="fa-solid fa-paper-plane" aria-hidden="true" /><span>Telegram</span></a>;
}

export function QrButton({ label }: { label: string }) {
  return <button type="button" className="g-act" id="gQr" aria-haspopup="dialog" onClick={() => useQr.getState().set(true)}><i className="fa-solid fa-qrcode" aria-hidden="true" /><span>{label}</span></button>;
}

export function PrintBtn({ label }: { label: string }) {
  const onClick = () => { document.querySelectorAll<HTMLDetailsElement>('details.faq').forEach(d => { d.open = true; }); window.print(); };
  return <button type="button" className="g-act" id="gPrint" onClick={onClick}><i className="fa-solid fa-print" aria-hidden="true" /><span>{label}</span></button>;
}

/** QR kod oynasi: rasm faqat ochilganda yuklanadi; PNG qilib yuklab olish mumkin */
export function QrDialog({ file, title, src, alt, host, text, closeLabel, pngLabel, list }:
  { file: string; title: string; src: string; alt: string; host: string; text: string; closeLabel: string; pngLabel: string; list?: { href: string; label: string } }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = useQr(s => s.open);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    setLoaded(true);
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  }, [open]);
  const close = () => { const d = ref.current; if (d.close) d.close(); else d.removeAttribute('open'); useQr.getState().set(false); };
  const png = () => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 1024;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 1024, 1024);
      c.toBlob(b => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file; document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      }, 'image/png');
    };
    im.src = src;
  };
  return (
    <dialog className="qr-dlg card" id="qrDlg" data-file={file} aria-labelledby="qrT" ref={ref} onClose={() => useQr.getState().set(false)}
      onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest('[data-close]')) close(); }}>
      <button type="button" className="qr-x" data-close aria-label={closeLabel}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
      <b id="qrT">{title}</b>
      <img data-src={src} src={loaded ? src : undefined} alt={alt} width={240} height={240} />
      <small>{host}</small>
      <p>{text}</p>
      <div className="qr-btns"><button type="button" className="tb-btn" data-png onClick={png}><i className="fa-solid fa-download" aria-hidden="true" />{pngLabel}</button>
        {list ? <a className="tb-btn" href={list.href}><i className="fa-solid fa-clipboard-list" aria-hidden="true" />{list.label}</a> : null}</div>
    </dialog>
  );
}

/** "Bu qo'llanma foydali bo'ldimi?" — javob shikoyatlar jadvaliga (reports) yoziladi */
export function Feedback({ lang, name, q, yes, no, old }: { lang: Lang; name: string; q: string; yes: string; no: string; old: string }) {
  const [sent, setSent] = useState(false);
  const send = (reason: string) => {
    submitGuideFeedback({ name, url: pageUrl(), reason }).catch(() => {});
    setSent(true);
  };
  return (
    <div className="fb card" id="fb" data-name={name}>
      {sent ? <span><i className="fa-solid fa-circle-check" style={{ color: 'var(--ok)', marginRight: 8 }} />{Ljs(lang, 'Rahmat! Fikringiz qabul qilindi.')}</span> : <>
        <span>{q}</span>
        <button data-r="Foydali: ha" onClick={() => send('Foydali: ha')}><i className="fa-solid fa-thumbs-up" aria-hidden="true" />{yes}</button>
        <button data-r="Foydali: yo'q" onClick={() => send("Foydali: yo'q")}><i className="fa-solid fa-thumbs-down" aria-hidden="true" />{no}</button>
        <button data-r="Ma'lumot eskirgan" onClick={() => send("Ma'lumot eskirgan")}><i className="fa-solid fa-flag" aria-hidden="true" />{old}</button>
      </>}
    </div>
  );
}
