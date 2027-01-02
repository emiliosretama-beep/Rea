# Sonido de «Con los ojos cerrados». Lo ejecuta sonido_lanza.py con EFECTOS=efectos_ojos.py. Tiempos de la carrera menos T0. La voz es la del copiloto del propio juego (corrida_copi.cjs).
PO = json.load(open(W + '/plan_ojos.json')); T0_ = PO['t0']; v_ = lambda t: t - T0_; AB_ = PO['abierto']; u_ = np.arange(N) / SR
mB = lee(W + '/musB.wav'); gB = .15 / np.sqrt((mB[:, SR:6 * SR] ** 2).mean()); z0 = v_(AB_[-1][0]); pon('mus', orilla(mB[:, :int((D - z0) * SR)] * gB, .004, .5), z0, .42)
def latido(t, g):   # corazón: dos golpes graves, hechos aquí
    for dt, a in ((0, 1.), (.17, .62)):
        n = int(.22 * SR); x = np.arange(n) / SR; y = np.sin(2 * np.pi * (58 * x - 60 * x ** 2)) * np.exp(-x * 19) * np.minimum(1, x / .004); pon('golpe', np.stack([y, y]) * a * g, t + dt)
cerr = [(AB_[i][1], AB_[i + 1][0]) for i in range(len(AB_) - 1) if AB_[i + 1][0] - AB_[i][1] > .05]
for a, b in cerr:
    sfx('golpe', 'Deep_air_woosh', v_(a) - .12, .6, .3, hi=900); t = v_(a) + .25
    while t < v_(b) - .25: latido(t, .5); t += .78
    sfx('golpe', 'Air_woosh', v_(b) - .1, .7, .3); sfx('golpe', 'Drum_deep_impact', v_(b) + .02, .7, .42, a=.002)
# al cerrar los ojos el motor se oye más adentro: menos agudos, misma fuerza
dentro = np.zeros(N)
for a, b in cerr: dentro = np.maximum(dentro, np.clip((u_ - v_(a) + .06) / .16, 0, 1) * np.clip((v_(b) + .05 - u_) / .1, 0, 1))
bajo = filt(B['motor'], 1500); B['motor'] = B['motor'] * (1 - dentro) + bajo * 1.25 * dentro
op = {q[2]: (v_(q[0]), v_(q[1])) for q in AB_}
sfx('gente', 'Cheering_crowd_loud_whistle', op['b'][0], 1.8, .3, ini=1.2, a=.02, z=.3); sfx('gente', 'Stadium_joy_shouting_crowd', op['d'][0], 2.3, .26, ini=5.2, a=.03, z=.3); sfx('gente', 'Huge_crowd_cheering_victory', op['f'][0], op['f'][1] - op['f'][0] + .1, .46, ini=.6, a=.03, z=.25)
sfx('golpe', 'Cinematic_trailer_riser', z0 - 1.5, 1.45, .24, a=.4, z=.03); sfx('golpe', 'Movie_trailer_epic_impact', z0, 1.8, .55, ini=.9, a=.003, z=1.)
B['motor'][:, int(v_(25.9) * SR):] *= .8
