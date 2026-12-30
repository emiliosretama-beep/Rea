# Empieza aquí: videos de Born to Rally

Resumen para un chat nuevo (26/12/2026). El historial completo está en `SEMANA.md` (decisiones de cada video y de la voz) y `PLAN.md` (reel de la actualización).

## Arranque

1. `bash videos/rally-update/promo/prepara.sh` (instala todo, baja sonidos y reconocedores; probado).
2. `export VIDEOS_TMP=/home/user/videos-tmp` y clonar el juego `emiliosretama-beep/Rally` en `/home/user/emiliosretama-beep/rally` (solo lectura; rama `claude/born-to-rally-jolt-dev`; `index.html` = estable, `born-to-rally-DEV.html` = DEV).
3. La clave de Google para la voz ya está guardada en el entorno **Juegos** como secreto de red. Nunca pedirla en el chat.

## Cómo trabaja Emilio

- Español corto, directo y relajado. Dicta por voz: interpretar sin hacerlo notar. No darle la razón por inercia.
- **Antes de renderizar un video con voz, mandarle el audio completo y esperar su sí.**
- Antes de un video nuevo, preguntar el estilo de animación (regla de `CLAUDE.md`).
- No le gusta: jaja escrito, voz grave o que retumbe, pedazos pegados, voz muy procesada, acento latino en el narrador español, música simple, golpes de metal o cuchillo, hashtags de indie/dev. Usar `#rally #rallycar #cars #carlovers #racinggame`.
- Le gusta: ritmo vivo, asombro de verdad, carros a velocidad real, noche con neón rojo, Montecarlo. **Ninguna toma donde el carro choque.**
- Nunca nombrar marcas ni carros reales. Cierre: «Juégalo gratis» y **el link del juego, `eragames.itch.io/born-to-rally`, no el del perfil** (lo pidió Emilio el 27/12/2026; ya sale solo con `fin()` de `arma.py`).
- No clonar voces ajenas (Rodrigo, Rally Vendetta, etc.). No saltarse inicios de sesión de Instagram.
- **Vistas previas siempre fluidas (30 cuadros por segundo).** Una de 3 por segundo le pareció "todo trabado".
- No decir que algo "suena bien": no se puede oír. Medir, decirlo y que él decida.

> **Reels nuevos (27/12/2026): leer `reels/CONTEXTO-INSTAGRAM.md`** (datos, orden de los 4 reels, reglas y guion del primero). Cierre nuevo: «Juégalo gratis en itch.io». **Cada video terminado se le pasa a Muse por Jetpost** para que lo evalúe (es parte del equipo); decide Emilio.

## Voz oficial

**Español:** Gemini TTS, voz `es-es-concierge-4` ("la uno está cabrona").

```
python3 promo/semana/gemini_voz.py di es-es-concierge-4 texto.txt salida.wav promo/semana/estilo_gemini.txt
bash promo/semana/suave.sh salida.wav final.mp3 -2 3
```

- Texto hablado y en español de España ("¿sabéis?", "os leo", "coche"), sin risas escritas, una sola toma.
- Revisar siempre: `revisa_historia.py` (palabras), `acento_espana.py` (más de 7 dB), `gravesagudos.py` y `revision/actua.py` (que no quede grave ni plana).
- Plan gratis: tras varias peticiones responde 429; el programa espera solo. Al publicar, activar la etiqueta de contenido hecho con IA.

**Inglés: voz oficial elegida por Emilio (26/12/2026): la 4, `en-us-commercial-6`**, con `estilo_gemini_en.txt` y `suave.sh entrada salida 0 3` (muestra: `voces/ingles-4-en-us-commercial-6.mp3`). Se generó con `MODELO=gemini-3.8-flash-lite-tts`; usar siempre ese modelo con esta voz para que suene igual.

**Cupo gratis de Google:** 10 audios al día en `gemini-3.8-flash-tts`. Al acabarse, `MODELO=gemini-3.8-flash-lite-tts` tiene cupo aparte y las mismas voces (1, 2 y 4 salieron con ese; la 3 con el normal).

## Cómo se hace un video

`guion*.json` -> voz -> `textos.cjs <W>` -> `audio.py <W> $VIDEOS_TMP/sfx --pista $VIDEOS_TMP/musica/Need_for_speed.mp3 140.04 12.02` -> `render.py <W> <tomas>` (`--cuadros t,...` para vista previa) -> `revision/revisa.sh video.mp4 hoja.png`.

