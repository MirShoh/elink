// Salyut tomoshasi (WebGL2). Hamma harakat videokartada formula bilan hisoblanadi: har uchqun — tug'ilgan vaqti va tezligidan
// aniq joyini topadigan lenta, shuning uchun minglab iz telefonda ham ravon, sekin qurilma esa kadr tashlaydi, xolos.
// Qatlamlar: osmon + tutun (portlash rangida yorishadi) → uchqunlar → nur (bloom) → Registon → hovuzdagi aks.
// Bosishlarga xalaqit bermaydi. Odam saytdan foydalana boshlasa: yangi salyut otilmaydi, parda darhol ketadi.
import { drawCity, type City } from './salyut-city';

// count — har so'z 1 soniya (sanoq), oxirgisi qoladi; loud — ovoz darhol yoqilsin (tugma bosilganda); sound — [yoqish, o'chirish] yozuvlari
export type Show = { words: string[]; wish: string; count?: boolean; loud?: HTMLAudioElement; sound?: [string, string]; onEnd?: () => void };
/** Ovoz yozuvi (tools/salyut): eve — oddiy tomosha, count — 10 dan sanoq bilan. Voqealar vaqti o'zgarsa, qayta yasaladi */
export const track = (count: boolean) => `/sounds/salyut-${count ? 'count' : 'eve'}.m4a`;

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const GOLD: V3 = [1, 0.66, 0.24], AMBER: V3 = [1, 0.34, 0.07], VIOLET: V3 = [0.55, 0.25, 1], AQUA: V3 = [0.1, 0.78, 0.95], ROSE: V3 = [1, 0.22, 0.45], GREEN: V3 = [0.2, 0.95, 0.5], SILVER: V3 = [0.8, 0.88, 1];

