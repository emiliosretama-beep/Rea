# Mis Clases

PWA para grabar tus clases, transcribirlas con Groq (Whisper) y obtener apuntes.
HTML, CSS y JavaScript con módulos, sin frameworks ni paso de compilación:
la carpeta `app/` se publica tal cual en GitHub Pages.

## Estructura

```
app/                    lo que se publica
  index.html            una sola página; CSP estricta (solo habla con api.groq.com y api.github.com)
  sw.js                 service worker: funciona sin internet (sube VERSION al publicar)
  js/db.js              IndexedDB: materias, clases, segmentos, audio, trozos, ajustes
  js/recorder.js        MediaRecorder por segmentos + trozos de 3 s + recuperación
  js/session.js         la grabación en curso (sobrevive al cambiar de pantalla)
  js/mp4.js             lee y escribe MP4/M4A: corta audios largos sin recodificar
  js/importer.js        importar audios (Notas de Voz, mp3, wav…) como clase
  js/groq.js            cliente de Groq; la clave vive solo en IndexedDB del dispositivo
  js/transcriber.js     cola de transcripción (Whisper): persistente, con reintentos
  js/notes.js           apuntes con IA (GPT-OSS en Groq): partes a ritmo del límite
                        por minuto, se reanudan, citas comprobadas en la transcripción
  js/dates.js           "el viernes" → fecha, desde el día de la clase (la IA no calcula fechas)
  js/items.js           pendientes: propuestos → confirmados → hechos (o descartados)
  js/ics.js             calendario .ics (RFC 5545) de los pendientes confirmados con fecha
  js/share.js           menú de compartir de iOS (o descarga si no hay)
  js/search.js          buscar sin acentos en títulos, apuntes, pendientes y texto
  js/exporter.js        apuntes de una clase → documento → Markdown (.md)
  js/zip.js             .zip sin compresión (escribir) y con o sin ella (leer), con CRC
  js/backup.js          respaldo completo: data.json + audio; restaurar solo AGREGA
  js/theme.js           tema claro/oscuro y "Reducir transparencia" antes de pintar (script clásico)
  js/study.js           estudiar: tarjetas con cajas de Leitner (1, 2, 4, 8, 16 días) y quiz
  js/health.js          recordatorio de respaldo e informe del diagnóstico (puro, sin DOM)
  js/photos.js          fotos del pizarrón: reducir a JPEG, minuto de la clase, leer con IA (visión)
  js/askCore.js         preguntar: trozos, búsqueda de fuentes, prompt y revisión de citas (puro)
  js/ask.js             preguntar: carga el alcance, llama a Groq y guarda la respuesta (store asks)
  js/guideCore.js       guía para el examen: rango, clases, apuntes para la IA y .md (puro)
  js/guide.js           guía para el examen: guardar (store guides), cargar y hacer el panorama
  js/scheduleCore.js    horario: clase de ahora, título sugerido, encimados y unir respaldos (puro)
  js/schedule.js        horario: guardar los bloques en ajustes ("schedule")
  js/playback.js        texto que sigue al audio: párrafo que suena y cuándo mover la pantalla (puro)
  js/jots.js            notas escritas en clase: limpiar, ordenar y repartir en los párrafos (puro)
  js/syncCore.js        sincronizar: huellas, fusión a tres bandas, archivos del repo (puro)
  js/sync.js            sincronizar con TU repo privado de GitHub (API de Git, un commit por vuelta)
  js/views/*.js         pantallas
tests/                  Playwright (Chromium, micrófono falso, Groq simulado)
```

## Canales

- `…/Rea/mis-clases/dev/` → versión de desarrollo (base de datos `mis-clases-dev`).
- `…/Rea/mis-clases/` → versión estable (base `mis-clases`), solo con autorización.

Los dos canales viven en el mismo sitio, así que se separan a propósito
(desde la 0.17.1; lo revisa `tests/canales.test.mjs`):
- **Caché sin internet:** `sw.js` usa `mis-clases-dev-<versión>` o
  `mis-clases-estable-<versión>` y cada canal borra solo las suyas.
