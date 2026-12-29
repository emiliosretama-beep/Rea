#!/usr/bin/env python3
"""Une frases de distintas tomas de la misma voz: recorta pausas y acerca los volúmenes sin quitar el contraste.
   python3 empareja.py salida.wav <nivel dB> <cuánto acerca 0-1> toma.wav:ini:fin:pausa_después [...]"""
import sys, numpy as np, soundfile as sf
out, obj, ace = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); o = []
for q in sys.argv[4:]:
    f, i, j, p = q.rsplit(':', 3); a, sr = sf.read(f, dtype='float32'); x = a[max(0, int((float(i) - .04) * sr)):int((float(j) + .10) * sr)].copy(); k = int(.012 * sr); x[:k] *= np.linspace(0, 1, k); x[-4 * k:] *= np.linspace(1, 0, 4 * k)
    d = 20 * np.log10(np.sqrt((x ** 2).mean())); x *= 10 ** ((obj - d) * ace / 20); o += [x, np.zeros(int(float(p) * sr), np.float32)]
z = np.concatenate(o); z *= min(1, .95 / np.abs(z).max()); sf.write(out, z, sr); print(out.split('/')[-1], round(len(z) / sr, 1), 's')
