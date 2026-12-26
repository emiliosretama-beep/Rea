# ERA (antes Jarvis)

> Desde el 2026-12-02 la app se llama **ERA**. La carpeta, las claves de
> almacenamiento y las rutas de datos siguen con `jarvis` para no perder nada.

Asistente personal de Emilio: un chat con cuatro modos, tareas, memoria y voz,
con estética de HUD y la marca ERA. Vive como página de Claude (artifact) y usa
la cuenta de Claude de quien la abre, sin API key.

- **Página publicada (estable)**: <https://claude.ai/artifact/4GyWYdNgpvJHMSHF59nhor>
  (privada; para actualizarla, publica `online/jarvis.html` sobre esa misma URL).
  Publicada el 2026-12-02 como ERA, con Mando y modo escritorio.
- **Versión DEV**: <https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9>
  (`online/jarvis-dev.html`). Es otra página de Claude, con su propia base de
  datos: lo que se pruebe ahí no toca la estable. Se publica primero aquí.
- **Alcance**: Fase 1. La Fase 2 (resumen matutino y conexión a OpenJarvis)
  no está empezada.

## Qué hace

| Función   | Descripción                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Chat      | Respuesta en streaming, con botón para detener. Markdown con bloques de código copiables.                        |
| Modos     | General, Juegos (ERAGames, itch.io), Escuela (paso a paso) y Organizar. Cada uno cambia instrucciones y modelo.  |
| Tareas    | Agregar, marcar y borrar, a mano o pidiéndoselo a Jarvis ("anota…", "ya hice…"). Todo borrado se puede deshacer. |
| Memoria   | Datos que Jarvis recuerda entre conversaciones ("recuerda que…").                                                |
| Mando     | El centro de mando de Emilio: proyectos con estado y siguiente paso, foco del día, ideas, skills y accesos.     |
| Escritorio | Jarvis a pantalla completa para un iPad o iPhone de pie: páginas de botones, reloj, temporizador y editor.     |
| Conversar | Un toque en el micrófono abre la conversación: cada mensaje se envía solo al hacer una pausa y Jarvis contesta.  |
| Voz       | La voz del copiloto de Born to Rally: la mejor voz en español del dispositivo, con selector, prueba y volumen.   |
| El núcleo | El sol de ERA animado: respira en reposo, gira al pensar y pulsa con cada trozo de texto que llega.              |
| Modo demo | Si la vista no puede usar Claude, responde con textos fijos y lo avisa.                                          |

## Cómo funciona

Jarvis se apoya en las _capabilities_ que claude.ai da a una página publicada.
Cada una puede faltar en una vista, y la página sigue funcionando sin ella.

| Capability  | Para qué                                                                      | Si falta                                             |
| ----------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| `sample`    | Hablar con Claude en streaming y darle herramientas para tareas y memoria.    | Modo demo.                                           |
| `db`+`user` | Guardar tareas y recuerdos en `data/users/<id>/jarvis/`, privado por persona. | Aviso; nada se guarda al cerrar.                     |
| `dictation` | El micrófono: escuchar de forma continua tras un toque.                       | En teléfono y tableta se usa el dictado del teclado. |

Detalles que conviene saber antes de tocar el código:

- `sample` no tiene _system prompt_ ni memoria: en cada mensaje la página manda
  las instrucciones (`prompt.js`) como primer turno, con la fecha, las tareas y
  los recuerdos numerados, seguidas del historial.
- Jarvis actúa con herramientas de `sample` cuando la vista las admite
  (`limits().tools`). Si no, usa órdenes de texto como `[[tarea: …]]` que la
  página interpreta y esconde (`backend.js`).
- General y Organizar usan el modelo rápido; Juegos y Escuela, el que piensa
  antes de escribir (`tier` en `prompt.js`).
- La conversación en curso se guarda solo en el dispositivo (`session.js`);
  tareas y memoria se sincronizan entre dispositivos (`store.js`).
- Las respuestas se pintan con un Markdown propio que escapa todo el HTML
  (`markdown.js`). No hay LaTeX: las fórmulas van en texto plano.

### Conversar por voz

Un toque en el micrófono abre la conversación y se queda abierta turno tras
turno. Lo dictado se contesta hablando; lo escrito, solo con texto.

- **Con `dictation`** (Chrome y la app de escritorio): el micrófono de la
  plataforma queda escuchando hasta una hora. Tras 1.6 s de silencio el mensaje
  se envía solo.
