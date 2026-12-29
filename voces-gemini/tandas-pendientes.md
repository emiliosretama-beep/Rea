# Notas del copiloto por grabar (lista del chat «voces del copiloto», 29/12/2026)

**Emilio aprobó la tanda 1 de prueba el 29/12 («Si ya hazlo»).** El modelo normal ya no tenía cupo (se renueva a las 08:00 UTC, 2:00 am en CDMX), así que `tanda1-lite.wav` se hizo con `gemini-3.8-flash-lite-tts`: las 16 notas salen completas y se pueden cortar (dos pares van casi pegados: «Derecha cinco / Para salto grande» y «Derecha cuatro / Para izquierda tres»), pero suena más grave que la 6 (unos 150 Hz contra 189). Falta repetirla con el modelo normal.

**Emilio aprobó las cinco tandas el 29/12:** «A las 2 cuando se vuelva a habilitar el cupo, haces todas las pruebas, se la mandas al de las voces». Están en `tanda1.txt` a `tanda5.txt`; la 5 usa `estilo_tanda5.txt`. Son para DEV: publicarlas en el juego sigue pendiente de los términos de Google. Primero solo la tanda 1, de prueba. WAV de 24 kHz sin efecto de casco, un archivo por tanda (`tanda1.wav`...); ese chat corta e iguala.
Voz `es-es-concierge-12`, `gemini-3.8-flash-tts`, `estilo4.txt` más: «Lee cada nota por separado, con medio segundo de silencio entre una y otra; todas con la misma voz, volumen y ritmo rápido. No añadas palabras.» Una nota por línea.

1. Izquierda tres. / Larga. / Ochenta. / ¡Ojo! / Derecha cinco. / Para salto grande. / Izquierda cuatro. / Derecha tres. / Derecha cuatro. / Para izquierda tres. / Para derecha cuatro. / Horquilla izquierda. / ¡Hielo! / Rasante. / Cincuenta. / Ciento veinte.
2. Izquierda uno. / Izquierda dos. / Izquierda cinco. / Izquierda seis. / Derecha uno. / Derecha dos. / Derecha seis. / Horquilla derecha. / Con grava. / Con hielo. / Con nieve. / ¡Nieve! / Salto. / ¡Salto grande! / Para... / ¡Vamos!
3. Para izquierda uno. / Para izquierda dos. / Para izquierda cuatro. / Para izquierda cinco. / Para izquierda seis. / Para derecha uno. / Para derecha dos. / Para derecha tres. / Para derecha cinco. / Para derecha seis. / Para horquilla izquierda. / Para horquilla derecha. / Para salto. / Para rasante. / Túnel. / Para túnel.
4. Cuarenta. / Sesenta. / Setenta. / Noventa. / Cien. / Ciento diez. / Ciento treinta. / Ciento cuarenta. / Ciento cincuenta. / Ciento sesenta. / Ciento setenta. / Ciento ochenta. / Ciento noventa. / Doscientos.
5. (con alegría) ¡Meta! Buen tramo, muy bien. / ¡Meta! ¡Y nuevo récord, vamos! / ¡Meta! Rally completado. ¡Enhorabuena, campeón! / ¡Meta! ¡Somos campeones del mundo! ¡Increíble! / ¡Meta! Campeonato terminado. ¡Buen trabajo!

## Términos de Google (leídos el 29/12/2026 en ai.google.dev/gemini-api/terms)

- «Google won't claim ownership over that content»: no reclama los audios, y quien los usa responde por ellos.
- «You must be 18 years of age or older to use the APIs».
- No usar el servicio como parte de una aplicación «directed towards or likely to be accessed by individuals under the age of 18». No queda claro si alcanza a audios ya generados que van dentro de un juego.
- En la capa gratis, Google usa lo enviado y lo generado para mejorar sus productos.
- No encontré una frase que permita o prohíba expresamente distribuir los audios en un juego. Aclararlo antes de publicar.

## Al generarlas

Si una tanda sale floja o cambia un poco el timbre, no repetirla: mandarla al chat «voces del copiloto», que revisa nota por nota y pide solo las que falten. Repetir únicamente si el audio sale roto o incompleto.

## Hechas el 29/12/2026 a las 08:06 UTC (`tanda1.wav` a `tanda5.wav`)

Modelo `gemini-3.8-flash-tts`, voz `es-es-concierge-12`, sin efecto. 5 audios de 10; ninguna repetida. La transcripción automática reconoce las 67 notas.

| Tanda | Cómo salió | Tono | Volumen |
|---|---|---|---|
| 1 | **Pegada**: 16 notas en 9 trozos, con huecos de 0.05 a 0.13 s | 152 a 218 Hz | -16 dB |
| 2 | 16 trozos limpios | 146 a 211 Hz | -17 dB |
| 3 | 16 trozos limpios; «Túnel» y «Para túnel» más agudas (unos 250 Hz) | 169 a 253 Hz | -15 dB |
| 4 | 14 trozos limpios, unos 3 dB más baja | 142 a 186 Hz | -19 dB |
| 5 | Las cinco frases completas | 126 a 172 Hz | -17 dB |

El chat «voces del copiloto» revisa y dice cuáles repetir. No publicar en el juego hasta aclarar los términos de Google.

**Tanda 1b (08:12 UTC):** repetición de la 1 pedida por el chat de las voces, más «Túnel» y «Para túnel». 18 notas en 16 trozos: solo quedan juntas «Derecha cinco / Larga» (4.79 a 5.68 s) y «¡Ojo! / ¡Hielo!» (6.11 a 6.73 s). «Túnel» sigue aguda (281 Hz); «Para túnel» ya no (182 Hz). Cupo: 6 de 10.
