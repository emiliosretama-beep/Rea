# Sonido de «Falta tu nombre» (versión 2, con voz). Lo ejecuta sonido_lanza.py con EFECTOS=efectos_reto.py. b(k) = pulso k de la música del juego.
b = lambda k: round(k * F * 60 / 104) / F; ui0 = P['UI0'] / F
mB = lee(W + '/musB.wav'); gB = .15 / np.sqrt((mB[:, SR:6 * SR] ** 2).mean()); CP = 4 * 60 / 104
pon('mus', orilla(mB[:, :int(b(6) * SR)] * gB, .002, .015), 0, .62)   # arranca con todo y se corta en seco: falta el nombre
x = mB[:, int(2 * CP * SR):int((2 * CP + D - b(12)) * SR)] * gB; vol = np.interp(np.arange(x.shape[1]) / SR + b(12), [b(12), b(18.6), b(19), D], [.5, .5, .66, .66]); pon('mus', orilla(x * vol, .004, .9), b(12))
# el campeón
sfx('gente', 'Cheering_crowd_loud_whistle', 0, b(3.7) + .1, .5, ini=1.2, a=.005); sfx('golpe', 'Deep_air_woosh', .75, .9, .7); B['motor'][:, :int(b(3.7) * SR)] *= 1.35
sfx('gente', 'Stadium_joy_shouting_crowd', b(3.7) - .1, b(6) - b(3.7) + .1, .5, ini=5.4, a=.06, z=.02); sfx('golpe', 'Fast_air_sweep_transition', b(3.7) - .16, .5, .42)
# silencio: la placa vacía
sfx('golpe', 'Drum_deep_impact', b(6), 1.1, .7, a=.002); sfx('gente', 'Winter_wind_loop', b(6), b(12) - b(6), .12, ini=1., a=.3, z=.3)
for k in range(6): osc(b(6) + .27 + k * .533, 'tri', [(0, 620)], .06, .05)
sfx('golpe', 'Big_cinematic_impact', b(9.7), 1., .6, ini=2.05, a=.003, z=.6)
# el celular y la tabla
sfx('golpe', 'Cinematic_transition_wind_swoosh', b(12) - .05, .8, .45, z=.4); sfx('gente', 'Stadium_chaotic_loud_applause_drums_and_chants', b(12), b(19) - b(12), .06, ini=4., a=.8, z=.3, hi=1500); sfx('golpe', 'Air_woosh', ui0 + 38 / F, .9, .3)
# mismo carro, mismo tramo
sfx('golpe', 'Fast_air_sweep_transition', b(19) - .16, .5, .42)
for k in (19, 21.5): sfx('golpe', 'Drum_deep_impact', b(k), .6, .6, a=.002)
sfx('golpe', 'Deep_air_woosh', b(20.6), 1., .4); sfx('gente', 'Cheering_crowd_loud_whistle', b(19), b(21) - b(19), .14, ini=3.2, a=.1)
# el reloj: un toque por pulso y el agudo cuando se para en el mejor tiempo
sfx('golpe', 'Fast_air_sweep_transition', b(24) - .16, .5, .42)
for k in range(24, 30): osc(b(k), 'sq', [(0, 520)], .08, .07)
osc(b(30) - .02, 'sq', [(0, 1040)], .16, .4)
# quién lo tiene
sfx('golpe', 'Fast_air_sweep_transition', b(31) - .16, .5, .42); sfx('golpe', 'Drum_deep_impact', b(31), .5, .5, a=.002);   # sin golpe en «por ahora»: tapaba la voz
sfx('golpe', 'Cinematic_trailer_riser', b(35) - 1.6, 1.58, .22, a=.4, z=.03)
# su propio video
sfx('golpe', 'Movie_trailer_epic_impact', b(35) + .02, 1.8, .7, ini=.9, a=.003, z=1.); sfx('gente', 'Huge_crowd_cheering_victory', b(35) - .05, b(41) - b(35) + .2, .42, ini=.6, a=.05, z=.6); sfx('golpe', 'Deep_air_woosh', b(35) + .7, .9, .6); sfx('golpe', 'Fast_air_sweep_transition', b(39) - .16, .5, .4)
# cierre: esperando en la salida
sfx('golpe', 'Fast_air_sweep_transition', b(41) - .16, .5, .42); sfx('golpe', 'Big_cinematic_impact', b(41), 1.3, .7, ini=2.05, a=.003, z=.8); sfx('golpe', 'Drum_bass_hit', b(42.6), .7, .5, a=.002); sfx('gente', 'Stadium_joy_shouting_crowd', b(41), D - b(41), .3, ini=5.2, a=.2, z=1.1)
B['motor'][:, int(b(41) * SR):] *= .45
# el motor deja oír las frases clave: el mismo carro y quién lo tiene
if '--sinvoz' not in sys.argv: B['motor'] *= np.interp(np.arange(N) / SR, [b(18.7), b(19), b(23.6), b(24.2), b(30.8), b(31.1), b(34.6), b(35)], [1, .38, .38, .7, .7, .26, .26, 1]); B['mus'] *= np.interp(np.arange(N) / SR, [b(30.8), b(31.1), b(34.6), b(35)], [1, .6, .6, 1]); B['golpe'][:, int(b(19.3) * SR):int(b(23.5) * SR)] *= .6; B['golpe'][:, int(b(31.1) * SR):int(b(34) * SR)] *= .6
