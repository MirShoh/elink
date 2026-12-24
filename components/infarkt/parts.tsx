"use client";
// Hikoya-o'yinning kichik bo'laklari: yurak, davom tugmasi (o'zi o'tadi), kartochka, reyting, natija rasmi
import { type BtnIcon, Lbl } from "./deco";
import { useEffect, useRef, useState } from "react";
import type { Board, Dir, Place } from "@/lib/infarkt/board";

export const Heart = () => <svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-6 9 4-3 12 5c8-8 18 4 0 16z" fill="currentColor" /></svg>;
export function Hp({ v }: { v: number }) {
  return <div className="ig-hp" role="img" aria-label={`Yurak quvvati ${v} foiz`} style={{ "--beat": `${(0.55 + v / 130).toFixed(2)}s` } as React.CSSProperties}><Heart /><i><b style={{ width: v + "%" }} /></i><span>{v}</span></div>;
}

/** Xatolar uchun yo'qotilgan daqiqalar; key bilan chizilsa, har oshganda "sakraydi" */
export const Lost = ({ v }: { v: number }) => <span className={"ig-lost" + (v ? " bad" : "")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.500" /><path d="M12 6.500V12l3.500 2.500" /></svg>Yoʻqotildi: <b>{v} daq</b></span>;

/** Davom tugmasi. auto (ms) berilsa: tugma to'lib boradi va o'zi bosiladi; yonidagi tugma vaqtni to'xtatadi */
export function Next({ go, t = "Davom etish", n = "next", off = false, auto = 0 }: { go: () => void; t?: string; n?: BtnIcon; off?: boolean; auto?: number }) {
  const [stop, setStop] = useState(false);
  useEffect(() => { if (!auto || stop || off) return; // Ekran o'chgan yoki boshqa ilovaga o'tilgan bo'lsa, qaytguncha kutadi
    const fire = () => { if (document.hidden) document.addEventListener("visibilitychange", fire, { once: true }); else go(); };
    const x = setTimeout(fire, auto); return () => { clearTimeout(x); document.removeEventListener("visibilitychange", fire); }; }, [auto, stop, off]);   // eslint-disable-line react-hooks/exhaustive-deps
  const run = !!auto && !off && !stop, [sec, setSec] = useState(auto / 1000);
  useEffect(() => { if (!run) return; const end = Date.now() + auto, tick = () => setSec(Math.max(0, Math.ceil((end - Date.now()) / 1000))); tick(); const x = setInterval(tick, 250); return () => clearInterval(x); }, [run, auto]);
  return <div className="ig-foot"><button className={"ig-btn" + (run ? " run" : "")} style={{ "--t": auto + "ms" } as React.CSSProperties} onClick={go} disabled={off}><Lbl n={n} t={t} />{run && <i aria-hidden="true">{sec}</i>}</button>
    {!!auto && !off && <button className="ig-stop" onClick={() => setStop(!stop)} aria-label={stop ? "Vaqtni davom ettirish" : "Vaqtni toʻxtatish"}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{stop ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}</svg></button>}</div>;
}

/** Hakam kartochkasi: rasm ustiga tushadi */
export const Card = ({ ok, t }: { ok: boolean; t?: string }) => <div className={"ig-card " + (ok ? "g" : "r")} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d={ok ? "M4 13l5 5L20 6" : "M6 6l12 12M18 6L6 18"} /></svg>{t && <b>{t}</b>}</div>;

const Row = ({ p }: { p: Place }) => <li className={p.me ? "me" : ""}><b>{p.n}</b><span>{p.name}{p.me && " (siz)"}<small>{[p.yon, p.kurs].filter(Boolean).join(", ")}</small></span><strong>{p.foiz}%</strong></li>;
const DirRow = ({ d }: { d: Dir }) => <li className={d.me ? "me" : ""}><b>{d.n}</b><span>{d.name}<small>{d.count} talaba</small><i><u style={{ width: d.foiz + "%" }} /></i></span><strong>{d.foiz}%</strong></li>;

/** Jonli reyting: taxminan har daqiqada yangilanadi (oraliq har telefonda boshqacha: so'rovlar yoyiladi) */
export function Rating({ id, ready, fail, retry, onPlace }: { id: string; ready: boolean; fail: boolean; retry: () => void; onPlace: (b: Board) => void }) {
  const [b, setB] = useState<Board | null>(null), [bad, setBad] = useState(false), [tab, setTab] = useState(0), [k, setK] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let on = true, seen = 0, left = 20;   // ochiq qolgan sahifa kun bo'yi so'rov yubormasin
    let t: ReturnType<typeof setTimeout>, fails = 0;
    const load = () => {
      clearTimeout(t); if (!on || document.hidden || left-- <= 0) return;
      seen = Date.now();
      fetch("/api/infarkt?id=" + id, { signal: AbortSignal.timeout(12000) }).then(r => r.ok ? r.json() : Promise.reject())
        .then((x: Board) => { fails = 0; if (on) { setB(x); setBad(false); onPlace(x); } }, () => { fails++; if (on) setBad(true); })
        // Uzilsa 3–60 soniyada qayta urinadi, ishlasa daqiqada bir yangilaydi
        .finally(() => { if (on) t = setTimeout(load, fails ? Math.min(60000, 3000 * 2 ** (fails - 1)) * (0.7 + Math.random() * 0.6) : 45000 + Math.random() * 30000); });
    };
    const back = () => { if (!document.hidden && Date.now() - seen > 10000) load(); };
    load(); document.addEventListener("visibilitychange", back); window.addEventListener("online", back);
    return () => { on = false; clearTimeout(t); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
  }, [id, ready, k]);   // eslint-disable-line react-hooks/exhaustive-deps
  const down = !b && (ready ? bad : fail);
  return <div className="ig-rate"><h2>Reyting</h2>{!id && !!b?.total && <p className="ig-small">{b.total} talaba oʻyinni yakunladi.</p>}
    {!b ? <div className="ig-wait" role="status">{down ? <><p>Internet yoki server javob bermayapti. {id ? "Natijangiz telefoningizda saqlangan, aloqa" : "Aloqa"} tiklansa, reyting oʻzi ochiladi.</p><button className="ig-btn o" onClick={() => ready ? setK(k + 1) : retry()}><Lbl n="again" t="Qayta urinish" /></button></> : <p>{id ? "Oʻrningiz aniqlanmoqda..." : "Reyting yuklanmoqda..."}</p>}</div>
      : !b.total ? <p className="ig-wait">Hali hech kim yakunlamadi. Birinchi boʻling!</p> : <>
        <div className="ig-tabs" role="group" aria-label="Reyting turi">{["Talabalar", "Yoʻnalishlar"].map((t, j) => <button key={t} aria-pressed={tab === j} onClick={() => setTab(j)}><Lbl n={j ? "book" : "people"} t={t} /></button>)}</div>
        {tab === 0 ? <>
          <ol className="ig-pod">{[1, 0, 2].map(j => b.top[j]).map((p, j) => p ? <li key={p.n} data-n={p.n} className={p.me ? "me" : ""}><span>{p.name}</span><small>{p.yon}</small>{p.kurs && <small>{p.kurs}</small>}<div><b>{p.n}</b>{p.foiz}%</div></li> : <li key={"x" + j} aria-hidden="true" />)}</ol>
          <ol className="ig-rows">{b.top.slice(3).map(p => <Row key={p.n} p={p} />)}{b.me && b.me.n > 10 && <><li className="gap" aria-hidden="true">...</li><Row p={b.me} /></>}</ol>
          <p className="ig-small">Teng ball boʻlsa, kam vaqt yoʻqotgan yuqori turadi. Birinchi urinish hisoblanadi.</p>
        </> : <><ol className="ig-rows">{b.dirs.map(d => <DirRow key={d.name} d={d} />)}</ol><p className="ig-small">Yoʻnalish talabalarining oʻrtacha natijasi.</p></>}
      </>}
  </div>;
}

