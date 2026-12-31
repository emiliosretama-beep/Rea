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

## Versión 2: con voz (pedida por Emilio el 30/12)

- Emilio pidió voz y que diga el tiempo a vencer y el apodo de quien lo tiene. El apodo va en el
  letrero y en la primera fila de la tabla; no se guarda en este repositorio, que es público.
- Voz oficial (`es-es-concierge-4`, estilo en `promo/semana/estilo_reto.txt`), 24.3 s, juntando lo
  mejor de dos tomas. ⏳ Falta que apruebe la voz; el video se monta después, de unos 27 s.
- Antes de publicar, volver a leer la tabla: si cambió el primer lugar, hay que cambiar el letrero,
  la tabla y esa frase de la voz.
