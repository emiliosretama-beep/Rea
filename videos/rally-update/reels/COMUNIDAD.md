# Videos de comunidad (29/12/2026)

**Lo que pidió Emilio:** «hay que conectar con la gente, hay que hacer que nos quieran, como los de Rally Vendetta que habla mucho con su público... que ellos decidan cosas... estoy cambiando los sonidos de los carros, pero ¿qué dicen? Y poner el sonido viejo y el sonido nuevo».

## Estudio de Rally Vendetta (TikTok, 6 videos, 25 al 29/12; Instagram no se revisó porque pide iniciar sesión)

- Media de 90 mil vistas; el mejor, 260 mil: «Os hemos escuchado» (quitan los atajos).
- **Qué hace:** abre con comentarios reales en pantalla y contesta con un cambio hecho; admite el error («la culpa es mía, perdón»); convierte a un jugador en protagonista con cariño («Pepe, no cambies nunca»); reta a alguien por su nombre y pide que lo etiqueten; pregunta «¿cuál es tu favorito y cuál falta?»; defiende a otro juego al que atacaban en su nombre («somos un equipo»). Habla en primera persona, 27 a 45 s, y enseña el juego todo el tiempo.
- **Qué no hace:** en 70 hilos con respuestas no aparece ninguna suya. Ahí se le puede ganar: contestar a todos.

## Lo nuestro

- «Falta un carro. ¿Cuál agregamos?»: 195 comentarios con 7 mil vistas (28 por mil). El mejor de Vendetta en esa medida es el de «¿cuál falta?»: 124 con 16 mil (8 por mil). **Que la gente decida ya funciona aquí.**
- De 184 comentarios leídos, 16 preguntan cómo se llama el juego o dónde se baja: nombre en pantalla y comentario fijado con el link en cada video.
- También piden: mover los botones, dos jugadores, volante, Celica, Evo 8, GR Yaris. Uno dice que ahora se ve pixelado.

## Serie: la gente decide

1. **¿Cuál suena mejor?** Motor de siempre (estable) contra el nuevo (DEV 29.12, grabaciones reales), sin decir cuál es cuál.
2. **Resultado** y siguiente votación (por ejemplo, copiloto viejo o nuevo).
3. **«Me dicen que Rally Vendetta es mejor»**: contestar con humor y sin atacarlo.
4. **Soy piloto de verdad, gánale a mi tiempo**: solo si Emilio quiere contarlo.
5. **Me lo pidieron y ya está**: un comentario real por video.

Reglas: comentarios reales y con el nombre tapado; no prometer nada que no se vaya a cumplir; no insultar a otros juegos; no enseñar ligas ni nada de DEV sin su sí. Mejor con la voz de Emilio que con la de IA.

## Video 2: «Gracias» por más de 2500 partidas (29/12, para publicar ese mismo día)

Pedido de Emilio: dar las gracias a la gente, con un carro y un tramo que ya conocen (Lince R1 blanco, Montecarlo, el túnel), y anunciar que por ellos llega **mañana** una actualización muy grande.