- `GUION=` ruta del guion; `COPILOTO=` clips de voz del copiloto; `NODE_PATH=/home/user/artemnovitckii/claude-animation-skills/kit/node_modules`; `<W>` ruta absoluta con `voz/<id>.wav`, `voz/tiempos.json` (segundos de cada palabra).
- `"voz_lista": true` en el guion si la voz ya viene tratada.
- Tomas nuevas del juego: `promo/semana/tomas.cjs` y `promo/presenta/escena.cjs` (avisa "CHOCA").

## Pendientes, en orden

> 26/12/2026: los videos 1 y 2 de esta lista quedaron marcados como subidos. Se conserva cómo se hicieron.

1. **Video de 1983 en español con la voz oficial: montaje listo, falta el sí de Emilio a la vista previa.** Guion `promo/semana/guion1983.json` (78.4 s). Rehacerlo: `ffmpeg` de `voces/historia-1983-oficial.flac` a `<W>/crudo.wav` -> `revisa_historia.py` (saca los tiempos) -> `suave.sh crudo.wav acabada.wav -2 3` y copiar `crudo.wav.palabras.json` como `acabada.wav.palabras.json` -> `corta_oficial.py acabada.wav historia1983hablada.json <W> anclas1983.json` -> `arma1983.py <W>` -> `textos.cjs`, `audio.py`, `render.py` con `GUION=.../guion1983.json`. La voz va en su toma original, sin mover pausas. "Born to Rally": en el montaje está la toma original (A); la B, con pronunciación más americana, es `voces/born-to-rally-opcion-B.flac` (la frase empieza en 5.18 s). Emilio elige.
2. **Horquilla (27/12):** versión nueva con la voz 4 y tomas a velocidad real: `lista3.cjs` (tomas), `horquilla4.json` + `anclas3.json` (voz), `arma3v4.py` -> `guion3v4.json`. Falta el sí de Emilio; si no, se publica la anterior. **Con qué carro empezar (29/12):** falta rehacerlo con la voz 4. Textos en `TEXTOS-PARA-GRABAR.md`.
3. Emilio pidió ideas de juegos; le gustó o no, sin respuesta: Copilotos, A ciegas (modo de Born to Rally), Micro Loco, 30 minutos, Una bola, Ruleta de llantas. Eso va en el chat del juego.

## Calendario (7:00 pm, hora de México)

Emilio pidió el 26/12/2026 marcar **todo como subido**: Daño, Manejar a ciegas, Horquilla, 1983, reel de la actualización y Con qué carro empezar. No rehacerlos salvo que él lo pida. Lo siguiente es un video nuevo.

**Canal de YouTube:** <https://www.youtube.com/@BorntoRally-x9p> (`UCEs2_7buARVotLd0zxEtPhA`). Vistas sin iniciar sesión: `https://www.youtube.com/feeds/videos.xml?channel_id=...`. «¿Quién salta más lejos?» (`-v2`) se publicó el 26/12 a las 18:39 UTC, con el título «Juega en eragames.itch.io»: 258 vistas en la primera hora y cuarto. Es la prueba en español: comparar a las 48 h (28/12) con los de inglés (26/12: Nopal R2 de noche 296, historia 135, 226 y 6).

**TikTok:** <https://www.tiktok.com/@born.to.rally>. Vistas sin iniciar sesión: `yt-dlp --flat-playlist -J <url>`. El 26/12 (19:55 UTC): «Frenas» ya subido a las 19:00 UTC (48 vistas, 7 me gusta) y «Saltos» a las 18:41 (38 y 6); los anteriores en inglés, de 180 a 669. **Instagram** pide iniciar sesión: Emilio manda captura, no saltárselo.

**Subir y medir solo (pedido por Emilio el 26/12/2026):** la opción elegida para proponer es **Metricool** (conector oficial de Claude, funciona en el plan gratis: 1 marca, 20 publicaciones al mes, 30 días de estadísticas; Instagram, TikTok y YouTube). Sus términos piden mayoría de edad: la cuenta la abre un adulto. Descartado: API de Instagram (a las apps nuevas les pide portafolio comercial o página de Facebook) y APIs propias de YouTube y TikTok (sin auditoría, lo subido queda privado). **Nunca publicar sin su sí a cada video.**

**El coche tiene que trazar bien (queja de Emilio, 26/12/2026: «dile al piloto que maneje bien»).** El piloto del juego
(`botInput`) en horquillas se cruza 53°, se endereza y vuelve a girar a tope: se ve torpe. Para las tomas usar
`promo/semana/pilota.cjs` (en la lista: `pil:{...}`), con números buscados por clima con `busca_pilota.cjs` y guardados en
`pilota_curva.json`: entra abierto, un solo derrape de 32 a 39°, vértice y salida abierta. Antes de grabar cualquier toma
con horquilla, medir la trazada y verla desde arriba.