- **Sin ella** (iPhone, iPad): una página de Claude no puede abrir el
  micrófono. El botón abre el teclado para usar su tecla de dictado y lo deja
  abierto entre turnos; tras 2.2 s sin texto nuevo el mensaje se envía solo.
  Si el dictado del teclado se apaga, hay que volver a tocar su tecla.
- Mientras Jarvis piensa o habla la página no escucha (se oiría a sí misma), y
  espera 0.7 s después de callar.
- Decir «descansa», «eso es todo» o «adiós» cierra la conversación.
- El primer toque es obligatorio: los navegadores no dejan abrir el micrófono
  ni hablar a una página sin uno. No hay palabra de activación.

### La voz

Jarvis habla con la voz del navegador (`speechSynthesis`), con el mismo sistema
que el copiloto de Born to Rally (`voice.js`):

- Puntúa las voces en español del dispositivo: acento de España, alta calidad
  y voz de hombre suman; las voces de broma se descartan.
- En el panel **Voz** se puede elegir otra, probarla, ajustar el volumen y
  apagar las respuestas habladas. Lo elegido se recuerda en el dispositivo.
- Lee la respuesta frase por frase según llega el texto, con tono 0.9 (como el
  copiloto) y velocidad 1.1 (el copiloto usa 1.28 porque canta notas).
- Safari solo deja hablar a una página después de un toque: el del micrófono
  sirve para eso. Si aun así la voz no arranca, la página lo avisa y deja el
  botón «Escuchar» en la respuesta.

## Mando: el centro de mando dentro de Jarvis

Jarvis conoce los proyectos de Emilio y le ayuda a decidir qué sigue. Los
datos viven en la misma base que tareas y recuerdos, en
`data/users/<id>/jarvis/proyectos` y `…/ideas`.

- **Panel Mando** (botón con la brújula, o la línea «Foco de hoy» bajo el
  saludo): el foco del día con «Copiar prompt para empezar», los proyectos por
  grupo con su estado y siguiente paso, ideas y, plegados, las skills (cada una
  copia un prompt para Claude Code) y los accesos rápidos.
- **En cada proyecto**: lápiz para editar estado, siguiente paso y link;
  estrella para el foco (solo uno a la vez); «Copiar prompt» para Claude Code y
  «Preguntar», que se lo manda a Jarvis.
- **Por chat o voz**: «el siguiente paso de Born to Rally es…», «hoy me enfoco
  en ERA Studio», «anota la idea…», «¿qué sigue en mis proyectos?», «dame el
  prompt para Claude Code de Topple-Town». Jarvis usa las herramientas
  `actualizar_proyecto`, `anotar_idea` y `borrar_idea`, o los marcadores
  `[[siguiente: n | …]]`, `[[estado: n | …]]`, `[[foco: n]]`, `[[idea: …]]` y
  `[[descartar: n]]` cuando la vista no admite las 8 herramientas.
- **De dónde salen los proyectos**: no se crean desde Jarvis. Claude Code los
  siembra a partir de la carpeta `memoria/` del repo (con la herramienta
  ArtifactData). La skill `relevo` sincroniza en los dos sentidos.
- **Código**: `public/mando.js` (datos fijos: estados, skills, accesos y el
  prompt para Claude Code; el Worker lo importa para validar),
  `public/mandopanel.js` (la interfaz) y lo nuevo de `store.js`, `prompt.js` y
  `backend.js`.

## Modo escritorio

Para dejar un iPad o un iPhone viejo de pie en el escritorio, como un "stream
deck" (idea tomada de OldPhoneDeck, adaptada a lo que se puede sin una Mac).
Se abre con el botón de cuatro cuadritos.

- **Páginas que se deslizan** (Enfoque, Panel, Proyectos, Skills, Accesos y
  una Guía fija). La rejilla tiene 2 columnas en iPhone, 4 en iPad vertical y 6
  en horizontal o escritorio; cada botón es chico, ancho o grande.
- **Botones**: proyecto (copia su prompt para Claude Code), skill (copia su
  prompt), enlace, «Preguntar a Jarvis» (le manda un texto fijo) y los widgets
  reloj, temporizador de enfoque, foco del día, calendario, avisos de Claude
  Code y música.
- **Temporizador de enfoque**: arco que se vacía; 25/5 minutos (se cambia en
  el editor). El estado se guarda en la base, así que el iPad y el iPhone ven
  el mismo. Al terminar: aviso, sonido y la voz de Jarvis (después de un
  primer toque, porque Safari no deja sonar antes).
