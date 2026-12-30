# Sonido de «Falta tu nombre». Lo ejecuta sonido_lanza.py con EFECTOS=efectos_reto.py. b(k) = pulso k de la música del juego.
b = lambda k: round(k * F * 60 / 104) / F; ui0 = P['UI0'] / F
mB = lee(W + '/musB.wav'); gB = .15 / np.sqrt((mB[:, SR:6 * SR] ** 2).mean()); CP = 4 * 60 / 104
pon('mus', orilla(mB[:, :int(b(6) * SR)] * gB, .002, .015), 0, .62)   # arranca con todo y se corta en seco: falta el nombre
x = mB[:, int(2 * CP * SR):int((2 * CP + D - b(9)) * SR)] * gB; vol = np.interp(np.arange(x.shape[1]) / SR + b(9), [b(9), b(16.6), b(17), D], [.5, .5, .66, .66]); pon('mus', orilla(x * vol, .004, .9), b(9))
# el campeón
sfx('gente', 'Cheering_crowd_loud_whistle', 0, b(4) + .1, .5, ini=1.2, a=.005); sfx('golpe', 'Deep_air_woosh', .75, .9, .7); B['motor'][:, :int(b(4) * SR)] *= 1.35
sfx('gente', 'Stadium_joy_shouting_crowd', b(4) - .1, b(6) - b(4) + .1, .5, ini=5.4, a=.06, z=.02); sfx('golpe', 'Fast_air_sweep_transition', b(4) - .16, .5, .42)
# silencio: la placa vacía
sfx('golpe', 'Drum_deep_impact', b(6), 1.1, .7, a=.002); sfx('gente', 'Winter_wind_loop', b(6), b(9) - b(6), .12, ini=1., a=.3, z=.3)
for k in range(4): osc(b(6) + .27 + k * .533, 'tri', [(0, 620)], .07, .05)
sfx('golpe', 'Big_cinematic_impact', b(7), 1., .6, ini=2.05, a=.003, z=.6)
# el celular y la tabla
sfx('golpe', 'Cinematic_transition_wind_swoosh', b(9) - .05, .8, .45, z=.4); sfx('gente', 'Stadium_chaotic_loud_applause_drums_and_chants', b(9), b(17) - b(9), .06, ini=4., a=.8, z=.3, hi=1500); sfx('golpe', 'Air_woosh', b(12.2), .9, .3)
# mismo tramo, mismo carro, para todos
sfx('golpe', 'Fast_air_sweep_transition', b(17) - .16, .5, .42)
for k in (17, 19, 21): sfx('golpe', 'Drum_deep_impact', b(k), .6, .6, a=.002)
sfx('golpe', 'Deep_air_woosh', b(18.6), 1., .4); sfx('gente', 'Cheering_crowd_loud_whistle', b(17), b(19) - b(17), .16, ini=3.2, a=.1)
# el reloj
sfx('golpe', 'Fast_air_sweep_transition', b(23) - .16, .5, .42)
for k in range(23, 27): osc(b(k), 'sq', [(0, 520)], .10, .07)
sfx('golpe', 'Cinematic_trailer_riser', b(27) - 1.6, 1.58, .22, a=.4, z=.03); osc(b(27) - .04, 'sq', [(0, 1040)], .2, .4)
# su propio video
sfx('golpe', 'Movie_trailer_epic_impact', b(27) + .02, 1.8, .7, ini=.9, a=.003, z=1.); sfx('gente', 'Huge_crowd_cheering_victory', b(27) - .05, b(33) - b(27) + .2, .42, ini=.6, a=.05, z=.6); sfx('golpe', 'Deep_air_woosh', b(27) + .7, .9, .6); sfx('golpe', 'Fast_air_sweep_transition', b(31) - .16, .5, .4)
# cierre: esperando en la salida
sfx('golpe', 'Fast_air_sweep_transition', b(33) - .16, .5, .42); sfx('golpe', 'Big_cinematic_impact', b(33), 1.3, .7, ini=2.05, a=.003, z=.8); sfx('golpe', 'Drum_bass_hit', b(34), .7, .5, a=.002); sfx('gente', 'Stadium_joy_shouting_crowd', b(33), D - b(33), .3, ini=5.2, a=.2, z=1.1)
B['motor'][:, int(b(33) * SR):] *= .45
