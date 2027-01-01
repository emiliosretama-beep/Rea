# Sonido de «¿Qué país es?» (Argentina). Lo ejecuta sonido_lanza.py con EFECTOS=efectos_arg.py. b(k) = pulso k de la música del juego. Sin voz.
b = lambda k: round(k * F * 60 / 104) / F; G0 = P.get('golpe', 18)   # pulso en el que aparece la bandera
mA, mB = lee(W + '/musA.wav'), lee(W + '/musB.wav'); gA = .11 / np.sqrt((mA ** 2).mean()); gB = .15 / np.sqrt((mB[:, SR:6 * SR] ** 2).mean())
pon('mus', orilla(mA[:, :int((b(G0) - .12) * SR)] * gA, .01, .1), 0, .6)                       # arpegio mientras adivinas
pon('mus', orilla(mB[:, :int((D - b(G0)) * SR)] * gB, .002, .9), b(G0), .66)                  # entra todo con la bandera
sfx('gente', 'Winter_wind_loop', 0, b(G0), .1, ini=1., a=.1, z=.4)
for k in (4, 8, 12): sfx('golpe', 'Fast_air_sweep_transition', b(k) - .16, .5, .42); sfx('golpe', 'Drum_deep_impact', b(k), .7, .62, a=.002)
for k in (4, 8, 12): osc(b(k), 'tri', [(0, 880), (.045, 1320)], .16, .13)
sfx('golpe', 'Drum_bass_hit', b(2), .6, .45, a=.002)
# el carro se va y la cámara sube: silencio, viento y el golpe con la bandera
sfx('golpe', 'Cinematic_trailer_riser', b(G0) - 1.6, 1.56, .28, a=.4, z=.03); B['motor'] *= np.interp(np.arange(N) / SR, [0, b(G0 - 3), b(G0) - .1, b(21) - .1, b(21)], [1, 1, .22, .12, 1])
sfx('golpe', 'Movie_trailer_epic_impact', b(G0) - .01, 1.8, .7, ini=.9, a=.003, z=1.); sfx('gente', 'Huge_crowd_cheering_victory', b(G0), b(24) - b(G0), .42, ini=.6, a=.05, z=.5)
for k in [q['a'] / F for q in P['TL'] if q['a'] / F > b(20)]: sfx('golpe', 'Fast_air_sweep_transition', k - .16, .5, .4); sfx('golpe', 'Drum_deep_impact', k, .6, .5, a=.002)
sfx('gente', 'Cheering_crowd_loud_whistle', b(24), b(28) - b(24), .36, ini=1.2, a=.1, z=.3); sfx('gente', 'Stadium_joy_shouting_crowd', b(28), D - b(28), .24, ini=5.2, a=.3, z=1.1)
B['motor'][:, int(b(38) * SR):] *= .55
