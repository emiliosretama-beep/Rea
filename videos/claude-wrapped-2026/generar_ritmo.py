#!/usr/bin/env python3
"""Ritmo de fondo para el reel, sintetizado con numpy (sin samples ni licencias).

Uso: python3 generar_ritmo.py salida.wav [segundos]
112 BPM: bombo en cada tiempo, palmada en 2 y 4, hi-hat en corcheas, bajo y un arpegio
sencillo en La menor (Am - F - C - G). Semilla fija: siempre suena igual.
"""
import sys, wave
import numpy as np

SR = 44100
BPM = 112
rng = np.random.default_rng(26)
seg = float(sys.argv[2]) if len(sys.argv) > 2 else 40.0
n = int(SR * seg)
L = np.zeros(n)
R = np.zeros(n)
beat = 60 / BPM


def pon(x, t0, pan=0.0, vol=1.0):
    i = int(t0 * SR)
    if i >= n:
        return
    x = x[: n - i] * vol
    L[i:i + len(x)] += x * (1 - max(0, pan))
    R[i:i + len(x)] += x * (1 + min(0, pan))


def env(dur, ataque=0.003, caida=8.0):
    t = np.arange(int(SR * dur)) / SR
    return np.minimum(1, t / ataque) * np.exp(-t * caida), t


def bombo():
    e, t = env(0.35, 0.001, 9)
    f = 48 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * e


def palmada():
    e, t = env(0.18, 0.001, 22)
    r = rng.standard_normal(len(t))
    r = r - np.concatenate([[0], r[:-1]]) * 0.6
    return r * e * 0.5


def hat(abierto=False):
    e, t = env(0.12 if abierto else 0.04, 0.0005, 18 if abierto else 70)
    r = rng.standard_normal(len(t))
    r = r - np.concatenate([[0], r[:-1]])  # pasa altos sencillo
    return r * e * 0.25


def nota(freq, dur, tipo="bajo"):
    e, t = env(dur, 0.005, 3.5 if tipo == "bajo" else 6)
    if tipo == "bajo":
        x = np.sign(np.sin(2 * np.pi * freq * t)) * 0.35 + np.sin(2 * np.pi * freq * t) * 0.6
    else:
        x = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)
    return x * e


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
acordes = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G
compases = int(seg / (4 * beat)) + 1
for c in range(compases):
    t0 = c * 4 * beat
    ac = acordes[c % 4]
    intro = c < 1  # primer compas: solo arpegio y hat, entra el bombo despues
    for b in range(4):
        tb = t0 + b * beat
        if not intro:
            pon(bombo(), tb, vol=0.9)
            if b in (1, 3):
                pon(palmada(), tb, pan=0.1, vol=0.8)
            pon(nota(hz(ac[0] - 24), beat * 0.9, "bajo"), tb + beat / 2, vol=0.5)
        for k in range(2):
            pon(hat(abierto=(k == 1 and b == 3)), tb + k * beat / 2, pan=-0.3, vol=0.7)
        for k in range(2):
            m = ac[(b * 2 + k) % 3] + 12
            pon(nota(hz(m), beat * 0.45, "arp"), tb + k * beat / 2, pan=0.35 * (1 if k else -1), vol=0.18)

mix = np.stack([L, R], axis=1)
fade = int(SR * 1.5)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = mix / (np.max(np.abs(mix)) or 1) * 0.85
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("OK ritmo", seg, "s")