**Carrera con ventaja (para el 27/12): entregada el 26/12, `video-10-carrera-con-ventaja.mp4`, **Emilio la vio: «está padre», pero la quiere más larga y cinematográfica, con más curvas, cámara interior, rebases y recorrido.**  Lección de «Misma curva»: sin nada en juego, aburre; que haya apuesta,
persecución y sorpresa. Cuatro recorridos reales de `vallserena` (`graba_pista.cjs`, seco, piloto 1.4) superpuestos en la
misma pista con `carrera.cjs`; carriles solo al final. Solos: Titán 97.94 s, Coloso 100.80, Nopal 105.57, Lino 114.60.
Ventaja: Lino 17 s, Nopal 8, Coloso 3, Titán 0. Llegan: **Nopal 97.57**, Lino 97.60, Coloso 97.80, Titán 97.94. El Titán pasa
al Coloso hacia t=88 y el Coloso se lo devuelve en la recta (t=96-97). Emilio dudó de que el Coloso ganara al Titán: hay que
dejar claro en pantalla que es con ventaja y que el Titán es el más rápido. Cortar las tomas de meta antes de t=97.65 (luego
se enciman). Guion `carrera.json`, voz `voces/carrera-oficial.flac` (**aprobada**). Pidió formar los coches en la pista y dar 5 s para elegir: silencio de 4.51 s en el segundo 5.08 (`con5.wav`), tomas `lista_carrera.cjs`, montaje `arma_carrera.py`.

**Carrera de seis, cinematográfica (para el 27/12): la v1 salió trabada y con rivales transparentes en cabina; v2 corregida y entregada (`video-10-del-ultimo-al-primero-v2.mp4`, 56 MB). Emilio: «yo te digo después»; no publicarla sin que lo diga.** `vallserena`, recorridos reales (`graba_pista.cjs` de los 11 coches,
`carriles.py` reparte carriles, `pista_seis.json.gz`). Ventajas: Lino 14 s, Fiera 10, Coyote 9, Nopal 7.5, Coloso 2.5, Titán 0. El Titán
sale último y pasa a Coyote (t 69.3), Coloso (73.3), Fiera (76.2), Lino (83.2) y Nopal (96.3, a 60 m de la meta). Llegan: Titán 97.94,
Nopal 98.07, Coloso 98.30, Lino 100.60, Fiera 100.82, Coyote 101.05. No enseñar la horquilla del m 411: ahí el piloto del juego derrapa 48°.
Tomas `lista_seis.cjs` (cabina con `cam:{cab:1}`, `cap` = pegada al coche, `via` = dron o frente). Guion `seis.json` aprobado; voz `voces/seis-oficial.flac` (Emilio pidió recibir ya el video terminado, sin parar por la voz); montaje `arma_seis.py`. Nota: la voz
gratis da 10 audios al día por modelo y el 27/12 se renovó hacia las 00:00 UTC.

**Fluidez: medirla antes de entregar (queja de Emilio, 27/12/2026: «va muy trabado»).** «0 cuadros congelados» no basta. En
`carrera.cjs` la cámara seguía el metro del juego, que avanza a saltos de 0.48 m, y temblaba hasta 50 px; ya va suavizado. Pasar siempre
`semana/tiembla.py <tomas>` (mediana de menos de 2 px) antes del render. En persecuciones largas, `calma: true` en el guion (sin latido de
zoom ni temblor) y cortes al cuadro exacto. Los rivales salían transparentes en cabina porque el fantasma del juego se pinta sin
profundidad: ya corregido. Mirar siempre un cuadro de cabina en grande antes de mandar el video.

**Comentarios de TikTok (26/12/2026, 20:40 México).** Carros pedidos hasta ahora: Polo R (1, en Frenas) y «un gazu» (1, en el del próximo carro;
❓ quizá Gazoo). En Frenas la gente pone su marcador: 3/3, 3/3, 2/3 y «todas»: la parte 1 les resultó fácil, así que la 2 debe ser más difícil. Preguntas
sin contestar: si se instala por Play Store, cómo se llama el juego y si los carros existen. Los comentarios públicos se leen con
`https://www.tiktok.com/api/comment/list/?aid=1988&aweme_id=<id>&count=30&cursor=0`; no se puede contestar desde aquí.

