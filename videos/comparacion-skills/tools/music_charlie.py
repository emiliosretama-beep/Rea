# V3 score written in code (charlie947 title-sequence-3d review rule: "a low bed, a hit on each new shot, a lift on the last line").
# Warm sunset pad in D major / B minor, soft pulse, a hit when each country title lands, a rising lift into Portugal, fade with the picture.
import numpy as np, wave, sys
SR = 44100; DUR = 40.0; N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(3)
def note(m): return 440.0 * 2 ** ((m - 69) / 12)
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
L = np.zeros(N); R = np.zeros(N)
# 1) low bed: chord pad, 8 s per chord (one per country), slow detuned saws softened
chords = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61], [50, 57, 62, 69]]  # D, Bm, G, A, D(add)
for ci, ch in enumerate(chords):
    a, b = ci * 8.0 - 0.6, ci * 8.0 + 8.6
    env = smooth(a, a + 1.2, t) * (1 - smooth(b - 1.2, b, t))
    for k, m in enumerate(ch):
        f = note(m)
        for det, pan in ((-0.12, 0.3), (0.12, 0.7)):
            ph = 2 * np.pi * (f + det) * t
            w = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * env * (0.05 if k else 0.075)
            L += w * (1 - pan); R += w * pan
# sub bass root, soft
for ci, ch in enumerate(chords):
    a, b = ci * 8.0 - 0.3, ci * 8.0 + 8.3
    env = smooth(a, a + 0.8, t) * (1 - smooth(b - 0.8, b, t))
    s = 0.11 * np.sin(2 * np.pi * note(ch[0] - 12) * t) * env; L += s; R += s
# 2) gentle pulse (8ths, 90 bpm feel) on the chord fifth, plucky
step = 60 / 90 / 2
for i in range(int(DUR / step)):
    st = i * step; ci = min(4, int(st // 8)); m = chords[ci][[1, 2, 3, 2][i % 4]] + 12
    n = int(0.5 * SR); i0 = int(st * SR); n = min(n, N - i0)
    tt = np.arange(n) / SR; p = 0.035 * np.sin(2 * np.pi * note(m) * tt) * np.exp(-tt * 7) * (0.6 + 0.4 * (i % 2 == 0))
    pan = 0.35 if i % 2 else 0.65; L[i0:i0 + n] += p * (1 - pan); R[i0:i0 + n] += p * pan
# 3) hit on each new title: low boom + soft noise burst
for st in [0.9, 9.4, 17.4, 25.4, 31.9]:
    n = int(1.6 * SR); i0 = int(st * SR); tt = np.arange(n) / SR
    boom = 0.32 * np.sin(2 * np.pi * (70 * np.exp(-tt * 6) + 38) * tt) * np.exp(-tt * 3.2)
    nz = rng.standard_normal(n); y = np.empty(n); s = 0.0
    for k in range(n): s += 0.08 * (nz[k] - s); y[k] = s
    hit = boom + 0.25 * y * np.exp(-tt * 9)
    L[i0:i0 + n] += hit; R[i0:i0 + n] += hit
# 4) lift on the last line: rising shimmer 29.9 -> 31.9, then a bright held fifth over Portugal
a, b = 29.9, 31.9
env = smooth(a, b, t) * (1 - smooth(31.95, 32.1, t))
f = note(74) * (1 + 1.0 * smooth(a, b, t))
ph = 2 * np.pi * np.cumsum(f) / SR
lift = 0.06 * np.sin(ph) * env + 0.03 * rng.standard_normal(N) * env * smooth(a, b, t)
L += lift; R += lift
env = smooth(31.9, 32.6, t) * (1 - smooth(37.0, 39.6, t))
for m, pan in ((74, 0.3), (78, 0.7), (81, 0.5)):
    w = 0.035 * np.sin(2 * np.pi * note(m) * t) * env; L += w * (1 - pan); R += w * pan
# master: fade in 1 s, fade out with the picture, normalise to ~-1 dBFS peak
m = smooth(0, 1.0, t) * (1 - smooth(38.6, 40.0, t))
L *= m; R *= m
pk = max(np.abs(L).max(), np.abs(R).max()); L, R = L / pk * 0.89, R / pk * 0.89
st = np.stack([L, R], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok')
