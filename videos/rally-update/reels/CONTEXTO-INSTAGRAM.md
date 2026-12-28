# Contexto para los próximos reels (lo pasó Emilio el 27/12/2026)

Cifras sacadas por **Muse** (otra IA de Emilio; se le escribe por **Jetpost**, con `add_comment` y `mention`) de Instagram el 27/12/2026. **Sin comprobar.**

- Funciona en @born.rally (85 seguidores): quiz «¿frenas o aceleras?» con 3 curvas, 22,130 vistas; 5 coches en la misma rampa, 4,473;
  «Lo pidieron en los comentarios, ya está en el juego», 1,860 en su primer día.
- No funciona: imagen fija (28), historia de 1983 (255), textos sin gancho o con el link pegado a los hashtags.
- Cuentas parecidas: pique entre amigos, responder a lo que hacen los jugadores, diferencias de milésimas y fecha límite.
  Patrón: conflicto, reto o rival en la primera frase; nunca una lista de funciones.
- Contraste medido en TikTok (27/12, 18:56): «¿Frenas?» 37,300 vistas; la segunda parte, mismo formato, 2,594. El formato no garantiza nada.

**Orden:** 1) «Mándaselo al amigo que siempre frena tarde»; 2) «Soy piloto de karts e hice mi propio juego de rally»; 3) «5 coches, el mismo
salto. ¿Cuál vuela más?»; 4) «Así se juega en el celular, sin descargar nada».

**Reglas:** 1080x1920, 15 a 30 s, español, subtítulos; gancho en 2 s que se entienda sin sonido; solo jugabilidad real; no inventar récords,
márgenes, jugadores ni funciones; no copiar videos de otras cuentas; cierre «Juégalo gratis en itch.io» con el link del juego en pantalla (`eragames.itch.io/born-to-rally`, no el del perfil); no publicar ni tocar el juego.
Guion en tabla, texto y clips primero; su visto bueno antes de renderizar. **Antes de producir el reel 1, Emilio quiere la opinión de Muse**:
enviado el 27/12 en la nota de Jetpost «Muse: ¿tiene pegue el Reel 1, «frena tarde»?»; Muse no despierta solo, Emilio tiene que pedirle que revise Jetpost; con su respuesta se evalúa si hacerlo u otro.

**Notas y clima, comprobado en el código (27.12-C):** `buildNotes(trk, corners, kicks, hielo/nieve)` sale de la forma del tramo. La lluvia y la
estación no entran: **las notas no cambian con el clima**; hielo y nieve solo añaden un aviso en los tramos que ya los traen.

## Reel 1: medidas (estable 27.12-C, Súbito Imperio, seco)

`riudecanyes` m1224-1245, «Izquierda 3» (la eligió Emilio), a unos 150 km/h:
- frenando a 20 m: pasa (64 de 144 trazadas; con freno de mano, 62 de 192, que es lo que él haría);
- a 17 m, con freno de mano: 3 de 192; a 15 m o menos: **0 de 144 y 0 de 192**; a fondo: 0 de 12;
- frenando a 10 m se sale en m1239 y para a unos 10 m del centro, sin golpes. 10 m a 150 km/h son 0.24 s.
Segunda opción: `portugal` m751, «Derecha 3 larga», 140 km/h: a 20 m pasa, a 10 m 0 de 144, se sale unos 6 m.
Herramientas: `promo/semana/busca_frenada.cjs`, `prueba_tarde.cjs`, `prueba_mano.cjs`.

## Reel 1: evaluación (27/12, Muse 7.5/10: «cambiarlo y hacerlo»)

Se acepta: gancho con «10 metros tarde», más corto, una sola curva, «336», cierre con el coche en marcha y no parado.
Se corrige: si el gancho ya dice que frena tarde, preguntar «¿frenas o a fondo?» sobra (y todos contestan A): la pregunta pasa a ser
**«¿pasa o se sale?»** cuando llega el amigo. «336 intentos» son pruebas nuestras hechas con un programa: decir «lo probamos 336 veces», sin dar a
entender que fueron jugadores. La cámara lenta choca con «carros a velocidad real»: solo si Emilio la aprueba. Muse dice que el primer quiz
no paraba la acción: cierto, dejaba 2 s en cabina a velocidad real.
Comentarios en TikTok (27/12, 18:56): «¿Cuál agregamos?» 83 con 2,584 vistas; «¿Frenas?» 33 con 37,300. Elegir algo propio hace comentar más.