**¿Frenas o le pisas? 2 (en marcha, pedido por Emilio el 26/12/2026).** Las tres notas son un «seis», todo con el Titán (piloto 1.4), comprobado
con `prueba_curva.cjs` desde seis distancias: (a) Reino Unido m2007, «Derecha 6» en seco: a fondo pasa siempre, a 3 m del centro; (b) Alemania m2418,
«Izquierda 6»: llega a 175 y baja a 114, a fondo se sale 8 m; (c) la misma curva (a) con lluvia: a fondo se sale siempre 5 m. Trampa: la tercera es
la primera otra vez. Guion `frenas2.json`, `estilo_frenas2.txt`, tomas `lista_frenas2.cjs`, trabajo en `$VIDEOS_TMP/wfrenas2`. Guion **aprobado** por Emilio. Falta: voz (cupo libre
sobre las 08:00 UTC del 27/12), mandarle el audio y esperar su sí, y el montaje a partir de `arma_frenas.py`.

**El próximo carro (27/12/2026): v2 entregada, `video-11-proximo-carro-v2.mp4`, esperando su sí.** Emilio pidió voz y que las tomas tuvieran sentido: ahora se ven los 11 carros formados y un lugar vacío (`lista_carro.cjs`, `hueco` en `carrera.cjs`; voz `voces/carro-oficial.flac`, sin la última frase). Pedido por un comentario; Emilio lo confirmó. 12 s, sin voz, sin marcas ni promesa de modelo o
fecha: garaje con los 11 carros, plataforma vacía, «¿Qué carro agregamos?». `garaje.cjs`, `arma_carro.py`, trabajo en `$VIDEOS_TMP/wcarro`.
Publicarlo otro día que la carrera.

**Prueba de nieve (26/12/2026, solo prueba).** La hizo el chat «Born to Rally: jefe»: rama del juego
`claude/born-to-rally-jolt-dev`, commit `f37a87c`, `python3 tools/nieve/construir.py salida.html` (Suecia, Nopal R2).
Efectos en `NV.on.{huellas,salpica,sucio,haz}` (true/false); `NV.mug` 0 a 1.3; `NV.cond` 0 día, 1 nevada, 2 noche, 3 noche
con nevada, y luego `nvCorre()`. Para grabar: `ERASplash.skip()`, ocultar `#nv`, llamar a `tick()` y `render(dt)`. Tomas de
antes y después: m1140 de día por detrás; m572 de noche, de lado y por delante. **Todavía no está en el juego**: no
anunciarlo en un video como algo que ya viene sin que Emilio lo decida.

**Prueba de bosque más realista (28/12/2026, DESCARTADA).** El chat del juego avisó que la hizo, que Emilio la vio y que prefirió
el estilo de siempre; ya la borró. No volver a proponerla. Las hojas de `hojas.py` son solo para grabar el video de cine: el
texto de ese video no debe dar a entender que el juego se ve así.

**Súbito Imperio (dato del chat del juego, 28/12/2026):** ya está en itch.io, versión 27.12-C; los videos pueden decir «ya disponible»,
siempre como «Súbito Imperio» y sin marcas reales. No enseñar las ligas de amigos ni la 28.12-B: siguen en DEV.

Cómo se había pedido la prueba del bosque: Emilio pidió pasarle al chat «Born to Rally: jefe» una DEV solo del
bosque de Alemania: primero corteza, piedra, grano del asfalto y luz de tarde; hojas solo en árboles cercanos si aguanta 60 FPS
en Media en su iPhone. Medido: con todo lo de la película son 5.8 millones de triángulos por cuadro contra 640 mil. **No está
en el juego**: no anunciarlo en un video.

**Misma curva, otro mundo (para el 27/12, **hecho y entregado el 26/12**, la v1 no gustó por la conducción; **DESCARTADO por Emilio: «es aburrido»**)** Montaje `arma_curva.py`. Guion `promo/semana/curva.json`, voz
`voces/curva-oficial.flac` (la escuchó y pidió ver el video), tomas `lista_curva.cjs` (7 mundos × 3
cámaras: `cur`, `det`, `alto`), trabajo en `$VIDEOS_TMP/wcurva`. Medido con `mide_curva.cjs` (Nopal, piloto automático del
juego, bosque entero, sin golpes): verano 122.8 s, otoño 125.7, lluvia 133.4, invierno 133.4, noche y lluvia 136.8,
nevada 136.9. De noche en seco tarda igual que de día: no decir que la noche te hace más lento.

