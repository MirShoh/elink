'use client';
// Tashriflar statistikasi pill (o'ng pastki): onlayn / bugun / jami — asl widgets.js BLOK 1
import { SITE_TOTAL_BASE } from '@/lib/site-total';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '@/lib/i18n/core';
import StatsModal from './StatsModal';

// Tashrif vidjeti matnlari sahifa tiliga qarab (uz / ru / en)
const WT: Record<string, Record<string, string>> = {
  ru: { onlayn: 'онлайн', bugun: 'сегодня', jami: 'всего' },
  en: { onlayn: 'online', bugun: 'today', jami: 'total' },
};
const _wt = (lang: string, k: string) => (WT[lang] && WT[lang][k]) || k;

// Bitta so'rov: tashrifni yozadi (odam bo'lsa) va onlayn / bugun / jami ni qaytaradi (app/api/live)
const LIVE = '/api/live';

// Cache kalitlari va muddatlari
const CK_STATS = 'elink_stats_v2';
const CK_ONLINE = 'elink_online_v2';
const TTL_STATS = 3 * 60 * 1000;
const TTL_ONLINE = 2 * 60 * 1000;

// Interval: faqat ko'rinib turgan tabda. Avval har 20 s da 2 ta + har 3 daqiqada 1 ta so'rov edi —
// endi har 30 s da bitta (Vercel funksiya chaqiruvlari ~3 marta kam). Bazadagi "onlayn" oynasi bundan uzun bo'lishi kerak.
const LIVE_INTERVAL = 30 * 1000;

const TOTAL_BASE = SITE_TOTAL_BASE;

function _uid(): string {
  // Katalogda USER_ID (lh_uid) bor bo'lsa — o'sha, aks holda alohida elink_uid
  const w = window as any;
  if (w.USER_ID) return w.USER_ID;
  const k = 'elink_uid';
  let v = localStorage.getItem(k);
  if (!v) { v = 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); localStorage.setItem(k, v); }
  return v;
}

