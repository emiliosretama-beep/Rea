#!/usr/bin/env python3
"""Monta el video de novedades de Born to Rally a partir de plan.json.
   python3 montar.py plan.json [--sin-musica]   (desde la carpeta que tiene clips/)
Salida: build/<out>.mp4 (1080p) y build/<out>_720p.mp4"""
import json, os, re, subprocess, sys, shlex
import numpy as np, soundfile as sf
KIT = '/home/user/artemnovitckii/claude-animation-skills/kit'; HERE = os.path.dirname(os.path.abspath(__file__))
PY = f'{KIT}/.venv/bin/python'; NODE_PATH = f'{KIT}/node_modules'
plan = json.load(open(sys.argv[1])); NOMUS = '--sin-musica' in sys.argv
B = 'build'; os.makedirs(B + '/scenes', exist_ok=True); os.makedirs(B + '/ov', exist_ok=True)
V = bool(plan.get('vertical')); W, H = (1080, 1920) if V else (1920, 1080)   # vertical = TikTok/Reels/Shorts
BPM = plan.get('bpm', 120 if V else 126); BEAT = 60 / BPM; SYNC = plan.get('beat_sync', V)   # cortes en el pulso (120 bpm = 15 cuadros)
TR, LEAD, TAIL = float(plan.get('transition', .1 if V else .3)), .35, .5; VOICE = plan.get('voice', 'am_michael'); SPEED = float(plan.get('speed', 1.0))
def sh(c, quiet=True):
    r = subprocess.run(c, shell=True, capture_output=quiet, text=True)
    if r.returncode: print(r.stdout[-1500:], r.stderr[-2500:]); raise SystemExit('falló: ' + c[:200])
    return r.stdout
def dur_of(f): return float(sh(f'ffprobe -v error -show_entries format=duration -of csv=p=0 {shlex.quote(f)}').strip())

# 1) voz ------------------------------------------------------------------
from kokoro_onnx import Kokoro
k = Kokoro(f'{KIT}/models/kokoro-v1.0.onnx', f'{KIT}/models/voices-v1.0.bin'); SR = 24000
def tts(text):
    parts, tl, t = [], [], 0.0
    for s in [x for x in re.split(r'(?<=[.!?])\s+', text.strip()) if x]:
        a, sr = k.create(s, voice=VOICE, speed=SPEED, lang='en-us'); idx = np.where(np.abs(a) > .008)[0]
        a = a[max(0, idx[0] - 300): idx[-1] + 900] if len(idx) else a
        tl.append((s, t, len(a) / sr)); parts += [a, np.zeros(int(.2 * sr), dtype=a.dtype)]; t += len(a) / sr + .2
    return np.concatenate(parts), tl
scenes = plan['scenes']
for i, sc in enumerate(scenes):
    sc['n'] = f'{i:02d}'; txt = sc.get('narration', '')
    if txt: a, sc['tl'] = tts(txt); sf.write(f'{B}/scenes/{sc["n"]}.wav', a, SR); sc['nd'] = len(a) / SR
    else: sc['tl'], sc['nd'] = [], 0
    sc['dur'] = max(float(sc.get('min', 3.0)), sc['nd'] + LEAD + TAIL if txt else 0, float(sc.get('dur', 0)))
    if SYNC:   # el inicio de la escena siguiente cae justo en un pulso
        tr = TR if sc is not scenes[-1] else 0; sc['dur'] = int(np.ceil((sc['dur'] - tr) / BEAT - 1e-6)) * BEAT + tr

# 2) rótulos -------------------------------------------------------------
ovs = []
for sc in scenes:
    for j, o in enumerate(sc.get('overlays', [])): o['file'] = f'{sc["n"]}_{j}.png'; ovs.append(o)
json.dump(ovs, open(B + '/ov.json', 'w'))
sh(f'NODE_PATH={NODE_PATH} node {HERE}/overlay.cjs {B}/ov.json {B}/ov {HERE}/Poppins-Bold.ttf {W}x{H}')