**Metricool conectado (26/12/2026).** Conector de Claude «Metricool Social Media Management»; marca
`9295727`, zona America/Mexico_City, con Instagram @born.rally, TikTok @born.to.rally y YouTube Born to Rally.
- Primera lectura, recién conectado: 0 filas en las tres redes aunque sí hay videos publicados (falta que
  sincronice; no es un cero real). Volver a leer con los campos `IGRE..`, `TKPO..` y `YTVP..`.
- Según la herramienta: programa en las tres redes, con primer comentario y etiqueta de IA (`isAiGenerated`,
  `isAigc`, `isAiGeneratedContent`). El video y la portada se dan por **link público** (Google Drive sirve si
  Emilio lo enlaza en Metricool). En TikTok personal la portada propia se ignora. ❓ Sin probar todavía.
- **Probado (26/12/2026):** «¿Frenas o le pisas?» publicado en YouTube con Metricool a las 14:53 (México):
  <https://www.youtube.com/shorts/R8Q9JmMcMwY>. Minutos después
  YouTube lo daba como eliminado por el dueño del canal (salió con la etiqueta de IA y a Emilio no le gustó). Camino: commit del MP4 en `publicar/` → link
  `raw.githubusercontent.com` con el SHA → `createScheduledPost`. Metricool guarda su copia (idéntica) y luego se
  borra el archivo de la rama, aunque queda en el historial (~50 MB). Los releases dan 403 en estos chats.
  Google Drive no aparece en Conexiones.
- Frenas vuelto a publicar sin etiqueta el 26/12 a las 15:01: <https://www.youtube.com/shorts/PXUht8W1N_Q>.
- **CASILLAS DE YOUTUBE elegidas por Emilio (26/12/2026), usarlas en todos los videos sin volver a preguntar:**
  uso de IA **No** (`isAiGeneratedContent: false`), para niños **No** (`madeForKids: false`), categoría
  **Videojuegos** (`GAMING`), avisar a suscriptores **Sí** (`notifySubscribers: true`); Short público.
  Excepción: si el video lleva escenas realistas o música principal hechas con IA, avisarle, porque ahí YouTube
  obliga a marcarla. El «súbelo» de cada video sigue haciendo falta. Faltan por preguntar las de TikTok e Instagram.
- **Etiqueta de IA en YouTube:** Emilio no la quiere porque cree que quita público. La ayuda oficial
  (support.google.com/youtube/answer/14328491) exime las tomas de videojuegos y dice que la etiqueta no limita el
  alcance; la voz sintética genérica no la menciona. Para gameplay, `isAiGeneratedContent: false`. TikTok e
  Instagram tienen reglas propias: revisarlas antes de programar ahí.
- **27/12/2026: el del próximo carro lo sube Emilio** («mejor lo subo yo»), en las tres redes. No publicarlo desde aquí. Dejó sin elegir las
  casillas de TikTok e Instagram: preguntárselas solo si vuelve a pedir que se suba algo ahí.
- Emilio ya subió el del próximo carro a TikTok (26/12, 20:13 México); Instagram, según él, también (sin poder verlo desde aquí).
- **Vistas en TikTok, 26/12 a las 20:32 México:** «¿Frenas o le pisas?» **5860** (433 me gusta, 10 comentarios, a 7.5 h de salir), saltos
  1059 (76), y los anteriores en inglés entre 364 y ~670. El formato de reto con cuenta atrás es, de momento, el que mejor funciona.
- Reglas de voz con IA: TikTok pide etiquetar audio realista hecho con IA, e Instagram también; desde el 2/12/2026 Instagram puede dejar de recomendar
  lo que detecta sin etiquetar, y a veces el perfil (about.fb.com, «Our approach to labeling AI-generated content»). Decírselo; no ocultar la
  voz. Alternativa sin etiqueta: versión sin voz.
- El del próximo carro sí lo subí yo a YouTube el 26/12 a las 20:16 (México), a petición suya: <https://www.youtube.com/shorts/b4MGQsjDAVE>. TikTok e Instagram, él.
- «¿Frenas o le pisas?» (PXUht8W1N_Q) aparece eliminado de YouTube por el dueño del canal (visto el 27/12/2026).
- Nada se programa ni se publica sin el «súbelo» de Emilio para ese video.
- **Ser únicos (29/12):** Emilio no quiere parecerse a los videos de juegos de rally con guion y voz de IA. Antes de escribir un guion, preguntarse qué puede contar él que nadie más puede (es piloto real, su voz, su letra, sus comentarios). Ver `reels/LANZAMIENTO.md`.