- **Editar**: agregar, quitar y mover botones; cambiar tipo, texto, color,
  icono y tamaño; crear, renombrar, mover y borrar páginas. Quitar se puede
  deshacer. Todo va a la base (`data/users/<id>/jarvis/paginas`, `…/botones`,
  `…/estado/pomodoro`) y llega a los otros dispositivos en segundos.
- **Pantalla encendida**: botón del sol, con la Wake Lock API (Safari 16.4 o
  más nuevo; en apps de la pantalla de inicio, desde iOS 18.4). Si la vista
  no la permite, lo dice y remite a la guía (Bloqueo automático → Nunca y
  Acceso guiado).
- **Lo que no se puede** desde un artifact: pantalla completa sin barras al
  agregarlo a inicio (vive dentro de claude.ai), notificaciones del sistema,
  ni nada que controle una Mac (volumen, música, ventanas, OBS…).
- **Código**: `public/desk.js` (tipos, colores, iconos, temporizador y páginas
  por defecto, todo puro) y `public/deskview.js` (la interfaz). Las páginas
  por defecto se siembran la primera vez que se abre, con ids fijos para que
  dos dispositivos no las dupliquen.
- **Versiones del escritorio**: `DESK_VERSION` (desk.js) y
  `estado/escritorio.version` en la base. A un escritorio guardado con una
  versión anterior, `deskUpgrade()` le agrega lo nuevo una sola vez sin tocar
  lo que Emilio ya acomodó (v2: la página Panel; v3: el mosaico de avisos en
  lugar del de conector, que se quita).

### Página Panel (idea tomada de PhoneBox)

Lo que le faltaba para parecerse a un panel de escritorio hecho con un
teléfono viejo:

- **Calendario y agenda**: mes de lunes a domingo, punto en los días con
  algo, lista del día elegido con borrar (y deshacer) y un campo para agregar
  con hora opcional. Los eventos van a `data/users/<id>/jarvis/agenda`. ERA
  ve los de los próximos 14 días con la fecha de hoy, y puede agendar con la
  herramienta `agendar` o el marcador `[[agenda: AAAA-MM-DD HH:MM | texto]]`
  («agéndame el dentista el viernes a las 5»). Código: `public/agenda.js`.
- **Avisos de Claude Code** (plan C, `public/avisos.js`): cada chat de Claude
  Code escribe un aviso en `data/users/<id>/jarvis/avisos` con ArtifactData
  (skill `avisar-era` en `.claude/skills/`, regla en `CLAUDE.md`). ERA lo
  anuncia: con el escritorio abierto, sonido, aviso y voz («Claude Code
  terminó: …»); si no, solo el aviso en pantalla. Solo se anuncia lo que llegó
  hace menos de 15 min. Cada aviso abre su chat si trae enlace; se borra con ✕
  (o «Borrar todos») y se puede deshacer. ERA también los conoce en el chat
  («¿qué terminó?»).
- **Claude Code en vivo (conector, oculto)**: el mosaico que vigila
  `list_sessions` con el conector **Claude Code Remote** sigue en el código,
  pero no viene por defecto ni se ofrece en el editor: claude.ai no deja a la
  página usar ese conector (2026-12-03: `upstream_error`, el permiso se queda
  en «prompt» en la app del iPhone y en Safari).
- **Música**: con el conector **Spotify**, «¿Qué suena?» muestra la canción,
  «Guardar» la agrega a la biblioteca y «Abrir Spotify» abre la app. El
  conector no trae play, pausa ni siguiente, así que esos botones no existen.
- **Código**: `public/connectors.js` (lectura defensiva de las respuestas,
  mensajes por código de error según el contrato de `mcp`, y el acceso a
  `mcp` y `permissions`).
- **Lo que no se puede** (y PhoneBox sí, porque usa una app en la PC):
  cerrar apps lentas, controlar la música de la computadora o avisar con
  ERA cerrada. Las alertas solo llegan con el escritorio abierto en pantalla.
- **Spotify, forma real** (vista en el iPhone el 2026-12-03):
  `{ currently_playing_entity: { uri, …nombre…, creators: [{ name }] } }`;
  sin nada sonando responde `{}`. Si cambia, el mosaico muestra el texto tal
  cual en vez de romperse.
- **Cabecera en teléfono**: durante la conversación el núcleo chico ocupa el
  lugar del logo, Tareas queda solo con icono y, bajo 380 px, el estado solo
  lo oye el lector de pantalla (con cinco botones no cabía todo).

