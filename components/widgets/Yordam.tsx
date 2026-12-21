'use client';
/* eLink yordamchi — chat ko'rinishidagi qidiruv (AI'siz, bepul).
 * Savolni /api/yordam ga yuboradi va mos qo'llanmalar, kategoriyalar va saytlarni ko'rsatadi.
 * bottom — pastdan masofa (px, asl data-bottom), bottomMobile — telefonda (asl data-bottom-mobile)
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '@/lib/i18n/core';
import './yordam.css';

const TR: Record<string, Record<string, string>> = {
  ru: { 'Yordamchi': 'Помощник', 'eLink yordamchini ochish': 'Открыть помощника eLink', 'eLink yordamchi': 'Помощник eLink',
    'Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman': 'Что нужно сделать? Найду инструкцию и нужный сайт',
    'Suhbatni tozalash': 'Очистить чат', 'Yopish': 'Закрыть', 'Masalan: zagranpasport qanday olinadi?': 'Например: как получить загранпаспорт?',
    'Savolingiz': 'Ваш вопрос', 'Yuborish': 'Отправить', 'Javoblar eLink qo\'llanmalari va katalogidan olinadi': 'Ответы берутся из инструкций и каталога eLink',
    'Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.': 'Здравствуйте! 👋 Я помощник eLink. Напишите, что нужно сделать или какой сайт ищете — подберу инструкции и сайты.',
    'Batafsil': 'Подробнее', 'Batafsil: ': 'Подробнее: ', 'Foydali bo\'lishi mumkin': 'Может пригодиться',
    'Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.': 'К сожалению, пока ничего не нашёл. 🙁 Я сохранил вопрос — добавим такую инструкцию в очередь.',
    'Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:': 'Попробуйте другими словами или поищите в каталоге:',
    'Katalogda qidirish': 'Искать в каталоге', 'Barcha qo\'llanmalar': 'Все инструкции',
    'Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:': 'Вот пошаговая инструкция:', 'Mana topganlarim:': 'Вот что я нашёл:',
    'Kerakli saytlar': 'Нужные сайты', 'Mos saytlar': 'Подходящие сайты', 'Bo\'limlar': 'Разделы', 'Qidirilmoqda': 'Ищу' },
  en: { 'Yordamchi': 'Assistant', 'eLink yordamchini ochish': 'Open the eLink assistant', 'eLink yordamchi': 'eLink assistant',
    'Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman': 'What do you need to do? I will find the guide and the site',
    'Suhbatni tozalash': 'Clear chat', 'Yopish': 'Close', 'Masalan: zagranpasport qanday olinadi?': 'e.g. how do I get a passport?',
    'Savolingiz': 'Your question', 'Yuborish': 'Send', 'Javoblar eLink qo\'llanmalari va katalogidan olinadi': 'Answers come from eLink guides and catalog',
    'Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.': 'Hi! 👋 I am the eLink assistant. Tell me what you need to do or which site you are looking for — I will find guides and sites.',
    'Batafsil': 'Details', 'Batafsil: ': 'More: ', 'Foydali bo\'lishi mumkin': 'You may also need',
    'Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.': 'Sorry, I could not find anything yet. 🙁 I saved your question — we will add a guide for it.',
    'Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:': 'Try other words or search the catalog:',
    'Katalogda qidirish': 'Search the catalog', 'Barcha qo\'llanmalar': 'All guides',
    'Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:': 'Here is a step-by-step guide:', 'Mana topganlarim:': 'Here is what I found:',
    'Kerakli saytlar': 'Useful sites', 'Mos saytlar': 'Matching sites', 'Bo\'limlar': 'Sections', 'Qidirilmoqda': 'Searching' },
};

const QUICK: Record<Lang, string[]> = {
  uz: ['Pasport olish', 'Elektron imzo (ERI)', 'Soliq to\'lash', 'Kommunal to\'lov', 'Ingliz tili o\'rganish', 'Rasm chizadigan AI'],
  ru: ['Получить паспорт', 'Электронная подпись (ЭЦП)', 'Оплатить налог', 'Коммунальные платежи', 'Учить английский', 'AI для изображений'],
  en: ['Get a passport', 'E-signature (ERI)', 'Pay taxes', 'Utility bills', 'Learn English', 'AI image tools'],
};

// /api/yordam javobi (asl assistant.js → search())
type Answer = { q: string; a: string; link?: string; title?: string; talk?: boolean; chips?: boolean };
type Guide = { slug: string; title: string; duration?: string };
type Resource = { n: string; u: string; d?: string; host: string };
type Cat = { slug: string; name: string; icon?: string; count?: number };
type Result = { guides?: Guide[]; resources?: Resource[]; categories?: Cat[]; answers?: Answer[]; error?: boolean };
type Msg = { me: boolean; q: string; r?: Result };

function safeUrl(u: string) { return /^https?:\/\//i.test(u || '') ? u : '#'; }
function favicon(h: string) { return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=64'; }

export default function Yordam(props: { lang: Lang; bottom?: number; bottomMobile?: number }) {
  const LANG = props.lang === 'ru' || props.lang === 'en' ? props.lang : 'uz';
  const BOTTOM = props.bottom || 24;
  // Telefonda tashriflar vidjeti pastdan 72px da turadi — tugma uning ostiga tushadi va uni yopmaydi
  const BOTTOM_M = props.bottomMobile != null ? props.bottomMobile : BOTTOM;
  const PFX = LANG === 'uz' ? '' : '/' + LANG;
  const KEY = 'elink_yordam_chat' + (LANG === 'uz' ? '' : '_' + LANG);
  const t = (x: string) => (TR[LANG] && TR[LANG][x]) || x;
  const guideHref = (slug: string) => PFX + '/how-to/' + encodeURIComponent(slug) + '/';

  const [mounted, setMounted] = useState(false);
  const [built, setBuilt] = useState(false);   // panel birinchi ochilishda quriladi
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState('');
  const histRef = useRef<Msg[]>([]);
  const busyRef = useRef(false);
  const draftsRef = useRef(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    let d = /[?&]qoralama=1/.test(location.search);
    try { d = d || sessionStorage.getItem('elink_qoralama') === '1'; } catch (e) {}
    draftsRef.current = d;
    let h: Msg[] = [];
    try { h = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { h = []; }
    if (!Array.isArray(h)) h = [];
    histRef.current = h;
    setHistory(h);
    setMounted(true);
  }, [KEY]);

  const setHist = (h: Msg[]) => { histRef.current = h; setHistory(h); };
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(histRef.current.slice(-30))); } catch (e) {} };

  // Har chizilganda suhbat pastga aylantiriladi
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [history, busy, open, built]);

  const ask = useCallback((raw: string) => {
    const q = String(raw || '').trim().slice(0, 200);
    if (!q || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setValue('');
    setHist([...histRef.current, { me: true, q }]);
    const t0 = Date.now();
    fetch('/api/yordam?q=' + encodeURIComponent(q) + (draftsRef.current ? '&qoralama=1' : '') + (LANG === 'uz' ? '' : '&lang=' + LANG))
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(() => ({ guides: [], resources: [], categories: [], error: true }))
      .then((r: Result) => {
        // Juda tez javob ham "o'ylayotgandek" ko'rinsin — o'qish qulay bo'ladi
        setTimeout(() => {
          setHist([...histRef.current, { me: false, q, r }]);
          save();
          busyRef.current = false;
          setBusy(false);
          inputRef.current?.focus();
        }, Math.max(0, 350 - (Date.now() - t0)));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [LANG, KEY]);

  const openPanel = useCallback(() => {
    lastFocus.current = document.activeElement;
    setBuilt(true);
    setOpen(true);
    setTimeout(() => { inputRef.current?.focus(); }, 40);
  }, []);
  const close = () => {
    setOpen(false);
    const lf = lastFocus.current as HTMLElement | null;
    if (lf && lf.focus) lf.focus();
  };

  // Moslik uchun global: window.openElinkYordam(q)
  useEffect(() => {
    const w = window as any;
    const fn = (q?: string) => { openPanel(); if (q) ask(q); };
    w.openElinkYordam = fn;
    return () => { if (w.openElinkYordam === fn) delete w.openElinkYordam; };
  }, [openPanel, ask]);

  if (!mounted) return null;

  const vars = { '--ey-b': BOTTOM + 'px', '--ey-bm': BOTTOM_M + 'px' } as CSSProperties;
  const chipIcon = <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />;

  // Tezkor javob: savolga qisqa matnli javob (qo'llanmalardagi savollar va umumiy savollar bazasidan)
  const quick = (a: Answer) => (
    <div className="ey-ans">
      <b><i className="fa-solid fa-lightbulb" aria-hidden="true" />{' ' + a.q}</b>
      <p>{a.a}</p>
      {a.link ? (
        <a href={/^\//.test(a.link) || /^https?:\/\//.test(a.link) ? a.link : '#'} {...(/^https?:/.test(a.link) ? { target: '_blank', rel: 'noopener' } : {})}>
          {(a.title ? t('Batafsil: ') + a.title : t('Batafsil')) + ' '}<i className="fa-solid fa-arrow-right" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );

  // nested — tezkor javobdan keyingi qism: kirish matni o'rniga "Foydali bo'lishi mumkin" sarlavhasi
  const answer = (q: string, r: Result, nested?: boolean) => {
    let g = r.guides || [];
    const c = r.categories || [], s = r.resources || [], a = r.answers || [];
    // Oddiy suhbat (salom, nima qila olasan, rahmat...): matnli javob + kerak bo'lsa namunaviy savollar
    if (a.length && a[0].talk) {
      const x = a[0];
      return <>
        <p className="ey-talk">{x.a}</p>
        {x.link && /^(https:\/\/|mailto:)/.test(x.link) ? (
          <div className="ey-chips">
            <a className="ey-chip" href={x.link} {...(/^https:/.test(x.link) ? { target: '_blank', rel: 'noopener' } : {})}><i className={'fa-solid ' + (/^mailto:/.test(x.link) ? 'fa-envelope' : 'fa-paper-plane')} aria-hidden="true" />{x.link.replace(/^(https:\/\/|mailto:)/, '')}</a>
          </div>
        ) : null}
        {x.chips ? (
          <div className="ey-chips">
            {QUICK[LANG].map((q2) => (
              <button key={q2} type="button" className="ey-chip" data-ask={q2} onClick={() => ask(q2)}>{chipIcon}{q2}</button>
            ))}
          </div>
        ) : null}
      </>;
    }
    if (a.length) {
      // Javob qo'llanmadan olingan bo'lsa, o'sha qo'llanma kartasini qayta ko'rsatmaymiz
      g = g.filter((x) => a[0].link !== guideHref(x.slug));
      return <>{quick(a[0])}{g.length || s.length ? answer(q, { guides: g, resources: s.slice(0, 3), categories: [] }, true) : null}</>;
    }
    if (!g.length && !c.length && !s.length) {
      return <>
        <p>{t('Afsuski, bu bo\'yicha hozircha hech narsa topa olmadim. 🙁 Savolingizni qayd qildim — shunday qo\'llanmalarni navbatda qo\'shamiz.')}</p>
        <p>{t('Boshqa so\'z bilan yozib ko\'ring yoki katalogdan qidiring:')}</p>
        <div className="ey-chips">
          <a className="ey-chip" href={PFX + '/?q=' + encodeURIComponent(q)}><i className="fa-solid fa-grip" aria-hidden="true" />{t('Katalogda qidirish')}</a>
          <a className="ey-chip" href={PFX + '/how-to/'}><i className="fa-solid fa-book-open" aria-hidden="true" />{t('Barcha qo\'llanmalar')}</a>
        </div>
      </>;
    }
    return <>
      {nested
        ? <div className="ey-sec">{t('Foydali bo\'lishi mumkin')}</div>
        : <p>{g.length ? t('Mana bu bo\'yicha qadamma-qadam qo\'llanma bor:') : t('Mana topganlarim:')}</p>}
      {g.map((x, i) => (
        <a key={'g' + i} className="ey-card" href={guideHref(x.slug)}>
          <span className="ic" aria-hidden="true"><i className="fa-solid fa-book-open" /></span>
          <span><b>{x.title}</b>{x.duration ? <small><i className="fa-solid fa-clock" aria-hidden="true" />{' ' + x.duration}</small> : null}</span>
          <i className="fa-solid fa-arrow-right ar" aria-hidden="true" />
        </a>
      ))}
      {s.length ? <>
        <div className="ey-sec">{g.length ? t('Kerakli saytlar') : t('Mos saytlar')}</div>
        {s.map((x, i) => (
          <a key={'s' + i} className="ey-card" href={safeUrl(x.u)} target="_blank" rel="noopener">
            <img src={favicon(x.host)} alt="" loading="lazy" />
            <span><b>{x.n}</b><small>{x.d || x.host}</small></span>
            <i className="fa-solid fa-arrow-up-right-from-square ar" aria-hidden="true" />
          </a>
        ))}
      </> : null}
      {c.length ? <>
        <div className="ey-sec">{t('Bo\'limlar')}</div>
        <div className="ey-chips">
          {c.map((x, i) => (
            <a key={'c' + i} className="ey-chip" href={PFX + '/category/' + encodeURIComponent(x.slug) + '/'}>
              <i className={'fa-solid ' + (x.icon || 'fa-folder')} aria-hidden="true" />{x.name + ' · ' + (+x.count || 0)}
            </a>
          ))}
        </div>
      </> : null}
    </>;
  };

  return createPortal(
    <>
      <button type="button" className={'ey-launch' + (open ? ' ey-hide' : '')} style={vars} aria-label={t('eLink yordamchini ochish')} onClick={openPanel}>
        <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" /><span>{t('Yordamchi')}</span>
      </button>
      {built ? (
        <section className="ey-panel" style={vars} role="dialog" aria-label={t('eLink yordamchi')} hidden={!open}
          onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
          <div className="ey-head">
            <span className="ey-av" aria-hidden="true"><i className="fa-solid fa-wand-magic-sparkles" /></span>
            <div><b>{t('eLink yordamchi')}</b><small>{t('Nima qilmoqchisiz? Kerakli qo\'llanma va saytni topaman')}</small></div>
            <button type="button" className="ey-clear" aria-label={t('Suhbatni tozalash')} title={t('Suhbatni tozalash')}
              onClick={() => { setHist([]); save(); inputRef.current?.focus(); }}>
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
            </button>
            <button type="button" className="ey-x" aria-label={t('Yopish')} onClick={close}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
          </div>
          <div className="ey-log" aria-live="polite" ref={logRef}>
            <div className="ey-msg ey-bot">
              <p>{t('Salom! 👋 Men eLink yordamchisiman. Qaysi ishni bajarmoqchi yoki qanday sayt kerakligini yozing — mos qo\'llanma va saytlarni topib beraman.')}</p>
              <div className="ey-chips">
                {QUICK[LANG].map((q) => (
                  <button key={q} type="button" className="ey-chip" data-ask={q} onClick={() => ask(q)}>{chipIcon}{q}</button>
                ))}
              </div>
            </div>
            {history.map((m, i) => m.me
              ? <div key={i} className="ey-msg ey-me">{m.q}</div>
              : <div key={i} className="ey-msg ey-bot">{answer(m.q, m.r || {})}</div>)}
            {busy ? (
              <div className="ey-msg ey-bot">
                <span className="ey-typing" aria-label={t('Qidirilmoqda')}><span /><span /><span /></span>
              </div>
            ) : null}
          </div>
          <form className="ey-form" onSubmit={(e) => { e.preventDefault(); ask(value); }}>
            <input ref={inputRef} type="text" maxLength={200} placeholder={t('Masalan: zagranpasport qanday olinadi?')} aria-label={t('Savolingiz')}
              autoComplete="off" enterKeyHint="send" value={value} onChange={(e) => setValue(e.target.value)} />
            <button className="ey-send" type="submit" aria-label={t('Yuborish')}><i className="fa-solid fa-paper-plane" aria-hidden="true" /></button>
          </form>
          <div className="ey-note">{t('Javoblar eLink qo\'llanmalari va katalogidan olinadi')}</div>
        </section>
      ) : null}
    </>,
    document.body,
  );
}
