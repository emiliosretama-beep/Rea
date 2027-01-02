# Video de lanzamiento de la actualización grande

Pedido por Emilio el 29/12 a las 23:37 (se lo dijo al jefe y luego aquí): cosas nuevas, sombras cinematográficas, sin texturas que no estén en el juego, explicando la interfaz. «Lo más cinematográfico posible pero sin inventar».

- **No publicar hasta que Emilio confirme que ya subió la actualización a itch.io.**
- **Look:** calidad Ultra y ambiente «Normal» del propio juego (`settings.amb='new'`), con su luz: Tarde dorada, Sol de medianoche, Cumbres rosas... Sin `D.luz`, sin `cine_post.py`, sin mover el sol. `contraluz.cjs` dice en qué metros de cada tramo queda el sol detrás del carro.
- **Juego:** DEV 30.12-M (`/home/user/videos-tmp/juego30`). Pantallas reales a 390x844.
- **Votación A o B (TikTok, 29/12 23:50):** A 167, B 9, contado con una regla sencilla. Gana A, el motor nuevo.
- **Crédito obligatorio en el texto del post:** cabina de efksound (CC BY 3.0) y truenos de klankbeeld (CC BY 4.0). Ver `docs/CREDITOS-SONIDO.md` del repositorio Rally.
- **Cuidado:** nada de marcas, cifras de cuadros por segundo ni «sonidos reales de X».
- **Gancho:** el Súbito vuela por encima de la cámara en `coed` (m1722 a 1779, cámara fija en m1766).

## Cambio de rumbo (Emilio, 29/12 al filo de la medianoche)

«Quiero hacer algo diferente a los miles de videos que hay de gente haciendo juegos de rally con guiones de IA y voces de IA. Hay que ser únicos y diferentes.» **No usar para este video la voz de Gemini ni un guion de anuncio.** El primer guion queda descartado.

Propuesta: **la hoja de ruta**. Emilio es piloto de verdad: las novedades se cantan como notas de copiloto, con su voz grabada en el celular y escritas con su letra (skill `mi-letra`) en una tira de cuaderno sobre el juego. Las notas las corrige él; lo que yo escriba es solo borrador. Su voz y su letra salen en público solo si él dice que sí. No poner «hecho sin IA»: no es verdad.

**Segunda propuesta (Emilio pidió «otra idea»): «Te toca», grabado por el público.** Sin voz, sin narrador y casi sin texto; solo el sonido del juego. La cámara es el celular de un aficionado a la orilla del camino (`lista_publico.cjs`: a 1.65 m, con pulso, el carro se oye antes de verse).
1. 0-3 s: el Súbito sale volando por la loma (Reino Unido). 2. 3-10 s: cuatro o cinco países, un carro nuevo en cada uno. 3. Silencio, no viene nadie: «te toca». 4. Ese mismo celular abre el juego: Jugar, país, tramo, Personalizar, ¡A correr! 5. Los mismos lugares, ahora manejando: cabina, notas, rival estrella, truenos. 6. Se pasa frente al público con los brazos arriba. «Born to Rally. Gratis.»

**A Emilio le gustó «Te toca», pero pidió un gancho para que la gente se quede, y ver referencias reales.** Gancho propuesto, con prueba de 6.4 s: **«Nunca te pares aquí»** (el Súbito pasa por encima de la cámara) / «Ni aquí» (Terra Blanca) / «Aquí menos» (nieve) / «¿Quién te dijo que aquí?» (túnel de noche) / negro / «Mejor maneja tú», y de ahí se abre el juego. Tomas en `lista_nunca.cjs` (n2, n3, n5, n6).

Lo aprendido de las grabaciones reales (cortos públicos de TikTok, solo para estudiarlos; YouTube pide iniciar sesión y no se salta):
- Cámara baja, con pasto, nieve o cabezas delante, mirando a la loma. El carro sale chico y llena el cuadro en menos de un segundo.
- El que graba llega tarde: el carro se sale del cuadro al pasar.
- La nube de tierra tapa la cámara casi un segundo. No cortarla: es la mejor parte.