const HEAD = '#version 300 es\nprecision highp float;\n';
const QUAD_VS = HEAD + 'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}';
// Bitta uchqun = 8 nuqtali lenta; har nuqta uchqunning biroz oldingi joyi
const SPARK_VS = HEAD + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aV;layout(location=2)in vec4 aK;layout(location=3)in vec4 aC;layout(location=4)in vec4 aD;layout(location=5)in float aL;
uniform vec2 uRes;uniform float uT,uCut,uMin;out vec4 vC;out vec3 vS;
vec3 at(float t){float k=aK.x;vec3 g=vec3(0,aK.y/k,0);return (aV.xyz-g)*(1.-exp(-k*t))/k+g*t;}
vec2 pr(vec3 o){return aP.xy+o.xy*(1500./(1500.+o.z+aP.z));}
void main(){float age=uT-aP.w,life=aV.w;gl_Position=vec4(2,2,0,1);
if(age<0.||age>life||aL>uCut)return;
float s=float(gl_VertexID>>1)/7.,side=float(gl_VertexID&1)*2.-1.,u=age/life;
float tl=min(aK.z,age)*s,t=age-tl;vec2 p=pr(at(t)),q=pr(at(max(0.,t-.02))),r=pr(at(t+.02));
vec2 d=r-q;d=length(d)>1e-4?normalize(d):vec2(0,1);
float w=max(aK.w*(1.-s*.75),uMin);p+=vec2(-d.y,d.x)*side*w*.9;
vec3 c=mix(vec3(1.5,1.4,1.25),aC.rgb*1.7,smoothstep(0.,.13,u));c=mix(c,aD.rgb*1.5,smoothstep(.45,.85,u));
float a=pow(max(1.-u,1e-4),.75)*pow(max(1.-s,1e-4),1.35);
if(aC.a>1.5&&u>.5)a*=2.2*step(.62,fract(sin(floor(uT*22.)*7.13+aD.a*91.7)*4375.5));
vC=vec4(c,a*(1.-aP.z/2600.));vS=vec3(side,t,aD.a);
gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);vS.x=side;if(aC.a>.5&&aC.a<1.5)vS.z+=2.;}`;
const SPARK_FS = HEAD + `in vec4 vC;in vec3 vS;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){float a=vC.a*(1.-vS.x*vS.x*.85);if(vS.z>=2.)a*=.18+1.9*step(.7,h(vec2(floor(vS.y*75.),floor(vS.z*997.))));o=vec4(vC.rgb*a,1);}`;
// Raqam changi: har zarra eski joyidan yangisiga yoy bo'ylab uchadi; uF dan keyin osmonga sochiladi
const DUST_VS = HEAD + `
layout(location=0)in vec4 aA;layout(location=1)in vec4 aR;layout(location=2)in float aE;layout(location=3)in vec4 aC;
uniform vec2 uRes;uniform float uT,uW,uDur,uF,uPx,uAmp,uCy,uSz;out vec3 vC;
void main(){float dl=aR.x*.45,x=clamp(((uT-uW)/uDur-dl)/(1.-.45),0.,1.),e=1.-pow(1.-x,3.);
vec2 d=aA.zw-aA.xy,p=mix(aA.xy,aA.zw,e);float L=length(d),fly=sin(3.1416*e);
if(L>.5)p+=vec2(-d.y,d.x)/L*fly*(aR.y-.5)*min(L*.9,uAmp)+vec2(aR.z-.5,aR.w-.5)*fly*uAmp*.5;
p+=vec2(sin(uT*1.7+aR.y*40.),cos(uT*1.3+aR.z*40.))*.35;
float a=smoothstep(0.,.08,x);
if(uT>uF){float t=max(0.,uT-uF-aR.x*.25),k=1.3;vec2 c=vec2(uRes.x*.5,uCy);vec2 v=(p-c)*(1.1+aR.y*1.6)+vec2(aR.z-.5,aR.w-.75)*uSz*1.5;p+=v*(1.-exp(-k*t))/k+vec2(0,uSz*.42)*t*t;a*=exp(-t*(.9+aR.w*1.2));}
float gy=clamp((aA.w-uCy)/uSz+.5,0.,1.);
vec3 g=mix(vec3(1.25,1.08,.7),mix(vec3(1.2,.68,.2),vec3(.95,.36,.09),gy),smoothstep(.0,.6,gy));
float sw=fract(uT*.3)*3.4-1.2,sh=exp(-pow((aA.z/uRes.x*2.-1.)*1.3+gy*.3-sw,2.)*34.);
float tw=pow(max(0.,sin(uT*(3.+aR.y*6.)+aR.x*60.)),14.);
float b=mix(.5,1.05,aE)+sh*1.5+tw*2.2+fly*.5*step(.5,L);
vC=g*b*a+vec3(1,.95,.85)*(sh*.35+tw*.6)*a;if(aC.a>.5)vC=aC.rgb*(1.15+tw*1.2+fly*.6)*a;
gl_PointSize=uPx*(mix(.85,1.1,aE)+tw*.7);gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);if(a<.01)gl_Position=vec4(2,2,0,1);}`;
const DUST_FS = HEAD + 'in vec3 vC;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(vC*smoothstep(1.,.45,d),1);}';
const BLUR_FS = HEAD + `in vec2 uv;uniform sampler2D uS;uniform vec2 uD;uniform float uBox;out vec4 o;
void main(){if(uBox>.5){vec3 b=vec3(0);for(int i=0;i<4;i++)b+=min(texture(uS,uv+uD*vec2(i%2*2-1,i/2*2-1)).rgb,vec3(6));o=vec4(b*.25,1);return;}vec3 c=texture(uS,uv).rgb*.2042;c+=(texture(uS,uv+uD*1.41).rgb+texture(uS,uv-uD*1.41).rgb)*.3036;c+=(texture(uS,uv+uD*3.29).rgb+texture(uS,uv-uD*3.29).rgb)*.0943;o=vec4(c,1);}`;
const FINAL_FS = HEAD + `in vec2 uv;uniform sampler2D uP,uB,uC,uCity;uniform vec2 uRes;uniform float uT,uVeil,uHz,uCh,uLamp,uFlash;uniform vec3 uL[6],uLC[6];out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+7.)*.27+n(p*4.1+3.)*.15+n(p*8.3)*.08;}
vec3 lit(vec2 p,float r){vec3 c=vec3(0);for(int i=0;i<6;i++){vec2 d=p-uL[i].xy;c+=uLC[i]*uL[i].z*exp(-dot(d,d)/(r*r));}return c;}
void main(){vec2 p=uv*uRes;float w=0.,d=0.;vec2 cp=p;
if(p.y<uHz){w=1.;d=(uHz-p.y)/uHz;float y=uHz-p.y,z=1./(d*.9+.1);
float rx=(n(vec2(p.x*.022,y*z*.16+uT*.9))-.5)+(n(vec2(p.x*.06+9.,y*z*.4-uT*1.3))-.5)*.5;
cp=vec2(p.x+rx*(3.+20.*d),uHz+y*1.02+rx*5.*d);p=vec2(p.x+rx*(5.+46.*d),uHz+y*(uRes.y-uHz)/uHz*.96);}
float H=clamp((p.y-uHz)/(uRes.y-uHz),0.,1.);
vec3 s=mix(vec3(.075,.036,.14),vec3(.008,.009,.035),pow(H,.55));s+=vec3(.26,.105,.05)*exp(-H*8.)*uLamp;
vec2 g=p/34.,gi=floor(g);float r=h(gi+3.);if(r>.62){vec2 c=vec2(h(gi+11.),h(gi+29.))*.8+.1;float m=length(g-gi-c)*34.;s+=vec3(.8,.86,1.)*smoothstep(1.15,.25,m)*(r-.6)*1.9*(.65+.35*sin(uT*(1.+r*2.)+r*90.))*smoothstep(.05,.35,H);}
float sm=fbm(p/uRes.y*3.4+vec2(-uT*.045,uT*.02));s+=lit(p,uRes.y*.34)*(.035+.5*sm*sm*sm);s+=vec3(.05,.03,.08)*sm*sm*.5;
vec2 pu=p/uRes;vec3 P=texture(uP,pu).rgb,B=texture(uB,pu).rgb,C=texture(uC,pu).rgb;
vec2 cu=vec2((cp.x/uRes.x-.5)/(1.+uT*.0016)+.5,(cp.y-uHz)/uCh);vec4 k=cu.y<1.?texture(uCity,cu):vec4(0);
float on=smoothstep(0.,.35,uLamp*1.6-abs(cu.x-.5)*1.7);
vec3 ck=k.rgb*(.12+1.02*on)+k.rgb*lit(vec2(cp.x,cp.y),uRes.y*.6)*.9+k.a*C*.12;
float text=1.-k.a*uVeil;
vec3 glow=B*.5+C*.55;
vec3 sc=s*uVeil,fx=(P+glow)*text;
vec3 col=sc*text+fx+ck*uVeil;
if(w>.5){float f=mix(.62,.3,d);col*=f*vec3(.86,.93,1.1);col+=vec3(.012,.012,.035)*uVeil;fx*=f*uVeil;col=mix(fx,col,uVeil);}
{vec2 fd=(uv-vec2(.5,.66))*vec2(uRes.x/uRes.y,1.);col+=uFlash*vec3(1.5,.95,.42)*(exp(-dot(fd,fd)*5.)*1.6+.12);}col=1.-exp(-col*1.35);col=pow(col,vec3(.88));
vec2 q=uv-.5;float vg=1.-dot(q,q)*.55;col*=mix(1.,vg,uVeil);col+=(h(uv*uRes+fract(uT))-.5)/200.;
float a=clamp(max(uVeil,max(col.r,max(col.g,col.b))),0.,1.);o=vec4(clamp(col,0.,1.),a);}`;

type Spark = number[];   // 21 son: SPARK_VS dagi tartibda
type Light = { t: number; x: number; y: number; c: V3; p: number; long: number };

export function runSalyut({ words, wish, count = false, loud, sound, onEnd }: Show): () => void {
  let start = performance.now();
  const box = document.createElement('div'), cv = document.createElement('canvas');
  box.className = 'salyut'; box.setAttribute('aria-hidden', 'true'); box.append(cv);
  const gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) { onEnd?.(); return () => { }; }
  const W = innerWidth, H = innerHeight, phone = W < 768;
  const hz = Math.round(H * (phone ? 0.15 : 0.17));      // hovuz balandligi
  const ground = H - hz, cy = H * (phone ? 0.35 : 0.33);
  const maxDpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5);
  const city: City = drawCity(W, Math.min(devicePixelRatio || 1, 2), H * (phone ? 0.26 : 0.3));
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';

  // ── Videokarta dasturlari ──
  const prog = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const sh = gl.createShader(k)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh); }
    gl.linkProgram(p); return p;
  };
  const P = { spark: prog(SPARK_VS, SPARK_FS), dust: prog(DUST_VS, DUST_FS), blur: prog(QUAD_VS, BLUR_FS), final: prog(QUAD_VS, FINAL_FS) };
  for (const p of Object.values(P)) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('salyut:', gl.getProgramInfoLog(p)); onEnd?.(); return () => { }; }
  const locs = new Map<string, WebGLUniformLocation | null>();
  const U = (p: WebGLProgram, k: keyof typeof P, n: string) => { const id = k + n; if (!locs.has(id)) locs.set(id, gl.getUniformLocation(p, n)); return locs.get(id)!; };
  const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  const target = (w: number, h: number) => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(); w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  type T = ReturnType<typeof target>;
  let scale = maxDpr, main: T, b1: T, b2: T, c1: T, c2: T;
  const sizes = () => {
    for (const x of [main, b1, b2, c1, c2]) if (x) { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); }
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    main = target(cv.width, cv.height); b1 = target(cv.width / 4, cv.height / 4); b2 = target(cv.width / 4, cv.height / 4); c1 = target(cv.width / 14, cv.height / 14); c2 = target(cv.width / 14, cv.height / 14);
  };
  main = b1 = b2 = c1 = c2 = undefined as unknown as T;
  sizes();
  const cityTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, cityTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, city.cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);

  // ── Salyut turlari. Butun tomosha oldindan jadvalga yoziladi ──
  const sparks: Spark[] = [], lights: Light[] = [], cues: (string | number)[][] = [];   // cues — ovoz yasash uchun: [tur, vaqt, joy 0..1, ...]
  let shells = 0;
  const S = Math.min(1.25, H / 820) * (phone ? 0.8 : 1), R0 = phone ? Math.min(W * 0.34, H * 0.19) : Math.min(W * 0.15, H * 0.26), dens = phone ? 0.6 : 1;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  /** mode: 0 oddiy, 1 oltin changli iz, 2 oxirida miltillab o'chadi; la — otilgan vaqti (odam saytga qaytsa, keyin otiladiganlari bekor) */
  const add = (la: number, t: number, x: number, y: number, z: number, v: V3, life: number, k: number, g: number, tail: number, w: number, a: V3, b: V3, mode = 0) => { sparks.push([x, y, z, t, v[0], v[1], v[2], life, k, g, tail, w, a[0], a[1], a[2], mode, b[0], b[1], b[2], Math.random(), la]); };
  const dirs = (n: number): V3[] => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r + rnd(-0.06, 0.06), y + rnd(-0.06, 0.06), Math.sin(a) * r]; });
  const light = (t: number, x: number, y: number, c: V3, p = 1, long = 1) => lights.push({ t, x, y: H - y, c, p, long });
  /** x0,y0 dan T soniyada x1,y1 ga yetadigan tezlik */
  const aim = (d: number, T: number, k: number, g = 0) => { const gt = g / k; return (d - gt * T) * k / (1 - Math.exp(-k * T)) + gt; };

  type Kind = 'peony' | 'chrys' | 'kamuro' | 'palm' | 'ring' | 'star' | 'cross' | 'flake';
  /** Tomdan otilgan raketa aynan `at` da x,y ga yetib ochiladi */
  const shell = (at: number, x: number, y: number, kind: Kind, a: V3, b: V3, size = 1) => {
    const T = 0.95 + (shells++ * 0.37 % 1) * 0.25, la = at - T, r0 = city.roofs[Math.floor(Math.random() * city.roofs.length)], x0 = x * 0.65 + r0[0] * 0.35, y0 = ground - city.h * 0.3;
    add(la, la, x0, y0, 0, [aim(x - x0, T, 0.5), aim(y - y0, T, 0.5, 260 * S), 0], T, 0.5, 260 * S, 0.42, 2.1, GOLD, AMBER, 1);
    const R = R0 * size;
    cues.push(['launch', la, x0 / W, T], ['burst', at, x / W, kind, size]);
    light(at, x, y, a, size, kind === 'kamuro' ? 2.4 : 1);
    const ball = (n: number, r: number, k: number, g: number, tail: number, w: number, l0: number, l1: number, c: V3, d: V3, m = 0) => { for (const [dx, dy, dz] of dirs(Math.round(n * dens * (0.6 + size * 0.4)))) { const v = r * k * rnd(0.93, 1.05); add(la, at, x, y, 0, [dx * v, dy * v, dz * v], rnd(l0, l1), k, g * S, tail, w, c, d, m); } };
    if (kind === 'peony') { ball(210, R, 1.9, 46, 0.3, 1.5, 1.5, 2.1, a, b, 2); ball(60, R * 0.42, 1.9, 40, 0.22, 1.4, 1.1, 1.5, b, SILVER); }
    else if (kind === 'chrys') { ball(230, R * 1.12, 1.6, 52, 0.62, 1.3, 1.9, 2.6, a, b); }
    else if (kind === 'kamuro') { ball(210, R * 1.3, 1.35, 88, 1.25, 1.35, 3, 4.3, GOLD, AMBER, 1); }
    else if (kind === 'palm') { for (let i = 0; i < 13; i++) { const q = i / 13 * TAU + rnd(-0.1, 0.1), up = rnd(-0.5, 0.35); for (let j = 0; j < 5; j++) { const v = R * 1.25 * 1.3 * rnd(0.9, 1.04); add(la, at, x, y, 0, [Math.cos(q) * v + rnd(-9, 9), (Math.sin(q) * 0.72 + up * 0.5) * v + rnd(-9, 9), Math.sin(q * 2) * v * 0.4], rnd(1.9, 2.6), 1.3, 84 * S, 0.85, 2, a, b, j ? 1 : 0); } } }
    else if (kind === 'ring') {
      const q = rnd(-0.6, 0.6), n = Math.round(92 * dens), v = R * 1.25 * 1.9;
      for (let i = 0; i < n; i++) { const u = i / n * TAU, ex = Math.cos(u), ey = Math.sin(u) * 0.34; add(la, at, x, y, 0, [(ex * Math.cos(q) - ey * Math.sin(q)) * v, (ex * Math.sin(q) + ey * Math.cos(q)) * v, Math.sin(u) * v * 0.9], rnd(1.6, 1.9), 1.9, 34 * S, 0.24, 1.8, b, b); }
      ball(130, R * 0.62, 1.9, 34, 0.3, 1.5, 1.5, 2, a, a, 2);
    } else if (kind === 'star') {
      // Koshindagi sakkiz qirrali yulduz: ikki kvadratning tashqi cheti, ichida kichigi
      for (const [r, n, c, off] of [[1.12, 176, a, 0], [0.6, 96, b, Math.PI / 8]] as [number, number, V3, number][]) for (let i = 0; i < Math.round(n * Math.max(dens, 0.75)); i++) {
        const m = Math.round(n * Math.max(dens, 0.75)), u = i / m * 16, e = Math.floor(u), f = u - e, pt = (j: number) => { const an = j * Math.PI / 8 - Math.PI / 2 + off, l = j % 2 ? 0.7654 : 1; return [Math.cos(an) * l, Math.sin(an) * l]; };
        const p0 = pt(e), p1 = pt(e + 1), v = R * r * 1.9; add(la, at, x, y, 0, [(p0[0] + (p1[0] - p0[0]) * f) * v, (p0[1] + (p1[1] - p0[1]) * f) * v, 0], rnd(1.9, 2.15), 1.9, 16 * S, 0.17, 1.8, c, c);
      }
      ball(34, R * 0.2, 1.9, 16, 0.12, 1.5, 1.5, 1.9, SILVER, a, 2);
    } else if (kind === 'flake') {
      const n = 26;
      for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) for (const sd of i > 15 ? [-1, 1] : [0]) {
        const q = j * TAU / 6 - Math.PI / 2, u = i <= 15 ? (i + 1) / 16 : (i - 15 > 5 ? 0.72 : 0.44), l = i <= 15 ? 0 : (((i - 16) % 5) + 1) / 5 * (i - 15 > 5 ? 0.26 : 0.32), v = R * 1.12 * 1.9;
        add(la, at, x, y, 0, [(Math.cos(q) * u + Math.cos(q + sd * 1.05) * l) * v, (Math.sin(q) * u + Math.sin(q + sd * 1.05) * l) * v, 0], rnd(1.8, 2.05), 1.9, 16 * S, 0.12, 1.7, a, b);
      }
    } else {
      // Krossett: har yulduz yo'lda to'rtga bo'linadi
      for (const [dx, dy, dz] of dirs(Math.round(22 * (phone ? 0.75 : 1)))) {
        const k = 1.5, v = R * 1.1 * k, T2 = 0.62, g = 40 * S; add(la, at, x, y, 0, [dx * v, dy * v, dz * v], T2 + 0.05, k, g, 0.4, 1.9, a, a);
        const e = (1 - Math.exp(-k * T2)) / k, z = dz * v * e, f = 1500 / (1500 + z), px = x + dx * v * e * f, py = y + ((dy * v - g / k) * e + g / k * T2) * f, q = Math.random();
        for (let i = 0; i < 4; i++) add(la, at + T2, px, py, z, [Math.cos((i + q) * Math.PI / 2) * R * 0.62, Math.sin((i + q) * Math.PI / 2) * R * 0.62, 0], rnd(0.95, 1.2), 1.8, 40 * S, 0.36, 1.5, b, b);
      }
    }
  };
  /** Madrasalar ustidan to'lqin bo'lib otiladigan kometalar */
  const fan = (t: number, dir: 1 | -1, n = phone ? 9 : 15, hh = 1, both = false) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.5, j = both ? Math.abs(u - 0.5) * 2 : dir > 0 ? u : 1 - u, x = W * (phone ? 0.08 + 0.84 * u : 0.14 + 0.72 * u), at = t + j * 0.85, c = i % 3 === 0 ? AQUA : i % 3 === 1 ? GOLD : VIOLET;
      const vy = -H * 0.62 * hh * (1 - Math.abs(u - 0.5) * 0.35), vx = (u - 0.5) * W * (phone ? 0.5 : 0.36);
      for (let q = 0; q < 5; q++) add(at, at, x, ground - city.h * 0.32, 0, [vx + rnd(-14, 14), vy * rnd(0.86, 1.02), 0], rnd(1.1, 1.5), 1.15, 150 * S, 0.5, q ? 1.2 : 2.4, c, c === GOLD ? AMBER : c, q ? 1 : 0);
      cues.push(['comet', at, x / W, 0.7]);
      if (i % 4 === 0) light(at, x, ground - city.h * 0.5, c, 0.35);
    }
  };
  const cometAt = (t: number, i: number, c: V3) => { const r = city.roofs[i % city.roofs.length]; for (let q = 0; q < 7; q++) add(t, t, r[0], ground - r[1], 0, [rnd(-16, 16), -H * 0.55 * rnd(0.85, 1.03), 0], rnd(1, 1.4), 1.2, 150 * S, 0.5, q ? 1.2 : 2.5, c, c, q ? 1 : 0); light(t, r[0], ground - r[1], c, 0.4); cues.push(['comet', t, r[0] / W, 1]); };

  // Joylar: yozuv o'qilsin — keng ekranda yonlarda, telefonda tepada va pastda
  const spot = (i: number): [number, number] => phone
    ? [W * [0.27, 0.74, 0.5, 0.2, 0.8, 0.48][i % 6], H * [0.15, 0.6, 0.13, 0.58, 0.17, 0.62][i % 6]]
    : [W * [0.13, 0.87, 0.17, 0.83, 0.1, 0.9][i % 6], H * [0.25, 0.27, 0.48, 0.47, 0.36, 0.34][i % 6]];
  /** Asosiy qism (yozuv turganda) va final; yozuv sochiladigan vaqtni qaytaradi */
  const party = (t0: number): number => {
    const seq: [number, number, Kind, V3, V3, number][] = [
      [0.9, 0, 'chrys', VIOLET, ROSE, 1], [0.9, 1, 'chrys', VIOLET, ROSE, 1], [1.9, 2, 'cross', AQUA, SILVER, 0.9], [2.3, 3, 'cross', AQUA, SILVER, 0.9],
      [3.2, 4, 'star', GOLD, AQUA, 1], [3.2, 5, 'star', GOLD, AQUA, 1], [4.3, 0, 'palm', GOLD, AMBER, 1.05], [4.7, 1, 'palm', GOLD, AMBER, 1.05], [5.5, 2, 'flake', SILVER, AQUA, 0.95], [5.5, 3, 'flake', SILVER, AQUA, 0.95], [6.3, 4, 'ring', ROSE, GOLD, 1], [6.6, 5, 'ring', GREEN, GOLD, 1]];
    for (const [t, i, k, a, b, z] of seq) shell(t0 + t, ...spot(i), k, a, b, z);
    fan(t0 + 1.3, 1); fan(t0 + 4.9, -1);
    const f = t0 + 7.3, g = phone ? 1.05 : 1.35;
    fan(f - 0.1, 1, undefined, 1.15, true);
    shell(f + 0.5, W * 0.5, H * 0.34, 'star', GOLD, AQUA, phone ? 1.2 : 1.12);
    shell(f + 1.3, W * 0.24, H * 0.25, 'peony', VIOLET, AQUA, g); shell(f + 1.45, W * 0.76, H * 0.25, 'peony', ROSE, GOLD, g);
    shell(f + 2.05, W * 0.5, H * 0.2, 'ring', AQUA, SILVER, g);
    fan(f + 1.9, 1, undefined, 1.25, true);
    for (const [i, x, y] of [[0, 0.5, 0.24], [1, 0.22, 0.29], [2, 0.78, 0.29], [3, 0.36, 0.2], [4, 0.64, 0.2]]) shell(f + 2.9 + i * 0.17, W * x, H * y, 'kamuro', GOLD, AMBER, i ? g * 0.92 : g * 1.15);
    return f;
  };

  // ── Yozuv ──
  const digits = phone ? Math.min(W * 0.86 / 2.5, H * 0.2) : Math.min(H * 0.33, W * 0.17);   // to'rt xonali yozuv harfi balandligi
  type Pt = [number, number, number, number?, number?, number?];   // x, y, chet; r, g, b — o'z rangi (logotip)
  const dotGap = Math.max(phone ? 1.9 : 2.3, digits / 74);
  /** Chizilgan shaklni zarralarga aylantiradi: chetlari zich, ichi yengil yoyilgan */
  const stamp = (cw: number, chh: number, ox: number, oy: number, gap: number, draw: (g: CanvasRenderingContext2D) => void, own = false): Pt[] => {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
    c.width = cw = Math.ceil(cw); c.height = chh = Math.ceil(chh); draw(g);
    const d = g.getImageData(0, 0, cw, chh).data, at = (x: number, y: number) => ((y | 0) * cw + (x | 0)) * 4, on = (x: number, y: number) => x >= 0 && y >= 0 && x < cw && y < chh && d[at(x, y) + 3] > 128;
    const out: Pt[] = [], e = gap * 1.05, lin = (v: number) => Math.pow(v / 255, 2.2);
    for (let y = 0; y < chh; y += gap) for (let x = 0; x < cw; x += gap) {
      if (!on(x, y)) continue;
      if (own) { const k = at(x, y); out.push([ox + x, oy + y, 1, lin(d[k]), lin(d[k + 1]), lin(d[k + 2])]); continue; }
      const edge = !on(x - e, y) || !on(x + e, y) || !on(x, y - e) || !on(x, y + e);
      if (edge) out.push([ox + x, oy + y, 1]); else if (Math.sin(x * 12.99 + y * 78.23) * 43758.5 % 1 > -0.35) out.push([ox + x + Math.sin(y * 9.1 + x) * gap * 0.4, oy + y + Math.cos(x * 7.3 + y) * gap * 0.4, 0]);
    }
    return out;
  };
  const text = (ch: string, size: number, x: number, y: number, wide: number, gap = dotGap) => {
    const cw = Math.ceil(size * wide), chh = Math.ceil(size * 1.2);
    return stamp(cw, chh, x - cw / 2, y - chh / 2, gap, g => { g.font = `800 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, cw / 2, chh / 2 + size * 0.04); });
  };
  /** Har harf alohida katakda: "2026" → "2027" da faqat oxirgi raqam o'zgaradi */
  const glyphs = (txt: string, tick: number): Pt[][] => {
    const year = txt.length > 2, size = year ? digits : digits * (phone ? 1.35 : 1.15), adv = size * 0.64;
    const cells = (year ? [...txt] : [txt]).map((ch, i, all) => text(ch, size, W / 2 + (i - (all.length - 1) / 2) * adv, cy, year ? 0.9 : 1.5));
    // Sanoq soati: 60 chiziq, har soniyada oltitasi so'nadi
    if (tick) { const ring: Pt[] = [], r = size * 0.86; for (let i = 0; i < tick * 6; i++) { const a = -Math.PI / 2 - i / 60 * TAU, big = i % 5 === 0; for (let q = 0; q < (big ? 9 : 5); q++) for (const o of big ? [-1, 0, 1] : [0]) ring.push([W / 2 + Math.cos(a) * (r + q * dotGap * 1.1) - Math.sin(a) * o * dotGap, cy + Math.sin(a) * (r + q * dotGap * 1.1) + Math.cos(a) * o * dotGap, 1]); } cells.push(ring); }
    return cells;
  };
  // Birinchi yozuv changi ekrandagi resurs kartochkalaridan ko'tariladi
  const from: [number, number][] = [...document.querySelectorAll('.card-logo-wrap,.t-logo,.rc')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.top > 0 && r.bottom < H).slice(0, 60).map(r => [r.left + Math.min(22, r.width / 2), r.top + r.height / 2]);
  if (from.length < 6) for (let i = 0; i < 24; i++) from.push([W * (i + 0.5) / 24, ground - city.h * 0.2]);
  let cells: Pt[][] = [], dustN = 0, wordAt = 0, wordDur = 1, dustCy = cy, dustSz = digits, dustGap = dotGap;
  const dustBuf = gl.createBuffer(), dustVao = gl.createVertexArray();
  gl.bindVertexArray(dustVao); gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
  for (const [i, n, o] of [[0, 4, 0], [1, 4, 16], [2, 1, 32], [3, 4, 36]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); }
  const setWord = (next: Pt[][], at: number, dur: number) => {
    const all = cells.flat(), same = cells.length === next.length, data: number[] = [];
    next.forEach((cell, ci) => {
      const old = same ? cells[ci] : all, still = same && old.length === cell.length && old.every((p, i) => p[0] === cell[i][0] && p[1] === cell[i][1]);
      cell.forEach((p, i) => { const o = still ? p : old.length ? old[Math.floor(Math.random() * old.length)] : from[i % from.length]; data.push(o[0], o[1], p[0], p[1], Math.random(), Math.random(), Math.random(), Math.random(), p[2], p[3] ?? 0, p[4] ?? 0, p[5] ?? 0, p[3] === undefined ? 0 : 1); });
    });
    cells = next; dustN = data.length / 13; wordAt = at; wordDur = dur;
    gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  };

  // ── Jadval (soniya) ──
  const N = words.length, plan: { t: number; w: string; tick: number; dur: number }[] = [];
  let turn: number, fall: number;       // turn — "2027" paydo bo'ladigan payt
  if (count) {
    turn = N - 1;
    words.forEach((w, i) => plan.push({ t: i, w, tick: i < turn ? turn - i : 0, dur: i ? (i < turn ? 0.55 : 1) : 0.7 }));
    for (let i = 1; i < turn; i++) { cometAt(i, i % 2 ? 0 : city.roofs.length - 1, i > turn - 4 ? GOLD : AQUA); if (i > turn - 4) cometAt(i, i % 2 ? city.roofs.length - 1 : 0, GOLD); }
    shell(turn + 0.02, W * 0.5, cy, 'chrys', GOLD, ROSE, phone ? 1.7 : 2); shell(turn + 0.1, ...spot(0), 'peony', VIOLET, AQUA, 1.25); shell(turn + 0.1, ...spot(1), 'peony', AQUA, ROSE, 1.25);
    fan(turn, 1, undefined, 1.2, true); fall = party(turn + 0.9);
  } else {
    turn = 5; plan.push({ t: 0.9, w: '2026', tick: 0, dur: 1.9 }, { t: turn, w: words[N - 1], tick: 0, dur: 1.25 });
    fan(2.6, 1); fan(3.5, -1);
    shell(turn, W / 2 + digits * 0.96, cy, 'peony', GOLD, AMBER, phone ? 0.75 : 0.7);   // oxirgi "6" ga tegib, uni "7" ga aylantiradi
    fall = party(turn + 0.5);
  }

  // ── Yakun: oltin yomg'ir uchqunlari eLink logotipiga yig'iladi, so'ng logotip saytning o'z logotipi ustiga uchib qo'nadi ──
  const L = Math.min(digits * (phone ? 1.15 : 0.95), 210), lx = W / 2, ly = H * (phone ? 0.34 : 0.33), logoAt = fall + 4.1, flyAt = logoAt + 3.3, FLY = 1;
  const mark = new Image(); mark.src = '/images/eLink_Logo.png'; mark.alt = ''; mark.className = 'salyut-logo'; mark.style.width = mark.style.height = `${L}px`;
  const home = [...document.querySelectorAll<HTMLImageElement>('img[src*="eLink_Logo"]')].map(e => e.getBoundingClientRect()).find(q => q.width > 8 && q.left >= 0 && q.right <= W && q.top >= 0 && q.bottom < H * 0.4);
  const hx = home ? home.left + home.width / 2 : lx, hy = home ? home.top + home.height / 2 : ly;
  light(logoAt + 1.35, lx, ly, VIOLET, 1.1, 1.8);
  if (home) for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, v = rnd(90, 210); add(flyAt, flyAt + FLY * 0.96, hx, hy, 0, [Math.cos(a) * v, Math.sin(a) * v, 0], rnd(0.6, 1), 2.4, 60, 0.16, 1.7, i % 3 ? VIOLET : ROSE, i % 2 ? GOLD : ROSE); }
  cues.push(...plan.map(q => [q.tick ? 'tick' : 'word', q.t, 0.5, q.dur]), ['logo', logoAt, 0.5, 1.7], ['fly', flyAt, 0.5, FLY], ['land', flyAt + FLY, hx / W]);
  (window as unknown as { __salyutCues?: (c: unknown) => void }).__salyutCues?.(cues);
  const setLogo = () => {
    if (!mark.complete || !mark.naturalWidth) return;      // rasm yuklanmagan bo'lsa — logotipsiz tugaydi
    from.length = 0; for (let i = 0; i < 400; i++) { const a = rnd(0, TAU), q = Math.sqrt(Math.random()); from.push([lx + Math.cos(a) * q * W * 0.44, H * 0.34 + Math.sin(a) * q * H * 0.27]); }
    const gap = Math.max(phone ? 1.5 : 1.9, L / 92), ts = L * 0.5, ty = ly + L * 0.82;
    cells = []; dustCy = ty; dustSz = ts; dustGap = gap; dustF = home ? flyAt : endAt - 1.6;
    setWord([stamp(L, L, lx - L / 2, ly - L / 2, gap, g => g.drawImage(mark, 0, 0, L, L), true), text('eLink', ts, lx, ty, 3.4, Math.max(1.5, ts / 52))], logoAt, 1.7);
    logo = true;
  };
  let endAt = flyAt + 2.1, dustF = fall, logo = false, cut = 1e9, calm = false, veil = 0, done = false, raf = 0, last = 0, slow = 0, said = false;
  sparks.sort((a, b) => a[3] - b[3]);
  const births = Float32Array.from(sparks, x => x[3]), sparkBuf = gl.createBuffer(), sparkVao = gl.createVertexArray();
  gl.bindVertexArray(sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sparks.flat()), gl.STATIC_DRAW);
  for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  const quad = gl.createVertexArray();

  // Tabrik — oddiy matn: har qanday ekranda tiniq
  const p = document.createElement('p'); p.className = 'salyut-wish'; p.style.top = `${Math.round(cy + digits * (phone ? 0.62 : 0.6))}px`;
  wish.split(' ').forEach((w, i) => { const o = document.createElement('span'), n = document.createElement('i'); n.textContent = w; n.style.transitionDelay = `${i * 0.09}s`; o.append(n); p.append(o, ' '); });
  box.append(p, mark); document.body.append(box);
  // Ovoz: brauzer o'zidan-o'zi ovoz chiqarishga qo'ymaydi, shuning uchun o'zi boshlangan tomoshada kichik tugma bor
  const skip = count ? Math.max(0, 10 - (words.length - 1)) : 0;   // kech boshlangan sanoq: yozuvning kerakli joyidan
  let au = loud, synced = 0;
  const chip = document.createElement('button');
  const label = () => { const on = !!au && !au.paused; chip.textContent = sound![on ? 1 : 0]; chip.classList.toggle('on', on); };
  if (sound) {
    chip.type = 'button'; chip.className = 'salyut-snd'; chip.tabIndex = -1; box.append(chip); label();
    chip.addEventListener('click', () => {
      if (au && !au.paused) { au.pause(); label(); return; }
      au ??= new Audio(track(count)); synced = 0; au.currentTime = Math.max(0, (performance.now() - start) / 1000 + skip);
      au.play().then(label, label);
    });
    au?.addEventListener('playing', label, { once: true });
  }
  /** Ovoz tasvirga ergashadi; odam saytga qaytsa, tomosha bilan birga so'nadi */
  const listen = (t: number, dt: number) => {
    if (!au || au.paused) return;
    if (calm) { au.volume = Math.max(0, au.volume - dt * 1.6); if (!au.volume) au.pause(); return; }
    if (t - synced > 1.5 && au.readyState > 2 && Math.abs(au.currentTime - t - skip) > 0.09) { synced = t; au.currentTime = t + skip + 0.03; }
  };
  /** Chang yig'ilgach haqiqiy logotip tiniqlashadi, keyin yoy chizib sayt sarlavhasidagi o'rniga boradi */
  let gone = 0;
  const placeLogo = (t: number) => {
    if (calm && !gone) gone = t;
    const u = Math.min(1, Math.max(0, (t - flyAt) / FLY)), e = home ? (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2) : 0, z = home ? 1 + (home.width / L - 1) * e : 1;
    const pop = 1 + 0.06 * Math.exp(-Math.pow((t - logoAt - 1.65) * 5, 2));
    const o = Math.min(1, Math.max(0, (t - logoAt - 1.15) / 0.5)) * (gone ? Math.max(0, 1 - (t - gone) * 5) : home ? Math.min(1, Math.max(0, (flyAt + FLY + 0.25 - t) * 5)) : Math.min(1, Math.max(0, (endAt - 1.2 - t) * 2)));
    mark.style.opacity = String(o);
    mark.style.transform = `translate(${lx + (hx - lx) * e - L / 2}px,${ly + (hy - ly) * e + Math.sin(Math.PI * e) * H * 0.07 - L / 2}px) scale(${z * pop}) rotate(${-Math.sin(Math.PI * e) * 14}deg)`;
  };

  const shrink = (s: T, d: T) => {
    gl.useProgram(P.blur); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U(P.blur, 'blur', 'uS'), 0); gl.uniform1f(U(P.blur, 'blur', 'uBox'), 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform2f(U(P.blur, 'blur', 'uD'), 0.25 / d.w, 0.25 / d.h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.uniform1f(U(P.blur, 'blur', 'uBox'), 0);
  };
  const blur = (src: T, a: T, b: T, r: number) => {
    gl.useProgram(P.blur); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U(P.blur, 'blur', 'uS'), 0);
    for (const [s, d, x, y] of [[src, a, r, 0], [a, b, 0, r]] as [T, T, number, number][]) { gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform2f(U(P.blur, 'blur', 'uD'), x / d.w, y / d.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
  const lp = new Float32Array(18), lc = new Float32Array(18);

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now(), t = (now - start) / 1000, ms = now - last, dt = Math.min(0.1, ms / 1000); last = now;
    // Qurilma ulgurmasa aniqlik pasayadi, harakat vaqti o'zgarmaydi
    if (ms > 27 && ms < 500) { if (++slow > 18 && scale > 0.6) { scale = Math.max(0.6, scale * 0.75); slow = 0; sizes(); } } else if (slow > 0) slow -= 0.4;
    while (plan.length && t >= plan[0].t && fall > plan[0].t) { const x = plan.shift()!; if (!plan.length || plan[0].t > t) setWord(glyphs(x.w, x.tick), x.t, x.dur); }
    if (calm && cut > 1e8) cut = t;
    // Yarim tunda odam sahifani surib yursa ham "2027" ko'rinib ulguradi; boshqa payt yozuv darhol sochiladi
    if (calm) { const f = Math.max(cut, count ? turn + 1.8 : 0); if (f < fall) { fall = dustF = f; } dustF = Math.min(dustF, Math.max(cut, fall)); endAt = Math.min(endAt, Math.max(cut, fall) + 3); }
    if (!logo && !calm && t >= logoAt && t < flyAt - 1) setLogo();
    if (logo) placeLogo(t);
    listen(t, dt);
    if (calm || t > flyAt) chip.classList.add('off');
    if (t >= endAt) { stop(); return; }
    if (!said && t > turn + 1.1 && t < fall) { said = true; p.classList.add('on'); }
    if (said && t > fall - 0.35) p.classList.remove('on');
    const goal = calm || t > flyAt + 0.1 ? 0 : 1; veil += (goal - veil) * (1 - Math.exp(-dt * (calm ? 7 : 3.4)));

    // 1. Uchqunlar va yozuv
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.fb); gl.viewport(0, 0, main.w, main.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    let i0 = 0, i1 = births.length; while (i0 < i1 && births[i0] < t - 4.5) i0++; { let e = i0; while (e < i1 && births[e] <= t) e++; i1 = e; }
    if (i1 > i0) {
      gl.useProgram(P.spark); gl.bindVertexArray(sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
      for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i, i < 5 ? 4 : 1, gl.FLOAT, false, 84, i0 * 84 + i * 16);
      gl.uniform2f(U(P.spark, 'spark', 'uRes'), W, H); gl.uniform1f(U(P.spark, 'spark', 'uT'), t); gl.uniform1f(U(P.spark, 'spark', 'uCut'), cut); gl.uniform1f(U(P.spark, 'spark', 'uMin'), 0.62 / scale);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 16, i1 - i0);
    }
    if (dustN && t < dustF + 4) {
      gl.useProgram(P.dust); gl.bindVertexArray(dustVao); const u = (n: string, v: number) => gl.uniform1f(U(P.dust, 'dust', n), v);
      gl.uniform2f(U(P.dust, 'dust', 'uRes'), W, H); u('uT', t); u('uW', wordAt); u('uDur', wordDur); u('uF', dustF); u('uPx', dustGap * 1.12 * scale); u('uAmp', digits * (count ? 0.5 : 0.8)); u('uCy', dustCy); u('uSz', dustSz);
      gl.drawArrays(gl.POINTS, 0, dustN);
    }
    gl.disable(gl.BLEND);
    // 2. Nur
    shrink(main, b2); blur(b2, b1, b2, 1); shrink(b2, c2); blur(c2, c1, c2, 1); blur(c2, c1, c2, 1.7);
    // 3. Sahna
    const act = lights.filter(l => l.t <= t && t - l.t < 2.6 * l.long && l.t < cut + 1).map(l => ({ l, i: l.p * Math.min(1, (t - l.t) * 14) * Math.exp(-(t - l.t) * 1.9 / l.long) })).sort((a, b) => b.i - a.i).slice(0, 6);
    lp.fill(0); act.forEach(({ l, i }, k) => { lp.set([l.x, l.y, i], k * 3); lc.set(l.c, k * 3); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.final); gl.bindVertexArray(quad);
    [main.tex, b2.tex, c2.tex, cityTex].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(U(P.final, 'final', ['uP', 'uB', 'uC', 'uCity'][i]), i); });
    const u = (n: string, v: number) => gl.uniform1f(U(P.final, 'final', n), v);
    gl.uniform2f(U(P.final, 'final', 'uRes'), W, H); u('uT', t); u('uVeil', veil); u('uHz', hz); u('uCh', city.h); u('uLamp', Math.min(1, Math.max(0, (t - 0.35) / 1.5)));
    u('uFlash', count && t > turn && !calm ? 0.75 * Math.exp(-(t - turn) * 5) : 0);
    gl.uniform3fv(U(P.final, 'final', 'uL'), lp); gl.uniform3fv(U(P.final, 'final', 'uLC'), lc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let hid = 0;
  const busyUser = (e: Event) => { if (e.target !== chip && performance.now() - start > 400) calm = true; };
  const vis = () => {
    cancelAnimationFrame(raf); if (done) return;
    if (document.hidden) { hid = performance.now(); au?.pause(); if (sound) label(); }
    else { if (hid && !count) start += performance.now() - hid; hid = 0; last = performance.now(); raf = requestAnimationFrame(frame); }   // sanoq soat bilan yuradi, oddiysi kutib turadi
  };
  const EV = ['pointerdown', 'wheel', 'touchmove', 'keydown'];
  const turned = () => { if (innerWidth !== W) stop(); };   // ekran aylantirildi: o'lchamlar mos kelmaydi
  for (const e of EV) addEventListener(e, busyUser, { passive: true });
  addEventListener('resize', turned); document.addEventListener('visibilitychange', vis); cv.addEventListener('webglcontextlost', stop);
  function stop() {
    if (done) return; done = true;
    cancelAnimationFrame(raf); box.remove(); au?.pause();
    for (const e of EV) removeEventListener(e, busyUser);
    removeEventListener('resize', turned); document.removeEventListener('visibilitychange', vis);
    gl!.getExtension('WEBGL_lose_context')?.loseContext();
    onEnd?.();
  }
  last = performance.now(); raf = requestAnimationFrame(frame);
  return stop;
}