/** Bosh sahifadagi jonli reyting: qisqa qator, bosilsa to'liq reyting oynasi ochiladi (o'yin boshlanmaydi) */
export function Peek() {
  const [b, setB] = useState<Board | null>(null), [open, setOpen] = useState(false), d = useRef<HTMLDialogElement>(null);
  useEffect(() => { const c = new AbortController(); fetch("/api/infarkt?id=", { signal: c.signal }).then(r => r.ok ? r.json() : null).then(x => x && setB(x), () => { /* qator umumiy yozuv bilan qoladi */ }); return () => c.abort(); }, []);
  useEffect(() => { if (open) d.current?.showModal(); }, [open]);
  const p = b?.top[0];
  return <><button type="button" className="ig-peek" onClick={() => setOpen(true)}><Lbl n="cup" t="Reyting" /><span>{p ? <>1-oʻrin: <b>{p.name}</b></> : b ? "Birinchi boʻling!" : "Natijalarni koʻrish"}</span>{p && <strong>{p.foiz}%</strong>}<Lbl n="next" t="" /></button>
    {open && <dialog ref={d} className="ig-dlg" aria-label="Reyting" onClose={() => setOpen(false)} onClick={e => { if (e.target === d.current) d.current?.close(); }}><button type="button" className="ig-x" aria-label="Yopish" onClick={() => d.current?.close()}><Lbl n="close" t="" /></button><Rating id="" ready fail={false} retry={() => {}} onPlace={setB} /></dialog>}</>;
}