## Versión 1 completa (30/12, 1:10 am): «Nunca te pares aquí»

35.2 s, 1080x1920, sin voz. La graba un aficionado; de su celular (un iPhone sin logo) sale el juego.

| Tiempo | Qué se ve |
|---|---|
| 0.0 | Grecia, el Súbito cae del salto entre el público: «NUNCA TE PARES AQUÍ» |
| 1.4 / 2.6 / 3.7 | España «NI AQUÍ», el salto de Portugal «AQUÍ MENOS», Montecarlo de noche «¿QUIÉN TE DIJO QUE AQUÍ?» |
| 5.0 | Suecia con aurora, un aficionado grabando con su celular: «MEJOR MANEJA TÚ»; la cámara entra a su mano y el celular viene al frente |
| 6.1 | Interfaz real: 8 países, 24 tramos, 16 carros, «Hazlo tuyo», ¡A correr! |
| 15.2 | La pantalla crece hasta llenar el cuadro con el 3, 2, 1 |
| 17.9 | «¡Ya!»: arrancada en Steinplatte, curva de las piedras; el mismo carro queda clavado y cambia el país (los ocho) |
| 29.4 | Otra vez entre la gente: bengalas y un niño en hombros, los dos en Steinplatte |
| 31.7 | Logo, link y «Grabado en calidad Ultra» |

- **Lo que corrigió Emilio en el camino:** nada de lugares que podrían ser de cualquier tramo (tierra y cielo); nada de los países de siempre; de cada tramo su lugar más vivo, con gente o grandioso; de Alemania, Steinplatte en la arrancada y las curvas con piedras, **no las casas** («es la misma casa con otro diseño»); de los ocho países; cortes fluidos; el celular con forma de iPhone.
- **Cómo encontrar lugares vivos:** contar el público real del juego (`S.W.fans`) a menos de 16 m por cada 20 m de tramo; `tras_gente.cjs` calcula dónde pararse detrás de la gente sin árboles ni cerros en medio. La cámara va por fuera de la curva.
- **Datos comprobados en el juego:** de 11 a 24 tramos y de 12 a 16 carros (27.12-C contra 30.12-N); 8 países.
- **Sonido:** motores del juego (`motor_juego.cjs`), toques y cuenta regresiva con sus mismos osciladores, y la música que compone el propio juego (`musica_juego.cjs`, 104 pulsos por minuto; los países cambian en el pulso). Público y golpes de Mixkit.
- **Rehacerlo:** `lista_lanza.cjs` (gi, z1, tg1, he, hd, bg2, ga, gb, g3b, gd, g6b, gc, g8b, sg4, sg3, kf a escala 2) → `graba_ui.cjs` con `ui_lanza.json` → `iphone.cjs`, `textos.cjs` con `textos_lanza.json` → `motor_juego.cjs` y `musica_juego.cjs` (compases 8 y 16) → `monta_lanza.py` y `sonido_lanza.py`. Los planes son `plan_lanza.json` y `plan_ui_lanza.json` (en la carpeta de trabajo se llaman `tomas_plan.json` y `ui_plan.json`).
- Nota para Muse: `mh46x0kq73`. Archivo final: 1,056 cuadros, −14.3 LUFS, pico −1.1 dB, sin cuadros negros ni congelados.
- Sin publicar: espera el sí de Emilio y que suba la actualización.

## Versión 2 (30/12, 1:30 am): 35.57 s

Emilio sobre la v1: «con diferentes carros» y «no me gustan los ángulos de *nunca te pares aquí*: no tiene sentido que no te pares ahí. Usa los ángulos pasados pero con los nuevos lugares». Lo demás se queda igual.

