# Alineador para voz en español (el de Parakeet solo entiende inglés).
# Corre desde la carpeta del reel después de tts_es.py: usa audio/lines.json (inicio y duración de cada frase)
# y reparte el tiempo de cada frase entre sus palabras según su número de letras.
# Escribe audio/words_new.json, audio/warp.json (tiempos de la voz original -> voz nueva, frase por frase),
# web/words.js y web/warp.js, igual que tools/align.py.
import json, os, sys, soundfile as sf

ref = json.load(open('audio/words_ref.json'))            # voz con la que se cronometraron las tomas
lines = json.load(open('audio/lines.json'))
script = json.load(open('script.json'))
REPL = json.load(open('captions.json')) if os.path.exists('captions.json') else {}
a, sr = sf.read('audio/vo.wav'); dur = len(a) / sr
shift = (lines[0]['start'])                              # make.sh recorta el silencio inicial (casi nada)
scale = dur / (lines[-1]['start'] + lines[-1]['dur'])    # por si el recorte cambió un poco la duración

words, anchors = [], []
for li, (L, m) in enumerate(zip(script, lines)):
    for k, v in REPL.items(): L = L.replace(k, v)
    ws = L.split()
    s0, d = (m['start'] - shift) * scale, m['dur'] * scale
    weights = [len(w) + 2 for w in ws]; tot = sum(weights); acc = 0
    for w, wt in zip(ws, weights):
        s = s0 + d * acc / tot; acc += wt; e = s0 + d * acc / tot
        words.append({'w': w, 's': round(s, 3), 'e': round(e, 3), 'line': li})
    old = [w for w in ref if w['line'] == li]
    anchors.append([old[0]['s'], round(s0, 3)])
    anchors.append([old[-1]['e'] - 0.02, round(s0 + d - 0.02, 3)])

clean = [anchors[0]]
for p in anchors[1:]:
    if p[0] > clean[-1][0] + 1e-3 and p[1] > clean[-1][1] + 1e-3: clean.append(p)
warp = {'anchors': clean, 'old_end': ref[-1]['e'], 'new_end': dur}
json.dump(words, open('audio/words_new.json', 'w'), indent=0)
json.dump(warp, open('audio/warp.json', 'w'))
open('web/words.js', 'w').write('const WORDS=' + json.dumps(words, ensure_ascii=False) + ';')
open('web/warp.js', 'w').write('window.WARP=' + json.dumps(warp) + ';')
print(f'{len(words)} palabras, {dur:.2f} s (original {ref[-1]["e"]:.2f} s)')
