#!/usr/bin/env python3
"""Como trozos_copi.py, pero en inglés y comparando con el texto: corta cada tanda por los silencios y dice qué se oye.   trozos_copi_en.py tanda.wav tanda.txt [hueco_ms=200]
   Deja <tanda>.json con [desde, hasta, nota] para quien vaya a cortar."""
import sys, os, json, numpy as np, soundfile as sf, sherpa_onnx
from math import gcd
from scipy.signal import resample_poly
W = os.environ.get('VIDEOS_TMP', '/home/user/videos-tmp') + '/whisper/sherpa-onnx-whisper-small/'; R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W + 'small-encoder.int8.onnx', decoder=W + 'small-decoder.int8.onnx', tokens=W + 'small-tokens.txt', language='en', task='transcribe', num_threads=1)
f, t = sys.argv[1:3]; H = int(sys.argv[3]) // 10 if len(sys.argv) > 3 else 20; T = [x.strip() for x in open(t) if x.strip()]; a, sr = sf.read(f, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a; n = int(.01 * sr)
v = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); on = np.flatnonzero(v > np.percentile(v, 95) * .05); tr = []; s = q = on[0]
for k in on[1:]:
    if k - q > H: tr.append((s, q)); s = k
    q = k
tr.append((s, q)); hu = [round((b[0] - c[1]) * .01, 2) for c, b in zip(tr, tr[1:])]; print(os.path.basename(f), f'{len(a)/sr:.2f} s {sr} Hz | {len(tr)} trozos para {len(T)} notas | hueco mínimo {min(hu) if hu else 0}')
def tono(x):
    m = int(.04 * sr); P = []
    for i in range(0, len(x) - m, m // 2):
        y = x[i:i + m] * np.hanning(m); e = np.correlate(y, y, 'full')[m - 1:]; lo, hi = int(sr / 330), int(sr / 70); j = lo + int(np.argmax(e[lo:hi]))
        if (y ** 2).mean() > 1e-4 and e[j] > .45 * e[0]: P.append(sr / j)
    return round(float(np.median(P))) if P else 0
O = []
for i, (s, q) in enumerate(tr):
    x = a[max(0, s * n - n * 4):(q + 1) * n + n * 6]; z = np.r_[np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]; g = gcd(sr, 16000); c = R.create_stream(); c.accept_waveform(16000, resample_poly(z, 16000 // g, sr // g).astype(np.float32)); R.decode_stream(c)
    db, hz = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), tono(x); O.append([round(float(s) * .01, 2), round(float(q + 1) * .01, 2), T[i] if len(tr) == len(T) else None, round(float(db), 1), int(hz)]); print(f'{s*.01:6.2f} {(q-s)*.01:.2f}s {db:6.1f} dB {hz:4d} Hz | {T[i] if len(tr) == len(T) else "?":24s} | {c.result.text.strip()}')
D = [o[3] for o in O]; Z = [o[4] for o in O if o[4]]; print(f'   volumen {np.mean(D):.1f} ± {np.std(D):.1f} dB | tono {np.median(Z):.0f} Hz, de {min(Z)} a {max(Z)}'); json.dump(O, open(f.replace('.wav', '.json'), 'w'), ensure_ascii=False)
