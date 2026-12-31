#!/usr/bin/env python3
"""Reparte los países de «Entra rápido» en la música. plan_ras.py <carpeta con mapa_<país>> <W>   Escribe ras_plan.json (aquí y en W), W/plan_ras.json y W/textos.json."""
import sys, os, re, json
MA, W = sys.argv[1:3]; AQ = os.path.dirname(os.path.abspath(__file__)); D0 = 56; PU = 30 * .529; pul = lambda k: D0 + k * PU; NF = round(pul(18)); V = 14
# país, tramo, estación, noche, lluvia, metro de la curva, pulso en que entra, pulso en que sale, cuadro del video en que pasa por la curva (None = a la mitad)
P = [('se|se', 'bjork', 'invierno', 0, 0, 1236, None, 0, 50), ('gr|gr2b', 'grecia', 'verano', 0, 0, 1342, 0, 3, None), ('mc|mc', 'corneilles', 'invierno', 1, 0, 1413, 3, 5, None), ('pt|pt', 'portugal', 'verano', 0, 0, 1470, 5, 7, None), ('de|de2', 'asfalto', 'verano', 0, 0, 1682, 7, 9, None), ('fi|fi2', 'finlandia', 'verano', 0, 0, 2490, 9, 10, None), ('uk|uk', 'coed', 'verano', 0, 1, 1215, 10, 11, None), ('es|es2', 'terra', 'verano', 0, 0, 1668, 11, None, 256)]   # clave|piloto
if len(sys.argv) > 3:
    B = {q[0].split('|')[0]: q for q in P}; P = []
    for i, x in enumerate(sys.argv[3:]): k, pi, st, c = x.split(':'); q = B[k]; P.append((f'{k}_{i}|{pi}', st or q[1], *q[2:5], int(c), *q[6:]))
R = []
for k, st, est, no, ll, c, a, b, fc in P:
    k, pi = k.split('|') if '|' in k else (k, k); e = pul(a) if a is not None else -999; s = pul(b) if b is not None else 9999; g0 = max(0, round(e) - V); g1 = min(NF, round(s) + V); fc = fc if fc is not None else (e + s) / 2
    T = [(float(x), float(y), float(z)) for x, y, z in re.findall(r'([\d.]+):(\d+)m (\d+)', open(f'{MA}/mapa_{pi}').read())]
    def en(v, i, j):
        for p, q in zip(T, T[1:]):
            if p[i] <= v <= q[i]: return p[j] + (q[j] - p[j]) * (v - p[i]) / max(1e-6, q[i] - p[i])
        raise SystemExit(f'{k}: {v} fuera del mapa {T[0]} {T[-1]}')
    tc = en(c, 1, 0); t0 = tc - (fc - g0) / 30; m0 = en(t0, 0, 1); t1 = t0 + (g1 - g0) / 30; R.append(dict(k=k, p=pi, st=st, est=est, noche=no, lluvia=ll, m0=round(m0, 1), g0=g0, g1=g1, e=round(e, 2), s=round(s, 2)))
    print(k, 'cuadros', g0, g1, 'metro', round(m0), 'a', round(en(t1, 0, 1)) if t1 <= T[-1][0] else 'pasa del mapa', 'km/h', [round(en(min(t, T[-1][0]), 0, 2)) for t in (t0, tc, t1)])
if len(sys.argv) > 3:   # prueba: país:piloto:tramo:metro ... → solo escribe W/prueba.json
    json.dump(R, open(W + '/prueba.json', 'w')); sys.exit()
json.dump(R, open(AQ + '/ras_plan.json', 'w'), indent=0); json.dump(R, open(W + '/ras_plan.json', 'w'))
N = ['ENTRA EN *SUECIA*', 'SALE EN *GRECIA*', '*MONTECARLO*', '*PORTUGAL*', '*ALEMANIA*', '*FINLANDIA*', '*REINO UNIDO*', '*ESPAÑA*']
G = [dict(en=i, dur=1, tipo='frase', a=a, y=400) for i, a in enumerate(N)] + [dict(en=8, dur=1, tipo='frase', a='UN CARRO.|*OCHO PAÍSES.*', y=390), dict(en=9, dur=1, tipo='boton', a='JUÉGALO GRATIS', b='EN TU NAVEGADOR', link='eragames.itch.io/born-to-rally', y=1270)]
json.dump(dict(dura=90, golpes=dict(verde=0), voz=[], tomas=[], sonidos=[], placas=G), open(W + '/textos.json', 'w'), ensure_ascii=False)
q = lambda k: round(pul(k)); TX = [[0, 48, 'p0'], [q(0) + 1, q(3) - 5, 'p1'], [q(3) + 1, q(5) - 4, 'p2'], [q(5) + 1, q(7) - 4, 'p3'], [q(7) + 5, q(9) - 1, 'p4'], [q(9) + 1, q(10) - 1, 'p5'], [q(10) + 1, q(11) - 1, 'p6'], [q(11) + 1, q(13) - 2, 'p7'], [q(14), NF, 'p8'], [q(15), NF, 'p9']]
json.dump(dict(NF=NF, TX=TX, tam={'p9': .92}, luz=dict(gr=1.16, de=1.24, uk=1.2, mc=1.12)), open(W + '/plan_ras.json', 'w')); print(NF, 'cuadros', round(NF / 30, 2), 's')