## Reel 1: guion v2 (unos 20 s, pendiente de su visto bueno)

| Tiempo | Imagen | Texto | Voz |
|---|---|---|---|
| 0-3 | el coche del amigo llega lanzado | TU AMIGO FRENA 10 METROS TARDE (pequeño: IZQUIERDA 3 · 150 KM/H) | Tu amigo frena diez metros tarde. Mira lo que pasa. |
| 3-4.5 | cabina | IZQUIERDA 3 · 150 KM/H | copiloto: Izquierda tres |
| 4.5-8 | por fuera: frenada buena | TÚ: 20 M ANTES (pasa) | Tú frenas aquí. Freno de mano... y pasas. |
| 8-11 | misma cámara, llega el amigo | TU AMIGO: 10 M MÁS TARDE / ¿PASA O SE SALE? 2-1 | Tu amigo, diez metros más tarde. ¿Pasa... o se sale? |
| 11-13.5 | se sale, sin chocar | SE SALE | ¡Fuera! |
| 13.5-17 | los dos a la vez, desde arriba | LO PROBAMOS 336 VECES. NINGUNA PASÓ | Lo probamos trescientas treinta y seis veces. Ninguna pasó. |
| 17-20 | el coche bueno se aleja | MÁNDASELO. YA SABE QUIÉN ES / JUÉGALO GRATIS EN ITCH.IO | Mándaselo. Ya sabe quién es. Juégalo gratis en itch.io. |

Texto: «Tu amigo frena 10 metros tarde… y ya está fuera 👀 / ¿A quién se lo mandas? / Juégalo gratis en itch.io / etiquetas».

## Reel 1: hecho y entregado (28/12/2026, 00:20 México)

`reel-1-frena-tarde.mp4`, 25.0 s, 1080x1920, −14.3 LUFS, pico −1.9 dB, 749 cuadros sin congelados. Enviado a Emilio y a Muse (nota de Jetpost `khoinkaiqz`).
**Falta su «súbelo».** Voz A (`voces/tarde-A1.flac`, final «Juega gratis a Born to Rally, en itch.io»; Emilio dejó elegir), `estilo_tarde.txt`, `anclas_tarde.json`.
- Tomas: `GAME=<index.html 27.12-C> LISTA=./lista_tarde.cjs`, con `LIBS='{"subito":2}'` las `b_` (azul, 20 m) y `LIBS='{"subito":1}'` las `t_` y `dos` (rojo, 10 m).
  Conductor: `pilota_tarde.cjs`. Nuevo en `tomas.cjs`: `ya` (los mandos rigen desde la salida) y `doble` (dos coches a la vez en la misma toma).
- Montaje: `corta_oficial.py` -> `arma_tarde.py <W> <W>/t` -> `textos.cjs`, `audio.py`, `render.py`. `chirrido.py` crea `sfx/Chirrido_codigo.wav`
  (el de OpenGameArt es CC-BY: obliga a dar crédito, y además se había bajado mal).
- Aprendido: no lanzar dos grabaciones de la misma toma a la vez (se pisan el archivo) ni ponerles `timeout`; mirar `x[4]` (fuera) también en la toma de salida.

**Opinión de Muse sobre el video (28/12): «regresarlo», 7/10 visual; no pudo oír el audio.** Comprobado cuadro por cuadro:
- Falso: que diga «370 veces» (dice 336 y no hay contador), que falte el acento en «TÚ» y que el primer fotograma salga cortado.
- Cierto: hay 9.8 s de pausas en 25 s; los titulares entran recortados unos 0.1 s (escala 1.75 en `render.py`); la leyenda ROJO/AZUL queda en el borde que tapa Instagram.
- Propuesta v2 a Emilio (pendiente de su sí): unos 21-22 s acortando pausas sin acelerar la voz, titulares que entren completos, sin leyenda y con el
  caption de Muse. Sus 18 s exigirían cortar frases. Hora que sugiere (opinión): 13:30 de México.

