#!/usr/bin/env python3
"""Letreros de «Falta tu nombre». APODO='…' textos_reto.py salida.json [mejor tiempo en segundos=99.85]   El apodo del primer lugar va por fuera: este repositorio es público."""
import sys, os, json
T = float(sys.argv[2]) if len(sys.argv) > 2 else 99.85; A = os.environ.get('APODO', 'APODO').upper(); NC = 110   # NC: cuadros del reloj
f = lambda i, a, y, **k: dict(en=i, dur=1, tipo='frase', a=a, y=y, **k); h = lambda s: f"{int(s // 60)}:{s % 60:05.2f}".replace('.', ',')
G = [f(0, 'EL PILOTO MÁS RÁPIDO|DE LA SEMANA *ES...*', 430), f(1, 'FALTA|*TU NOMBRE*', 1330), f(2, 'RETO *SEMANAL*', 226), f(4, 'MISMO *TRAMO*', 430), f(5, 'MISMO *CARRO*', 430), f(7, 'EL GANADOR TENDRÁ|*SU PROPIO VIDEO*', 430), f(8, 'HASTA EL *DOMINGO*|6 P. M. (MÉXICO)', 305), f(6, f'LO TIENE|*{A}*', 430), f(3, 'POR *AHORA*', 430)]
G += [dict(en=9, dur=1, tipo='boton', a='JUEGA GRATIS', b='EN TU NAVEGADOR', link='eragames.itch.io/born-to-rally', y=1220), dict(en=12, dur=1, tipo='placa', a='TIEMPO A VENCER', b='RETO SEMANAL', y=165)]
for i, o in ((10, 1), (11, 0)): G.append(dict(en=i, dur=1, tipo='radio', a='CAMPEÓN DE LA SEMANA', b=f"<span style='opacity:{o}'>▌</span>" + '&nbsp;' * 34, y=860))
G += [dict(en=13 + k, dur=1, tipo='cuenta', a=h(T - (NC - 1 - k) / 30), b='', tam=225, y=372) for k in range(NC)]
G.sort(key=lambda q: q['en']); assert [q['en'] for q in G] == list(range(len(G)))   # textos.cjs numera por orden
json.dump(dict(dura=90, golpes=dict(verde=0), voz=[], tomas=[], sonidos=[], placas=G), open(sys.argv[1], 'w'), ensure_ascii=False); print(len(G), 'letreros', G[-1]['a'])