# 3) cada escena en video -------------------------------------------------
def ass(sc, path):
    def tc(x): return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
    L = ['[Script Info]', 'ScriptType: v4.00+', f'PlayResX: {W}', f'PlayResY: {H}', '[V4+ Styles]',
         'Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,Outline,Shadow,Alignment,MarginL,MarginR,MarginV',
         # vertical: más arriba y con márgenes, fuera de los botones de TikTok/Reels/Shorts
         f'Style: S,Poppins,{130 if V else 92},&H00FFFFFF,&H00000000,&H64000000,1,7,2,2,' + ('150,150,500' if V else '60,60,60'), '[Events]', 'Format: Layer,Start,End,Style,Text']
    for s, t0, d in sc['tl']:
        w = s.split(); ch = []; maxc = 18 if V else 34   # que cada subtítulo quepa en una línea
        for x in w:
            if ch and len(ch[-1]) + 1 + len(x) <= maxc: ch[-1] += ' ' + x
            else: ch.append(x); tot = max(1, len(w)); c = 0
        for part in ch:
            n = len(part.split()); a = LEAD + t0 + d * c / tot; c += n; b = LEAD + t0 + d * c / tot + (.08 if c >= tot else 0)   # sin solaparse: libass subiría la línea
            L.append(f'Dialogue: 0,{tc(a)},{tc(b)},S,{part.replace(chr(10), " ")}')
    open(path, 'w').write('\n'.join(L))
for sc in scenes:
    D = sc['dur'] + (TR if sc is not scenes[-1] else 0); inputs, fl, subs = [], [], sc.get('clips') or [{'file': sc.get('clip'), 'ss': sc.get('ss', 0)}]
    lens = [D / len(subs)] * len(subs); labs = []
    if SYNC and len(subs) > 1:   # cada corte entre cámaras cae en medio pulso
        half = BEAT / 2; tr = D - sc['dur']; units = int(round((sc['dur'] - (TR if sc is not scenes[-1] else 0)) / half))
        base, extra = divmod(units, len(subs)); lens = [(base + (q < extra)) * half for q in range(len(subs))]; lens[-1] = D - sum(lens[:-1])
    for q, c in enumerate(subs):
        f = c['file']; ss = c.get('ss', 0); t = float(c.get('t', lens[q])); sp = float(c.get('speed', 1.0)); inputs.append(f'-ss {ss} -t {t * sp + .5} -i {shlex.quote(f)}')
        z = ''; x = float(c.get('x', .5))   # x: 0 izquierda .. 1 derecha, si hay que recortar material horizontal
        if sc.get('zoom') or c.get('zoom'): z = f",zoompan=z='min(1.0+0.0007*on,1.12)':d=1:s={W}x{H}:fps=30"
        fl.append(f'[{q}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}:(iw-{W})*{x}:(ih-{H})/2,fps=30,setsar=1,setpts=(PTS-STARTPTS)/{sp}{z},tpad=stop_mode=clone:stop_duration={t + 1},trim=0:{t},setpts=PTS-STARTPTS[c{q}]'); labs.append(f'[c{q}]')
    fl.append(''.join(labs) + f'concat=n={len(subs)}:v=1:a=0[v0]'); cur = 'v0'; nin = len(subs)
    for j, o in enumerate(sc.get('overlays', [])):
        at = o.get('at', LEAD); at = LEAD + sc['tl'][int(at[1:])][1] if isinstance(at, str) else float(at)
        a, b = at, min(at + float(o.get('for', 3)), D)
        inputs.append(f'-loop 1 -framerate 30 -t {D} -i {B}/ov/{o["file"]}'); fd = .08 if o['type'] == 'word' else .3
        fl.append(f'[{nin}:v]format=rgba,fade=t=in:st={a}:d={fd}:alpha=1,fade=t=out:st={b - fd}:d={fd}:alpha=1[o{j}]'); fl.append(f'[{cur}][o{j}]overlay=0:0:format=auto[w{j}]'); cur = f'w{j}'; nin += 1
    if sc['tl'] and plan.get('subtitles', True):
        ass(sc, f'{B}/scenes/{sc["n"]}.ass'); fl.append(f'[{cur}]subtitles={B}/scenes/{sc["n"]}.ass:fontsdir={HERE}[vf]'); cur = 'vf'
    fl.append(f'[{cur}]fade=t=in:st=0:d=0.01,format=yuv420p[out]')
    sh(f'ffmpeg -v error -y {" ".join(inputs)} -filter_complex "{";".join(fl)}" -map "[out]" -t {D} -c:v libx264 -preset veryfast -crf 17 -r 30 {B}/scenes/{sc["n"]}.mp4')
    print('escena', sc['n'], round(sc['dur'], 1), 's')