function _fmt(n: number): string {
  if (n == null || isNaN(n)) return '—';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

function _cacheGet(key: string, ttl: number): any {
  try {
    const d = JSON.parse(localStorage.getItem(key) || 'null');
    if (d && (Date.now() - d.ts) < ttl) return d;
  } catch (e) {}
  return null;
}
function _cacheSet(key: string, data: object) {
  try { localStorage.setItem(key, JSON.stringify(Object.assign({}, data, { ts: Date.now() }))); } catch (e) {}
}

function _req(body: object, signal?: AbortSignal) {
  return fetch(LIVE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
}

export default function StatsWidget(props: { lang: Lang }) {
  const { lang } = props;
  const [mounted, setMounted] = useState(false);
  const [online, setOnline] = useState('—');
  const [today, setToday] = useState('—');
  const [total, setTotal] = useState('—');
  const [raw, setRaw] = useState<{ o: number | null; d: number | null }>({ o: null, d: null });
  const [open, setOpen] = useState(false);
  // Telefonda suzib turmaydi (kartochkalarni yopardi) — ☰ menyu pastidagi [data-stats-slot] ichida turadi
  const [slot, setSlot] = useState<Element | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const place = () => setSlot(mq.matches ? document.querySelector('[data-stats-slot]') : null);
    place();
    mq.addEventListener('change', place);
    return () => mq.removeEventListener('change', place);
  }, []);
  const closeModal = useCallback(() => setOpen(false), []);
  const T = { uz: 'Sayt statistikasini ochish', ru: 'Открыть статистику сайта', en: 'Open site statistics' }[lang === 'ru' || lang === 'en' ? lang : 'uz'];

  useEffect(() => {
    setMounted(true);
    let disposed = false;

    // Oxirgi muvaffaqiyatli qiymatlar
    let _lastOnline: number | null = null;
    let _lastStats: { today: number; total: number } | null = null;
    let _abort: AbortController | null = null;
    const _bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('elink_stats') : null;
    let _timer: any = null;
    let _fail = 0;

    const _drawAll = (o: number | null, d: number | null, t: number | null) => {
      if (o != null) setOnline(String(Math.max(1, o)));
      setRaw(p => ({ o: o != null ? o : p.o, d: d != null ? Math.max(0, d) : p.d }));
      setToday(d != null ? _fmt(Math.max(0, d)) : '—');
      setTotal(t != null ? _fmt(Math.max(0, t) + TOTAL_BASE) : '—');
    };
    const _drawLast = () => _drawAll(_lastOnline, _lastStats ? _lastStats.today : null, _lastStats ? _lastStats.total : null);

    // Tashrif faqat haqiqiy odam harakatidan keyin sanaladi (bosish, klaviatura, sichqoncha g'ildiragi, sensor).
    // Sahifani faqat ochib, kodini bajaradigan qidiruv botlari va avtomatik brauzerlar "bugun" soniga qo'shilmaydi.
    const _isBot = !!navigator.webdriver ||
      /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|phantom|selenium|puppeteer|playwright|preview|monitor|facebookexternalhit|bingpreview/i.test(navigator.userAgent || '');
    let _human = false;
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'];   // 'scroll' emas: sahifa o'zi ham dastur orqali aylantiradi
    const onHuman = () => {
      if (_human) return;
      _human = true;
      evs.forEach((e) => document.removeEventListener(e, onHuman, true));
      if (document.visibilityState !== 'hidden') _poll();
    };
    if (!_isBot) evs.forEach((e) => document.addEventListener(e, onHuman, { capture: true, passive: true }));

    function _poll() {
      clearTimeout(_timer);
      if (disposed || document.visibilityState === 'hidden') return;
      if (_abort) _abort.abort();
      _abort = new AbortController();
      _req({ u: _uid(), h: _human ? 1 : 0 }, _abort.signal)
        .then((res) => {
          if (!res.ok) { _fail++; return; }
          return res.json().then((d) => {
            if (!d || disposed) return;
            if (d.online != null) { _lastOnline = Number(d.online); _cacheSet(CK_ONLINE, { online: _lastOnline }); }
            if (d.today != null || d.total != null) { _lastStats = { today: d.today, total: d.total }; _cacheSet(CK_STATS, _lastStats); }
            _drawLast();
            if (_bc) { try { _bc.postMessage({ online: _lastOnline, ...(_lastStats || {}) }); } catch (e) {} }
            _fail = 0;
          });
        })
        .catch((e) => { if (!(e && e.name === 'AbortError')) _fail++; })
        .then(() => {
          if (disposed) return;
          // Xato bo'lsa — kutish ikki baravardan oshadi (max 5 daqiqa)
          const delay = _fail === 0 ? LIVE_INTERVAL : Math.min(LIVE_INTERVAL * Math.pow(2, _fail), 5 * 60 * 1000);
          _timer = setTimeout(_poll, delay);
        });
    }

    // 1) Darhol — localStorage cache dan ko'rsatish (network kutilmaydi)
    const sc = _cacheGet(CK_STATS, TTL_STATS);
    const oc = _cacheGet(CK_ONLINE, TTL_ONLINE);
    if (sc) _lastStats = sc;
    if (oc) _lastOnline = oc.online;
    _drawLast();

    // 2) Boshqa tablardan kelgan yangilanishlarni ting'la
    if (_bc) {
      _bc.onmessage = (e) => {
        const d = e.data;
        if (!d) return;
        if (d.online != null) _lastOnline = d.online;
        if (d.today != null || d.total != null) _lastStats = { today: d.today, total: d.total };
        _drawLast();
      };
    }

    // 3) Network so'rovlari — alohida sikllarda
    const _go = () => _poll(); // darhol, keyin har 30 soniyada
    const hasIdle = typeof requestIdleCallback !== 'undefined';
    const idle = hasIdle ? requestIdleCallback(_go, { timeout: 2000 }) : setTimeout(_go, 300);

    // 4) Tab ko'rinadigan bo'lganda pollni qayta boshlash
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        _fail = 0;
        _poll();
      } else {
        clearTimeout(_timer);
        if (_abort) { _abort.abort(); _abort = null; }
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      disposed = true;
      if (hasIdle) cancelIdleCallback(idle as number); else clearTimeout(idle);
      document.removeEventListener('visibilitychange', onVis);
      evs.forEach((e) => document.removeEventListener(e, onHuman, true));
      clearTimeout(_timer);
      if (_abort) _abort.abort();
      if (_bc) _bc.close();
    };
  }, []);

  if (!mounted) return null;
  // Asl kod body oxiriga qo'shardi — portal ham shunday (fixed joylashuvga ota-elementlar ta'sir qilmasin)
  const pill = (
    <div id="elinkStatsFloat" className={slot ? 'esf-in' : undefined} role="button" tabIndex={0} aria-label={T} title={T} onClick={() => setOpen(true)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true); } }}>
      <div className="esf-cell"><div className="esf-icon esf-icon-green"><svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3.2" fill="currentColor" /><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" opacity=".35" /></svg></div><div className="esf-info"><b id="esfOnline">{online}</b><span>{_wt(lang, 'onlayn')}</span></div></div>
      <div className="esf-sep" />
      <div className="esf-cell"><div className="esf-icon esf-icon-violet"><svg viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="13" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 6.5h13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><path d="M5 1.5v2M11 1.5v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><rect x="4" y="9" width="2" height="2" rx=".5" fill="currentColor" /><rect x="7" y="9" width="2" height="2" rx=".5" fill="currentColor" /><rect x="10" y="9" width="2" height="2" rx=".5" fill="currentColor" /></svg></div><div className="esf-info"><b id="esfToday">{today}</b><span>{_wt(lang, 'bugun')}</span></div></div>
      <div className="esf-sep" />
      <div className="esf-cell"><div className="esf-icon esf-icon-blue"><svg viewBox="0 0 16 16" fill="none"><circle cx="6" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 13.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="11.5" cy="5" r="1.8" stroke="currentColor" strokeWidth="1.3" /><path d="M13.5 13c0-2-1.2-3.2-3-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg></div><div className="esf-info"><b id="esfTotal">{total}</b><span>{_wt(lang, 'jami')}</span></div></div>
    </div>
  );
  return (
    <>
      {createPortal(pill, slot || document.body)}
      {open && createPortal(<StatsModal lang={lang} online={raw.o} today={raw.d} onClose={closeModal} />, document.body)}
    </>
  );
}
