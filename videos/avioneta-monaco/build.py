#!/usr/bin/env python3
"""Avioneta al atardecer (estilo /low-poly): Mónaco -> Francia -> Italia -> España -> Portugal.

    python3 build.py avioneta.lowpoly.json [--snap 1.0,4.0]

Usa el kit de claude-animation-skills (bash videos/setup.sh lo instala).
Cada país dura SEG segundos; al final la cámara se queda y la avioneta se aleja hacia el sol.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, '/home/user/artemnovitckii/claude-animation-skills/kit')
import anim  # noqa: E402

SEG, END = 3.0, 1.8
ROUTE = ['monaco', 'francia', 'italia', 'espana', 'portugal']
DEFAULTS = {'lines': ['mónaco', 'francia', 'italia', 'españa', 'portugal'], 'route': ROUTE}


def check(spec):
    if len(spec['lines']) != len(spec['route']):
        sys.exit('spec: "lines" y "route" deben tener el mismo número de elementos')
    for r in spec['route']:
        if r not in ROUTE:
            sys.exit(f'spec: país desconocido "{r}" (opciones: {", ".join(ROUTE)})')
    if spec['route'][-1] != 'portugal':
        print('nota: el final (océano Atlántico) está pensado para terminar en portugal')


if __name__ == '__main__':
    anim.build(HERE / 'escena.html', DEFAULTS,
               duration=lambda s: len(s['route']) * SEG + END, three=True, check=check)
