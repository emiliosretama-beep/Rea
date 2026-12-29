#!/usr/bin/env python3
"""¿La voz es viva o lineal? Por frase: volumen, tono medio y cuánto sube y baja, y lo que se entiende.   python3 viva.py toma.wav [...]"""
import sys, os, numpy as np, soundfile as sf, parselmouth; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from oye_es import oye
for f in sys.argv[1:]:
    a, sr = sf.read(f, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a; n = int(.01 * sr); e = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); on = np.flatnonzero(e > np.percentile(e, 95) * .05); tr = []; s = q = on[0]
    for k in on[1:]:
        if k - q >= 32: tr.append((s, q)); s = k
        q = k
    tr.append((s, q)); P = parselmouth.Sound(a.astype(np.float64), sr).to_pitch(.01, 70, 450); F = P.selected_array['frequency']; T = P.xs(); print('==', os.path.basename(f), round(len(a) / sr, 1), 's'); M = []; V = []
    for s, q in tr:
        x = a[max(0, s * n - n * 4):(q + 1) * n + n * 8]; h = F[(T >= s * .01) & (T <= q * .01)]; h = h[h > 0]
        if len(h) < 5: continue
        st = 12 * np.log2(h / np.median(h)); M.append(np.median(h)); V.append(20 * np.log10(np.sqrt((x ** 2).mean()))); sf.write(f + '.w.wav', np.r_[np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)], sr); print(f'  {s*.01:5.2f}-{q*.01:5.2f} {V[-1]:6.1f} dB {M[-1]:4.0f} Hz ±{np.percentile(st, 90) - np.percentile(st, 10):4.1f} st |', oye(f + '.w.wav'))
    print('   CONTRASTE entre frases: tono', round(12 * np.log2(max(M) / min(M)), 1), 'st, volumen', round(max(V) - min(V), 1), 'dB')
