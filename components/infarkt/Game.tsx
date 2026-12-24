"use client";
// Hikoya-o'yin: chiziqli qadamlar, xato tanlov hikoya vaqtini va oxirini o'zgartiradi. Holat brauzerda turadi (uzilsa davom etadi),
// natija /api/infarkt ga yuboriladi; internet yoki server yo'q bo'lsa, saqlab turib qayta yuboradi.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Answers, type Art, CALL, DAY, dirOk, DISP, emptyAnswers, evaluate, FAST, findDirs, levelOk, LEVELS, LOOK, LOOK_NOTE, nameOk, PROMISES, RETRY, type Scene, STROKE, TEST, WAIT } from "@/lib/infarkt/story";
import { type Board, kursText } from "@/lib/infarkt/board";
import SceneArt from "./Scene";
import { Confetti, Hero, Ico, type Icon, Lbl } from "./deco";
import { Card, Hp, Lost, Next, Peek, Rating, shareImage } from "./parts";

const KEY = "lh_infarkt_v1";
type User = { ism: string; familiya: string; yonalish: string; bosqich: string; kurs: number };
type State = { id: string; i: number; u: User; a: Answers; look: string[]; fast: number[]; sent: 0 | 1 | 2 };
type Step = { k: "intro" | "look" | "dial" | "end" | "fast" | "prom" | "result"; ch: number } | { k: "test"; ch: number; w: "pre" | "post"; n: number } | { k: "title"; ch: number; art: Art; h: string; p: string } | { k: "scene"; ch: number; s: Scene };
const scenes = (l: Scene[], ch: number): Step[] => l.map(s => ({ k: "scene", ch, s }));
const STEPS: Step[] = [
  { k: "intro", ch: 0 }, ...TEST.map((_, n): Step => ({ k: "test", ch: 0, w: "pre", n })),
  { k: "title", ch: 1, art: "morning", h: "Oddiy kun", p: "Siz talabasiz. Bugun yetti marta tanlov qilasiz. Har biri yurak quvvatingizni oshiradi yoki kamaytiradi." }, ...scenes(DAY, 1),
  { k: "title", ch: 2, art: "father", h: "21:40", p: "Uyqudan oldin oshxonaga chiqdingiz. Otangiz divanda koʻkragini ushlab oʻtiribdi. U 52 yoshda." },
  { k: "look", ch: 2 }, ...scenes([CALL], 2), { k: "dial", ch: 2 }, ...scenes(DISP, 2),
  { k: "title", ch: 3, art: "wait", h: "Tez yordam kelguncha", p: "Brigada yoʻlda. Endi hammasi sizga bogʻliq: otangiz yonida faqat siz va ukangiz bor." }, ...scenes(WAIT, 3),
  { k: "end", ch: 3 }, { k: "fast", ch: 4 }, ...scenes([STROKE], 4), { k: "prom", ch: 4 },
  ...TEST.map((_, n): Step => ({ k: "test", ch: 4, w: "post", n })), { k: "result", ch: 4 },
];
/** Tanlagandan keyin o'zi o'tish vaqti (ms): izohsiz savol, izohli javob, uzun eslatma */
const AUTO = { quick: 2000, read: 3000, long: 10000 };
const CH = ["Tanishuv", "1-bob. Oddiy kun", "2-bob. Qoʻngʻiroq", "3-bob. Kutish", "4-bob. Bir oydan keyin"];
/** Boblar xaritasi: har bob boshida qayerdaligi ko'rinadi */
const MAP: { ch: number; t: string; p: string; n: Icon; c: string }[] = [
  { ch: 1, t: "Oddiy kun", p: "7 ta tanlov", n: "sun", c: "or" }, { ch: 2, t: "Qoʻngʻiroq", p: "Alomatlar va 103", n: "phone", c: "re" },
  { ch: 3, t: "Kutish", p: "Tez yordam kelguncha", n: "clock", c: "vi" }, { ch: 4, t: "Bir oydan keyin", p: "Insult va yakuniy test", n: "home", c: "gr" },
];
const Count = ({ n, of, t }: { n: number; of: number; t: string }) => <p className="ig-count"><b>{n}</b>/{of}<span>{t}</span></p>;
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
const fresh = (): State => ({ id: newId(), i: 0, u: { ism: "", familiya: "", yonalish: "", bosqich: "", kurs: 0 }, a: emptyAnswers(), look: [], fast: [], sent: 0 });
const ENDS = [
  { h: "Vaqtida ulgurdingiz", p: "Brigada otangizni darhol shifoxonaga olib ketdi. Yordam qancha erta boshlansa, yurak mushagini saqlab qolish imkoni shuncha katta." },
  { h: "Yordam yetib keldi, lekin vaqt ketdi", p: "Otangiz shifoxonada, ahvoli ogʻir. Yoʻqotilgan har bir daqiqada yurak mushagining bir qismi zararlangan boʻlishi mumkin." },
  { h: "Juda kechga qolay dedi", p: "Otangiz jonlantirish boʻlimida. Shifokor: “Ertaroq chaqirganingizda, davolash osonroq boʻlardi.” Bu safar hikoya edi. Endi nima qilishni bilasiz." },
];