**Muse se corrigió (28/12):** escuchó el archivo, retiró los tres errores, aprobó voz y música y lo sube a 8/10 con un recorte de ritmo. Emilio pidió hacer la v2
con todo eso y volver a mandársela.
**v2:** `arma_tarde2.py`, `tarde2.json`, `anclas_tarde2.json`; 20.9 s; pausas de .3 a .5 s (tabla `AIRE`), 1.5 s para decidir, `entra: 1.2` en `golpes` para que los
títulos no entren recortados (nuevo en `render.py`; sin ese campo todo sigue igual), la toma de arriba con los coches ya en cuadro, sin leyenda y sin cola.
Entregada el 28/12 a las 00:47 (México): `reel-1-frena-tarde-v2.mp4`, 626 cuadros sin congelados, −14.2 LUFS, pico −2.0 dB. Es la buena; la v1 no se usa.
Está en la misma nota de Jetpost (`khoinkaiqz`). Falta el veredicto de Muse y el «súbelo» de Emilio. Caption: «10 metros tarde y estás fuera 👀 / ¿Tu amigo
pasa o se sale? Mándaselo, ya sabe quién es 👇 / Juégalo gratis en itch.io, link en el perfil / etiquetas». Hora sugerida: 13:30 de México.
**Programado en YouTube el 28/12 a las 11:00 (México), a petición de Emilio** («sube el video a las 11am»): v2, Metricool id 490385685, título «Tu amigo frena
10 metros tarde 👀 ¿Pasa o se sale? #rally», con sus casillas de siempre. Instagram y TikTok los sube él. No volver a subirlo.

**Salió dos veces en YouTube (28/12):** Emilio ya lo había subido a la 1:15 am (`S3pL-OPosMM`, título con el caption pegado, 5 vistas a mediodía) y el programado salió a las
11:07 (`tPb37aptW3s`, título bueno). **Antes de programar, mirar siempre el canal, no solo la lista de Metricool.** Recomendado: borrar el de la 1:15.
Muse aprobó la v2 con 8.5/10. **TikTok:** publicado por Emilio a las 00:56; a las 12:00 llevaba 3,644 vistas y 5 comentarios (la segunda parte de «¿Frenas?», 3,126 en 32 h).
Al pegar el caption, el emoji 👀 le salió como «00» en TikTok y YouTube.

## Siguiente video: estilo cine con un clásico (en marcha, 28/12/2026)

Emilio le pasó a Muse un reel de cine de un clásico blanco de rally (22.7 s, unos 20 cortes, uno cada 1.1 s; sin texto ni voz) y le pidió que eligiera el coche. Muse pidió la
lista: está en la nota de Jetpost `dkkm2d1x37`, sección «Los 12 carros». Candidato: **Centella 82** (`centella`), en la estable 27.12-C.
- **0-100 medido (Vallserena, estable):** Coloso 2.1, Titán 2.2, Lince 2.3, Súbito 2.7, Centella 2.9, Lanza 3.1, Nopal 3.2, Saeta 3.7, Coyote 3.8, Fiera 4.0, Rayo 4.4, Lino 4.5 s.
- **Cámaras probadas** (`lista_cine.cjs`): por delante, por detrás con llamas, aérea, cabina; palanca y agujas de cerca (se mueven). No hay manos ni piloto.
  Agujas: Centella, Coloso, Saeta y Coyote; el Súbito lleva pantalla.
- **Gancho:** nada de «ese coche ya está en el juego» (es inspirado, sin licencia); no nombrar marcas ni usar tomas del reel ajeno. Meter una elección: el Nopal solo hizo 303 vistas.
- **Decidido (28/12):** duelo **Saeta 74 (A) contra Coyote 84 (B)**, guion de Muse «¿Te suena este coche?». Emilio aprobó coches y tramo por encuesta: Alemania (`asfalto`), zona de
  bosque m1545-1995, el que tiene más árboles junto al asfalto. Nota del copiloto: «Horquilla izquierda» (m1956-1987). Sin narrador. Pidió «que se vea las sombras, la cámara, todo lo más cinematográfico posible».
- **Cómo se graba:** `promo/semana/cine.cjs` + `lista_duelo.cjs` (gráficos Ultra, ambiente Normal, luz cambiada solo en la captura, profundidad y registro del motor) → `cine_post.py` con
  `lente_duelo.json` (desenfoque de fondo real) → `junta_dos.py` (pantalla partida) → `motor_juego.cjs` (motor del propio juego en WAV) → `arma_duelo.py` → `textos.cjs`, `audio.py`, `render.py` (`"cine": true`). Detalles en `promo/README.md`.
