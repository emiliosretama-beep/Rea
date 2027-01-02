# «Falta tu nombre» (premio del reto semanal)

Pedido por Emilio el 30/12/2026: el ganador del reto semanal tendrá su propio video.

- **Decidido por Emilio:** cuenta solo el reto que termina el domingo 3 de enero de 2027 a las
  6 p. m. (hora de México); idea «Falta tu nombre»; primero sin voz y, si no le gusta, con voz.
- **No se publica** hasta que él apruebe el video y suba la actualización a itch.io.
- Estado: versión 1 entregada, sin voz, 22.5 s (675 cuadros), 1080x1920, −14.3 LUFS. ⏳ Falta su sí.

## Datos del reto (leídos el 30/12 a las 5:36 p. m., México)

Harjuvaara (Finlandia), Titán R1, invierno, de día, seco. 184 pilotos. Mejor tiempo 1:39.850.
En el juego, el invierno de Finlandia no lleva nieve. El siguiente reto es Grecia con el Lino 208.
Si el mejor tiempo cambia antes de publicar, hay que corregirlo en `ui_reto.json` y en el reloj de
`textos_reto.json` (T=99.85), y volver a montar.

## Cómo se hace (`promo/semana/`)

`lista_reto.cjs` (tomas), `pro_reto/` (pilotos entrenados), `ui_reto.json` (menú real, con apodos
de ejemplo), `textos_reto.json`, `monta_reto.py`, `efectos_reto.py` (con `sonido_lanza.py`).

## Por confirmar con Emilio

- ❓ Cómo se comprueba quién ganó: la tabla solo guarda el apodo. Propuesta: que mande captura
  de su tiempo y su clip.
- Si el ganador es menor: apodo y juego, sin cara ni datos personales, salvo que él y sus papás quieran.

## Versión 2: con voz (30/12)

- Emilio pidió voz y que diga el tiempo a vencer y el apodo de quien lo tiene. **Aprobó la voz** el 30/12.
  27.7 s (831 cuadros), 1080x1920, −14.3 LUFS. **Publicado por Emilio** (me lo dijo el 1/1/2027).
- El apodo va en el letrero, en la primera fila de la tabla y en la voz, pero no en este repositorio,
  que es público: `APODO='…' textos_reto.py salida.json` y, en `ui_reto.json`, cambiar «¿TU NOMBRE?».
- Voz oficial (`es-es-concierge-4`, `estilo_reto.txt`), juntando lo mejor de dos tomas.
- A las 6:09 p. m. (México) seguía el mismo primer lugar, con 1:39.850 y 187 pilotos. Volver a leer la
  tabla justo antes de publicar: si cambió, hay que cambiar letrero, tabla y esa frase de la voz.

Lo aprendido:
- Cámara delante del carro: usar `modo:'via'` (va por la carretera). Con `sigue` se mete bajo el suelo en las curvas.
- El celular crece hasta caber entero y pasa a pantalla completa; nunca se acerca recortado.
- Bajo una frase corta de voz, sin golpes de tambor y con el motor a ≈ 0.3: lo tapaban y se entendía otra cosa.
- `textos.cjs` numera los letreros por orden, no por `en`. `monta_*.py --cuadros` va en segundos.
