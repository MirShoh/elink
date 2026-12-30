"""Salyut ovozi: tomosha voqealari (capture.mjs cues) bo'yicha stereo yozuv. python tools/salyut/sound.py <papka> <portlash.wav ...>
Portlash tanasi — haqiqiy yozuvlar (CC0 / Mixkit), hushtak, chirsillash, qo'ng'iroqcha va fon — shu yerda hisoblanadi."""
import json, sys, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR = 48000
out = Path(sys.argv[1]); rng = np.random.default_rng(2027)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); return x / np.abs(x).max()
BOOMS = [load(p) for p in sys.argv[2:]]
def filt(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(n, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
N = lambda s: int(s * SR)
T = lambda s: np.arange(N(s)) / SR
noise = lambda s: rng.standard_normal(N(s))
def speed(x, k):                       # balandlik va uzunlik birga o'zgaradi
    return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)

class Mix:
    def __init__(s, dur): s.dry = np.zeros((N(dur), 2)); s.wet = np.zeros((N(dur), 2))
    def add(s, t, x, g=1., pan=.5, wet=.3):
        i = N(t)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, len(s.dry) - i)]
        if not len(x): return
        p = .5 + (pan - .5) * .7; st = x[:, None] * [np.cos(p * np.pi / 2), np.sin(p * np.pi / 2)] * g if x.ndim == 1 else x * g
        s.dry[i:i + len(x)] += st; s.wet[i:i + len(x)] += st * wet

def crack(size):                       # portlashning o'tkir boshi va havo guvillashi
    t = T(1.1); n = noise(1.1)
    a = filt(n, 90, 3800) * np.exp(-t * 34) * 1.1; b = filt(n, 40, 420) * np.exp(-t * 5.5) * 1.5
    x = (a + b) * np.minimum(1, t / .0012); return np.tanh(x * 1.5) * (.7 + .3 * size)
def boom(size):
    b = BOOMS[rng.integers(len(BOOMS))]; e = np.convolve(np.abs(b), np.ones(480) / 480, 'same'); k = max(0, int(np.argmax(e > e.max() * .7)) - 200)
    x = speed(b[k:], rng.uniform(1.15, 1.6) / (.6 + .4 * size)); t = np.arange(len(x)) / SR
    return x * np.minimum(1, t / .003) * np.exp(-t * 1.5)
def crackle(dur, rate, lo=1800):       # chirsillash: tasodifiy mayda uchqunlar, tobora siyraklashadi
    x = np.zeros((N(dur) + 900, 2))
    for u in rng.uniform(0, 1, int(rate * dur)) ** 1.35:
        n = int(rng.uniform(60, 420)); g = rng.lognormal(-1.6, .75) * (1 - u) ** .7 * min(1, u * 9 + .15); p = rng.uniform(.1, .9); i = int(u * N(dur))
        x[i:i + n] += (rng.standard_normal(n) * np.exp(-np.arange(n) / n * 5))[:, None] * [np.cos(p * 1.57), np.sin(p * 1.57)] * g
    return filt(x, lo, 11000)
def rise(dur, whistle):                # raketa: otilish zarbi, shovqinli iz, ayrimlarida hushtak
    t = T(dur); n = noise(dur); u = t / dur
    x = (filt(n, 700, 2600) * (1 - u) + filt(n, 2200, 7000) * u) * (1 - u) ** .8 * np.minimum(1, t / .03) * .07
    k = N(.16); x[:k] += filt(noise(.16), 45, 260) * np.exp(-T(.16) * 26) * .8
    if whistle: f = 950 + 1500 * u ** .7 + 28 * np.sin(2 * np.pi * 17 * t); x += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** 1.5 * .03
    return x
def bell(f, dur=2.6, soft=1.):
    t = T(dur); return sum(a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * d) for m, a, d in ((1, 1, 1.9), (2.0, .35, 3.4), (3.01, .16 * soft, 6), (4.98, .08 * soft, 11))) * np.minimum(1, t / .002)
D5 = 587.33; PENTA = [D5 * 2 ** (k / 12) for k in (0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24)]
def gather(m, t, dur, g=1.):           # chang yig'ilishi: tezlashib boradigan mayda qo'ng'iroqchalar, oxirida akkord
    for u in np.sort(rng.uniform(0, 1, int(26 * dur)) ** .62):
        m.add(t + u * dur, bell(PENTA[min(10, int(u * 7 + rng.integers(0, 4)))] * 2, .7), g * .022 * (.4 + u), rng.uniform(.15, .85), .9)
def chord(m, t, g=1.):
    for i, k in enumerate((-12, 0, 4, 7, 11, 14)): m.add(t + i * .035, bell(D5 * 2 ** (k / 12), 3.6, .6), g * .085, .3 + i * .08, .9)
def pad(m, seq, g):                    # sokin fon akkordlari
    for (t0, t1, notes) in seq:
        d = t1 - t0 + 1.6; t = T(d); env = np.minimum(1, t / 1.4) * np.minimum(1, (d - t) / 1.6); x = np.zeros((len(t), 2))
        for n in notes:
            f = 440 * 2 ** ((n - 69) / 12)
            for det, p in ((-.0022, .2), (.0019, .8), (0, .5)):
                s = sum(np.sin(2 * np.pi * f * (1 + det) * h * t + rng.uniform(0, 6)) / h ** 1.7 for h in range(1, 7)); x += s[:, None] * [np.cos(p * 1.57), np.sin(p * 1.57)]
        m.add(t0, filt(x, 90, 2400) * env[:, None], g / len(notes), .5, .5)

