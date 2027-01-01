# «¿Es para Mac? ¿Para PC? ¿Para celular?»

Pedido por Emilio el 31/12/2026: explicar en qué aparatos se juega (vertical, horizontal, Mac, computadora) y la
calidad gráfica, «porque lo preguntan mucho». Formato del Reel que mandó (otro juego de rally): se toma la estructura
(tarjetas de color, recortes, notas a mano, cambios cada 2 o 3 s), no su verde, sus chistes ni su look.

- **Aprobado:** el guion y la voz. **Video entregado el 1/1/2027:** 35 s (1,050 cuadros), 1080x1920, −14.4 LUFS. Reemplazada por la versión 2.
- No contestó lo de su letra: las notas a mano van con una letra libre de derechos.
- Voz: `es-es-concierge-4`, `estilo_donde.txt`, hecha con `gemini-3.8-flash-lite-tts` porque el modelo normal
  respondió 503 y **los intentos fallidos también gastaron el cupo del día**. Con 503, no reintentar en bucle.

## Comprobado en el código del juego (30.12-Q)

- Sin instalar: Chrome, Edge, Firefox o Safari recientes, con WebGL 2.
- Teclado: flechas o WASD, Espacio = freno de mano, F = pantalla completa. Control: gatillos y stick; avisa «Mando conectado».
- Opciones → «Botones en pantalla: Mover y agrandar»; guarda un acomodo para vertical y otro para horizontal (`settings.tl`).
- Calidad: Baja (celulares viejos), Media (celular y tableta), Alta (computadora), Ultra (computadoras potentes).
- Si va lento baja primero la resolución y después la calidad. En ahorro de batería el aparato lo limita a 30 cuadros.
- ❓ No probado en una Mac ni con un control de verdad.

**Versión 2 (misma noche):** Emilio pidió «que el fondo de cada cosa sea el gameplay del recorrido del carro que se muestra,
difuminado». Ya no hay tarjetas lisas: detrás de cada aparato va la misma pasada, en el mismo cuadro, sin marcadores
(`fv`, `fp`, `fa` en `lista_donde.cjs` y `fk` en `lista_donde_cine.cjs`) con `gblur=sigma=6.5:steps=2` a 405x720. Detrás de «Sí» y
del navegador sigue el carro del arranque. **Aprobada por Emilio** (31/12, 11 p. m. de México) y **publicada por él**. Según capturas suyas que leyó el chat de comentarios, pasó de 34.2 mil a 56.2 mil vistas entre las 9:00 y las 11:01 del 1/1/2027. Los de anuncio se quedaron abajo («Se vienen grandes cambios», 652; «Falta tu nombre», 808): **contestar dudas de los comentarios funciona mejor que anunciar.**

## Cómo se hizo (`promo/semana/`)

1. `graba_partida.cjs lista_donde.cjs <W>/t`: partidas reales con marcadores y botones, en celular vertical (393x852),
   horizontal (852x393) y computadora (1280x800). Los botones y teclas que se encienden son los del piloto. También la misma
   curva en Baja, Media, Alta y Ultra con la resolución propia de cada una (`real:1`).
2. `cine.cjs` con `lista_donde_cine.cjs` (arranque en la nieve) y `COMPU=1 graba_ui.cjs` (menú en computadora).
3. `donde.html` (todo el diseño, función `pinta(t)`) y `pinta_donde.cjs` (lo dibuja cuadro por cuadro; 35 s en ≈ 1 minuto y medio).
4. `motor_juego.cjs`, `musica_juego.cjs <W>/mus.wav 8 16` y `sonido_donde.py`.

La letra a mano es Gochi Hand (licencia OFL, paquete `@fontsource/gochi-hand`; `MANO=` con la ruta del woff2).

Lo aprendido:
- El piloto entrenado guarda `S.trk`: se carga después de `startRace`, o sigue la carretera del menú.
- Los avisos del juego usan animaciones y relojes en tiempo real: hay que amarrarlos al cuadro del video.
- Al pasar de JPEG a H.264 hay que declarar `in_color_matrix=bt601:in_range=pc`; sin eso el amarillo se va al verde limón.
- `cine.cjs` fuerza las sombras (`Shadow.init`): no sirve para comparar calidades.

## Siguientes de la misma serie (propuestas; Emilio dijo «Si» a pasármelas, el guion falta)

1. «¿Se puede jugar con control en el celular?»: el código acepta mandos (gatillos y stick) y esconde los botones de la pantalla al conectarlo. ❓ Falta probarlo con un control de verdad en el iPhone.
2. «¿Se puede jugar sin internet?»: el chat de comentarios lo probó en un navegador de computadora (cargó, cortó la conexión y corrió un tramo). ❓ Falta probarlo en el iPhone, desde itch.io y en modo avión.