## Fotos para ERA y PDF

- **Fotos** (capability `sample` con `{images: true}`): el botón de foto del
  dock abre la cámara o la fototeca. Caben las que diga `sample.limits()`
  (las demás se avisan); las que pesan de más o vienen en otro formato (p. ej.
  HEIC) se pasan a JPEG con el navegador. Viajan solo con el mensaje que se
  contesta; en los siguientes queda la nota «mandó N fotos; ya no las puedes
  ver». No se guardan en el teléfono: al volver a abrir ERA queda la cuenta.
- **PDF** (capability `downloads`): «PDF» debajo de cada respuesta larga arma
  un A4 con la pregunta, las fotos y la respuesta (títulos, listas, negritas,
  código y tablas) y primero lo enseña en una **vista previa** a pantalla
  completa (`public/pdfview.js`): las páginas en papel blanco (también de
  noche), «Ampliar» al doble y «Guardar PDF», que lo ofrece con
  `downloads.save` (en la app del iPhone, la hoja de Compartir). ✕ o Escape
  cierran sin guardar. Si la vista no puede guardar archivos, el botón no
  aparece y ERA no lo menciona.
- **Código**: `public/pdf.js` escribe el PDF a mano, sin librerías (jsPDF
  pesaría tanto como ERA): fuentes estándar Helvetica/Courier con WinAnsi
  (acentos, ñ, ¿, ¡) y medidas de Helvetica medidas con Liberation Sans. Lo
  que no cabe en WinAnsi sale como «?» y los emoji se quitan.
  Va en dos pasos: `layoutPdf` acomoda las páginas (renglones, cortes,
  posiciones) y dos dibujantes usan ese mismo acomodo: `pdfBytes` (el
  archivo) y `drawPdfPage` (la vista previa en canvas). Por eso la vista
  previa es idéntica al PDF. Si el aparato no tiene una letra con las medidas
  de Helvetica, cada trozo de texto se ajusta a su ancho del PDF para que la
  negrita de al lado no se encime.

## Música (Spotify)

El mosaico de Spotify del Panel funciona distinto según dónde se abra ERA
(`public/spotify.js`):

- **Dentro de Claude (ERA DEV):** el conector de Spotify de claude.ai solo
  dice qué suena, busca y guarda; no pausa ni salta, y una página de Claude no
  puede enseñar imágenes de otros sitios (no hay portada).
  - Buscador: usa la herramienta `search` del conector; tocar un resultado
    abre la dirección que da Spotify (`open.spotify.com/…`) y la app de
    Spotify la pone.
  - «Pausa, saltos y portada» abre **ERA Música** (abajo).
  - Se probó con Atajos de iPhone (`shortcuts://run-shortcut`): la app de
    Claude no deja abrirlos desde una página. Los atajos de Emilio («ERA
    Pausa», «ERA Siguiente», «ERA Anterior») sí sirven con Siri.
