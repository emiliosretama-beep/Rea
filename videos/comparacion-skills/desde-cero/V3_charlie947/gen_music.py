#!/usr/bin/env python3
"""Musica de 40 s escrita en codigo (numpy). Salida: musica.wav (44.1 kHz, estereo, 16 bit). Todo con semilla fija."""
import numpy as np, wave
SR = 44100; DUR = 40.0; N = int(SR * DUR); rng = np.random.default_rng(947)
t = np.arange(N) / SR
BPM = 92.0; beat = 60 / BPM
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
L = np.zeros(N); R = np.zeros(N)
def add(sig, at, pan=0.0, gain=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n <= 0: return
    L[i:i+n] += sig[:n] * gain * np.cos((pan + 1) * np.pi / 4); R[i:i+n] += sig[:n] * gain * np.sin((pan + 1) * np.pi / 4)
def env(n, a, r):
    e = np.ones(n); na = int(a * SR); nr = int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
# progresion: 10 medios compases de 3.7 s (cambia en cada pais y a la mitad), midi
CH = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 57, 60, 65], [58, 62, 65, 69],
      [55, 58, 62, 65], [48, 55, 58, 64], [53, 57, 60, 64], [50, 57, 60, 65], [58, 62, 65, 69], [53, 57, 60, 64, 67]]
SEC = 3.7
# --- pad (saws desafinadas, filtro suave)
pad = np.zeros(N)
for k, ch in enumerate(CH):
    t0 = k * SEC; t1 = min(DUR, t0 + SEC + 0.9); n = int((t1 - t0) * SR); tt = np.arange(n) / SR
    seg = np.zeros(n)
    for m in ch:
        for d in (-0.07, 0.0, 0.07):
            f = mtof(m + d / 1.0 * 0.3); seg += 2 * ((tt * f) % 1.0) - 1
    seg = lp(seg, 900) * 0.045 * env(n, 0.9, 0.9)
    i = int(t0 * SR); pad[i:i+n] += seg[:max(0, min(n, N - i))]
pad *= np.clip(t / 1.2, 0, 1)
# --- bajo
bass = np.zeros(N)
for k, ch in enumerate(CH):
    t0 = k * SEC; n = int((SEC + 0.3) * SR); tt = np.arange(n) / SR; f = mtof(ch[0] - 12)
    seg = np.sin(2 * np.pi * f * tt) * env(n, 0.05, 0.4) * 0.22
    i = int(t0 * SR); m = min(n, N - i); bass[i:i+m] += seg[:m]
# --- arpegio de pluck con tonos del acorde (8vos)
def pluck(m, dur=0.9):
    n = int(dur * SR); tt = np.arange(n) / SR; f = mtof(m)
    s = (np.sin(2*np.pi*f*tt) + 0.35*np.sin(2*np.pi*2*f*tt) + 0.15*np.sin(2*np.pi*3*f*tt)) * np.exp(-tt * 4.5)
    return s * env(n, 0.004, 0.05)
step = beat / 2; k = 0; tcur = 2.0
pat = [0, 2, 1, 3, 2, 4, 3, 1]
while tcur < 37.0:
    ci = min(int(tcur / SEC), len(CH) - 1); ch = CH[ci]
    m = ch[pat[k % 8] % len(ch)] + 12 + (12 if (k % 8) in (5, 6) else 0)
    add(pluck(m), tcur, pan=(-0.5 if k % 2 else 0.5), gain=0.13 * (1.0 if k % 4 == 0 else 0.8))
    tcur += step; k += 1
# --- pulso suave (bombo) y shaker
def kick():
    n = int(0.35 * SR); tt = np.arange(n) / SR; f = 50 + 70 * np.exp(-tt * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)
KK = kick()
tcur = 4.0
while tcur < 37.0:
    add(KK, tcur, 0, 0.30); tcur += beat
tcur = 4.0 + beat / 2
while tcur < 37.0:
    n = int(0.06 * SR); nz = rng.standard_normal(n); nz = nz - lp(nz, 5000)
    add(nz * np.exp(-np.arange(n) / SR * 70), tcur, 0.3, 0.035); tcur += beat
# --- golpes en cada pais: subida de ruido, boom y campana
def riser(dur):
    n = int(dur * SR); nz = rng.standard_normal(n); tt = np.arange(n) / SR
    x = nz - lp(nz, 1500); x = lp(x, 6000) * (tt / dur) ** 2.5
    return x
def boom():
    n = int(2.0 * SR); tt = np.arange(n) / SR; f = 38 + 90 * np.exp(-tt * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.2)
def bell(m):
    n = int(3.0 * SR); tt = np.arange(n) / SR; f = mtof(m)
    s = sum(a * np.sin(2*np.pi*f*r*tt) * np.exp(-tt * d) for a, r, d in [(1, 1, 1.4), (0.5, 2.76, 2.2), (0.25, 5.4, 3.4)])
    return s * env(n, 0.003, 0.2)
for i in range(5):
    t0 = 7.4 * i + 0.0
    if i > 0:
        add(riser(1.3), t0 - 1.3, 0, 0.12)
    add(boom(), t0 + (0.0 if i else 0.2), 0, 0.5)
    add(bell(CH[i * 2][3] + 24), t0 + 0.3, 0.2, 0.12); add(bell(CH[i * 2][1] + 24), t0 + 0.45, -0.3, 0.08)
# --- subida final hacia la tarjeta de creditos y acorde final
add(riser(2.6), 34.4, 0, 0.2); add(boom(), 37.0, 0, 0.6)
for j, m in enumerate([65, 69, 72, 76, 79, 84]): add(bell(m), 37.0 + j * 0.12, -0.4 + j * 0.16, 0.10)
# --- aire (viento suave)
nz = rng.standard_normal(N); wind = lp(nz, 600) * 0.05 * (0.6 + 0.4 * np.sin(t * 0.7))
L += wind; R += np.roll(wind, 900)
L += pad + bass; R += pad * 0.97 + bass
# --- reverb de convolucion
n_ir = int(2.2 * SR); ir = rng.standard_normal(n_ir) * np.exp(-np.arange(n_ir) / SR * 2.6); ir = lp(ir, 5000)
def rev(x):
    n = len(x) + len(ir); F = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[:len(x)]
irn = ir / np.sqrt((ir ** 2).sum())
wl = rev(L) * 0.22; wr = rev(R[::-1][::-1] if False else np.roll(R, 441)) * 0.22
L = L + wl[:N]; R = R + wr[:N]
# --- delay ping-pong suave sobre arpegio ya mezclado en L/R
for d, g in [(int(beat * 0.75 * SR), 0.22), (int(beat * 1.5 * SR), 0.12)]:
    L[d:] += R[:-d] * g; R[d:] += L[:-d] * g * 0.9
# --- fades y normalizado
fade = np.clip(t / 1.0, 0, 1) * np.clip((DUR - t) / 2.0, 0, 1)
L *= fade; R *= fade
peak = max(np.abs(L).max(), np.abs(R).max()); g = 0.7 / peak
out = np.stack([L * g, R * g], 1)
pcm = (np.clip(out, -1, 1) * 32767).astype('<i2')
with wave.open('musica.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('musica.wav', len(pcm) / SR, 's')
