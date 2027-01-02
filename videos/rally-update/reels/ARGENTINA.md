# Video de Argentina (país nuevo)

Lo pidió Emilio el 1/1/2027 a las 2:56 am, en el chat del jefe: «dile al de videos que empiece a hacer el de Argentina». También quiere un puente en el primer tramo (Vado del Tala).

- **Argentina ya salió** (Emilio, 1/1/2027 a las 11 am: «ya salió»). El video dice «ya disponible». A esa hora el `index.html` del repositorio Rally seguía en la 30.12-Q, sin Argentina, y desde aquí itch.io no deja ver la página: pedirle que lo confirme antes de publicar.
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

## Versión 3 (1/1/2027): lo que corrigió Emilio

«Argentina no debe decir muy pronto porque ya salió; que se vea más cinematográfico; la cámara de cabina centrada, por donde verían ellos; que el carro suene más; enséñale a tu piloto a ir muy rápido.»

- **Luz:** otoño con el paisaje Cálido (`o:{season:'otono',amb:'fac'}` y `amb:'fac'`): es la luz del propio juego, sin mover el sol. Trechos a contraluz persiguiendo al carro: Cóndor 280-360, 920-1180 y 1440-1520; Giulio 2040-2440; Tala 240-300. De frente: Tala 1240-1440.
- **Desenfoque de movimiento del propio juego** (`mblur:1`), solo en las tomas que van pegadas al carro. En las aéreas o de lado emborrona al carro: ahí, `mblur:0`.
- **Cabina:** la cámara de cabina del juego tal cual (`cab:1`, sin `cam`). El volante queda al centro, como la ve quien juega.
- **Piloto:** zonas largas (300 a 660 m) para llegar lanzado, `OFF=.25` para cortar por dentro. Archivos `pro_arg/x1b` a `x9`. Contra el automático: salto 14.5 a 11.2 s, peña 15.8 a 12.6, arco 13.3 a 11.1, puente del Tala 16.3 a 12.6.
- **Sonido:** `MOTOR=-11.5` en `sonido_lanza.py` (antes −16.5) y la música más abajo.
- **Gancho nuevo:** el carro vuela por encima de la cámara (`a`).
- La lista es `lista_arg3.cjs`; carpeta de trabajo `warg3`.
- **Resultado:** `argentina-v3.mp4`, 26.5 s, 1080x1920, −14.2 LUFS, sin cuadros negros ni congelados; las once tomas con 0 golpes y 0 salidas. El motor quedó 10.5 dB por encima de la música (en la versión 2, 1.9 dB). El plan es `plan_arg3.json`.
- **Ojo:** el archivo del piloto tiene que existir antes de lanzar `cine.cjs`; si no, maneja el automático sin avisar. Comprobar los km/h en el registro.
- ⏳ Falta que Emilio la apruebe.

**Versión 4 (1/1/2027, 1:10 pm):** Emilio: «al final que diga que cuál quieren que sea el siguiente». El cierre ya no pregunta «¿En qué pista lo supiste?»: sale «Argentina, ya disponible» y lo último es «¿Cuál país quieren que sea el siguiente?», con el link debajo. No mencionar qué país sigue. **Aprobada por Emilio** (1/1/2027) y pidió: «ponle la voz».

## Voz (voz oficial `es-es-concierge-4`) — guion propuesto, sin gastar cupo todavía

| Segundo | Frase |
|---|---|
| 0.2 | ¿Qué país es? Te doy tres pistas. |
| 3.1 | Tierra colorada. |
| 5.1 | Piedras gigantes. |
| 7.2 | Puentes colgantes... |
| 10.4 | ¡Argentina! |
| 11.3 | Ya está en el juego. |
| 12.9 | Tres tramos nuevos... |
| 15.6 | porque ustedes los pidieron. |
| 17.6 a 22.3 | (sin voz: cabina y motor) |
| 22.4 | Juégala gratis en itch.io. |
| 24.1 | ¿Cuál país quieren que sea el siguiente? |

Orden de siempre: su sí al guion, audio completo, su sí al audio, montaje. Con voz, la música y los golpes bajan; el motor manda en la cabina.

**Voz grabada el 1/1/2027** (Emilio dijo «Si» al guion): toma `a2`, `gemini-3.8-flash-lite-tts`, `estilo_arg.txt`; se usó un intento de cada modelo. Gana a la `a1` porque «¡Argentina!» sale 3 dB más fuerte y más aguda. Tiempos en el video: `warg3/voz/plan.json`. **Aprobada por Emilio.**

## Versión 5, con voz (1/1/2027)

- Mismo video que la 4; solo cambia el sonido. Archivo `argentina-v5-con-voz.mp4`, 26.5 s, −14.2 LUFS.
- Mezcla: `VOZ=-11 BAJA=.86 HUECO=.92 MOTOR=-9 EFECTOS=efectos_arg.py sonido_lanza.py ...`, con la voz en `plan_arg_voz.json`.
- **`HUECO` es lo que hizo entendible la voz con el motor fuerte:** le quita al resto las frecuencias de 600 a 5000 Hz solo mientras habla. Con pura bajada de volumen se entendía «tres cosas» y «tamos globos»; con el hueco, todo. Así el motor puede ir más fuerte: la cabina quedó 1.7 dB arriba de la versión 4.
- Crédito en el post: «Sonido de cabina: efksound (CC BY 3.0)». Lleva etiqueta de IA en TikTok e Instagram por la voz.
- ⏳ Falta que Emilio la apruebe y que confirme que Argentina está en itch.io.

## Versión 6 (1/1/2027): reducción natural

Emilio: «No bajes tanto el audio del carro cuando habla la voz, hazlo un poco más natural la reducción de audio».
- El motor bajaba 19.8 LU mientras hablaba la voz; ahora 7.0, con entrada y salida de 0.3 s y sin subir y bajar entre frases seguidas. La voz queda 7.5 LU arriba y se sigue entendiendo.
- Lo que lo permitió: emparejar las frases que salían bajitas (`voz_arg2.wav`, las pistas subieron 3 dB) y darles presencia, en lugar de hundir el carro.
- Mezcla: `VOZ=-9.5 BAJA=.36 HUECO=.55 HUECO_HZ=900,5000 SUAVE=.3 MOTOR=-10`. **Usar estos valores de arranque en los próximos videos con voz.** `sonido_lanza.py` imprime cuánto baja el motor: la meta es de 6 a 8 LU.
- Archivo `argentina-v6.mp4`. ⏳ Falta su sí.

**2/1/2027:** la 01.01-A, con Argentina, se subió a itch.io (commit `d723703` del repositorio Rally, 3:12 UTC). Ya se puede publicar el video.
