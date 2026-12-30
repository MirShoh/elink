// Salyutni kadrma-kadr yozib olish (Chrome, ekransiz): node tools/salyut/capture.mjs cues|frame|video <papka> [soniya,...]
// cues  — ovoz uchun voqealar ro'yxati (eve.json, count.json); frame — tekshirish kadrlari; video — 1080x1920, 30 kadr/s (ovozsiz)
// Kerak: lokal sayt http://localhost:4010 da ishlab turishi. Soat to'xtatilgan: har kadr aniq vaqtida chiziladi, kompyuter tezligiga bog'liq emas.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';

const [mode, out, arg = ''] = process.argv.slice(2), FPS = 30, LEAD = 0.9, END = 25.2, W = 540, H = 960, TOP = 112;
mkdirSync(out, { recursive: true });
const prof = path.resolve(out, '_chrome');
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9377', `--user-data-dir=${prof}`, '--no-first-run', '--hide-scrollbars', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let tab; for (let i = 0; i < 60 && !tab; i++) { await wait(250); tab = await fetch('http://127.0.0.1:9377/json').then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await once(ws, 'open');
let id = 0; const pend = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result); } });
const cdp = (method, params = {}) => new Promise((a, b) => { pend.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || x); return r.result.value; };

const INIT = (query) => `(()=>{
  const D=Date, shift=${query ? 0 : "D.parse('2027-01-01T00:20:00+05:00')-D.now()"};
  if(shift){const N=function(...a){return new.target?(a.length?new D(...a):new D(D.now()+shift)):new D(D.now()+shift).toString()};N.now=()=>D.now()+shift;N.parse=D.parse;N.UTC=D.UTC;N.prototype=D.prototype;window.Date=N;}
  try{for(const k of ['el_ad_promo','el_cm_promo','el_planner_tour','lh_onboarded','el_news_2027','el_sale_ny27_pop'])localStorage.setItem(k,'1');${query ? '' : "localStorage.setItem('lh_ny_off','1');"}sessionStorage.setItem('el_salyut_new','1');sessionStorage.setItem('el_salyut_eve','1');}catch{}
  window.__salyutCues=c=>window.__cues=c;
  const real=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window);
  let held=false,now=0,q=new Map(),n=1e6;const seen=new WeakMap();
  performance.now=()=>held?now:real();
  window.requestAnimationFrame=f=>{if(!held)return raf(f);q.set(++n,f);return n};window.cancelAnimationFrame=i=>{q.delete(i)||caf(i)};
  window.__hold=()=>{now=real();held=true};
  window.__step=ms=>{now+=ms;const l=[...q.values()];q.clear();for(const f of l)f(now);for(const a of document.getAnimations()){if(!seen.has(a)){seen.set(a,now-(a.currentTime||0));a.pause()}try{a.currentTime=now-seen.get(a)}catch{}}};
})()`;
const CSS = `nextjs-portal,.ny-btn,body .sale-bar,.salebar,.salyut-snd{display:none!important}.salyut-wish{font-size:29px!important}
body{padding-top:${TOP}px!important;box-sizing:border-box}
#vbar{position:fixed;z-index:60;left:18px;right:18px;top:54px;height:46px;border-radius:23px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14);color:#e9e6ff;display:flex;align-items:center;justify-content:center;gap:9px;font-size:20px;font-weight:600}`;

const open = async (count) => {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  const s = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: INIT(count) });
  await cdp('Page.navigate', { url: 'http://localhost:4010/' + (count ? '?salyut=sanoq' : '') });
  await wait(4500);
  await ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const c=document.createElement('style');c.textContent=${JSON.stringify(CSS)};document.head.append(c);document.documentElement.classList.add('dark');
    const b=document.createElement('div');b.id='vbar';b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>elink.uz';document.body.append(b)})()`);
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: s.identifier });
};
const shot = async () => Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 96 })).data, 'base64');
try {
  if (mode === 'cues') {
    await open(true); await wait(500); writeFileSync(path.join(out, 'count.json'), JSON.stringify(await ev('window.__cues')));
    await open(false); await ev("document.querySelector('.sal-btn').click()"); await wait(1500); writeFileSync(path.join(out, 'eve.json'), JSON.stringify(await ev('window.__cues')));
  } else {
    await open(false); await ev("import('data:text/javascript,1');document.querySelector('.sal-btn').click()"); 
    await wait(1200); await ev("document.dispatchEvent(new Event('x'))");
    // Bir marta ochib, modul yuklanib bo'lgach sahifani bosmasdan qayta boshlaymiz
    await ev("dispatchEvent(new WheelEvent('wheel'))"); for (let i = 0; i < 40 && await ev("!!document.querySelector('.salyut')"); i++) await wait(200);
    await ev('__hold()');
    const step = async (dt) => ev(`__step(${dt})`), half = 500 / FPS, total = Math.round(END * FPS);
    const want = mode === 'frame' ? new Set(arg.split(',').map(x => Math.round(+x * FPS))) : null;
    const ff = want ? null : spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=1080:1920:in_range=pc:out_range=tv:out_color_matrix=bt709', path.join(out, 'raw.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const max = want ? Math.max(...want) : total;
    for (let i = 0; i <= max; i++) {
      if (i === Math.round(LEAD * FPS)) { await ev("document.querySelector('.sal-btn').click()"); for (let k = 0; k < 50 && !await ev("!!document.querySelector('.salyut')"); k++) await wait(60); }
      if (!want || want.has(i)) { const b = await shot(); if (want) writeFileSync(path.join(out, `f_${(i / FPS).toFixed(2)}.jpg`), b); else if (!ff.stdin.write(b)) await once(ff.stdin, 'drain'); }
      await step(half); await step(half);
      if (i % 90 === 0) console.log(i, '/', max);
    }
    if (ff) { ff.stdin.end(); await once(ff, 'close'); }
  }
} finally { ws.close(); chrome.kill(); await wait(800); try { rmSync(prof, { recursive: true, force: true }); } catch { /* */ } }