- **Datos:** los 2500 son «veces jugado» en itch.io (lo confirmó él). «Hace una semana, nadie conocía este juego» en lugar de «hace 4 días no existía»: el primer video público es del 24/12. En pantalla va «30 de diciembre», porque «mañana» caduca.
- **Voz:** la 1, con emoción (`gracias2.txt`, `estilo_gracias3.txt`, `es-es-concierge-4`), con los volúmenes acercados. El audio no se sube aquí.
- **Imagen:** una sola pasada seguida del metro 1207 al 2076, estable 27.12-C, de día. Piloto pro (`pro_montecarlo_lince.json`: 44.9 s contra 50.7 del automático). `mapa_pro.cjs` dice por qué metro va en cada momento; así la boca del túnel cae en «¡más de 2500 veces!» y la horquilla más lenta en «Llega...».
- **Toma que mejor cuenta la idea:** `k07`, desde el público con los brazos arriba, en «¡Lo hicieron ustedes!».
- **Gancho cambiado (Emilio pidió examinarlo; v2, 32.5 s):** la v1 abría en el túnel, oscura (la mitad de brillo que «¡Necesito su ayuda!»), 6 dB más baja, con una toma quieta de 2.1 s y sin decir de qué iba. Ahora abre 1.33 s desde el público, de día, con «¡Lo hicieron ustedes!» (`o2`, y la frase sacada de la voz aprobada con `gancho_gracias.py`) y luego entra al túnel. **Para la próxima:** medir brillo y volumen de los primeros 3 s contra los videos que ya funcionaron **antes** de renderizar, y abrir hablándole a la gente.
- **Montaje:** `corta_oficial.py` (`gracias.json`, `anclas_gracias.json`) -> `gancho_gracias.py` -> `arma_gracias.py`. Suena el motor nuevo. Nota de Muse en Jetpost: `ldnd1rspc7`.
- **Error que cuidar:** los números de un contador (`cuenta`) deben ir con tiempos pegados y 2 ms antes del cuadro; con huecos de redondeo desaparecen un cuadro de cada seis.
- **Ojo:** si la actualización sale el 30/12, antes hay que contar los votos de A o B y meter el que gane.

## Video 1: «Necesito su ayuda» (Emilio dijo el 29/12 que ya lo subió)

En TikTok (id 7724811257462656264) está la v2: comparado el audio, **A = nuevo, B = viejo**. YouTube: Emilio dijo «Sí», pero Metricool falló el 29/12 a las 17:38 por «Video Uploads per day» (cupo de la app de Metricool, no de su canal; se renueva a medianoche del Pacífico, 2:00 en México).

Pasado a Muse en Jetpost, nota `j9uriqivbr`. En Jetpost el reproductor le sale negro: necesita que Emilio le suba el archivo.

Tipo gameplay: el Lince R1 recorre Alemania de día con muchas tomas de tele mientras la voz explica. Dice: necesito su ayuda (casi gritando), gracias a los que han disfrutado el juego (más tranquilo), quiere dar un paso grande, los carros suenan medio planos, opción A, opción B, tú decides. 35.2 s.

- **Pintura:** la última del Lince, «Gana en Amateur» (Gravazul 13). En `cine.cjs` va el **número del garaje**: `LIBS='{"lince":4}'`. Con `"lince:3"` salía la principal (morada) sin avisar; ahora `cine.cjs` se detiene si la pintura no existe.
- **Voz:** Emilio aprobó la «opción 2» (`ayuda2.txt`, `es-es-concierge-4`). El audio no se sube aquí.
- **Piloto:** pidió que fuera lo más rápido y fluido posible. `traza_pro.cjs` busca la trazada y las frenadas con la física del juego (`pro_asfalto_lince.json`): 34.6 s contra 40.9 del automático, sin golpes ni salidas.
- **Tomas:** `lista_ayuda.cjs` (FPS=30, `GAME`=DEV 29.12-Z). Del metro 1499 al 1968 seguidos en seis cámaras; A y B, metros 1968 a 2071 con las mismas cámaras; el salto del 2167 y la meta.
- **Motores (cambio de Emilio, 29/12):** el nuevo (DEV 29.12-AB) suena en **todo** el video; **A = nuevo, B = viejo** (estable 27.12-C). `motor_juego.cjs` les pasa los mismos datos de manejo (`mot.son.json`) y `nivel_ab.py` los deja al mismo volumen. Van por el canal «puro» de `audio.py`, sin presencia ni eco, para que suenen igual que en el juego (medido: 0.2 dB o menos de 125 a 8000 Hz). La DEV carga sus grabaciones aparte: hay que esperar a `Snd.listo` o empieza muda.
- **Montaje:** `corta_oficial.py` (`ayuda.json`, `anclas_ayuda.json`) -> `arma_ayuda.py` -> `nivel_ab.py` -> `arma_ayuda.py` -> `textos.cjs` -> `audio.py` -> `render.py`.
- En el video no se dice cuál es el de hoy y cuál el nuevo. Si gana el B, se queda el viejo.
- La primera idea, Montecarlo de noche con bengalas, está en `lista_ayuda_montecarlo.cjs` y sirve para el video del resultado.
