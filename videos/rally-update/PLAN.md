# Reel de Born to Rally (vertical, 28.8 s)

Se arma con `promo/`. El borrador anterior de 39 s quedó descartado: Emilio lo
vio plano y con música simple. Referencia que mandó: un reel de Rally Vendetta
(16 mil likes). Se copia la estructura, no sus frases, logo ni música.

| Lo que hace el reel de referencia | Lo nuestro |
|---|---|
| Habla el creador, con humor y frases cortas | "I made a rally game!" |
| Salto de frente en el segundo 0 | Igual, y luego semáforo 3-2-1 con la música entrando en el verde |
| 1 a 3 palabras gigantes, la clave en color | Letra del juego (Saira Condensed), clave en placa amarilla |
| Corte cada 1 a 1.5 s, cámara siempre en movimiento | Cortes en el pulso (150 bpm), desenfoque, zoom y sacudidas |
| Logo y dirección al final | Logo del juego y botón amarillo de sus menús |

## Guion (hecho con las tomas de la segunda entrega)

Material: rama `claude/rally-material-video` (commit bf6c48d) más la horquilla, que se graba
con `promo/relevo/relevo.cjs`. El detalle de tiempos está en `promo/guion.json`.

| Segundos | Voz en inglés | Qué se ve |
|---|---|---|
| 0 a 1.6 | I made a rally game! | Salto de frente |
| 1.6 a 4.0 | And it just got its biggest update ever. | Semáforo: rojo, rojo, rojo, verde |
| 4.0 a 5.6 | Brand new look! | Arranque y carro entre los árboles |
| 5.6 a 10.4 | Eleven cars! It used to be three. | **Horquilla nevada de Montecarlo** (abajo) |
| 10.4 a 15.2 | Race on gravel, it comes out filthy. Race on snow, it comes out white. | **Los carros se ensucian** (abajo) |
| 15.2 a 19.2 | And if you crash, the damage follows you to the next stage. | Vuela hacia la cámara, se estrella contra una roca, y sale destrozado y con humo en el tramo siguiente (nieve). Placa CHAMPIONSHIP |
| 19.2 a 21.2 | There's a crowd now. No pressure. | Público y cabina |
| 21.2 a 24.0 | And every Monday, a new weekly challenge. | Pasadas rápidas |
| 24.0 a 28.8 | Born to Rally! Play it right now, in your browser. | Logo y botón |

**Horquilla de Montecarlo.** Asfalto con nieve alrededor. Cámara fija de TV, en
alto, no de helicóptero. La cámara no se mueve: pasan los carros. Es una sola
pasada y en cada golpe de la música cambia el carro: Rally 4, 3, 2, 1 y Legend.
Al final se ve al Legend alejarse, sin voz, solo motor y música. Sustituye a la
horquilla de tierra.

**Los carros se ensucian.** Mismo truco: el carro en la misma pose, limpio, y en
cada golpe más sucio. Primero en tierra, hasta quedar lleno de lodo o polvo;
después en nieve, hasta quedar cubierto. Textos: *FILTHY* y *WHITE*.

**Se quitó:** "And four of them are rally legends!" y sus tomas, porque el Legend
ya sale en la horquilla. También "Gravel! Tarmac! Snow! Sand!", que ahora se
cuenta con la suciedad.

## Datos confirmados por la sesión del juego

- La suciedad pasa en tierra, arena y nieve; en asfalto solo polvo gris. Por eso en Montecarlo los carros salen casi limpios.
- En nieve queda blanca sobre todo la mitad de abajo.
- El daño pasa de tramo a tramo solo en el campeonato (la placa lo aclara).

**Versión aprobada por Emilio el 24/12/2026** ("Ya quedó chido"): voz corrida, trap, 28.8 s, 1080p.

**VERSIÓN FINAL, aprobada por Emilio el 24/12/2026** ("Déjalo así"): Montecarlo nuevo (juego `5d8a301`) y cierre con
"PLAY FREE" y el link `eragames.itch.io` (la página del estudio; él prefirió la corta). Misma voz, música y duración.
- Relevo de carros en la horquilla nueva (metros 1012 a 1041, de regreso y de día), con cámara de TV fija (`promo/relevo/relevo.cjs`).
- Salida del túnel en "Brand new look"; público con bengalas rojas y paso del carro en "There's a crowd now" (`promo/relevo/montecarlo.cjs`).
- Menú del reto semanal regrabado con el estilo nuevo. Las demás tomas son de antes de `5d8a301`: el trazado de algunos
  tramos cambió un poco, pero carros y paisaje son los mismos.

## Voz y choque (segunda corrección de Emilio)

- Descartó am_michael y pidió más emoción. Mandó como referencia la voz del reel de Rally Vendetta.
- Medido en esa voz: 10 dB sobre la música, 4.8 sílabas por segundo, casi sin pausas, brillante. Se copia el
  estilo, no la voz de esa persona: es la voz de fábrica de Chatterbox, de corrido (`voz_corrida.py`, `corta_voz.py`).
- El choque se rehízo con `promo/relevo/choque.cjs`: física del juego contra una roca de Colinas
  del norte. Las abolladuras y los pedazos usan funciones del juego, pero con más fuerza que en
  una carrera normal.

## Antes de publicar

- Pasar a la estable y subir a itch.io la versión con la suciedad y los tramos nuevos: las tomas salen del DEV.
- Probarla en un iPhone o iPad real.
- No mencionar la clasificación online hasta que esté activa.

## Música y efectos

Emilio descartó la música hecha por código, las tres de OpenGameArt y los efectos
sintéticos (sonaban planos). Ahora los efectos son grabaciones reales de Mixkit.
**Música elegida por Emilio (24/12/2026): la 1, trap, "Need for speed" de Arulo.**
No usar golpes de metal o espada ni silbidos agudos: no le gustaron.

Las cuatro que escuchó, de Mixkit (`audio.py --pista <canción> <bpm> <caída>`):

| Opción | Canción y autor | bpm, caída |
|---|---|---|
| 1 trap | Need for speed, Arulo | 140.04, 12.02 |
| 2 electrónica | Trap Electro Vibes, Alejandro Magaña | 139.0, 9.446 |
| 3 tambores de tráiler | Epical Drums 05, Grigoriy Nuzhny | 150.02, 64.81 |
| 4 psytrance | Infected Mushroom Vibes, Alejandro Magaña | 145.0, 32.564 |

La licencia de la música sirve para redes, no para ponerla dentro del juego.
