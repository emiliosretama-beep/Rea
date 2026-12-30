# Gente y golpes del lanzamiento. Lo ejecuta sonido_lanza.py: sfx(canal, sonido, cuándo, dura, volumen, ini=…). Todo cuelga de los cortes del plan, sin tiempos a mano.
c = [q['a'] / F for q in P['TL']]; n = [q['c'] for q in P['TL']]; fin_ = D; ent, ui0, cre, va = (P[k] / F for k in ('ENT', 'UI0', 'CRE', 'VA')); i0 = n.index('y_gi'); at = lambda k: c[n.index(k)]
# gancho: el carro te pasa encima, cae y la tierra lo tapa todo; luego te roza, derrapa en la nieve y te deslumbra
sfx('gente', 'Cheering_crowd_loud_whistle', 0, c[1] + .1, .55, ini=1.2, a=.005); B['motor'][:, :int(c[1] * SR)] *= 1.5
sfx('golpe', 'Deep_air_woosh', .5, .9, .8); sfx('golpe', 'Drum_deep_impact', 1.12, .9, .8); sfx('golpe', 'Body_impact_falling_into_the_sand', 1.14, .9, .55); sfx('golpe', 'Dirt_debris_falling', 1.16, 1.3, .45)
sfx('gente', 'Stadium_joy_shouting_crowd', c[1], c[2] - c[1] + .1, .3, ini=5.4, a=.1); sfx('gente', 'Winter_wind_loop', c[2], c[3] - c[2] + .1, .22, ini=1., a=.08)
sfx('gente', 'Whistling_stadium_crowd', c[3] - .05, ent - c[3] + .5, .16, ini=2., a=.1, z=.5)
for t in c[1:5]: sfx('golpe', 'Fast_air_sweep_transition', t - .16, .5, .42)
sfx('gente', 'Winter_wind_loop', c[4], ent - c[4] + 1.2, .2, ini=1., a=.15, z=.8)
# el celular viene hacia nosotros
sfx('golpe', 'Cinematic_transition_wind_swoosh', ent - .05, .9, .5, z=.4); sfx('golpe', 'Quick_zoom_impact', ui0 + .22, .6, .3, hi=3000)
# mientras se toca la pantalla, el público se oye lejos
# mientras se toca la pantalla suena la música del juego; el público se oye lejos
sfx('gente', 'Stadium_chaotic_loud_applause_drums_and_chants', ui0, va - ui0, .07, ini=4., a=.8, z=.3, hi=1500)
sfx('golpe', 'Cinematic_trailer_riser', va - 1.8, 1.77, .22, a=.4, z=.03); sfx('golpe', 'Air_woosh', cre, .8, .3)
# música: los compases 8-15 terminan justo en el «¡Ya!» y ahí entra el 16, con todo
CP = 4 * 60 / 104; A_, B_ = lee(W + '/musA.wav'), lee(W + '/musB.wav'); gA, gB = (.15 / np.sqrt((x[:, SR:6 * SR] ** 2).mean()) for x in (A_, B_)); k0 = 8 * CP - (va - ui0)
x = A_[:, int(k0 * SR):int(8 * CP * SR)] * gA; pon('mus', orilla(x, .25, .02), ui0, .8); pon('mus', orilla(B_[:, :int((fin_ - va) * SR)] * gB, .002, .9), va, .62)
# ¡Ya!: arranca, y cada país cae en el pulso
sfx('gente', 'Huge_crowd_cheering_victory', va - .05, 3.4, .3, ini=.6, a=.03, z=1.2); sfx('golpe', 'Big_cinematic_impact', va, 1.2, .7, ini=2.05, a=.003, z=.7)
P1 = [k for k in range(i0 + 2, n.index('y_a1') + 0)]
for j, k in enumerate(P1): sfx('golpe', 'Drum_deep_impact', c[k], .6, .5, a=.002); sfx('golpe', 'Fast_whoosh_transition', c[k] - .12, .4, .14)
sfx('gente', 'Cheering_crowd_loud_whistle', c[P1[0]], c[P1[-1] + 1] - c[P1[0]] + .1, .1, ini=.5, a=.3)
# otra vez entre la gente
k = n.index('y_a1'); sfx('golpe', 'Fast_air_sweep_transition', c[k - 1] - .16, .5, .42); sfx('gente', 'Stadium_joy_shouting_crowd', c[k] - .1, at('y_kf') - c[k] + .1, .36, ini=5.2, a=.06)
for t in c[k:k + 3]: sfx('golpe', 'Fast_air_sweep_transition', t - .16, .5, .4)
# cierre
lg = next(q[0] for q in P['TX'] if q[2] == 'p17') / F; sfx('golpe', 'Movie_trailer_epic_impact', lg, 2., .8, ini=.9, a=.003, z=1.); sfx('golpe', 'Drum_bass_hit', next(q[0] for q in P['TX'] if q[2] == 'p18') / F, .7, .5, a=.002)
sfx('gente', 'Huge_crowd_cheering_victory', at('y_kf') - .1, fin_ - at('y_kf') + .1, .34, ini=2.5, a=.1, z=1.1)
