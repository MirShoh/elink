// Taklif yuborganga javob xati oynasi: matn holat va tilga qarab tayyor, tahrirlab — nusxalash yoki Gmail'da ochish
'use client';
import { useEffect, useMemo, useState } from 'react';
import { checkInCatalog } from '@/lib/actions/public';
import { letterPrice } from '@/lib/listing-plans';
import { buildLetter, gmailUrl, guessKind, guessLang, LETTER_FROM, parseContact, type LetterKind, type LetterLang } from '@/lib/reply-letters';
import { toast } from './ui';

const KINDS: [LetterKind, string][] = [['added', "Qo'shildi"], ['pay', "To'lov"], ['rejected', 'Rad']];
const LANGS: [LetterLang, string][] = [['uz', "O'zbekcha"], ['ru', 'Ruscha'], ['en', 'Inglizcha']];

// Qaysi taklifga xat tayyorlangani shu brauzerda eslab qolinadi (bazaga yozilmaydi)
const KEY = 'el_replied';
export function readReplied(): Record<string, string> { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } }
function markReplied(id: unknown) { const m = { ...readReplied(), [String(id)]: new Date().toISOString() }; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* joy yo'q */ } return m; }

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export default function ReplyLetter({ s, inCatalog, sponsored, onClose, onReplied }: { s: any; inCatalog: boolean; sponsored: boolean; onClose: () => void; onReplied: (m: Record<string, string>) => void }) {
  const contact = useMemo(() => parseContact(s.contact), [s.contact]);
  const paid = s.plan === 'fast' || s.plan === 'featured';
  const [kind, setKind] = useState<LetterKind>(() => guessKind(s, { inCatalog, sponsored }));
  const [lang, setLang] = useState<LetterLang>(() => guessLang(s));
  const [promo, setPromo] = useState(!paid);
  const [slug, setSlug] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ subject?: string; body?: string }>({});

  // Resursning saytdagi sahifasi manzili — xatga qo'shiladi
  useEffect(() => {
    if (!inCatalog) return;
    let on = true;
    checkInCatalog({ name: s.name || '', url: s.url || '' }).then(r => { if (on && r?.slug) setSlug(r.slug); }).catch(() => {});
    return () => { on = false; };
  }, [inCatalog, s.name, s.url]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [onClose]);

  const at = kind === 'pay' ? s.created_at : null;   // to'lov xatida — so'rov yuborilgan kundagi narx
  const ready = buildLetter({ kind, lang, name: s.name || 'eLink', slug, plan: s.plan, promo, price: { fast: letterPrice('fast', lang, at), featured: letterPrice('featured', lang, at) } });
  const subject = edit.subject ?? ready.subject, body = edit.body ?? ready.body;
  const done = () => onReplied(markReplied(s.id));

  async function copyAll() {
    if (await copy(contact?.type === 'email' ? `${subject}\n\n${body}` : body)) { toast('Xat nusxalandi'); done(); }
    else toast("Nusxalab bo'lmadi, matnni qo'lda belgilang", 'fa-circle-xmark', true, true);
  }
  function openMail() {
    if (contact?.type !== 'email') return;
    window.open(gmailUrl(contact.value, subject, body), '_blank', 'noopener');
    done();
  }
  async function openTelegram() {
    if (contact?.type !== 'telegram') return;
    const w = copy(body);
    window.open(contact.href, '_blank', 'noopener');
    if (await w) toast('Matn nusxalandi, suhbatga joylang');
    done();
  }
  const seg = <T extends string>(label: string, list: [T, string][], v: T, set: (x: T) => void) => (
    <div className="seg" role="group" aria-label={label}>{list.map(([k, l]) => <button key={k} type="button" className={'act-btn' + (v === k ? ' on' : '')} aria-pressed={v === k} onClick={() => { set(k); setEdit({}); }}>{l}</button>)}</div>
  );

  return (
    <div className="rl-bg" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rlTitle">
        <div className="modal-head"><h3 id="rlTitle" className="modal-title">Javob xati: {s.name}</h3><button className="modal-close" onClick={onClose} aria-label="Yopish"><i className="fa-solid fa-xmark" /></button></div>
        <div className="rl-body">
          <div className="rl-to"><span>Kimga</span><b>{contact ? contact.value : s.contact || "kontakt yo'q"}</b></div>
          <div className="rl-opts">
            {seg('Xat turi', KINDS.filter(([k]) => k !== 'pay' || paid), kind, k => setKind(k))}
            {seg('Til', LANGS, lang, l => setLang(l))}
            {kind === 'added' && <label className="rl-promo"><input type="checkbox" checked={promo} onChange={e => { setPromo(e.target.checked); setEdit({}); }} /> Pullik tariflar haqida ham yozish</label>}
          </div>
          {kind === 'added' && !inCatalog && <p className="rl-warn">Bu resurs hali saytda yo&apos;q. Avval tasdiqlang, keyin xat yuboring.</p>}
          {contact?.type === 'email' && <><label htmlFor="rlSubj">Mavzu</label><input id="rlSubj" className="finp" value={subject} onChange={e => setEdit(x => ({ ...x, subject: e.target.value }))} /></>}
          <label htmlFor="rlText">Matn</label>
          <textarea id="rlText" className="ftxt" value={body} onChange={e => setEdit(x => ({ ...x, body: e.target.value }))} />
          {contact?.type === 'email' && <p className="rl-note">Gmail&apos;da xat tayyor ochiladi. &quot;Kimdan&quot; qatorida {LETTER_FROM} turganini tekshirib, Yuborish tugmasini bosing.</p>}
        </div>
        <div className="modal-footer">
          <button className="act-btn rl-btn" onClick={copyAll}><i className="fa-solid fa-copy" /> Nusxa olish</button>
          {contact?.type === 'email' && <button className="act-btn on rl-btn" onClick={openMail}><i className="fa-solid fa-envelope" /> Gmail&apos;da ochish</button>}
          {contact?.type === 'telegram' && <button className="act-btn on rl-btn" onClick={openTelegram}><i className="fa-brands fa-telegram" /> Telegram&apos;da ochish</button>}
        </div>
      </div>
    </div>
  );
}
