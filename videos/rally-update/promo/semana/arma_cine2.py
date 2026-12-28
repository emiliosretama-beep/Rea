#!/usr/bin/env python3
"""Reel 2, versión película (sin letras, link ni copiloto): planos al ritmo de «Outro» de M83 (108.8 golpes por minuto) con motores reales. La canción la pone Emilio en la app.
   python3 arma_cine2.py <tomas> <salida.json>      después: cine_audio.py y PROF=<tomas> render.py"""
import sys, os, json, numpy as np; TT, OUT = sys.argv[1:3]; B = 60 / 108.8; FPS = 24; fr = lambda x: round(round(x * FPS) / FPS, 4)
# corre, se calla y vuelve de golpe (como el reel de referencia): Saeta | respiro | Coyote | respiro | los dos
PL = [('s_pasa', .72, 2), ('s_rueda', .15, 2), ('s_frente', .2, 3), ('s_volante', .2, 2), ('s_relojes', .3, 1), ('s_palanca', .2, 1), ('s_escape', .46, 2), ('arboles', .3, 1),
      ('q_frente', .2, 3), ('q_tras', .2, 3),
      ('c_pasa', .3, 3), ('c_rueda', .2, 2), ('c_lado', .05, 2), ('c_relojes', .3, 1), ('c_frente', .3, 2), ('s_aereo', .2, 2),
      ('q_dos', .2, 3), ('q_det', .2, 3),
      ('d_frente', .2, 4), ('d_foco', .1, 3), ('d_aereo', .2, 2), ('s_atras', .2, 2), ('d_atras', .2, 2), ('d_lejos', .15, 4)]
t = 0; TM = []; I = {}
for c, s, n in PL: I[c] = (fr(t), fr(s), fr(t + n * B) - fr(t)); t += n * B
FIN = fr(t); S = {c: json.load(open(f'{TT}/{c}.son.json')) for c in I}; D = {c: json.load(open(f'{TT}/{c}.datos.json')) for c in I}
for c, (en, s, d) in I.items():
    la = len(D[c]) / FPS; assert s + d <= la - .02, (c, s, d, la); assert not D[c][-1][2] and not sum(q[3] for q in D[c]), ('golpe o salida', c)
    TM.append(dict(en=en, clip=c, t=[[0, s], [round(d, 4), round(s + d, 4)]], z=[1, 1], c=[.5, .5], obt=.9 if c == 'arboles' else .62, quieta=1, **({'luz': 1.45} if c == 's_escape' else {}), **({'suaviza': 26} if c == 'arboles' else {'suaviza': 16} if 'aereo' in c else {}))); print(f'{en:6.2f} {c:9} {d:.2f}s de {la:.2f}')
def cruce(c, otro=0): Q = S[c]['cuadros']; r = [np.linalg.norm(np.subtract(q['p'], q['k2'][12:15] if otro else q['c'])) for q in Q]; return I[c][0] - I[c][1] + int(np.argmin(r)) / FPS   # cuándo pasa más cerca, en segundos del video
C = []
def capa(s, ini, c, db=0, des=0., hasta=None, **k):   # una capa sobre un plano: empieza 'des' segundos después del corte
    en, s0, d = I[c]; C.append(dict(s=s, ini=ini, en=round(en + des, 3), d=round((hasta if hasta else d) - des, 3), db=db, **({'geo': c, 'g0': round(s0 + des, 3)} if k.pop('geo', 0) else {}), **k))
