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