- **Alcance:** la carpeta `dev/` queda dentro del alcance del service worker
  de la estable; la estable no atiende esas páginas.
- **Sincronización:** carpeta `mis-clases/` (DEV, la de siempre) o
  `mis-clases-estable/` (estable) en el repo de datos; un canal no ve los
  archivos del otro aunque uses el mismo repositorio.
- **Datos:** cada canal tiene su base; para pasar tus clases de la DEV a la
  estable usa el respaldo (restaurar solo agrega).

## Pruebas

```
npm test        # desde mis-clases/, requiere Playwright con Chromium y ffmpeg
                # (las pruebas de importar se saltan si no hay ffmpeg)
```

La base de datos solo crece por versiones (`DB_VERSION` en `db.js`): cada
versión nueva agrega stores o índices y nunca borra datos. La prueba
"actualización" de `fase3.test.mjs` crea una base vieja y comprueba que nada se pierde.

Regla de los apuntes: la IA solo copia lo que dijo el profe ("cuando",
"cita"); las fechas las calcula `dates.js` y se muestran con la frase original
para que las confirmes. Si la IA escribe una fecha o una cita que no está en la
transcripción, se marca y no se usa. `tests/fechas.test.mjs`, `tests/ics.test.mjs` y
`tests/fase7-unit.test.mjs` y `tests/fase8-unit.test.mjs` corren solo en Node (el .zip se comprueba con `unzip`).

El respaldo nunca incluye la clave de Groq ni los ajustes, y restaurar nunca
reemplaza ni borra: agrega solo lo que falta (clase por clase, en una transacción).
`tests/fase7.test.mjs` y `tests/fase8.test.mjs` revisan además el contraste
(WCAG AA, `tests/a11y.mjs`) de todas las pantallas en claro y en oscuro.

Estudiar no gasta Groq: las tarjetas son las "preguntas de repaso" y el quiz
sale de los mismos apuntes. Solo se guarda el avance (store `study`); la llave
de cada tarjeta es su texto, así que rehacer los apuntes no borra lo aprendido
de las preguntas que se repiten.

