#!/usr/bin/env python3
"""Letreros de «¿Qué país es?» (Argentina). textos_arg.py salida.json    Argentina no está publicada: dice «muy pronto»."""
import sys, json
f = lambda a, y, **k: dict(dur=1, tipo='frase', a=a, y=y, **k); p = lambda n, b: dict(dur=1, tipo='placa', a=b, b=f'PISTA {n}', y=330)
G = [f('¿QUÉ *PAÍS* ES?', 400), f('TIENES *3 PISTAS*', 1330), p(1, 'TIERRA COLORADA'), p(2, 'PIEDRAS GIGANTES'), p(3, 'PUENTES COLGANTES'),
     dict(dur=1, tipo='cine', a='*ARGENTINA*', y=470, tam=250), f('MUY *PRONTO*', 1330), f('*3* TRAMOS NUEVOS', 1400), f('PORQUE USTEDES|*LO PIDIERON*', 380),
     f('¿EN QUÉ PISTA|*LO SUPISTE?*', 360), dict(dur=1, tipo='boton', a='JUEGA GRATIS', b='EN TU NAVEGADOR', link='eragames.itch.io/born-to-rally', y=1180), f('ARGENTINA: *MUY PRONTO*', 1010)]
for i, q in enumerate(G): q['en'] = i
json.dump(dict(dura=90, golpes=dict(verde=0), voz=[], tomas=[], sonidos=[], placas=G), open(sys.argv[1], 'w'), ensure_ascii=False); print(len(G), 'letreros')
