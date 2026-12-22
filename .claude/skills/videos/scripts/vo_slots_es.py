# Voz en español colocada en huecos fijos (las tomas de zach-d-films ya están cronometradas).
# script.json: [[inicio, fin, frase], ...]. Escribe audio/vo.wav y src/captions_es.js (CAPTIONS en 1-3 palabras).
import json, os, re, shutil, tempfile, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro, EspeakConfig
import espeakng_loader
KIT = '/home/user/artemnovitckii/claude-animation-skills/kit'
data = espeakng_loader.get_data_path()
if len(data) > 100:
    short = os.path.join(tempfile.gettempdir(), 'kokoro-espeak-ng-data')
    if not os.path.exists(os.path.join(short, 'phontab')): shutil.rmtree(short, ignore_errors=True); shutil.copytree(data, short)
    data = short
k = Kokoro(f'{KIT}/models/kokoro-v1.0.onnx', f'{KIT}/models/voices-v1.0.bin',
           espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=data))
VOICE, SR, TOTAL = 'em_alex', 24000, 29.5
def say(text, speed):
    s, sr = k.create(text, voice=VOICE, speed=speed, lang='es'); assert sr == SR
    idx = np.where(np.abs(s) > 0.01)[0]; return s[max(0, idx[0] - 240): idx[-1] + 1200]
out = np.zeros(int(TOTAL * SR), dtype=np.float32); caps = []
SMALL = {'a', 'de', 'la', 'el', 'que', 'en', 'y', 'se', 'los', 'las', 'un', 'una', 'para', 'con', 'como', 'del', 'no', 'sin', 'le', 'hay', 'si', 'pero', 'así'}
for t0, t1, text in json.load(open('script.json')):
    speed = 1.1; s = say(text, speed)
    while len(s) / SR > (t1 - t0) and speed < 1.6:
        speed = min(1.6, speed * (len(s) / SR) / ((t1 - t0) * 0.97)); s = say(text, speed)
    d = len(s) / SR; i0 = int(t0 * SR); out[i0:i0 + len(s)] = s[:len(out) - i0]
    print(f'{t0:5.2f}-{t1:5.2f} hueco {t1 - t0:.2f}s voz {d:.2f}s vel {speed:.2f}  {text[:40]}')
    ws = text.split(); tot = sum(len(w) + 2 for w in ws); acc = 0; cur = []; cs = None
    for i, w in enumerate(ws):
        if not cur: cs = t0 + d * acc / tot
        acc += len(w) + 2; cur.append(w)
        txt = ' '.join(cur); stop = re.search(r'[.,?!;:]$', w)
        dangling = w.lower() in SMALL and i + 1 < len(ws) and len(cur) < 3 and len(txt) < 20
        if stop or i + 1 == len(ws) or ((len(cur) >= 3 or len(txt) >= 18) and not dangling):
            caps.append([round(cs, 2), re.sub(r'[.,;:]+$', '', txt)]); cur = []
caps[-1].append(29.2)
sf.write('audio/vo.wav', out, SR)
js = 'export const CAPTIONS = [\n' + ''.join(f"  [{c[0]:.2f}, {json.dumps(c[1], ensure_ascii=False)}{', ' + str(c[2]) if len(c) > 2 else ''}],\n" for c in caps) + '];'
open('audio/captions_es.js', 'w').write(js); print(js)
