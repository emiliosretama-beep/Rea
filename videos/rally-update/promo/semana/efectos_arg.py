# Sonido de «¿Qué país es?» (Argentina), versión 3: manda el motor. Lo ejecuta sonido_lanza.py con EFECTOS=efectos_arg.py MOTOR=-11.5. b(k) = pulso k de la música del juego. La voz va en W/voz_plan.json y BAJA=.78 baja lo demás mientras habla.
b = lambda k: round(k * F * 60 / 104) / F; G0 = 18   # pulso en el que aparece la bandera
mA, mB = lee(W + '/musA.wav'), lee(W + '/musB.wav'); gA = .11 / np.sqrt((mA ** 2).mean()); gB = .15 / np.sqrt((mB[:, SR:6 * SR] ** 2).mean())
pon('mus', orilla(mA[:, :int((b(G0) - .12) * SR)] * gA, .01, .1), 0, .42)
pon('mus', orilla(mB[:, :int((D - b(G0)) * SR)] * gB, .002, .9), b(G0), .44)
# el salto: aire, caída y público
sfx('golpe', 'Deep_air_woosh', .28, .9, .6); sfx('golpe', 'Drum_deep_impact', .98, .6, .55, a=.002); sfx('gente', 'Cheering_crowd_loud_whistle', 0, b(2.5), .3, ini=1.2, a=.02, z=.2)
sfx('gente', 'Winter_wind_loop', b(2.5), b(G0) - b(2.5), .09, ini=1., a=.2, z=.4)
for k in (5, 8.5): sfx('golpe', 'Fast_air_sweep_transition', b(k) - .16, .5, .36)
for k in (2.5, 5, 8.5, 12): sfx('golpe', 'Drum_deep_impact', b(k), .7, .55, a=.002)
for k in (5, 8.5, 12): osc(b(k), 'tri', [(0, 880), (.045, 1320)], .14, .13)
# el carro se va por el puente y la cámara sube a la bandera
sfx('golpe', 'Cinematic_trailer_riser', b(G0) - 1.6, 1.56, .26, a=.4, z=.03); B['motor'] *= np.interp(np.arange(N) / SR, [0, b(15), b(G0) - .1, b(21) - .1, b(21)], [1, 1, .6, .35, 1])
sfx('golpe', 'Movie_trailer_epic_impact', b(G0) - .01, 1.8, .65, ini=.9, a=.003, z=1.); sfx('gente', 'Huge_crowd_cheering_victory', b(G0), b(24) - b(G0), .36, ini=.6, a=.05, z=.5)
for k in (21, 24, 27): sfx('golpe', 'Fast_air_sweep_transition', b(k) - .16, .5, .36)
for k in (21, 24, 27, 30.5, 35.5, 38.5): sfx('golpe', 'Drum_deep_impact', b(k), .6, .45, a=.002)
sfx('gente', 'Cheering_crowd_loud_whistle', b(27), b(30.5) - b(27), .34, ini=1.2, a=.08, z=.1); sfx('gente', 'Stadium_joy_shouting_crowd', b(38.5), D - b(38.5), .22, ini=5.2, a=.3, z=1.1)
B['motor'][:, int(b(42) * SR):] *= .7
osc(b(41.8), 'tri', [(0, 880), (.045, 1320)], .16, .13)   # la pregunta del cierre (sin golpe: tapaba la voz)