**Serie nueva (26/12/2026).** Emilio no quiso la historia de 1998 (guion y voces A/B guardados) ni otras historias; pidió ideas de otro tipo y le encantaron las cuatro. Una por día, voz oficial en español, gameplay:

1. **¿Quién salta más lejos?** (hoy) `salto.json`, `estilo_salto.txt`, voz `voces/salto-oficial.flac`, tomas `lista_salto.cjs`. Metros medidos con `salto_fondo.cjs portugal 1200 1377`, todos a fondo: Lino 48.9, Nopal R2 58.1, Centella 63.3, Titán R1 67.4, Coloso 74.9. **Hecho y entregado el 26/12/2026** (`video-8-quien-salta-mas-lejos-v2.mp4`, 42 s; voz aprobada; regrabado con la 26.12-C, que corrige las ruedas en el aire). Montaje `arma_salto.py <W> tomas_salto.log` -> `guionsalto.json`; las placas `cuenta` (contador en vivo) y `tabla` ya están en `textos.cjs`.
> Datos medidos para los tres siguientes: `DATOS-JUEGO-SERIE.md`.

2. **¿Frenas o le pisas?** (para el 27/12): guion `frenas.json`, voz `voces/frenas-oficial.flac`, tomas `lista_frenas.cjs` (probadas: sin golpes ni salidas). Voz: `corta_oficial.py ... anclas_frenas.json` y luego `hueco_copiloto.py <W>`, que alarga tres silencios para meter al copiloto (audios en `$VIDEOS_TMP/copi_es`, sacados de `VO_DATA.es`) y 2 s para decidir. **Hecho y entregado el 26/12/2026** (`video-9-frenas-o-le-pisas.mp4`, 50 s). Montaje `arma_frenas.py <W> <tomas>` -> `guionfrenas.json`, con `COPILOTO=$VIDEOS_TMP/copi_es`; al final, limitador en ffmpeg (`volume=-0.3dB`, `alimiter` a 192 kHz con `limit=0.82`) porque la mezcla pasaba de -1 dBTP. Es de los primeros en español: Emilio quiere ver cómo le va.
3. Misma curva, otro mundo: el mismo coche y la misma curva en verano, lluvia, nieve y noche, al ritmo de la música.
4. Carrera de categorías: Rally 4, Rally 1 y una Legend en el mismo tramo, pantalla dividida y cronómetro.

Los faros apagados de "Manejar a ciegas" se hicieron para el video: el juego no tiene ese modo.

**Comentarios y votos (27/12):** Emilio pidió un chat exclusivo. Lleva `comunidad/LEEME.md` (guía y conteo) y `comunidad/comentarios.py` (lee los comentarios públicos de TikTok). Este chat sigue solo con los videos.

**Emilio es piloto de rally en la vida real (27/12).** En los videos de notas, **preguntarle qué notas van, en una encuesta, antes de grabar tomas**. Comprobar en el juego cada respuesta antes de ofrecérsela: una vez se le dijo «frenas ya» en una curva donde a fondo sí se pasaba.

**Antes de decir «a fondo te sales», probar muchas trazadas y no solo la del piloto del juego (27/12, lo cazó Emilio):** `GAME=<index.html> node prueba_trazadas.cjs <coche> <tramo> <m0> <curva empieza> <curva acaba> <m final> <season> <night> <rain>` prueba 96. En `colinas` m2007 con lluvia el piloto se salía siempre, pero 37 de 96 trazadas pasaban a fondo: el video ya montado se rehízo. Probar en la **estable** (`index.html`), que es la que juega la gente, además de la DEV. `busca_lluvia.cjs` busca candidatas.

