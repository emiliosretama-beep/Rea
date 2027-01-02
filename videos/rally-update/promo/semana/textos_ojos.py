#!/usr/bin/env python3
"""Letreros de «Con los ojos cerrados». textos_ojos.py salida.json"""
import sys, json
f = lambda a, y, **k: dict(dur=1, tipo='frase', a=a, y=y, **k)
G = [f('¿PUEDES CORRER|CON LOS|*OJOS CERRADOS?*', 430), f('SOLO ESCUCHA|*AL COPILOTO*', 400), f('HORQUILLA|*IZQUIERDA*', 1430), f('IZQUIERDA *5*', 1430), f('DERECHA *5*', 1430), f('HORQUILLA|*DERECHA*', 1430), f('IZQUIERDA *4*', 1430), f('DERECHA *4*', 1430),
     f('¿A CUÁNTOS|METROS|*LLEGAS TÚ?*', 620), f('TÁPATE LOS OJOS|Y *GRÁBATE JUGANDO*', 325), dict(dur=1, tipo='boton', a='JUEGA GRATIS', b='EN TU NAVEGADOR', link='eragames.itch.io/born-to-rally', y=1340)]
for i, q in enumerate(G): q['en'] = i
json.dump(dict(dura=90, golpes=dict(verde=0), voz=[], tomas=[], sonidos=[], placas=G), open(sys.argv[1], 'w'), ensure_ascii=False); print(len(G), 'letreros')