export type ShareData = { name: string; yon: string; pct: number; n: number; total: number; hp: number; right: string; delay: number; prom: string };
/** Natija rasmi (1080×1350): telefonda ulashish oynasi, kompyuterda yuklab olish */
export async function shareImage(o: ShareData): Promise<void> {
  const c = document.createElement("canvas"), x = c.getContext("2d")!; c.width = 1080; c.height = 1350;
  const fam = getComputedStyle(document.body).getPropertyValue("--font-jakarta") || getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta") || "sans-serif";
  const NAVY = "#110070", RED = "#c8203f", MUT = "#5d5973";
  const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [logo, hero] = await Promise.all([load("/images/turon/logo.png"), load("/images/infarkt/rasm.svg")]);
  // Matn sig'masa, kichrayadi; eng kichigida ham sig'masa, eni siqiladi
  const txt = (s: string, px: number, X: number, y: number, col: string | CanvasGradient, w = 800, max = 860, al: CanvasTextAlign = "left") => { x.fillStyle = col; x.textAlign = al; let p = px; do { x.font = `${w} ${p}px ${fam}`; p -= 2; } while (x.measureText(s).width > max && p > 28); x.fillText(s, X, y, max); };
  const glow = (X: number, y: number, r: number, col: string) => { const g = x.createRadialGradient(X, y, 0, X, y, r); g.addColorStop(0, col); g.addColorStop(1, col + "00"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350); };
  const box = (X: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, sh = 0) => { x.save(); if (sh) { x.shadowColor = "#1100702b"; x.shadowBlur = sh; x.shadowOffsetY = sh / 3; } x.fillStyle = fill; x.beginPath(); x.roundRect(X, y, w, h, r); x.fill(); x.restore(); };
  const grad = (X: number, y: number, X2: number, y2: number, a: string, b: string) => { const g = x.createLinearGradient(X, y, X2, y2); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

  x.fillStyle = "#fcfbff"; x.fillRect(0, 0, 1080, 1350); glow(1080, 0, 900, "#a9d6fa"); glow(0, 1350, 900, "#ffd6ac"); glow(0, 330, 480, "#e6dcff");
  [["#ffc14d", 474, 96, 20], ["#5cc4f2", 420, 190, 45], ["#2fb67a", 1010, 470, 15], ["#a259e0", 500, 268, 70], ["#ec3a5c", 60, 520, 30], ["#6a5af0", 1022, 60, 60], ["#ffc14d", 1034, 1296, 25], ["#2fb67a", 38, 1196, 50]].forEach(([col, X, y, r], i) => {
    x.save(); x.translate(+X, +y); x.rotate(+r); x.fillStyle = col as string; x.beginPath(); if (i % 3) x.roundRect(-8, -14, 16, i % 2 ? 28 : 16, 4); else x.arc(0, 0, 11, 0, 7); x.fill(); x.restore(); });
  x.drawImage(logo, 80, 64, 208, 208 * logo.height / logo.width); x.drawImage(hero, 516, 52, 530, 530 * 690 / 1020);
  txt("Infarktga", 84, 80, 372, NAVY, 800, 440);
  x.save(); x.translate(80, 408); x.rotate(-0.03); x.font = `800 84px ${fam}`; const tw = x.measureText("qizil kartochka").width; box(0, 0, tw + 60, 122, 24, grad(0, 0, tw, 122, "#e6365a", "#b5143a"), 24); txt("qizil kartochka", 84, 30, 87, "#fff"); x.restore();

  // Oq kartochka: ism, foiz halqasi, o'rin va uchta ko'rsatkich
  box(60, 584, 960, 540, 48, "#fff", 54);
  txt(o.name, 58, 108, 672, "#17132e", 800, 864); txt(o.yon, 34, 108, 722, MUT, 500, 864);
  const cx = 226, cy = 858, r = 92; x.lineWidth = 27; x.lineCap = "round"; x.strokeStyle = "#efecf9"; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
  if (o.pct > 0) { x.strokeStyle = grad(cx - r, cy - r, cx + r, cy + r, "#ff6f88", RED); x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.pct / 100)); x.stroke(); }
  txt(o.pct + "%", 56, cx, cy + 20, NAVY, 800, 126, "center");
  if (o.n) { txt(`${o.n}-oʻrin`, 104, 376, 868, o.n === 1 ? "#b45f00" : NAVY, 800, 596); txt(`${o.total} talaba ichida`, 38, 380, 924, MUT, 600, 590); }
  else { txt("Natijam", 72, 376, 856, NAVY, 800, 596); txt("Hikoyani oxirigacha oʻtdim", 36, 380, 908, MUT, 600, 590); }
  ([["Yurak quvvati", o.hp + "%", "#feeaee", RED], ["Toʻgʻri tanlov", o.right, "#e0f7eb", "#14704f"], ["Yoʻqotilgan vaqt", o.delay + " daq", "#f0eafe", "#5a34c8"]] as const).forEach(([t, v, bg, col], i) => { const X = 92 + i * 302; box(X, 984, 290, 112, 26, bg); txt(v, 44, X + 24, 1036, col, 800, 242); txt(t, 28, X + 24, 1074, "#17132e", 500, 242); });

  box(60, 1148, 960, 98, 34, NAVY); x.fillStyle = "#ff8397"; x.save(); x.translate(96, 1174); x.scale(2, 2); x.fill(new Path2D("M12 20.5C-4 11 5 .5 12 7c7-6.500 16 4 0 13.500z")); x.restore();
  txt("Vaʼdam: " + o.prom, 36, 168, 1209, "#fff", 700, 820);
  txt("Koʻkrakda bosuvchi ogʻriq boʻlsa, darhol 103 yoki 112", 32, 540, 1304, NAVY, 700, 940, "center");
  const blob = await new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("rasm")), "image/png"));
  const f = new File([blob], "turon-infarktga-qizil-kartochka.png", { type: "image/png" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if ((e as Error).name !== "AbortError") throw e; } return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
