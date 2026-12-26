#!/usr/bin/env python3
"""Voz del promo: genera cada frase y saca el tiempo de cada palabra (Parakeet).
   python3 voz.py <carpeta_trabajo> [voz_de_kokoro | carpeta_con_frases]   -> voz/<id>.wav y voz/tiempos.json"""
import sys, json, glob, os, re, subprocess, numpy as np, soundfile as sf, sherpa_onnx
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; K = '/home/user/artemnovitckii/claude-animation-skills/kit/models/'
G = json.load(open(os.environ.get('GUION', f'{HERE}/guion.json')))['voz']   # GUION=otro.json para otro video
DE = sys.argv[2] if len(sys.argv) > 2 else None   # carpeta con las frases ya generadas por otro motor (ver voz_chatterbox.py)
k = None if DE and os.path.isdir(DE) else Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin'); VK = DE if DE and k else 'am_michael'; M = glob.glob(K + 'sherpa-onnx-nemo-parakeet*/')[0]
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M + 'encoder.int8.onnx', decoder=M + 'decoder.int8.onnx', joiner=M + 'joiner.int8.onnx', tokens=M + 'tokens.txt', model_type='nemo_transducer', num_threads=4)
os.makedirs(W + '/voz', exist_ok=True); T = {}
for f in G:
    if k: a, sr = k.create(f['di'], voice=VK, speed=f.get('vel', 1.12), lang='en-gb' if VK[0] == 'b' else 'en-us')
    else: a, sr = sf.read(f'{DE}/{f["id"]}.wav', dtype='float32'); a = a * .8 / np.abs(a).max()
    i = np.where(np.abs(a) > .015)[0]; a = a[max(0, i[0] - 240): i[-1] + 1400]
    if len(a) / sr > f['max']:   # no cabe en su escena: se acelera sin cambiar el tono
        t = f'{W}/voz/_t.wav'; os.makedirs(W + '/voz', exist_ok=True); sf.write(t, a, sr); a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', t, '-af', f"rubberband=tempo={len(a) / sr / f['max']}", '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, np.float32).copy(); os.remove(t); print('  ', f['id'], 'acelerada')
    sf.write(f'{W}/voz/{f["id"]}.wav', a, sr)
    s = rec.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4800, np.float32), resample_poly(a, 2, 3).astype(np.float32), np.zeros(4800, np.float32)])); rec.decode_stream(s)
    ws = []
    for tk, t in zip(s.result.tokens, s.result.timestamps):
        if tk.startswith((' ', '▁')) or not ws: ws.append([tk.strip(' ▁'), max(0, round(t - .3, 2))])
        else: ws[-1][0] += tk
    T[f['id']] = {'dur': round(len(a) / sr, 2), 'palabras': ws}; print(f['id'], T[f['id']]['dur'], ' '.join(f'{w}@{t}' for w, t in ws))
json.dump(T, open(W + '/voz/tiempos.json', 'w'), indent=1)
