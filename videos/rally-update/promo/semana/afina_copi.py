#!/usr/bin/env python3
"""Afina una nota de copiloto sin gastar otro audio (Praat PSOLA): comprime la curva de tono, la centra, acorta pausas y ajusta la velocidad.
   python3 afina_copi.py entrada.wav salida.wav [centro_Hz 200] [rango .5] [pausa_max .27] [duracion_total s]"""
import sys, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
e, o = sys.argv[1:3]; CEN, RAN, PAU = [float(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((3, 200.), (4, .5), (5, .27))]; TOT = float(sys.argv[6]) if len(sys.argv) > 6 else None
a, sr = sf.read(e); a = a.mean(1) if a.ndim > 1 else a; n = int(.01 * sr); v = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); on = np.flatnonzero(v > np.percentile(v, 95) * .05)
tr = []; s = q = on[0]                      # trozos con voz
for k in on[1:]:
    if k - q > 12: tr.append((s, q)); s = k
    q = k
tr.append((s, q)); y = []
for j, (s, q) in enumerate(tr):
    i0, i1 = max(0, s * n - int(.03 * sr)), min(len(a), (q + 1) * n + int(.05 * sr)); t = a[i0:i1].copy(); f = int(.012 * sr); t[:f] *= np.linspace(0, 1, f); t[-f:] *= np.linspace(1, 0, f); y.append(t)
    if j + 1 < len(tr): y.append(np.zeros(int(max(0, min(PAU, (tr[j + 1][0] - q) * .01) - .08) * sr)))
y = np.concatenate(y); S = parselmouth.Sound(y, sr); M = call(S, 'To Manipulation', .01, 95, 340); T = call(M, 'Extract pitch tier'); N = call(T, 'Get number of points'); P = [(call(T, 'Get time from index', i), call(T, 'Get value at index', i)) for i in range(1, N + 1)]; med = np.median([p for _, p in P])
call(T, 'Remove points between', 0, S.duration)
for t, p in P: call(T, 'Add point', t, CEN * (p / med) ** RAN)
call([M, T], 'Replace pitch tier')
if TOT: D = call('Create DurationTier', 'd', 0, S.duration); call(D, 'Add point', 0, TOT / S.duration); call([M, D], 'Replace duration tier')
R = call(M, 'Get resynthesis (overlap-add)'); z = R.values[0]; sf.write(o, z / np.abs(z).max() * .9, sr); print('antes', round(len(a) / sr, 2), 's, tono', round(med), '| ahora', round(len(z) / sr, 2), 's, factor', round(TOT / S.duration, 2) if TOT else 1)
