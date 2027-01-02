#!/usr/bin/env python3
"""Arma plan.json (motores) y voz_plan.json (copiloto) a partir de plan_ojos.json y run.json. plan_sonido_ojos.py <W>"""
import sys, json
W = sys.argv[1]; P = json.load(open(W + '/plan_ojos.json')); R = json.load(open(W + '/run.json')); F = 30; n0 = round(P['t0'] * F); NF = round((P['t1'] - P['t0']) * F); TL = []; u = 0
for a, b, k in P['abierto']:
    a, b = round(a * F) - n0, round(b * F) - n0
    if a > u: TL.append(dict(c='cabR', s=u + n0, a=u, b=a))
    TL.append(dict(c='cabR' if k == 'cabA' else k, s=a + n0, a=a, b=b)); u = b
json.dump(dict(NF=NF, TL=TL, UI0=0), open(W + '/plan.json', 'w')); json.dump(dict(bips=[]), open(W + '/ui_plan.json', 'w')); open(W + '/ui.mp4.toques.json', 'w').write('[]')
V = [[q['t'], q['fin'], round(q['t'] - P['t0'], 3)] for q in R['L'] if q['t'] >= P['t0'] and q['fin'] < P['t1'] - .1]; json.dump(dict(wav=W + '/run.wav', f=V), open(W + '/voz_plan.json', 'w')); print(len(TL), 'tramos de motor,', len(V), 'frases')
