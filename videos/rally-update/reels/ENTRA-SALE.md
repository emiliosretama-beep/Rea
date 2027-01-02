# «Entra en Suecia, sale en Grecia»

Idea del 31/12/2026, a partir de un video que mandó Emilio (aficionados grabando rally, 5 s tranquilos y
luego un corte cada medio segundo con la música). De ese video se toma solo la estructura.

- **Idea propia:** el carro cruza una frontera a media curva. Lo que ya la pasó está en el otro país.
- **Estado:** prueba de 5.07 s entregada (152 cuadros, 1080x1920, −14.2 LUFS). ⏳ Falta el sí de Emilio para el video completo.
- Sin voz. Primer texto: «ENTRA EN SUECIA» / «SALE EN GRECIA», y el gancho pasa antes del segundo 2.

## Música

Emilio dice que la canción del video de referencia no tiene derechos de autor. ❓ Por confirmar: nombre o
link, para bajarla limpia y leer su licencia antes de publicar. No se sube al repositorio.
En esa grabación el golpe está en el segundo 5.25 y el pulso doble dura 0.529 s.

## Cómo se empata el movimiento (`promo/semana/`)

1. Curvas gemelas: mismo lado, radio y giro parecidos. Björkheden m966 (radio 13, 128°) y Elatos m1674 (radio 11, 144°).
2. `traza_pro.cjs` dos veces por curva: la segunda con `DER=.1`, `ZONA=` y el piloto de la primera (sin él no usa el freno de mano). Resultados en `pro_paso/`.
3. `cine.cjs … ma,mb hoja` deja la posición del carro en cada cuadro.
4. `empata_paso.py` busca los dos cuadros donde el carro se mueve igual y una cámara fija válida en los dos países (modo `mundo` de `cine.cjs`).
5. `monta_paso.py` hace la frontera (7 cuadros) y `sonido_paso.py` pone motor, gente y canción.

Resultado: 10 a 20 cm de diferencia durante el cruce, a 66 y 65 km/h, sin acelerar el video.
Otras gemelas medidas: Björkheden m376 (radio 13, −88°) con Elatos m129 (radio 14, −75°); Kalldal m578 (radio 12, −150°) con Petrovouni m549 (radio 11, −148°).

## Video completo: «Entra rápido» (31/12/2026)

Emilio, sobre la prueba: «que sea entramos rápidos y al ras del coche, y que sea en el Nopal R2 con la tercera librea».
11.4 s (342 cuadros), 1080x1920, −14.2 LUFS, sin voz. **Publicado por Emilio** (me lo dijo el 1/1/2027).

- **Una sola toma:** la cámara va a medio metro del suelo y nunca suelta al Nopal R2 (`LIBS='{"r2":2}'`, la turquesa con la X blanca).
- **Orden:** Suecia, Grecia, Montecarlo de noche, Portugal, Alemania, Finlandia, Reino Unido con lluvia y España, que cierra con un salto. Los cruces caen en los pulsos 0, 3, 5, 7, 9, 10 y 11 de la canción.
- **Velocidades reales** en las curvas: de 99 a 166 km/h (en Grecia, de 68 a 99). Cero golpes y cero salidas.
- **La frontera es un plano en 3D:** con la profundidad de cada toma (`.prof`) se sabe qué queda antes y qué después.

Rehacerlo: `plan_ras.py <mapas> <W>` → `cine.cjs` con `LISTA=./ras.cjs` → `motor_juego.cjs` → `textos.cjs` → `monta_ras.py` y `sonido_paso.py`. Con argumentos extra, `plan_ras.py` escribe `prueba.json` para comparar lugares en `hoja`.

Lo aprendido:
- La carretera va más alta que el terreno: la cámara tiene que sumar `S.W.prof.lift`, o se mete debajo en las rampas.
- La cámara sigue el rumbo exacto del carro (`lag:1`). Con retraso se asomaba el carro del país siguiente.
- El cielo tiene que cambiar fundido en 8 cuadros: en uno solo parece flashazo.
- `.prof` guarda primero el byte bajo (`<u2`).
