# Muestras del copiloto con Gemini (29/12/2026)

Pruebas para el chat «Born to Rally: voces del copiloto». Modelo `gemini-3.8-flash-tts`, capa gratis (10 audios al día). Voces de catálogo, español de España; no imitan a nadie. Falta que Emilio elija.

| Archivo | Voz | Tono medido | Duración |
|---|---|---|---|
| `1-grave-es-es-concierge-12.wav` | es-es-concierge-12 | 115 Hz | 4.4 s |
| `2-media-es-es-assistant-3.wav` | es-es-assistant-3 | 146 Hz | 5.4 s |
| `3-rasposa-es-es-podcaster-7.wav` | es-es-podcaster-7 | 125 Hz | 5.0 s |

Todas usan `texto.txt` y `estilo.txt`; la 3 lleva además «Voz algo ronca y rasposa», porque el catálogo no tiene ninguna voz de España descrita como rasposa.

## Segunda tanda: más cerca del copiloto de DiRT Rally 2.0 (solo el estilo)

Emilio pidió «Hazla lo más parecido a la del dirt2.0». Es el estilo (notas encadenadas, tono plano, voz proyectada), con voces de catálogo: no se copia la voz del actor ni se usa audio del juego. No se pudo oír el original desde aquí. Usan `texto2.txt` y `estilo2.txt`. Hablan a 6.2 sílabas por segundo (las primeras, a 4.2 y 4.8) y duran 3.4 s.

- `4-copiloto-A-es-es-concierge-12` y `5-copiloto-B-es-es-podcaster-7`, cada una `-limpia` (sin efecto) y `-casco` (sonido de intercomunicador hecho con ffmpeg; ver el filtro abajo).
- Audios de Gemini usados el 29/12: 5 de 10.

Filtro de casco: `highpass=f=260,highpass=f=260,lowpass=f=3900,lowpass=f=3900,equalizer=f=1800:t=q:w=1.1:g=4,acompressor=threshold=0.08:ratio=5:attack=4:release=90:makeup=3,volume=1.6,asoftclip=type=tanh,loudnorm=I=-16:TP=-1.5:LRA=5`

## Tercera tanda: medida con la grabación de Emilio (29/12/2026)

Emilio mandó 68 s de pantalla de DiRT Rally 2.0. Se usó solo para medir el estilo; el audio no se guarda aquí ni se mezcla. Su copiloto habla a unas 5.5 sílabas por segundo, con pausas de 0.2 a 0.3 s, voz proyectada de unos 210 Hz (160 a 240) y enlaza las notas con «para» («izquierda dos para derecha tres»).

- `6-copiloto-C-es-es-concierge-12`: 5.5 sílabas por segundo, pausas de 0.25 y 0.35 s, 189 Hz. `-limpia` sin efecto y `-casco` con ecualización y compresión. Texto y estilo: `texto4.txt` y `estilo4.txt`.
- Se descartaron otras dos: salían a gritos (más de 250 Hz) y lentas.
- Audios de Gemini usados el 29/12: 8 de 10.

Filtro: `highpass=f=110,equalizer=f=350:t=q:w=1:g=4,equalizer=f=850:t=q:w=1.1:g=-4,equalizer=f=2700:t=q:w=1:g=4,lowpass=f=7500,acompressor=threshold=0.09:ratio=4:attack=4:release=90:makeup=2.5,asoftclip=type=tanh,loudnorm=I=-16:TP=-1.5:LRA=5`