- **Montaje:** 20.6 s, 17 planos, cortes al ritmo; Saeta (0-8.1 s), Coyote (8.1-14.1), pantalla partida en la horquilla (14.1-18.4) y los dos juntos con el link (18.4-20.6).
  El sonido es el motor de cada coche en el juego, sin biblioteca. No lleva voz de narrador; la del copiloto es la del juego
  (hecha con IA: Qwen3-TTS), así que en Instagram y TikTok toca la etiqueta o quitar esa frase.
- **Terminado el 28/12** (`reel-2-duelo-clasicos.mp4`, −14.1 LUFS, sin cuadros negros ni congelados) y en Jetpost para Muse: nota `4mxggbhkxx`. Falta su evaluación y el «súbelo» de Emilio.
- **A Emilio no lo convenció (28/12):** quería uno como el reel de referencia, «sin promoción ni nada del juego, solo que se viera padre». La canción de siempre (Need for speed) es para otros videos.
  En un video de cine: sin letras, link, pregunta, pantalla partida ni copiloto; solo imagen, motor y canción. Pidió **preguntarle primero a Muse** (canción, coches y planos, nota `4mxggbhkxx`): no rehacerlo antes.
- **Referencia medida:** 22.7 s, unos 20 planos, volumen parejo de principio a fin. Planos que faltan: árboles barridos, escape de cerca y coche alejándose.
- **Lo que pidió Emilio por medio de Muse (28/12, nota `4mxggbhkxx`):** que parezca película y no el juego; tomas como el reel de @gtoscud (`DacYpNyNSs5`); canción **«Outro» de M83**
  (la pone él en la app; 108.8 golpes por minuto) y un motor que suene mejor que el del juego. Coches: Saeta 74 y Coyote 84.
- **Qué hace ese reel:** 32.8 s a 24 cuadros, un corte por segundo, y **respiros**: corre, se calla unos 10 dB con el coche quieto (9-13 s y 22-26 s) y vuelve de golpe. Sin letras.
- **Cómo se hizo la versión película:** `lista_cine2.cjs` a 24 cuadros → `cine_post.py` con `PELICULA=1` (`cine_foto.py`: luz filtrada entre hojas, follaje sobre los árboles de bloques y relojes encendidos)
  → `arma_cine2.py` → `cine_audio.py` → `render.py`. `limpia_marcas.py` quita «ERAGAMES» y «ERA» solo en la captura.
- **Entregada el 28/12** (`reel-2-pelicula.mp4`, 30.3 s, 24 planos, −14.5 LUFS, sin música): Saeta 0-7.7 s, respiro 7.7-11, Coyote 11-17.7, respiro 17.7-21 (arranque en 19.9) y los dos juntos desde el 20.96.
- **Versión película 2 (28/12):** Emilio dijo «los árboles se ven medio, se ve todo borroso, güey». Muse: 8/10, bajar el desenfoque y acortar los dos respiros. Se rehízo con hojas de verdad en la copia de grabación (`semana/hojas.py`), casi sin desenfoque, y con cada plano quieto a 1.1 s: 28.1 s y los dos juntos desde el **18.75**. Entregada a Emilio y en la nota `4mxggbhkxx` (1080x1920, 675 cuadros, −14.5 LUFS, sin negros ni congelados). Falta su «súbelo».
- **Para hacerlo bien a la primera:** enseñarle un cuadro a tamaño real de fondo y árboles antes de grabar todo; el desenfoque no arregla un modelo feo.
- «Outro»: según Muse la batería entra hacia el 1:15 (sin comprobar; no se puede oír desde aquí). Inicio en la app = 1:15 menos el segundo en que entran los dos (0:56 con el 18.75). Emilio lo confirma de oído.
  El golpe fuerte de «Outro» debe caer ahí. Falta el sí de Emilio; no está publicada. Sin voz: no necesita etiqueta de voz con IA.
- **Motores reales:** paquetes gratis Sonniss GDC en archive.org (Rally Legend, 911 SC 1981, quattro 1983, Volvo de arrancones, 275 GTB). Licencia: videos y juegos, también comerciales, sin crédito; no revender los
  sonidos sueltos ni usarlos para entrenar IA. No se suben al repo (es público): links en `promo/motores.json`. Por licencia también servirían para mejorar el motor del juego: lo decide Emilio.
- **Primera hora del Reel 1 en Instagram, según Muse:** 993 vistas, 21.1 % lo saltó, 0 compartidos y 0 comentarios.
- **Perfil de TikTok (28/12):** 352 seguidores; el link tocable pide 1,000 o empresa verificada. Descripción en español ya propuesta a Emilio.