Vidrio (estilo inspirado en iOS 26): solo en la capa de navegación (barra de
pestañas, barra superior, píldora "Grabando", diálogos y el botón "Empezar a
grabar"), nunca en tarjetas ni listas. En `app.css` la clase `.glass` es sólida
por defecto y solo se vuelve translúcida dentro de `@supports (backdrop-filter)`;
`prefers-reduced-transparency` y el interruptor de Ajustes (`data-glass="off"`)
la regresan a sólida. Los valores del filtro van escritos tal cual, con su
`-webkit-`: Safari 18.2+ ignora `var()` dentro de `-webkit-backdrop-filter`.
Safari todavía no avisa de "Reducir transparencia", por eso existe el interruptor.
`tests/a11y.mjs` revisa el texto sobre vidrio con el peor fondo posible detrás
(negro y blanco puros) y `tests/vidrio.test.mjs` comprueba dónde hay desenfoque,
el respaldo sólido y la barra superior. `tests/perf-scroll.mjs` (aparte de
`npm test`) mide el scroll en la transcripción larga: es Chromium en Linux, sirve
para comparar, no como número del iPhone. Para capturas a 2x usa
`--force-device-scale-factor=2` al abrir Chromium: con `deviceScaleFactor`
emulado, Chromium sin pantalla solo desenfoca la parte de arriba de cada barra.

Diagnóstico (`#/diagnostico`, desde Ajustes): revisa en el dispositivo si se
puede grabar, el permiso del micrófono, Wake Lock, espacio, datos protegidos,
qué archivos abren el menú de compartir, errores en la cola y el último
respaldo. Solo sale a internet si tocas "Probar la clave" o "Grabar 5 s y
transcribir" (con aviso antes; no se guarda nada). El informe para copiar pasa
por `scrub()`, que quita cualquier cosa con forma de clave de Groq.

Recordatorio de respaldo: se anota la fecha cuando el respaldo se comparte o se
descarga (cerrar el menú no cuenta), por materia o completo (`backupTimes` en
ajustes). La portada avisa cuando la clase más vieja que no está en ningún
respaldo cumple 14 días; "Recordar en 3 días" lo pospone. `tests/fase10.test.mjs`.

Fotos del pizarrón (store `photos` con la miniatura como data URL + `photoBlobs`
con la foto de 1600 px; base de datos versión 4): el botón "Foto" de la pizarra
guarda la foto en el minuto del toque. El `<input type=file capture>` vive fuera
de las pantallas para que un redibujo con la cámara abierta no lo pierda. Leer
con IA es opcional, una foto a la vez (Qwen 3.8 27B, vista previa en Groq,
`reasoning_effort: 'none'`; si Groq no lo acepta, se manda sin él). Si falla, la
foto no se toca y se puede reintentar. El texto leído entra al buscador y al .md;
las fotos van siempre en el respaldo (`photos/<id>.jpg`). `tests/fase11.test.mjs`.

Pregúntale a tu clase (store `asks`, base de datos versión 5): en una clase, en
una materia o en todas (`#/preguntar`, desde Buscar). Antes de llamar a Groq se
buscan los trozos que se parecen a la pregunta (texto con su minuto, resumen,
temas, lo que recalcó y lo leído en el pizarrón), hasta ~12 000 caracteres para
no pasar el límite de tokens por minuto. Si nada se parece, responde "No lo
encontré en tus clases." sin gastar Groq. Groq responde solo con esas fuentes y
cita `[n]`; las citas que no existen se quitan. Tocar una cita reproduce el audio
2 s antes, abre la foto o los apuntes. Las preguntas se guardan en el dispositivo;
si falla internet o el límite, la pregunta queda con "Reintentar". No van en el
respaldo (se pueden volver a hacer). `tests/fase12.test.mjs`.

Guía para el examen (store `guides`, base de datos versión 6): desde un examen
confirmado en Pendientes ("Guía") o en Estudiar → "Nueva guía" (materia y
fechas). La de un examen va del día después del examen anterior de esa materia
hasta el día del examen, y se recalcula si cambias la fecha. Junta los apuntes
que ya existen clase por clase, avisa qué clases no tienen apuntes y abre
tarjetas y quiz solo de esas clases (`#/estudiar?guia=ID`, con su propio
registro de quiz). El "panorama con IA" es opcional: una sola llamada con los
apuntes recortados a ~9 000 caracteres; si fallan internet o el límite, se
conserva el anterior y aparece "Reintentar"; si cambian los apuntes, avisa que
quedó viejo. Se comparte como .md. Las guías no van en el respaldo (se rehacen
con un toque). `tests/fase13.test.mjs`.

Horario semanal (ajuste `schedule`: bloques `{ id, subjectId, day 0–6, start, end }`):
se arma en Ajustes → Horario (`#/horario`); no deja guardar bloques encimados.
Al abrir Grabar sin `?materia=`, se elige la materia de la clase en curso o de
la que empieza en los próximos 15 min (si la actual termina en ≤ 10 min y la
siguiente empieza pronto, gana la siguiente). El título se sugiere como
"Clase N · lun 7 dic" y cambia con la materia mientras no escribas uno. Es el
único ajuste que va en el respaldo (`schedule` en data.json; uno por materia
lleva solo sus bloques); al restaurar se agregan los bloques que falten y cuya
materia exista. `tests/fase14.test.mjs` (usa `page.clock` para fijar la hora).

Texto que sigue al audio: cada parte avisa (`timeupdate`) qué segundo de la
clase suena; el párrafo de ese momento se marca (`.is-playing`,
`aria-current`) y la pantalla lo sigue solo si venías leyendo el anterior
(si te fuiste a otra sección, no te jala). Tocar un minuto lleva al párrafo,
no al audio. La barra `#now-playing` pausa, reanuda, "Ver dónde va" y cierra.
Al terminar una parte sigue la siguiente; si iOS no deja reproducir sin un
toque, queda en pausa y el botón la reanuda. Con "Reducir movimiento", sin
animación.

Notas escritas ("Nota" mientras grabas): `cls.jots = [{ id, atMs, text, createdAt }]`.
El minuto es el del toque, no el de terminar de escribir. Se ven en "Mis notas"
(editar, quitar) y bajo su párrafo; el buscador ("Tu nota"), el .md ("Mis
notas") y "Pregúntale" las incluyen. Van en el respaldo porque viven en la clase.

Calendario: cada pendiente sale siempre con el mismo `UID` y con `SEQUENCE`,
que sube cuando cambias una fecha que ya mandaste (`calSeq` recuerda la última
enviada). La idea es que el calendario actualice el evento en vez de duplicarlo;
si iOS lo hace o no con un archivo abierto a mano no está comprobado.
`tests/fase15.test.mjs`.

Diseño (0.16, "Tinta y cristal"): todo el aspecto vive en `app/css/app.css` con
tokens (`--bg`, `--surface`, `--ink`, `--pen`, `--mark-*`, `--glass-*`…). El
contenido es sólido; el vidrio (Liquid Glass) solo está en la capa de
navegación (`#tabbar`, `#topbar`, `#rec-pill`, `#now-playing`, `dialog.sheet`,
`.btn-glass`), con respaldo sólido si no hay desenfoque o si se pide reducir
transparencia. El detalle propio es el marcatextos (títulos, lo que suena,
`mark` del buscador). Fuentes alojadas: Plus Jakarta Sans (texto) y Geist Mono
(tiempos). Ningún texto, id ni clase cambió con el rediseño.

Sincronizar (0.17): Ajustes › "Sincronizar entre dispositivos" guarda todo
menos el audio en un repositorio **privado** del usuario, con una llave
fine-grained (solo ese repositorio, "Contents: Read and write"). La llave y el
nombre del repo viven solo en los ajustes de IndexedDB del dispositivo
(`syncToken`, `syncRepo`); nunca en el código ni en el repo. En el repo:
`mis-clases/clases/<id>.json` (todo lo de una clase), `mis-clases/general.json`
(materias, horario, guías, lo que no es de una clase) y `mis-clases/fotos/<id>.jpg`.
Cada registro lleva una huella; la base (`syncState`) recuerda la huella de cada
lado en la última vuelta, así se sabe quién cambió (fusión a tres bandas). Si
cambiaron los dos, gana el más reciente; si uno borró y el otro editó, gana la
edición. Lo que está a medias (grabando, transcribiendo, apuntes en cola,
leyendo una foto) no se sube ni se pisa. Cada vuelta es un solo commit (árbol con
el contenido en línea, en lotes de ~1.5 MB; hasta 30 fotos por vuelta por el
límite de 80 escrituras por minuto); si otro dispositivo movió la rama antes
(422), se vuelve a empezar. Sin internet o con límite de GitHub no se borra nada
y se reintenta solo. Se sincroniza al abrir, al volver a la app, ~20 s después
de cada cambio y cada 4 min. Medido en Chromium con 300 clases (36 MB): vuelta
sin cambios 0.5 s, primera subida 3.2 s, dispositivo nuevo 2.9 s.
`tests/fase17.test.mjs` usa un GitHub simulado (`tests/github-mock.mjs`) con dos
dispositivos. No comprobado contra el GitHub real ni en Safari.

Chromium no es Safari: el formato de grabación, los cortes al bloquear el
iPhone y el Wake Lock se comprueban a mano en el iPhone.

## Versiones

Al publicar, sube el número en `app/js/version.js` **y** en `app/sw.js`.
