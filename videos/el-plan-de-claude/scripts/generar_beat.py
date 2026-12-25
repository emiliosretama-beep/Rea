#!/usr/bin/env python3
"""Beat ORIGINAL para "El Plan de Claude" (trap melancolico, 77 BPM), hecho solo con numpy.

No usa samples ni musica de nadie: piano, 808, palmas y hi-hats se sintetizan aqui.
La rejilla esta alineada para que el coro caiga justo en el segundo 14.0 del reel
(los mismos numeros estan en src/ritmo.ts).

Uso: python3 scripts/generar_beat.py public/musica.wav [duracion_s]
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 77
BEAT = 60 / BPM
BAR = 4 * BEAT
CORO = 14.0                      # inicio del coro (segundos del reel)
T0 = CORO - 4 * BAR              # inicio del compas 0 (~1.53 s); el compas -1 empieza antes de 0
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 30.0
N = int(DUR * SR)
rng = np.random.default_rng(77)

L = np.zeros(N)
R = np.zeros(N)
verb_send = np.zeros(N)


def t_of(bar, beat=0.0):
    return T0 + bar * BAR + beat * BEAT


def add(sig, t, gain=1.0, pan=0.0, verb=0.0):
    i = int(round(t * SR))
    if i >= N:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    sig = sig[: N - i]
    gl, gr = gain * np.sqrt(0.5 * (1 - pan)), gain * np.sqrt(0.5 * (1 + pan))
    L[i:i + len(sig)] += sig * gl
    R[i:i + len(sig)] += sig * gr
    if verb:
        verb_send[i:i + len(sig)] += sig * gain * verb


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# ---------- instrumentos ----------
def piano(midi, dur=1.6, vel=1.0):
    f = hz(midi)
    n = int((dur + 0.6) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for k, a in enumerate([1.0, 0.45, 0.22, 0.12, 0.06, 0.035], start=1):
        det = 1 + 0.0007 * k * k                      # inarmonia leve de cuerda
        dec = 2.2 + 1.3 * k                           # los armonicos altos mueren antes
        s += a * np.sin(2 * np.pi * f * k * det * t) * np.exp(-dec * t)
    s += 0.25 * np.sin(2 * np.pi * f * 1.003 * t) * np.exp(-2.0 * t)  # coro suave
    att = np.minimum(1, t / 0.004)
    rel = np.clip((dur + 0.6 - t) / 0.6, 0, 1)
    hammer = rng.standard_normal(n) * np.exp(-t * 180) * 0.08
    return (s * att * rel + hammer) * vel * 0.32


def bajo808(midi, dur=1.4, glide_from=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f1 = hz(midi)
    f0 = hz(glide_from) if glide_from else f1 * 2.2
    f = f1 + (f0 - f1) * np.exp(-t * (14 if glide_from else 38))
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 1.6) * np.minimum(1, t / 0.003)
    env *= np.clip((dur - t) / 0.08, 0, 1)
    s = np.sin(ph) * env
    click = np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 400) * 0.25
    return np.tanh((s + click) * 2.2) * 0.55


def bombo():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 50 + 120 * np.exp(-t * 35)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    return np.tanh(s * 2.5) * 0.6


def palmas():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for d in (0.0, 0.011, 0.023, 0.034):         # varias manos ligeramente desfasadas
        i = int(d * SR)
        seg = rng.standard_normal(n - i) * np.exp(-np.arange(n - i) / SR * (60 if d < 0.03 else 14))
        s[i:] += seg
    # filtro paso banda casero (diferencia de medias moviles) ~1-3 kHz
    s = s - np.convolve(s, np.ones(18) / 18, "same")
    s = np.convolve(s, np.ones(4) / 4, "same")
    return s * 0.28


def hat(open_=False, vel=1.0):
    n = int((0.22 if open_ else 0.05) * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n)
    s = s - np.convolve(s, np.ones(6) / 6, "same")          # solo agudos
    s *= np.exp(-t * (16 if open_ else 95))
    return s * 0.13 * vel


def subida(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n)
    k = np.linspace(40, 4, n).astype(int)
    out = np.empty(n)
    c = np.cumsum(np.insert(s, 0, 0))
    for i in range(n):  # paso bajo que se va abriendo (ruido que "sube")
        a = max(0, i - k[i])
        out[i] = (c[i + 1] - c[a]) / (i + 1 - a)
    return out * (t / dur) ** 2 * 0.5


def golpe_grave():
    n = int(2.0 * SR)
    t = np.arange(n) / SR
    f = 38 + 60 * np.exp(-t * 6)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.4) * 2) * 0.5


# ---------- armonia: Am - F - C - G (i - VI - III - VII) ----------
ACORDES = {
    "Am": (57, [69, 72, 76, 81]),
    "F": (53, [65, 69, 72, 77]),
    "C": (48, [64, 67, 72, 76]),
    "G": (55, [67, 71, 74, 79]),
}
ORDEN = ["Am", "F", "C", "G"]
ARP = [0, 1, 2, 1, 3, 2, 1, 2]
MELODIA_CORO = {  # notas largas arriba en el coro (compas relativo -> [(tiempo, midi)])
    0: [(0, 84), (2, 83), (3, 81)],
    1: [(0, 81), (2, 79), (3, 77)],
    2: [(0, 79), (2, 76), (3, 79)],
    3: [(0, 83), (2, 81), (3.5, 79)],
}


def acorde_de(bar):
    return ORDEN[bar % 4] if bar >= 0 else "G"


ULT = int(np.ceil((DUR - T0) / BAR))
for bar in range(-1, ULT + 1):
    nombre = acorde_de(bar)
    raiz, notas = ACORDES[nombre]
    coro = 4 <= bar <= 7
    outro = bar >= 8
    # piano: bajo de la mano izquierda + arpegio en corcheas
    add(piano(raiz - 12, dur=BAR * 0.95, vel=0.8), t_of(bar), pan=-0.15, verb=0.5)
    add(piano(raiz - 5, dur=BAR * 0.9, vel=0.45), t_of(bar), pan=-0.1, verb=0.5)
    for k, idx in enumerate(ARP):
        if outro and k >= 4:
            break
        vel = (0.75 if k % 2 == 0 else 0.55) * (0.85 if coro else 1.0)
        add(piano(notas[idx], dur=0.9, vel=vel), t_of(bar, k * 0.5), pan=0.2, verb=0.6)
    if coro:
        for b, m in MELODIA_CORO[(bar - 4) % 4]:
            add(piano(m, dur=1.4, vel=0.7), t_of(bar, b), pan=0.05, verb=0.8)
    if outro:
        add(piano(raiz + 12, dur=2.6, vel=0.6), t_of(bar, 2), pan=0.1, verb=1.0)

    # 808 + bombo
    if 1 <= bar <= 8:
        ritmo = [(0, 1.3), (1.75, 0.5), (2.5, 1.2)] if bar < 8 else [(0, 3.0)]
        if bar == 3:
            ritmo = [(0, 1.3), (1.75, 0.5), (2.5, 0.7)]   # hueco antes del coro
        for b, d in ritmo:
            add(bajo808(raiz - 24, dur=d * BEAT * 1.1), t_of(bar, b), gain=0.9)
            if bar >= 2:
                add(bombo(), t_of(bar, b), gain=0.7)
        if coro and bar % 2 == 1:
            add(bajo808(raiz - 24, dur=BEAT * 0.9, glide_from=raiz - 12), t_of(bar, 3.5), gain=0.8)

    # palmas en 2 y 4
    if 2 <= bar <= 7:
        for b in (1, 3):
            if bar == 3 and b == 3:
                continue
            add(palmas(), t_of(bar, b), gain=1.0, verb=0.35)
            if coro:
                add(palmas(), t_of(bar, b) + 0.012, gain=0.5, pan=0.4)

    # hi-hats
    if 0 <= bar <= 7:
        paso = 0.5 if bar < 2 else 0.25
        b = 0.0
        while b < 4 - 1e-9:
            if bar == 3 and b >= 3:
                break
            acento = 1.0 if abs(b - round(b)) < 1e-6 else 0.65
            add(hat(vel=acento), t_of(bar, b), pan=0.35)
            b += paso
        if bar >= 2:  # redobles de trap (fusas y tresillos) al final de cada compas
            rafaga = np.arange(0, 0.5, 0.125 / 2) if bar % 2 else np.arange(0, 0.5, 1 / 6)
            if bar != 3:
                for k, x in enumerate(rafaga):
                    add(hat(vel=0.5 + 0.5 * k / len(rafaga)), t_of(bar, 3.5 + x), pan=0.35 - 0.1 * k)
        if coro:
            add(hat(open_=True, vel=0.7), t_of(bar, 1.5), pan=-0.3)

# gancho: golpe grave al empezar, subida antes del coro y golpe en el coro
add(golpe_grave(), 0.02, gain=0.9, verb=0.3)
add(subida(BEAT), CORO - BEAT, gain=0.6, verb=0.4)
add(golpe_grave(), CORO, gain=0.7)
add(golpe_grave(), T0 + 8 * BAR, gain=0.6, verb=0.4)

# reverb sencilla (ruido con caida exponencial) solo para lo que se envio
ir_n = int(2.2 * SR)
ir_t = np.arange(ir_n) / SR
ir = rng.standard_normal(ir_n) * np.exp(-ir_t * 2.6)
ir[: int(0.02 * SR)] = 0
ir /= np.sqrt(np.sum(ir ** 2))
nfft = 1 << int(np.ceil(np.log2(N + ir_n)))
wet = np.fft.irfft(np.fft.rfft(verb_send, nfft) * np.fft.rfft(ir, nfft), nfft)[:N] * 0.22
L += wet
R += np.roll(wet, int(0.011 * SR))

# crujido de vinilo muy bajo (ambiente de las 3 a.m.)
cr = (rng.random(N) < 0.0009) * rng.standard_normal(N) * 0.08
L += cr
R += np.roll(cr, 37)

# final: fundido en el ultimo medio segundo
fade = np.ones(N)
fn = int(0.6 * SR)
fade[-fn:] = np.linspace(1, 0, fn) ** 2
st = np.stack([L * fade, R * fade], axis=1)
st = np.tanh(st * 1.1)                     # pegamento suave
st /= np.max(np.abs(st)) / 0.89            # pico a -1 dBFS aprox.

out = sys.argv[1] if len(sys.argv) > 1 else "musica.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print(f"OK {out}  {DUR:.1f}s  {BPM} BPM  compas={BAR:.3f}s  coro={CORO}s  compas0={T0:.3f}s")