def pasa(s, pico, c, db=0, otro=0, **k): en, s0, d = I[c]; x = cruce(c, otro); C.append(dict(s=s, ini=round(pico - (x - en), 3), en=en, d=round(d, 3), db=db, **k))
# Saeta 74
capa('r_curva', 6.86, 'arboles', -1, sale=.22, eco=.35); pasa('d_ext', 161.72, 's_pasa', 1, eco=.16)
capa('r_curva', 4.36, 's_rueda', 0); capa('r_curva', 4.36 + I['s_rueda'][2], 's_frente', 1, eco=.14)
capa('f_int', 72.6, 's_volante', -2, v=1.06, hi=5200, eco=.03, hasta=I['s_volante'][2] + I['s_relojes'][2]); capa('f_int', 74.35, 's_palanca', -3, v=1.06, hi=4200, eco=.03); capa('q_palanca', 5.36, 's_palanca', 3, des=.06, eco=.02, lo=120)
capa('r_curva', 2.12, 's_escape', 0, eco=.1); capa('r_subida', 5.02, 's_aereo', -5, hi=2600, eco=.42); capa('d_ext', 162.5, 's_atras', 1, eco=.16)
pet = [7.86, 24.0, 53.9, 57.92]
for c in ('s_escape', 's_atras', 'd_frente', 'd_lejos'):   # un petardeo real en cada llamarada que se ve
    for j, ev in enumerate([e for e in S[c]['eventos'] if e[0] == 'bang']):
        u = ev[2] - I[c][1]
        if -.02 <= u < I[c][2] - .15: C.append(dict(s='m_petardo', ini=pet[j % 4], en=round(I[c][0] + max(0, u - .03), 3), d=.26, db=2 if c == 's_escape' else -1, entra=.004, sale=.14, eco=.22, lo=90))
# Coyote 84: seis cilindros planos
pasa('p_ext', 234.62, 'c_pasa', 0, eco=.16); capa('p_esc', 383.4, 'c_pasa', 5, geo=1, v=1.2, lo=70, eco=.14)
capa('p_esc', 384.6, 'c_rueda', 0, v=1.18, v1=1.24); capa('p_esc', 340.2, 'c_frente', 1, v=1.24, v1=1.3, eco=.14); capa('p_esc', 341.7, 'c_lado', 0, v=1.26, v1=1.34, eco=.12); capa('p_esc', 389.2, 'c_relojes', -3, v=1.2, hi=3600, eco=.03)
# respiros: pájaros, el motor al ralentí y, antes de los dos, el arranque
for c, u in (('q_frente', 4.), ('q_tras', 5.65), ('q_dos', 20.), ('q_det', 21.65)): capa('bosque', u, c, -13, eco=0, entra=.25 if c in ('q_frente', 'q_dos') else .02, sale=.02, cola=.02)
capa('p_esc', 2.2, 'q_frente', -15, hi=1500, eco=.25, entra=.4); capa('p_esc', 3.85, 'q_tras', -14, hi=1500, eco=.25, sale=.3)
capa('p_esc', .82, 'q_det', -3, des=.62, eco=.12, entra=.01)
# los dos: aquí sube todo
capa('r_curva', 5.4, 'd_frente', 1, hasta=1.62, eco=.14); capa('q_cambios', 131.35, 'd_frente', 0, eco=.12); capa('p_esc', 386.7, 'd_frente', -4, v=1.24, eco=.1)
capa('r_salida', 2.75, 'd_foco', 0, sale=1.1, eco=.12); capa('p_esc', 288.6, 'd_foco', 1, v=1.22, v1=1.36, entra=.8, eco=.12); capa('q_cambios', 133.6, 'd_foco', -4, eco=.1)
capa('q_cambios', 136.6, 'd_aereo', -4, hi=3000, eco=.4); capa('p_esc', 391, 'd_aereo', -6, v=1.24, hi=2600, eco=.35)
capa('p_esc', 342.6, 'd_atras', 1, v=1.28, v1=1.34, eco=.14); capa('r_curva', 5.9, 'd_atras', -5, eco=.2)
pasa('q_ext', 72.89, 'd_lejos', 1, eco=.2, sale=.9); pasa('d_ext', 108.61, 'd_lejos', -3, otro=1, eco=.2, sale=.9)
json.dump(dict(dura=FIN, fps=FPS, cine=True, calma=True, lufs=-14.5, golpes=dict(verde=1e9, fin=1e9, click=1e9), tomas=TM, capas=C, voz=[], placas=[], dobles={}), open(OUT, 'w'), indent=0); print('dura', FIN, '| suben los dos en', I['d_frente'][0], '|', len(TM), 'planos,', len(C), 'capas')