# 4) unir con transiciones ------------------------------------------------
n = len(scenes); ins = ' '.join(f'-i {B}/scenes/{s["n"]}.mp4' for s in scenes)
# inicio de cada escena en la línea de tiempo final
starts, a = [], 0.0
for i, s in enumerate(scenes): starts.append(a); a += s['dur'] - (TR if i < n - 1 else 0)
total = a
if n > 1:
    fl = []; cur = '0:v'
    for i in range(1, n):
        off = starts[i]; fl.append(f'[{cur}][{i}:v]xfade=transition={scenes[i].get("transition", plan.get("xfade", "fade"))}:duration={TR}:offset={round(off, 3)}[x{i}]'); cur = f'x{i}'
    vf = ';'.join(fl) + f';[{cur}]format=yuv420p[v]'
else: vf = '[0:v]format=yuv420p[v]'
sh(f'ffmpeg -v error -y {ins} -filter_complex "{vf}" -map "[v]" -c:v libx264 -preset medium -crf 18 -r 30 {B}/video.mp4')

# 5) audio: voz + música con ducking --------------------------------------
voz = np.zeros(int((total + 2) * SR), dtype=np.float32)
for i, s in enumerate(scenes):
    if s['nd']:
        a, _ = sf.read(f'{B}/scenes/{s["n"]}.wav'); st = int((starts[i] + LEAD) * SR); voz[st:st + len(a)] += a[:len(voz) - st]
sf.write(f'{B}/voz.wav', voz, SR)
# Mezcla sin normalizar y después ganancia fija a -14 LUFS con limitador.
# (loudnorm de una pasada se quedaba en -16 LUFS y sacaba el audio a 96 kHz.)
if NOMUS: sh(f'ffmpeg -v error -y -i {B}/voz.wav -ar 48000 -c:a pcm_f32le {B}/cruda.wav')
else:
    sh(f'{PY} {HERE}/musica.py {total:.1f} {B}/musica.wav {BPM} 7 {"full" if V else ""}')
    sh(f'ffmpeg -v error -y -i {B}/voz.wav -i {B}/musica.wav -filter_complex "[0:a]aresample=48000,asplit[n1][n2];[1:a]aresample=48000[m];[m][n1]sidechaincompress=threshold=0.03:ratio=9:attack=15:release=350[d];[d]volume=0.55[d2];[d2][n2]amix=inputs=2:normalize=0[a]" -map "[a]" -c:a pcm_f32le {B}/cruda.wav')
def lufs_of(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)[-1])
gain = -14 - lufs_of(f'{B}/cruda.wav')
for _ in range(3):   # el limitador baja un poco el volumen: se compensa y se repite
    sh(f'ffmpeg -v error -y -i {B}/cruda.wav -af "volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.8:level=false,aresample=48000" {B}/mezcla.wav')
    falta = -14 - lufs_of(f'{B}/mezcla.wav')
    if abs(falta) < .6: break
    gain += falta
out = plan.get('out', 'born-to-rally-update')
sh(f'ffmpeg -v error -y -i {B}/video.mp4 -i {B}/mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t {total:.2f} -movflags +faststart {B}/{out}.mp4')
sh(f'ffmpeg -v error -y -i {B}/{out}.mp4 -vf scale={W * 2 // 3}:{H * 2 // 3}:flags=lanczos -c:v libx264 -crf 25 -preset veryfast -c:a aac -b:a 128k -movflags +faststart {B}/{out}_720p.mp4')
print('LISTO', f'{B}/{out}.mp4', round(total, 1), 's')