**¿Frenas o le pisas? 2 (27/12):** pidió un reto difícil, que para los listos parezca obvio. Quedan tres seises: (1) `vallserena` m1764 seco, R6, **le pisas** (43 de 96 trazadas pasan; entra a 157-159); (2) la misma con lluvia, R6, **frenas** (pasa 1 de 96); (3) `grecia` m1203, «¡Salto grande! Izquierda 6», seco, **frenas antes del salto**. Sale la de Alemania (sin pista, pura suerte). Medido con `prueba_salto.cjs` (Titán R1): a fondo despega en m1206 a 142, cae en m1257 a 132, ya dentro de la curva (m1243-1264), y se sale 9 m aunque frene a tope al caer; frenando desde m1185 hasta 120 pasa a 1.3 m del centro. Coincide con lo que él haría. Lista de notas de los 11 tramos: `noteKeys`; el copiloto no canta distancias de menos de 40 m.
Voz nueva `voces/frenas2-salto.flac` (toma 2), `frenas2.json`, `estilo_frenas2.txt`, `anclas_frenas2.json`; rondas: `hueco_copiloto.py <W> '[["a","2a","2b",["R6"]],["b","3a","3b",["R6"]],["c","4a","4b",["bigJump","L6"]]]'`. **Voz y notas aprobadas («Si»).** Video hecho: `video-12-frenas-o-le-pisas-2.mp4`, 49.3 s, portada `portada_frenas2.cjs`. Tomas `lista_frenas2.cjs` (j: frena antes; k: a fondo, cortada antes de m1262, donde se sale), montaje `arma_frenas2.py <W> <W>/t`, `lluvia.py` para el sonido de lluvia. **Emilio lo subió a TikTok el 27/12 a las 4:10 am** (2,457 vistas y 159 me gusta a las 17:25). En YouTube no está: ofrecido. Título: «Frena o písale: la tercera es solo para pilotos 👀 #rally».
Descartada pero buena para otra parte: `asfalto` m463, «Izquierda 6, 40, derecha 3 larga»: el seis **a fondo** a 160 y frenar al salir (8.21 s) gana a frenar antes (8.45 s); `prueba_enlace.cjs`. Y `nieve` m1778, «Salto grande, derecha 6», de noche: a fondo pasa limpio.