- **Gancho:** los cuatro ángulos de `lista_nunca.cjs`, parado en la línea del carro: Portugal, el Mítico VI pasa por arriba y se le ve la panza; Alemania, el Lino 206 sale del arco de Steinplatte y roza; Suecia de día, el Coloso derrapa en la nieve; Montecarlo de noche, el Yarará R1 de frente con los faros.
- **Los 16 carros, uno por toma** (`z_*` en `lista_lanza.cjs`), y la etiqueta de cada país lleva el nombre del carro.
- **Error que no hay que repetir:** con la cámara donde el carro ya va cayendo, se mete dentro y se ve hueco. Se mide con `.son.json` (altura del carro menos la de la cámara) y se pone donde todavía vuela a más de un metro: en ese salto, el metro 2025 y no el 2034. Con la cámara a menos de 0.6 m asoma el pasto bajo el camino.
- **Detalle del juego para el jefe:** al Mítico no se le ve piso por debajo; se alcanza a ver la calavera por dentro.
- Tomas en `wlanza/t3`; archivo `lanzamiento-v2.mp4`, −14.3 LUFS.

**Versión 3 (30/12, 1:32 am):** igual a la 2, sin el letrero «Grabado en calidad Ultra» del cierre (Emilio pidió quitarlo). Archivo `lanzamiento-v3.mp4`.

## Versión 4 (30/12, 1:50 am): pilotos al límite

Emilio sobre la v3: «que los carros vayan más rápido, literal; se ve muy lineal; tus pilotos automáticos lo más rápido que se pueda, cortando, como si fuera de verdad»; «en la primera escena del Mitsubishi se traba la pantalla, como que da un flashazo»; «cuando acercas la pantalla del celular no cabe completo».

- **Pilotos entrenados** con `traza_pro.cjs` en cada lugar, para su carro (`pro_lanza/*.json`): entre 5 y 20 % menos tiempo que el automático, sin golpes ni salidas. En tierra, nieve y Montecarlo usa freno de mano (`DER` y `ZONA`) y cruza hasta 28 a 38 grados. La velocidad es la real del juego; el video no está acelerado.
- **El flashazo** venía de la panza negra del carro llenando el cuadro. Ahora la cámara está casi 4 m a un lado, lo sigue de cerca (`lag` .8) y atrás se ve al público del cerro (`y_h1b`). Medir el brillo por cuadro: baja poco a poco, de 168 a 95, sin salto.
- **Nada de rectas de meta:** Finlandia y España son saltos a más de 130 km/h; las demás, curvas con gente. Cámara de manejo más baja y abierta (`J2`), con `suave` .028 para que se note el carro cruzado.
- **Celular:** crece hasta caber entero de alto y ahí se abre `ui916.mp4`, la misma interfaz grabada en 9:16 exacto (`VISTA=405,720,0,0`, escala 2.66667). No se corta ningún botón.
- Tomas `y_*` en `lista_lanza.cjs`, carpeta `wlanza/t4`.

**Aprobada por Emilio el 30/12 a la 1:52 am (versión 4, `lanzamiento-v4.mp4`).** Falta: que confirme que la actualización ya está en itch.io y que diga si la sube él o la subo yo.

## Versión 5 (30/12, 2:06 am): toma de piloto y voz, 37.70 s

- **Toma de piloto** (la pidió Emilio): dentro del Lince R1, en el Alemania viejo (`asfalto`), el bosque, m1592 a 1684, dos curvas enlazadas entre 145 y 164 km/h (`y_cab`, con `pro_asfalto_lince.json`). Va después de los ocho países. Rechazó hacerla en Grecia. El motor se genera como si fuera por fuera, para no usar la grabación de cabina que pide crédito.
- **Voz:** la oficial (`es-es-concierge-4`), actuada como el aficionado que graba; dice solo los letreros aprobados más «¿Y tú? ¿En qué país corres primero?» (`voz_lanza.txt`, `estilo_lanza.txt`, modelo lite, cupo aparte). `sonido_lanza.py` la coloca con `voz_plan.json` y baja lo demás mientras habla; `--sinvoz` saca la otra mezcla.
- **Audio:** Emilio pidió quitar el crédito de los truenos del texto y dejar el audio igual. Se le avisó que la licencia (CC BY 4.0, klankbeeld) pide el crédito si suena. `SIN_TRUENOS=1` en `motor_juego.cjs` lo quita si cambia de idea.
- Lo publica él.