def build(name):
    cues = sorted(json.loads((out / f'{name}.json').read_text()), key=lambda c: c[1]); cnt = name == 'count'
    at = {c[0]: c[1] for c in cues}; end = at['land'] + 3.4; m = Mix(end + .5); turn = max(c[1] for c in cues if c[0] == 'word')
    nl = 0
    for c in cues:
        k, t, x = c[0], c[1], c[2]
        if k == 'launch': nl += 1; m.add(t, rise(c[3], nl % 3 == 1), .75, x, .35)
        elif k == 'comet': d = .7; tt = T(d); m.add(t, filt(noise(d), 1400, 6500) * np.exp(-tt * 6) * np.minimum(1, tt / .02), .012 + .016 * c[3], x, .4)
        elif k == 'burst':
            kind, z = c[3], c[4]; late = rng.uniform(.0, .02); far = rng.uniform(.75, 1.)
            m.add(t + late, crack(z), .85 * far * z, x, .16); m.add(t + late, boom(z), .6 * far * z, x, .08)
            m.add(t + .19 + rng.uniform(0, .1), filt(crack(z), None, 900), .14 * z, 1 - x, .3)      # shahar aks-sadosi
            if kind == 'kamuro': m.add(t + .35, crackle(3.6, 150), .30, x, .3)
            elif kind in ('peony', 'chrys'): m.add(t + .55, crackle(1.5, 95), .30 * z, x, .3)
            elif kind == 'cross':
                for q in np.linspace(.6, .74, 9): m.add(t + q, filt(crack(.4), 260)[:N(.2)], .13, np.clip(x + rng.uniform(-.2, .2), 0, 1), .5)
            else: m.add(t + .4, crackle(1.3, 55, 2600), .22, x, .4)
        elif k == 'tick':
            b = boom(1.); last = t >= turn - 3; m.add(t, b[:N(.9)] * np.exp(-T(.9) * 3)[:len(b[:N(.9)])], .5 if last else .34, .5, .25)
            m.add(t, bell(D5 * (2 if last else 1), .9), .12 if last else .08, .5, .8); m.add(t, filt(noise(.03), 2500) * np.exp(-T(.03) * 160), .16, .5, .3)
        elif k == 'word' and c[3] > 1.1: gather(m, t, c[3] * .85); chord(m, t + c[3] * .82, .8 if t < turn else 1.)
        elif k == 'word': chord(m, t + .25, 1.1)
        elif k == 'logo': gather(m, t, 1.6, 1.25); chord(m, t + 1.62, 1.35)
        elif k == 'fly': d = 1.05; tt = T(d); u = tt / d; w = filt(noise(d), 350, 1500) * (1 - u) + filt(noise(d), 900, 5200) * u; m.add(t, w * np.sin(np.pi * u ** 1.5) ** 1.6, .06, .4, .5)
        elif k == 'land':
            for i, q in enumerate((9, 14, 21)): m.add(t + i * .075, bell(D5 * 2 ** (q / 12), 2.4), .15, x, .8)
            m.add(t, crackle(.8, 60, 3000), .16, x, .5)
    if cnt:
        d = 3.; u = T(d) / d; m.add(turn - d, (filt(noise(d), 300, 1400) * (1 - u) + filt(noise(d), 1500, 8000) * u) * u ** 2.4, .2, .5, .3)
    A, B, C, E = (50, 57, 62, 66, 69), (47, 59, 62, 66, 69), (43, 55, 62, 66, 71), (45, 57, 61, 64, 71)
    p, f = turn, at['logo']; q = (f + 1.6 - p) / 4
    pad(m, [(0, p, (50, 57, 62, 64, 69)), (p, p + q, A), (p + q, p + 2 * q, B), (p + 2 * q, p + 3 * q, C), (p + 3 * q, f + 1.6, E), (f + 1.6, end - 1, (38, 50, 57, 62, 66, 73))], .016)
    t = T(2.6); ir = rng.standard_normal((len(t), 2)) * np.exp(-t * 2.7)[:, None]; ir = filt(ir, 160, 3600); ir /= np.sqrt((ir ** 2).sum(0))
    x = m.dry + np.stack([fftconvolve(m.wet[:, i], ir[:, i])[:len(m.dry)] for i in (0, 1)], 1) * .5
    x = filt(x, 32); x = np.tanh(x * 1.5 / np.quantile(np.abs(x), .9995)) * .9; x[-N(1.2):] *= np.linspace(1, 0, N(1.2))[:, None] ** 1.5; x[:N(.02)] *= np.linspace(0, 1, N(.02))[:, None]
    wav = out / f'{name}.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'acompressor=threshold=-14dB:ratio=1.8:attack=25:release=180:makeup=1.6,alimiter=limit=0.8:attack=2:release=60:level=false', '-ar', str(SR), '-c:a', 'pcm_s24le', str(wav)], input=x.tobytes(), check=True)
    print(name, round(len(x) / SR, 2), 's')
for n in ('eve', 'count'): build(n)