export default function Game() {
  const [S, setS] = useState<State | null>(null);
  const [net, setNet] = useState<"" | "wait" | "err">("");
  const [err, setErr] = useState("");
  const [page, setPage] = useState(0);
  const [find, setFind] = useState("");
  const [num, setNum] = useState("");
  const [note, setNote] = useState("");
  const [board, setBoard] = useState<Board | null>(null);
  const head = useRef<HTMLHeadingElement>(null), busy = useRef(false), first = useRef(true);
  const R = useMemo(() => evaluate(S?.a || emptyAnswers()), [S?.a]);

  useEffect(() => {
    let s: State | null = null;
    try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && /^[0-9a-f]{32}$/.test(o.id) && STEPS[o.i] && o.a?.log && o.u) { s = { ...fresh(), ...o, u: { ...fresh().u, ...o.u } } as State; if ((!levelOk(s.u.bosqich, s.u.kurs) || !dirOk(s.u.bosqich, s.u.yonalish)) && s.sent < 2) s.i = 0; } } catch { /* buzilgan holat: yangidan */ }
    setS(s || fresh());
  }, []);
  useEffect(() => { if (S) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* xotira yopiq */ } }, [S]);
  const i = S?.i;
  useEffect(() => { if (i == null) return; if (first.current) { first.current = false; return; } window.scrollTo(0, 0); head.current?.focus({ preventScroll: true }); setNum(""); setNote(""); }, [i]);

  // Yuborish: sent 0 — hali yo'q, 1 — "boshladi" yozildi, 2 — yakuniy natija yozildi
  const last = S && STEPS[S.i].k === "result";
  const need = !!S && S.i > 0 && (S.sent === 0 || (last && S.sent < 2));
  const send = useCallback(async (s: State) => {
    if (busy.current) return; busy.current = true; setNet("wait");
    const done = STEPS[s.i].k === "result";
    try {
      const r = await fetch("/api/infarkt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, ...s.u, a: s.a }), signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(String(r.status));
      setS(x => x && x.id === s.id ? { ...x, sent: done ? 2 : Math.max(1, x.sent) as 1 | 2 } : x); setNet("");
    } catch { setNet("err"); } finally { busy.current = false; }
  }, []);
  const cur = useRef(S); cur.current = S;
  useEffect(() => {
    if (!need) return;
    // Hamma birdan bosmasin: "boshladi" xabari 0–4 soniyaga yoyiladi, qayta urinish oralig'i 4 → 60 soniyagacha o'sadi
    let t: ReturnType<typeof setTimeout>, n = 0, on = true;
    const go = async () => { clearTimeout(t); if (cur.current) await send(cur.current); if (on) t = setTimeout(go, Math.min(60000, 4000 * 2 ** n++) * (0.7 + Math.random() * 0.6)); };
    const back = () => { n = 0; go(); };
    t = setTimeout(go, last ? 0 : Math.random() * 4000); window.addEventListener("online", back);
    return () => { on = false; clearTimeout(t); window.removeEventListener("online", back); };
  }, [need, last, S?.id, S?.sent, send]);

  if (!S) return <main className="ig" data-ch="0" aria-busy="true" />;
  const st = STEPS[S.i], up = (f: (s: State) => Partial<State>) => setS(s => s && { ...s, ...f(s) });
  // Bitta qadam bir marta o'tadi: qo'lda bosish va taymer ustma-ust tushsa ham sahna sakramaydi
  const at = S.i, next = () => up(s => ({ i: s.i === at ? Math.min(STEPS.length - 1, at + 1) : s.i }));
  const buzz = (ok: boolean) => { try { navigator.vibrate?.(ok ? 25 : [40, 50, 40]); } catch { /* qo'llab-quvvatlanmaydi */ } };
  const pick = (id: string, j: number, ok: boolean) => { buzz(ok); up(s => ({ a: { ...s.a, log: { ...s.a.log, [id]: s.a.log[id] || [j] } } })); };
  const H = (t: React.ReactNode) => <h1 ref={head} tabIndex={-1}>{t}</h1>;
  const hurry = st.ch === 2 || st.ch === 3;
  const part = STEPS.map((x, j) => ({ ch: x.ch, k: x.k, j })).filter(x => x.ch === st.ch && x.k !== "intro" && x.k !== "result");

  let art: Art | null = null, over: React.ReactNode = null, body: React.ReactNode;
  if (st.k === "intro") {
    const setU = (x: Partial<User>) => { setErr(""); up(s => ({ u: { ...s.u, ...x } })); };
    const text = (k: "ism" | "familiya", label: string, max: number, more: React.InputHTMLAttributes<HTMLInputElement>) => <label>{label}<input name={k} maxLength={max} value={S.u[k]} onChange={e => setU({ [k]: e.target.value })} {...more} /></label>;
    body = <><form className="ig-form" noValidate onSubmit={e => {
      e.preventDefault(); const c = (v: string) => v.replace(/\s+/g, " ").trim().replace(/^./, x => x.toUpperCase()), el = e.currentTarget.elements;
      const u = { ...S.u, ism: c(S.u.ism), familiya: c(S.u.familiya) }, found = findDirs(u.bosqich, find);
      const bad = page === 0 ? !nameOk(u.ism) ? ["ism", u.ism ? "Ismni faqat harflar bilan yozing." : "Ismingizni kiriting."] : !nameOk(u.familiya) ? ["familiya", u.familiya ? "Familiyani faqat harflar bilan yozing." : "Familiyangizni kiriting."] : null
        : !u.bosqich ? ["bosqich", "Taʼlim bosqichini tanlang."] : !levelOk(u.bosqich, u.kurs) ? ["kurs", "Kursingizni tanlang."] : page === 2 && !dirOk(u.bosqich, u.yonalish) ? ["yonalish", "Yoʻnalishingizni tanlang."] : null;
      // Qidiruvda bittasi qolgan bo'lsa, Enter o'shani tanlaydi
      if (page === 2 && bad && find && found.length === 1) { setU({ yonalish: found[0] }); return; }
      if (bad) { setErr(bad[1]); const x = el.namedItem(bad[0]); (x instanceof RadioNodeList ? x[0] as HTMLElement : x as HTMLElement | null)?.focus(); return; }
      setErr(""); if (page < 2) { up(() => ({ u })); setPage(page + 1); } else up(() => ({ u, i: 1 }));
    }}>
      <Count n={page + 1} of={3} t={["Tanishib olamiz", "Qayerda oʻqiysiz?", "Yoʻnalishingiz"][page]} />
      {page === 0 ? <div key="a">{text("ism", "Ism", 40, { placeholder: "Masalan: Aziza", autoComplete: "given-name", autoCapitalize: "words", enterKeyHint: "next" })}{text("familiya", "Familiya", 40, { placeholder: "Masalan: Karimova", autoComplete: "family-name", autoCapitalize: "words", enterKeyHint: "next" })}</div>
        : page === 1 ? <div key="b">
          <fieldset><legend>Taʼlim bosqichi</legend><div className="ig-seg">{Object.keys(LEVELS).map((b, j) => <label key={b}><input type="radio" name="bosqich" autoFocus={j === 0 && !S.u.bosqich} checked={S.u.bosqich === b} onChange={() => setU({ bosqich: b, kurs: S.u.kurs <= LEVELS[b] ? S.u.kurs : 0, yonalish: dirOk(b, S.u.yonalish) ? S.u.yonalish : "" })} /><span>{b}</span></label>)}</div></fieldset>
          {S.u.bosqich && <fieldset><legend>Kurs</legend><div className="ig-seg">{Array.from({ length: LEVELS[S.u.bosqich] }, (_, j) => j + 1).map(k => <label key={k}><input type="radio" name="kurs" aria-label={k + "-kurs"} checked={S.u.kurs === k} onChange={() => setU({ kurs: k })} /><span>{LEVELS[S.u.bosqich] > 2 ? k : k + "-kurs"}</span></label>)}</div></fieldset>}
        </div> : <div key="c">
          <label><input type="search" aria-label="Taʼlim yoʻnalishini qidirish" value={find} onChange={e => { setErr(""); setFind(e.target.value); }} placeholder={S.u.bosqich === "Magistratura" ? "Qidirish: lingvistika" : "Qidirish: psixologiya"} autoComplete="off" enterKeyHint="search" /></label>
          <div className="ig-dirs" role="radiogroup" aria-label="Taʼlim yoʻnalishi">{findDirs(S.u.bosqich, find).map(d => <label key={d}><input type="radio" name="yonalish" checked={S.u.yonalish === d} onChange={() => setU({ yonalish: d })} /><span>{d}</span></label>)}
            {!findDirs(S.u.bosqich, find).length && <p>Topilmadi. Boshqacha yozib koʻring yoki <button type="button" onClick={() => setFind("")}>butun roʻyxatni oching</button>.</p>}</div></div>}
      <p className="ig-err" role="alert">{err}</p>
      <div className="ig-row">{page > 0 && <button type="button" className="ig-btn o" onClick={() => { setErr(""); setPage(page - 1); }}><Lbl n="back" t="Orqaga" /></button>}<button className="ig-btn"><Lbl n={page === 2 ? "play" : "next"} t={page === 2 ? "Oʻyinni boshlash" : "Davom etish"} /></button></div>
      {page === 2 && <p className="ig-small">Reytingda ismingiz, familiyangizning bosh harfi, yoʻnalishingiz, kursingiz va natijangiz hammaga koʻrinadi. Javob va vaʼdalaringizni faqat tashkilotchi koʻradi.</p>}
    </form>{page === 0 && <Peek />}</>;
  } else if (st.k === "test") {
    const q = TEST[st.n], v = S.a[st.w][st.n], dn = v != null, post = st.w === "post";
    const set = (j: number) => { buzz(!post || j === q.a); up(s => { const l = [...s.a[st.w]]; l[st.n] = j; return { a: { ...s.a, [st.w]: l } }; }); };
    body = <><Count n={st.n + 1} of={TEST.length} t={post ? "Yakuniy savollar" : "Boshlashdan oldin"} />{H(q.q)}
      {!post && st.n === 0 && <p className="ig-small">Bilganingizcha javob bering. Toʻgʻrisini oxirida bilasiz.</p>}
      <div className={"ig-opts" + (q.o[0] === "Ha" ? " ig-yn" : "")}>{q.o.map((t, j) => <button key={j} className={dn ? post ? j === q.a ? "ok" : j === v ? "no" : "dim" : j === v ? "sel" : "" : ""} aria-pressed={v === j} disabled={post && dn} onClick={() => set(j)}>{t}</button>)}</div>
      {post && dn && <div className={"ig-fb " + (v === q.a ? "g" : "r")} role="status"><b>{v === q.a ? "Toʻgʻri" : "Notoʻgʻri"}</b>{q.r}</div>}
      {dn && <Next key={"a" + v} go={next} auto={post ? AUTO.read : AUTO.quick} />}</>;
  } else if (st.k === "title") {
    art = st.art; body = <>{H(st.h)}<p className="ig-lead">{st.p}</p>
      {st.ch === 2 && <div className="ig-tip"><Lost v={0} /><p>Bu soat yoʻqotilgan vaqtni sanaydi: har xato qarorda bir necha daqiqa ketadi. Kam yoʻqotishga harakat qiling.</p></div>}
      <ol className="ig-map">{MAP.map(m => <li key={m.ch} className={m.ch < st.ch ? "done" : m.ch === st.ch ? "now" : ""} aria-current={m.ch === st.ch ? "step" : undefined}><Ico n={m.ch < st.ch ? "check" : m.n} c={m.ch < st.ch ? "gr" : m.c} /><span><b>{m.t}</b><small>{m.ch < st.ch ? "Oʻtildi" : m.p}</small></span></li>)}</ol>
      <Next go={next} t="Boshlash" n="play" /></>;
  } else if (st.k === "scene") {
    const s = st.s, log = S.a.log[s.id] || [], o = log.length ? s.opts[log[0]] : null, right = s.opts.find(x => x.ok)!;
    art = s.art;
    over = <>{s.say && !o && <div className="ig-say">{s.say}</div>}{o && <Card ok={!!o.ok} t={o.hp ? `${o.hp > 0 ? "+" : "−"}${Math.abs(o.hp)} quvvat` : o.min ? `−${o.min} daqiqa` : undefined} />}</>;
    body = <>{s.time && <p className="ig-kick">{s.time}</p>}{H(s.q)}
      {o && <div className={"ig-fb " + (o.ok ? "g" : "r")} role="status"><b>{o.t}</b>{o.r}{!o.ok && <p className="ig-right"><b>Toʻgʻrisi:</b> {right.t}</p>}</div>}
      {!o && <div className="ig-opts">{s.opts.map((x, j) => <button key={j} onClick={() => pick(s.id, j, !!x.ok)}>{x.t}</button>)}</div>}
      {o && <Next go={next} auto={AUTO.read} />}</>;
  } else if (st.k === "look") {
    art = "father"; const all = S.look.length === LOOK.length, p = LOOK.find(x => x.id === S.look.at(-1));
    over = LOOK.map(p => <button key={p.id} className={"ig-spot" + (S.look.includes(p.id) ? " on" : "")} style={{ left: p.x + "%", top: p.y + "%" }} aria-label={p.t} onClick={() => { buzz(true); up(s => ({ look: s.look.includes(p.id) ? s.look : [...s.look, p.id] })); }} />);
    body = <><Count n={S.look.length} of={LOOK.length} t="alomat topildi" />{H(all ? "Toʻrttala belgi ham bor" : "Otangizga nima boʻldi?")}
      {!p && <p className="ig-lead">Rasmdagi miltillayotgan nuqtalarni bosing.</p>}
      {p && !all && <div className="ig-fb n" key={p.id} role="status"><b>{p.t}</b>{p.r}</div>}
      {all && <><ul className="ig-tags">{LOOK.map(x => <li key={x.id}><b>{x.t}.</b> {x.r}</li>)}</ul><div className="ig-fb n"><b>Eslab qoling</b>{LOOK_NOTE}</div><Next go={next} auto={AUTO.long} /></>}</>;
  } else if (st.k === "dial") {
    art = "phone";
    body = <div className="ig-dial">{H("Tez yordam raqamini tering")}<p className="ig-small">Bu mashq, haqiqiy qoʻngʻiroq boʻlmaydi.</p>
      <output aria-live="polite">{num || "\u00a0"}</output>
      {note ? <><div className="ig-fb r" role="alert">{note}<p className="ig-right"><b>Toʻgʻrisi:</b> 103 yoki 112</p></div><Next go={next} auto={AUTO.read} /></> : <div className="ig-keys">{"123456789*0#".split("").map(d => <button key={d} onClick={() => setNum(n => (n + d).slice(0, 9))}>{d}</button>)}
        <span /><button className="call" aria-label="Qoʻngʻiroq qilish" disabled={!num} onClick={() => { const ok = num === "103" || num === "112"; buzz(ok); if (ok) next(); else setNote("Bu tez yordam raqami emas."); }}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 2.5l3 .6 1.4 4.6-2.2 2a15 15 0 0 0 5.500 5.500l2-2.200 4.600 1.400.6 3c0 2-1.600 3.600-3.600 3.600C9.600 21 3 14.400 3 6.100c0-2 1.600-3.600 3.600-3.600z" /></svg></button><button className="del" aria-label="Oxirgi raqamni oʻchirish" disabled={!num} onClick={() => setNum(n => n.slice(0, -1))}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5h13v14H8l-6-7zM12 9.500l5 5M17 9.500l-5 5" /></svg></button></div>}</div>;
  } else if (st.k === "end") {
    art = "door"; const e = ENDS[R.end];
    body = <><p className="ig-kick">{R.delay ? `Yoʻqotilgan vaqt: ${R.delay} daqiqa` : "Birorta ham daqiqa yoʻqotilmadi"}</p>{H(e.h)}<p className="ig-lead">{e.p}</p><Next go={next} /></>;
  } else if (st.k === "fast") {
    art = "granny"; const all = S.fast.length === FAST.length, now = FAST.findIndex((_, j) => !S.fast.includes(j));
    over = all && <div className="ig-say">“Mm... aa... mee...”</div>;
    body = <><Count n={S.fast.length} of={FAST.length} t="belgi tekshirildi" />{H("Qoʻshni buvi birdan jim boʻlib qoldi")}
      <p className="ig-lead">{all ? "Uchala belgi ham bor. Bu insultga oʻxshaydi." : "Insult emasmikan? Uchta belgini navbat bilan tekshiring."}</p>
      <ol className="ig-chk">{FAST.map((f, j) => { const on = S.fast.includes(j); return <li key={j} className={on ? "bad" : j === now ? "now" : ""}><i aria-hidden="true">{on ? "!" : j + 1}</i><p role={on ? "status" : undefined}><b>{on ? f.r : f.t}</b>{!on && <small>Ayting: {f.ask}</small>}</p>
        {j === now && <button onClick={() => { buzz(true); up(s => ({ fast: s.fast.includes(j) ? s.fast : [...s.fast, j] })); }} aria-label={`${f.t}: ${f.ask}`}>Tekshirish</button>}</li>; })}</ol>
      {all && <Next go={next} auto={AUTO.read} />}</>;
  } else if (st.k === "prom") {
    body = <><p className="ig-kick">Yuragimga vaʼdam</p>{H("Bugundan nimani oʻzgartirasiz?")}<p className="ig-small">Bir nechtasini tanlash mumkin.</p>
      <div className="ig-opts ig-multi">{PROMISES.map((p, j) => { const on = S.a.prom.includes(j); return <button key={j} className={on ? "sel" : ""} aria-pressed={on} onClick={() => up(s => ({ a: { ...s.a, prom: on ? s.a.prom.filter(x => x !== j) : [...s.a.prom, j] } }))}>{p}</button>; })}</div>
      <Next go={next} off={!S.a.prom.length} t="Vaʼda beraman" n="heart" /></>;
  } else {
    const wrong = [...DAY, ...RETRY].map(s => ({ s, o: s.opts[S.a.log[s.id]?.[0]] })).filter(x => x.o && !x.o.ok), me = board?.me;
    const share = () => { setNote(""); shareImage({ name: `${S.u.ism} ${S.u.familiya}`, yon: [S.u.yonalish, kursText(S.u.bosqich, S.u.kurs)].filter(Boolean).join(", "), pct: R.pct, n: me && me.foiz === R.pct ? me.n : 0, total: board?.total || 0, hp: R.hp, right: `${R.day + R.sos}/${DAY.length + RETRY.length}`, delay: R.delay, prom: PROMISES[S.a.prom[0]] }).catch(() => setNote("Rasm tayyorlanmadi. Qayta urinib koʻring.")); };
    body = <><Confetti /><div className="ig-hero"><div className="ig-medal"><Ico n={R.end === 2 ? "heart" : "check"} c={R.end === 2 ? "re" : "gr"} /></div><p>{S.u.ism} {S.u.familiya}</p>{H(me ? <>{me.n}-oʻrin</> : <>{R.pct}%</>)}<p>{me ? `${board!.total} talaba ichida. Natija: ${me.foiz}%` : `${R.total} ball, jami ${R.max} balldan`}</p>
        {me && me.foiz !== R.pct && <p className="ig-small">Bu urinishda {R.pct}%. Reytingda birinchi urinishingiz turadi.</p>}
        <ul className="ig-stats">{([["bulb", "or", `${R.pre} → ${R.post}`, "Test: oldin, keyin"], ["heart", "re", `${R.hp}%`, "Yurak quvvati"], ["check", "gr", `${R.day + R.sos}/${DAY.length + RETRY.length}`, "Toʻgʻri tanlov"], ["clock", "vi", `${R.delay} daq`, "Yoʻqotilgan vaqt"]] as [Icon, string, string, string][]).map(([n, c, v, t]) => <li key={t}><Ico n={n} c={c} /><b>{v}</b><small>{t}</small></li>)}</ul>
        <button className="ig-btn" onClick={share}><Lbl n="share" t="Natijani rasm qilib ulashish" /></button>{note && <p role="alert">{note}</p>}</div>
      <Rating id={S.id} ready={S.sent === 2} fail={net === "err"} retry={() => send(S)} onPlace={setBoard} />
      {wrong.length > 0 && <details><summary>Xatolarim: {wrong.length} ta</summary><ul className="ig-tags">{wrong.map(({ s, o }) => <li key={s.id}><b>{o.t}.</b> {o.r}</li>)}</ul></details>}
      <details><summary>Vaʼdalarim: {S.a.prom.length} ta</summary><ul className="ig-tags">{S.a.prom.map(j => <li key={j}>{PROMISES[j]}</li>)}</ul></details>
      <button className="ig-btn o" onClick={() => { if (S.sent === 2 || confirm("Natija hali reytingga tushmagan. Yangidan boshlasangiz, oʻchib ketadi. Davom etamizmi?")) { setNet(""); setBoard(null); setPage(0); setFind(""); setS({ ...fresh(), u: S.u }); } }}><Lbl n="again" t="Yana oʻynash" /></button></>;
  }
  return (
    <main className="ig" data-ch={st.ch} data-k={st.k} data-page={st.k === "intro" ? page : undefined} data-full={st.k === "look" && S.look.length === LOOK.length ? 1 : undefined}>
      {st.k !== "intro" && <header>
        <div className="ig-bars" role="progressbar" aria-label={CH[st.ch]} aria-valuenow={S.i} aria-valuemin={0} aria-valuemax={STEPS.length - 1}>{st.k !== "result" && part.map(x => <i key={x.j} className={x.j < S.i ? "done" : x.j === S.i ? "now" : ""} />)}</div>
        <img src="/images/turon/belgi.png" alt="Turon University" width={25} height={32} /><span>{st.k === "result" ? "Turon University" : CH[st.ch]}</span>{st.ch === 1 ? <Hp v={R.hp} /> : hurry ? <Lost v={R.delay} key={R.delay} /> : <span />}</header>}
      <div className={"ig-in" + (art || st.k === "intro" ? " ig-two" : "")}>
        {st.k === "intro" && <div className="ig-cover"><img src="/images/turon/logo.png" alt="Turon University" width={560} height={518} /><Hero />{H(<>Infarktga <em>qizil kartochka</em></>)}<p className="ig-sub">Otangizni qutqara olasizmi? Har bir tanlovingiz hikoyani oʻzgartiradi.</p></div>}
        {art && <div className="ig-pic"><SceneArt art={art} n={st.k === "fast" ? S.fast.length : st.ch === 4 ? FAST.length : 0} label="Hikoya sahnasi" />{over}</div>}
        <section key={S.i}>{body}</section>
      </div>
    </main>
  );
}
