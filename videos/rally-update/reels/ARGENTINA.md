# Video de Argentina (país nuevo)

Lo pidió Emilio el 1/1/2027 a las 2:56 am, en el chat del jefe: «dile al de videos que empiece a hacer el de Argentina». También quiere un puente en el primer tramo (Vado del Tala).

- **Argentina no está publicada** (Emilio, 1/1/2027: «todavía no subas Argentina»). En el video: «muy pronto», nunca «ya disponible».
- **Juego:** DEV 31.12-B (`/home/user/videos-tmp/juego31b`) o posterior.
- **No anunciar** rival estrella, premios, récord mundial ni campeonato ahí: solo dan medallas.
- Nombres de los tramos, provisionales: no ponerlos en grande sin su sí.
- **Vado del Tala ya tiene su puente** (colgante, metros 1246-1284, sobre el río; DEV 31.12-C). Desde la 31.12-D los puentes están abiertos por abajo de verdad: grabar los puentes con esa o posterior (`juego31c`).

## Lugares medidos (metros desde el inicio del trazado)

| Tramo | Qué hay |
|---|---|
| Cóndor (`condor`) | arco de roca 331; salto 787; cornisa 1140-1260; puentes colgantes 1453-1495, 1750-1790 y 2031-2082; horquilla 1878 (61 personas a menos de 16 m); meta entre peñas 2340-2373 (62) |
| Giulio (`giulio`) | arena clara y piedras de granito; peña que se asoma 1087; vado 1327-1363; salto 1960; llegada con árboles de otoño 2960-3007 (70) |
| Tala (`tala`) | cruces de río 261, 762 y 1144; salto 600; horquilla 941; puente colgante 1246-1284; campamento 1480-1510 |

- **Sin banderas a la vista:** Cóndor 1100-1300, Giulio 800-1400.
- **Cámaras que sirven:** detrás del carro, al ras y desde el aire. **No sirven:** muy bajas junto al camino (la pista tapa al carro), ni desde el fondo de la quebrada (el piso del puente tapa al carro). La mejor de un puente es desde arriba y a un lado (`u4`).

## Propuesta 1: «¿Qué país es?» (1/1/2027, sin voz)

Un juego de adivinar: tres pistas y la respuesta es la bandera en la torre del puente. 44 pulsos de la música del juego (25.4 s).

| Pulsos | Toma | Letrero |
|---|---|---|
| 0-4 | el Yarará R1 viene cruzado por la cornisa del Cóndor | ¿QUÉ PAÍS ES? / TIENES 3 PISTAS |
| 4-8 | la cornisa desde el aire | PISTA 1: TIERRA COLORADA |
| 8-12 | la peña del Giulio | PISTA 2: PIEDRAS GIGANTES |
| 12-21 | cruza el puente colgante; la cámara se frena y sube a la bandera, con el sol detrás | PISTA 3: PUENTES COLGANTES, y ARGENTINA, MUY PRONTO |
| 21-37 | arco de roca, horquilla con público, cabina en el puente, salto por encima de la cámara, árboles de otoño | 3 TRAMOS NUEVOS / PORQUE USTEDES LO PIDIERON |
| 37-44 | la meta | ¿EN QUÉ PISTA LO SUPISTE? y el link |

- Carro: Yarará R1 (la yarará es una víbora de Argentina). Pilotos entrenados en `pro_arg/`.
- Rehacerlo: `cine.cjs` con `LISTA=./lista_arg2.cjs` (a4, b, c, d2, k2, h, i, j, g7, z a escala 2) → `textos_arg.py` y `textos.cjs` → `motor_juego.cjs` y `musica_juego.cjs` (compases 8 y 16) → `monta_arg.py` y `sonido_lanza.py` con `EFECTOS=efectos_arg.py`. El plan está en `plan_arg.json`.
- No poner «Argentina» ni la bandera en la portada ni en la primera línea del texto del post: arruina la adivinanza.
- ⏳ Falta que Emilio la vea. También: nombres de los tramos (en la cabina se lee «Paso del Cóndor»), y el Vado del Tala cuando tenga el puente.

**Versión 1 entregada a Emilio el 1/1/2027, ~3:30 am** (`argentina-v1.mp4`, 25.4 s, 1080x1920, −14.2 LUFS, sin cuadros negros ni congelados; las diez tomas con 0 golpes y 0 salidas). El motor de la toma `z` va con `SIN_TRUENOS=1`.
- Crédito en el texto del post, por la toma de cabina: «Sonido de cabina: efksound (CC BY 3.0)».

**Versión 2 (1/1/2027, ~3:50 am):** entra el Vado del Tala con su puente nuevo (toma `u4`, grabada con la 31.12-D) entre el arco y la horquilla. 46 pulsos, 26.5 s. El plan actual es el de `plan_arg.json`.
