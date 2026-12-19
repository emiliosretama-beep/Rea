# SFX for V2 written in code (video-shotcraft sound-design: pin each SFX to the frame of its visual event).
# Freesound was not used: no API key in this container. Deterministic (seeded noise).
import numpy as np, wave, sys
SR = 48000; DUR = 40.0
out = np.zeros(int(SR * DUR))
rng = np.random.default_rng(7)
def add(sig, t):
    i = int(round(t * SR)); n = min(len(sig), len(out) - i); out[i:i + n] += sig[:n]
def noise(n): return rng.standard_normal(n)
def lp(x, a):  # one-pole low-pass
    y = np.empty_like(x); s = 0.0
    for k in range(len(x)): s += a * (x[k] - s); y[k] = s
    return y
def whoosh(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR; env = (t / d) ** 2.2
    x = noise(n); a = 0.02 + 0.25 * (t / d) ** 2
    y = np.empty(n); s = 0.0
    for k in range(n): s += a[k] * (x[k] - s); y[k] = s
    return 0.9 * env * y / (np.abs(y).max() + 1e-9)
def hit(heavy=1.0):
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 120 * np.exp(-t * 9) + 42; ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * (5 / heavy))
    click = lp(noise(n), 0.5) * np.exp(-t * 60)
    return 0.85 * heavy * body + 0.35 * click
def thump():
    n = int(0.35 * SR); t = np.arange(n) / SR
    return 0.55 * np.sin(2 * np.pi * (90 * np.exp(-t * 14) + 50) * t) * np.exp(-t * 14) + 0.15 * lp(noise(n), 0.3) * np.exp(-t * 40)
def gear_click():
    n = int(0.12 * SR); t = np.arange(n) / SR
    return 0.6 * (noise(n) * np.exp(-t * 120) + 0.6 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 70))
BEAT = 0.5
ZOOMS = [41 * BEAT, 57 * BEAT]; FLIP = 48 * BEAT; SLAMS = [1, 9, 17, 25, 33]
for z in ZOOMS:
    land = round((z + 0.2) * 30) / 30
    add(whoosh(0.6), land - 0.6); add(hit(1.0), land)
for i, s in enumerate(SLAMS):
    add(hit(1.25) if i == 4 else thump(), s)
add(gear_click(), FLIP)
out = out / np.abs(out).max() * 0.45  # peak -7 dBFS so music + SFX never clip
st = np.stack([out, out], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', sys.argv[1])
