#!/usr/bin/env python3
"""Mide una nota de copiloto: duración, sílabas por segundo, pausas, tono y lo que se entiende.   python3 mide_copi.py <es|en> <sílabas> archivo.wav [...]"""
import sys, os, numpy as np, soundfile as sf, sherpa_onnx
from math import gcd
from scipy.signal import resample_poly
W = os.environ.get('VIDEOS_TMP', '/home/user/videos-tmp') + '/whisper/sherpa-onnx-whisper-small/'; LA, SIL = sys.argv[1], int(sys.argv[2])
R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W + 'small-encoder.int8.onnx', decoder=W + 'small-decoder.int8.onnx', tokens=W + 'small-tokens.txt', language=LA, task='transcribe', num_threads=2)
for f in sys.argv[3:]:
    a, sr = sf.read(f, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a; n = int(.01 * sr); e = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); i = np.flatnonzero(e > np.percentile(e, 95) * .06); d = (i[-1] - i[0]) * .01; m = int(.04 * sr); P = []
    for k in range(0, len(a) - m, m // 2):
        x = a[k:k + m] * np.hanning(m)
        if (x ** 2).mean() < 1e-4: continue
        c = np.correlate(x, x, 'full')[m - 1:]; lo, hi = int(sr / 330), int(sr / 60); j = lo + int(np.argmax(c[lo:hi]))
        if c[j] > .45 * c[0]: P.append(sr / j)
    z = np.r_[np.zeros(sr // 2), a, np.zeros(sr // 2)]; g = gcd(sr, 16000); s = R.create_stream(); s.accept_waveform(16000, resample_poly(z, 16000 // g, sr // g).astype(np.float32)); R.decode_stream(s)
    print(os.path.basename(f), f'{d:.2f} s | {SIL / d:.1f} síl/s | pausas', [round(float(x) * .01, 2) for x in np.diff(i) if x > 12], '| tono', round(float(np.median(P))), 'Hz |', s.result.text.strip())