**Video del carro nuevo: Súbito Imperio (27/12, pedido por Emilio; va a mandar un video de referencia, esperarlo antes de guionizar).**
- Carro 12, id `subito`, Rally Legend, 4x4, turbo, 6 marchas, 300 CV y 1230 kg (ficha de diseño). Principal azul con amarillo, rines dorados, dorsal 3; otras 4 libreas se ganan. Sonido propio de bóxer y cabina propia. Abierto desde el principio.
- Medido por el chat del juego: punta 219 km/h y 0-100 en 2.7 s (Titán 200 y 2.2; Nopal 200 y 3.2; Coloso 234 y 2.1). En tramos: más rápido que el Nopal, más lento que el Coloso y el Titán. No decir que es el más rápido.
- **En video, título, descripción y etiquetas solo «Súbito Imperio»**, sin nombrar marcas reales. No enseñar el prototipo de nieve ni la app de Android.
- Grabar con la 27.12-C, commit 49ee2fc de la rama `claude/born-to-rally-jolt-dev` (`GAME=<index.html>`). **No decir «ya disponible» hasta que Emilio confirme que la subió a itch.io** (allí está la 26.12-C).
- Gancho verdadero: el video «¿Qué carro agregamos?» salió el 26/12 a las 20:13 y la gente pidió sobre todo ese carro (unos 18 de 54 comentarios visibles en TikTok); quedó en la estable el 27/12 a las 17:17: **21 horas después**.
- Frenas 2 se volvió a comprobar en la 27.12-C: igual (1 de 96, 43 de 96 y 0 de 96).
- **Referencia de Emilio (27/12):** Reel de otro juego de rally (28.7 s): comentarios reales apilados, coche bajo una lona, destape a los 11.7 s con el nombre gigante detrás, tres tomas de acción de 1 a 2 s (asfalto, nieve, tierra), quién puso el nombre y, al final, qué coche quieren después. No copiar lona, fondo rojo ni frases: se propone lo nuestro (el lugar vacío del video anterior, comentarios reales con la marca tachada y sin nombres de usuario, «hecho en 21 horas»). Carro en su lugar: `lista_subito.cjs` con `carrera.cjs` y `pista13.json` (pista12 + `subito` = copia de `r2`); se ve hundido en el asfalto, corregir la altura. **Guion aprobado el 27/12** (`subito.json`), aparición con faros en la noche y cierre «¿Dónde lo estrenas?» (no «¿cuál es el trece?»: otro carro no cabe sin aligerar el juego).
- **Voz aprobada:** toma 2, `voces/subito-toma2.flac` (22.9 s), `estilo_subito.txt`.
- **Tomas (GAME=<index.html 27.12-C>):** `lista_subito_accion.cjs` con `tomas.cjs` (derrape de 36° con `pilota_curva.json`, nieve, pasada a 180, salto por encima de la cámara), `lista_subito.cjs` con `carrera.cjs` (fila, lugar vacío, lugar ocupado; `alza` sube los carros parados, que salían hundidos) y `presenta/escena.cjs p_subito` (`CARRO=subito LIB=0 TOMAS=./tomas_subito.cjs LETRAS=letras.json T0= T1= DUR=`): todo oscuro, faros con «Súbito» y letras 3D que se prenden. Letras: `letras.mjs <ttf> letras.json "SÚBITO" "IMPERIO"` (el ttf sale de `fuentes/*.woff2` con fontTools) y colores en `on`.
- **Montaje:** `corta_oficial.py ... anclas_subito.json` -> `pitido.py` -> `arma_subito.py <W> <W>/t` (26.3 s; la música cae en «Imperio»; 1.75 s de acción sin voz antes de «Hecho en 21 horas») -> `textos.cjs`, `audio.py`, `render.py`. Placa nueva `coment` (comentario real; `[190]` = tachón de 190 px, con pitido). Portada `portada_subito.cjs`. Los 73 comentarios y la hora de la pregunta son del 27/12 a las 17:25.
- **Librea del video: «ERAGames 1»** (la pidió Emilio con captura, 27/12): `LIBS='{"subito":2}'` en `tomas.cjs` y `carrera.cjs`, `LIB=2` en `escena.cjs`. Es de las que se ganan jugando; la que viene abierta es la azul con el 3.
- **La versión con el Súbito ya está en itch.io** (captura de Emilio, 27/12 a las 5:39 pm): ya se puede decir que está en el juego.
- **Entregado el 27/12 a las 6:00 pm:** `video-13-subito-imperio.mp4` (26.3 s) y portada. El pico del sonido salió en −0.8 dB: se bajó a −1.1 con `alimiter=limit=0.80` sin volver a renderizar. Falta su «súbelo». Título: «Lo pidieron en los comentarios. 21 horas después… 👀 #rally».
- **El suelo no puede cortar el carro (lo vio Emilio, 27/12).** Antes de montar, ampliar las llantas y la defensa de cada toma cercana. (1) En la horquilla de `bosque`, con 6° de balanceo sobre 12° de pendiente, la defensa de dentro se mete en el suelo: es del juego, se mide con `mide_hundido.cjs`. Grabar por el lado de fuera y desde el metro 498. (2) Los carros parados de `carrera.cjs` van con `alza:.25`: es lo que el juego los sube sobre el terreno; con menos salen hundidos.
- **v2 entregada el 27/12 a las 6:15 pm:** `video-13-subito-imperio-v2.mp4`; la v1 no se usa. Falta su «súbelo».
- **Canción que pidió Emilio (27/12): «A Fresh Energy», de Gaskin (130 golpes por minuto, 8:00).** Es comercial: **no se mete en el video ni en el repositorio**; él la añade en la app. Montaje a su ritmo: `arma_subito130.py` (con `subito130.json` y `anclas_subito130.json`), todos los cortes en un golpe (`beat` en `golpes`; `audio.py` y `render.py` ya lo usan) y la entrada fuerte en «Imperio», segundo 11.08. En la muestra oficial de 30 s (Shazam/Apple Music) la canción arranca hacia el segundo 4 y entra fuerte en el 15; en la canción completa no se sabe el minuto. Dos archivos: uno sin canción (voz y efectos, `audio.py --efectos`) y otro con la música libre llevada a 130. TikTok no deja usar su biblioteca general para promocionar un negocio (<https://ads.tiktok.com/resources/help/article/commercial-music-library?lang=en>).
- Colocar «A Fresh Energy» en TikTok (medido en las grabaciones de Emilio): el recorte de
  TikTok dura 57 s y la entrada fuerte cae cerca del 0:30. Con el inicio en 00:18 entraba en
  el 12.8 del video; hay que empezar 1.7 s más tarde (unas 5 rayitas) para que caiga en
  «IMPERIO» (11.1). Al 100 % la canción iguala a la voz: bajarla.
- **v3 entregada el 27/12 a las 6:25 pm** (25.8 s, a 130): `subito-imperio-v3-SIN-cancion.mp4` y `subito-imperio-v3-musica-libre.mp4`. La v2 queda atrás. Tomas nuevas: cabina, persecución a 180 y vuelo de lado. Falta su «súbelo».
- **PUBLICADO por Emilio el 27/12 a las 6:54 pm en TikTok, YouTube e Instagram** (Instagram, según él; TikTok y YouTube,
  vistos). Subió su propio archivo con la canción dentro; la entrada fuerte quedó en el 13.7 y no en el 11.1. En YouTube salió
  con el título automático «27 de diciembre de 2026»: al subirlo a mano hay que escribir el título. No volver a subirlo.