- **ERA Música** (`public/musica.html` + `public/musica.js`, se arma con
  `npm run build:musica` en `musica/`): página propia en GitHub Pages,
  <https://emiliosretama-beep.github.io/Rea/musica/>, con la API de Spotify
  directo desde el navegador: portada (también tiñe el fondo), avance, ⏮ ⏯ ⏭,
  buscar y poner. Se puede agregar a la pantalla de inicio (ícono
  `musica/icon-180.png`). No usa la API de Claude: es gratis.
  - Se entra con PKCE (solo el Client ID, sin secreto); el token se guarda en
    el dispositivo (`jarvis:spotify:v1`) y se renueva solo. Desde febrero de
    2026 Spotify pide que el dueño de la app tenga Premium y limita las apps en
    modo de desarrollo a 5 usuarios.
  - Preparar (una vez): en <https://developer.spotify.com/dashboard>, «Create
    app», marcar «Web API» y en «Redirect URIs» pegar
    `https://emiliosretama-beep.github.io/Rea/musica/`; copiar el Client ID y
    pegarlo en la página.
  - Publicar cambios: `npm run build:musica`, copiar `musica/index.html` (y el
    ícono) a la rama `gh-pages`, carpeta `musica/`, y subirla. Pages se activa
    en Settings → Pages → «Deploy from a branch» → `gh-pages` / root.
  - **Letra** (`public/letras.js`): de LRCLIB (<https://lrclib.net>), base
    abierta y gratis hecha por la comunidad (la API de Spotify no da letras).
    Busca exacto (`/api/get`: canción, artista, álbum, duración) y si no,
    `/api/search` con el título limpio. Con tiempos: la línea que suena se
    ilumina y se centra sola (deja de seguir 4 s si Emilio recorre con el
    dedo); tocar una línea salta ahí (`PUT /me/player/seek`). Sin tiempos: el
    texto. Solo viajan canción, artista y álbum. Solo en ERA Música: una
    página de Claude no puede conectarse a LRCLIB.
  - Pruebas: `npm run test:musica` (Spotify y LRCLIB simulados, con letras
    inventadas; iPhone claro y noche, iPad).
- **Versión del Worker:** el mismo mosaico usa la API de Spotify con
  portada y controles dentro del Panel (pide desplegar el Worker; ver abajo).

## Versión independiente: manos libres

En una página de Claude el iPhone no deja usar el micrófono. Por eso hay una
segunda versión, la misma app, servida por un Worker de Cloudflare propio. En
una página normal Safari sí deja escuchar, así que Jarvis funciona sin el
dictado del teclado:

- Al abrirla escucha sola, dormida: lo que digas no se envía hasta que
  empiece con «Jarvis» («Jarvis, ¿qué tengo pendiente?»). Solo «Jarvis»
  contesta «Dime.» y espera la orden.
- Tras cada respuesta hay 15 s para seguir hablando sin decir «Jarvis».
  «Descansa» la vuelve a dormir.
- Mientras habla, el micrófono se apaga para no oírse.
- Si Safari exige un toque antes de escuchar, basta tocar la pantalla en
  cualquier parte, una vez por visita. El botón del micrófono la apaga y lo
  recuerda.

Cómo funciona:

- `worker/index.js` sirve `site/index.html`, habla con Claude por la API
  (librería oficial `@anthropic-ai/sdk`, en streaming) y guarda tareas y
  memoria en un Durable Object. La clave de la API vive en Cloudflare como
  secreto y nunca llega al navegador.
- Todo `/api` pide la clave de Jarvis (`JARVIS_CLAVE`), que la página pregunta
  una vez y guarda en el dispositivo.
- El modelo es `claude-opus-5-5` (en `wrangler.toml`), con `effort` bajo en
  General y Organizar y medio en Juegos y Escuela. Si un filtro de seguridad
  rechaza una respuesta, la API la repite con otro modelo (`fallbacks`).
- Jarvis anota tareas y recuerdos con órdenes de texto (`[[tarea: …]]`), igual
  que en Claude cuando no hay herramientas.

### Ponerlo en marcha (todo desde el navegador)

1. **Clave de la API.** En <https://console.anthropic.com>: carga saldo, pon
   un límite de gasto mensual y crea una API key.
2. **Cloudflare.** Crea una cuenta gratis en <https://dash.cloudflare.com>. En
   Workers & Pages crea una aplicación importando el repositorio `Rea` de
   GitHub, con la rama `jarvis-v1`, la carpeta raíz `jarvis` y el comando de
   despliegue `npx wrangler deploy`.
3. **Secretos.** En el Worker, en sus ajustes de variables y secretos, agrega
   dos de tipo secreto: `ANTHROPIC_API_KEY` (la clave del paso 1) y
   `JARVIS_CLAVE` (una contraseña larga que inventes).
4. **Abrirlo.** Entra a la dirección `…workers.dev` del Worker en Safari,
   escribe la clave de Jarvis y permite el micrófono.

Cada vez que se sube un cambio a la rama, Cloudflare vuelve a desplegar solo.

### Cuánto cuesta

La API se paga por uso, aparte de la suscripción de Claude. Con Claude Opus 5.5
($4 por millón de tokens de entrada y $20 de salida) una respuesta corta cuesta
del orden de 1 a 3 centavos de dólar, y más en conversaciones largas porque se
reenvía el historial. Es una estimación, no una medida: revisa el uso real en
la consola de Anthropic. Para gastar menos se puede cambiar `MODEL` en
`wrangler.toml` por un modelo más barato.

## Estructura

```
jarvis/
├── public/             # Código fuente (edita aquí)
│   ├── index.html      # Estructura de la página
│   ├── styles.css      # Estilos y colores (tema oscuro único)
│   ├── app.js          # Une todo: estado, envío de mensajes, modos
│   ├── backend.js      # De dónde sale la IA: claude.ai o demo; herramientas
│   ├── prompt.js       # Instrucciones de Jarvis y de cada modo
│   ├── store.js        # Tareas y memoria (db o solo sesión)
│   ├── chat.js         # Lista de mensajes
│   ├── panels.js       # Paneles de Tareas y Memoria
│   ├── core.js         # El núcleo animado
│   ├── talk.js         # Conversación por voz: escuchar y enviar tras la pausa
│   ├── voice.js        # Micrófono de la plataforma y voz del navegador
│   ├── voicepanel.js   # Panel Voz: elegir, probar y ajustar la voz
│   ├── markdown.js     # Markdown seguro
│   ├── session.js      # Conversación guardada en el dispositivo
│   ├── status.js       # Textos de estado
│   ├── demo.js         # Respuestas del modo demo
│   ├── site.js         # Versión independiente: clave y llamadas al Worker
│   ├── siteservices.js # Versión independiente: IA y memoria vía el Worker
│   ├── handsfree.js    # Versión independiente: escuchar al abrir
│   └── ui.js           # Utilidades de interfaz
├── scripts/build-online.mjs   # Genera las dos versiones a partir de public/
├── online/jarvis.html         # Versión para Claude (no editar a mano)
├── site/index.html            # Versión independiente (no editar a mano)
├── worker/index.js            # Worker de Cloudflare: API de Claude y datos
├── wrangler.toml              # Configuración del Worker
└── tests/              # Pruebas (ver abajo)
```

## Cambiar y publicar

1. Edita los archivos de `public/`.
2. `npm run build:online` genera `online/jarvis.html`, `online/jarvis-dev.html`
   y `site/index.html`.
3. Publica primero `online/jarvis-dev.html` en la URL DEV y pruébalo. Solo
   cuando Emilio lo apruebe, publica `online/jarvis.html` en la URL estable.
   Las dos con estas capabilities: `sample` con `{images: true}`, `db`,
   `user`, `dictation`, `downloads: true` y `mcp` con `{servers: [{server: "Claude Code Remote", tools:
   ["list_sessions"]}, {server: "Spotify", tools: ["get_currently_playing",
   "save_to_library"]}]}` (la definitiva aún no lleva `mcp`: se agrega cuando
   Emilio apruebe el Panel).
4. El build reescribe también `online/jarvis.html`; mientras la definitiva no
   cambie, no lo subas al repo (`git checkout -- online/jarvis.html`), para
   que siempre coincida con lo publicado.

## Pruebas

```bash
npm test               # lógica: Markdown, instrucciones, tareas, acciones, voz
npm run test:browser   # versión para Claude en Chromium, con capturas
npm run test:worker    # el Worker con el motor real de Cloudflare (local)
npm run test:site      # versión independiente de punta a punta, manos libres
```

`test:worker` y `test:site` levantan el Worker con `wrangler dev` y un Claude
simulado (`tests/localworker.mjs`): no usan internet ni gastan saldo. El
micrófono del navegador se simula con `tests/fake-recognition.js`.

`test:browser` y `test:site` necesitan las fuentes en una carpeta local
(`JARVIS_FONTS`, ver `tests/harness.mjs`): sin ella el arnés bloquea Google
Fonts y **todas** las pruebas fallan con `net::ERR_FAILED` en consola, aunque
el código esté bien. Para prepararla, descarga el CSS del enlace de fuentes de
`public/index.html` con un User-Agent de Chrome como `fonts.css`, y cada
`.woff2` que nombra con las `/` de su ruta cambiadas por `_`.

`test:browser` necesita Playwright instalado en el entorno (las sesiones de
Claude Code en la nube ya lo traen). Usa dos simuladores: `tests/fake-claude.js`
imita el contrato de las capabilities y `tests/fake-speech.js` la voz del
navegador.

Qué **no** cubren las pruebas, y hay que revisar a mano en el dispositivo:

- Safari real en iPhone y iPad (las pruebas corren en Chromium): el teclado, si
  su dictado sigue encendido entre turnos y si oye la voz de Jarvis.
- Qué voces ofrece cada dispositivo y cómo suenan.
- La IA real: calidad de las respuestas, tiempos y si la app móvil admite
  herramientas.
- El micrófono real de la plataforma (solo existe en navegadores Chromium y en
  la app de escritorio).
- En la versión independiente: si Safari en iPhone deja reconocer voz y
  volver a escuchar sin un toque tras cada respuesta, cómo convive el
  micrófono con la voz de Jarvis, y el despliegue real en Cloudflare.
