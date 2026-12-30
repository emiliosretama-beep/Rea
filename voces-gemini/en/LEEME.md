# Muestras del copiloto en inglés (29/12/2026)

Emilio: «Ok, ahora hay que hacer las de en inglés. data inspirar en el Dirt Rally 2.0». Solo el estilo (notas encadenadas, firme, sin gritar); voces de catálogo, sin imitar a una persona real. `gemini-3.8-flash-tts`, `texto.txt` y `estilo.txt`. **Emilio eligió la 1 (`en-gb-training-12`): «Me gustó más la uno».** Cupo del día: 9 de 10.

| Archivo | Voz | Quién es en el catálogo | Tono |
|---|---|---|---|
| `1-firme` | en-gb-training-12 | Bristol, 41 años, rápida y enérgica | 200 Hz |
| `2-grave` | en-gb-podcaster-11 | Liverpool, 57 años, directa | 200 Hz |
| `3-joven` | en-gb-commercial-4 | Glasgow, 24 años, clara | 178 Hz |

`-limpia` es el audio tal cual (4.5 a 4.9 s). `-casco` lleva pausas de 0.2 s como máximo, `atempo=1.1` y el filtro de la 6: queda en 3.6 a 3.8 s, 4 sílabas por segundo. Con el estilo solo, las pausas junto a «eighty» salen de 0.6 a 0.8 s: hay que recortarlas.

## Notas completas (lista del chat «voces del copiloto»)

67 notas en `tanda1.txt` a `tanda5.txt`, para el cupo del 30/12 (después de las 08:00 UTC), con `en-gb-training-12`, `estilo_tanda.txt` (la 5 con `estilo_tanda5.txt`). Casi un segundo de silencio entre notas; la 5, con alegría.
**Los audios nuevos no se suben a este repositorio, porque es público:** van en una página privada de Emilio y se le pasa el enlace a ese chat.

## Notas completas (30/12/2026, 2:10 am)

Las 67 notas con la voz 1 (`en-gb-training-12`), modelo `gemini-3.8-flash-tts`, 7 audios de 10. Los audios **no** están aquí: van en la página privada, en `audio/en/tanda1.wav` a `tanda5.wav`, con los puntos de corte en `audio/en/cortes.json` (nota, archivo, de, a) y una muestra con casco ligero.

- **Tanda 1:** con el orden de `tanda1.txt` la voz se comió «Left three» dos veces y salió aguda (246 Hz). Salió completa con el orden de `tanda1c.txt` («Left three» primero); ya va reordenada como `tanda1.txt`, con medio segundo entre notas y volumen parejo.
- Tono medio: 192, 186, 159, 179 y 151 Hz. La de «into» (159 Hz) es unos 3 semitonos más grave que la 1: vigilar si se nota al alternarlas.
- Volumen: ±0.1 dB en la 1 y de ±1.1 a ±1.5 en las demás; emparejar al cortar.
- Se comprobaron con `trozos_copi_en.py`. Solo para DEV hasta aclarar los términos de Google.
