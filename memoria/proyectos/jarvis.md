---
tipo: proyecto
estado: fase-1
actualizado: 2026-12-03
---
# ERA (tu asistente, antes Jarvis)

Volver a [[inicio]]

## Qué es
Asistente personal de Emilio: chat con cuatro modos (General, Juegos, Escuela,
Organizar), tareas, memoria y voz (la voz del copiloto de [[born-to-rally]]),
con estética de HUD y marca ERA. Vive como artifact y usa la cuenta de Claude
de quien lo abre, sin API key.

## Estado
**Definitiva publicada el 2026-12-02 con el nombre ERA**: chat y voz, tareas,
memoria, centro de mando (Mando) y modo escritorio (fase A).
**En DEV desde el 2026-12-03 (sin pasar a la definitiva)**: página **Panel**
del modo escritorio, inspirada en el reel de PhoneBox: calendario y agenda
(ERA también agenda por chat), alertas de Claude Code (conector Claude Code
Remote) y música (conector Spotify: qué suena y guardar). En el iPhone:
- ✅ Spotify funciona.
- ❌ El conector Claude Code Remote no funciona desde la página, ni en la
  app ni en Safari, aun activado en el panel de permisos.
- ✅ Plan C en DEV (versión 8): los chats de Claude Code escriben su aviso
  en la base de ERA con la skill `avisar-era`, y ERA lo anuncia.
  ❓ Falta probarlo en el iPhone.
Hay además una **versión independiente manos libres** ("Jarvis, …") en un
Worker de Cloudflare; ❓ por confirmar si está desplegada.
Fase 2 (resumen matutino y conexión a OpenJarvis): no empezada.

## Links
- Definitiva (ERA): <https://claude.ai/artifact/4GyWYdNgpvJHMSHF59nhor>
- DEV (ERA DEV): <https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9>
- Código: carpeta `jarvis/` en la rama `claude/beautiful-ptolemy-whcwyl` (fusionada
  desde `jarvis-v1`). El Worker de Cloudflare sigue desplegando desde `jarvis-v1`.

## Siguiente paso
Abrir ERA DEV en el iPad o iPhone, entrar al modo escritorio y probar la
página Panel: agregar un evento, pedirle a ERA «agéndame … el viernes»,
tocar «Conectar con Claude Code» (aceptar el permiso) y «¿Qué suena?» con
Spotify sonando. Si todo va bien, pedir que pase a la definitiva.
Después: fase B (notas a mano y pendientes por proyecto).

## Decisiones tomadas
- 2026-12-03: letra en ERA Música (pedido de Emilio), de LRCLIB (abierta,
  gratis, comunitaria; Spotify no da letras por su API). Sincronizada: la
  línea que suena se ilumina y tocarla salta ahí. ❓ Sin probar con la red
  real (desde la nube no se llega a lrclib.net): falta que Emilio confirme.
- 2026-12-03: la ERA definitiva vieja (…/YXeo6agJJraQ6Ch1hwiiQP) apareció
  borrada (no está en la lista de artifacts de Emilio; sus tareas y recuerdos
  se perdieron con ella). Emilio eligió crear una nueva: …/4GyWYdNgpvJHMSHF59nhor,
  ya con Panel, avisos, rediseño, fotos/PDF, música y Escuela mejorada. Sin
  el conector de Claude Code en su manifiesto (ya no se usa). Los avisos de
  Claude Code ahora van a la definitiva (skill avisar-era).
- 2026-12-03: ERA para tareas (pedido de Emilio). Escuela con reglas de
  matemáticas (pasos en líneas, comprobar, respuesta en negritas), idiomas
  (corregir explicando, traducir, pronunciar con letras del español),
  lectura, ciencias y exámenes de práctica. Fórmulas con símbolos legibles
  (x², √9, π) y el PDF los escribe con letras si no caben. Buscar: ERA no
  navega (límite de las páginas de Claude); en temas que cambian da lo que
  sabe y un enlace de búsqueda de Google. Con fotos, el modo rápido sube al
  modelo que piensa. Textos de ayuda de la caja acortados (cabían mal desde
  el botón de foto).
- 2026-12-03: se evaluó cambiar a Apple Music y se descartó. No hay conector
  de Apple Music en Claude; Apple no deja que una página controle la app
  Música; MusicKit JS cuesta $99 USD/año y reproduce dentro de la página.
  Emilio usa más Spotify: ERA se queda con Spotify. Los atajos con Siri sirven
  para los dos.
- 2026-12-03: los Atajos NO abren desde la app de Claude (Emilio lo probó en
  el iPad: «no pasa nada»). Se cambió a **ERA Música**, página propia en
  GitHub Pages (repo público, gratis, sin la API de Claude) con la API de
  Spotify: portada, ⏮ ⏯ ⏭, avance, buscar y poner. ERA DEV la abre con el
  botón «Pausa, saltos y portada». Rama `gh-pages`; Emilio activó Pages.
  Dirección: https://emiliosretama-beep.github.io/Rea/musica/ (con «Rea» en
  mayúscula: la primera versión usó /rea/ y daba 404).
- 2026-12-03: música en ERA (pedido de Emilio: cambiar canciones, pausar y
  ver la portada). Emilio eligió los tres caminos y tiene Spotify Premium.
  - El conector de Spotify de claude.ai NO tiene pausa/siguiente ni da
    portadas, y una página de Claude no puede cargar imágenes de fuera.
  - ERA DEV (versión 15): ⏮ ⏯ ⏭ con Atajos de iPhone y buscador con el
    conector (`search` agregado al permiso).
  - Versión completa (portada y controles): solo en la versión del Worker,
    con la API de Spotify (PKCE). Probada con Spotify simulado.
  - ❓ Sin confirmar en la página oficial de Spotify (no abrió desde aquí):
    que pausa/siguiente/portada sigan en las apps nuevas en modo desarrollo
    tras el cambio de febrero de 2026. La app avisa si Spotify los niega.
- 2026-12-03: vista previa del PDF en DEV (versión 14), pedido de Emilio.
  - «PDF» abre una hoja con las páginas tal cual; desde ahí «Guardar PDF».
  - La vista previa usa el mismo acomodo que el archivo (`layoutPdf`), así
    que no puede salir distinta. Se comparó contra poppler: mismos renglones
    y cortes de página.
  - Se descartó enseñar el PDF en un `<iframe>`: dentro del artifact Chrome lo
    bloquea y el iPhone solo enseña la primera página.
- 2026-12-03: fotos y PDF en DEV (versión 13), pedido de Emilio para sus
  tareas.
  - Botón de foto en el dock (`sample` con imágenes); las fotos van solo con
    el mensaje que se contesta.
  - «PDF» debajo de cada respuesta larga: la pregunta, las fotos y la
    respuesta, guardado con `downloads`.
  - El PDF se hace a mano (`public/pdf.js`, sin librerías). Se comprobó con
    dos lectores (poppler y pypdf estricto).
- 2026-12-03: tema claro (pedido de Emilio) en DEV versión 11.
  - Fondo blanco con luz de amanecer en las esquinas; tinta azul noche (el
    azul de la marca); vidrio blanco.
  - Colores más vivos: mosaicos con el icono en blanco sobre su color y una
    etiqueta de color por instrumento.
  - Contraste medido: todos los textos ≥ 4.5:1. El texto sobre naranja va
    en azul noche porque el blanco da 3.6:1.
- 2026-12-03: botón de modo noche (una luna) en la cabecera y en el
  escritorio (DEV versión 12), pedido de Emilio.
  - Se guarda en cada dispositivo (`jarvis:tema` en el navegador): el iPad
    puede ir de noche y el iPhone de día.
  - Un script mínimo en el body aplica el tema antes de pintar (sin
    destello blanco); el build solo permite ese script (`data-tema`).
  - En teléfono, Tareas va solo con icono y el estado de la conversación lo
    muestra el núcleo, para que quepa la luna.
- 2026-12-03: Liquid Glass en DEV (versión 10), pedido por Emilio.
  - Como en iOS 26, el contenido ocupa toda la pantalla y pasa por debajo
    del encabezado y del dock, que son vidrio con desenfoque.
  - Los paneles (Tareas, Memoria, Mando, Voz) son una lámina de vidrio
    oscuro.
  - Al tocar, el vidrio se aclara y rebota.
  - El desenfoque va solo en lo que flota fijo; lo que se desplaza es vidrio
    sin desenfoque, por rendimiento.
  - Con «Reducir transparencia» de iOS todo queda opaco.
- 2026-12-03: rediseño visual «cabina de noche» en DEV (versión 9), con la
  skill web-pro-empresas, porque Emilio sentía la app «simple».
  - Una sola luz (el sol de ERA) con horizonte cálido abajo; superficies de
    cristal con el filo iluminado y sombras con dirección.
  - El inicio pasa a ser un tablero: Foco · Agenda · Claude Code, con datos
    reales.
  - La barra para escribir es un dock de doble borde.
  - El amanecer al abrir es la única animación grande.
  - La marca y las fuentes no cambian.
- 2026-12-03: plan C para las alertas de Claude Code. El conector no deja.
  - Cada chat escribe en `data/users/<id>/jarvis/avisos` con la skill
    `avisar-era` (regla en CLAUDE.md).
  - Los avisos van a ERA DEV mientras el Panel solo esté ahí: al pasarlo a la
    definitiva, cambiar la URL en la skill.
- 2026-12-03: cabecera en teléfono. En la conversación, el núcleo chico va en
  lugar del logo y Tareas solo con icono (no cabía; también pasaba en la
  definitiva).
- 2026-12-03: del reel de PhoneBox se implementó lo que un artifact sí puede:
  agenda, alertas de Claude Code y música con los conectores de Emilio. No se
  puede: cerrar apps de la PC, play/pausa/siguiente en Spotify (el conector no
  lo trae) ni avisar con ERA cerrada.
- 2026-12-03: las alertas solo vigilan con el escritorio abierto (cada 30 s) y
  avisan cuando una sesión cambia a Terminó, Lista para revisar, Falló o Te
  necesita; de lo que ya estaba así no avisa.
- 2026-12-03: escritorios con versión (`DESK_VERSION` = 2): a uno viejo se le
  agrega la página Panel una sola vez, sin tocar lo que Emilio acomodó.
- 2026-12-02: se llama **solo ERA** (pedido de Emilio). Lo visible, la voz y
  las instrucciones dicen ERA. Se quedan como estaban: la carpeta `jarvis/`,
  las claves y rutas de datos (para no perder nada) y la palabra de activación
  «Jarvis» de la versión manos libres de Cloudflare (no publicada), porque
  «era» es una palabra común y la activaría sola; ❓ alternativa propuesta: «Oye ERA».
- 2026-12-02: fase A del modo escritorio (idea de OldPhoneDeck sin Mac):
  páginas, editor, reloj, temporizador compartido, pantalla encendida y guía.
  Clima descartado en el artifact: la plataforma bloquea llamar a otros
  servidores (sí se podría en la versión del Worker).
- 2026-12-02: Jarvis absorbe el Centro de mando (eligió Emilio). Primero en DEV;
  la estable no se toca hasta que él lo apruebe.
- Herramientas: 9 (tareas, recuerdos, ideas, proyectos y agendar). Si la vista admite
  menos, Jarvis usa marcadores de texto para todo.
- Tareas y recuerdos se guardan en `data/users/<id>/jarvis/` (privados por persona).
- Sin `sample` funciona en modo demo; sin `db` avisa que nada se guarda.
- En iPhone la página de Claude no puede abrir el micrófono: usa el dictado
  del teclado. La versión del Worker sí escucha sola.

## Límite técnico importante
Cada artifact tiene su propia base de datos y no puede leer GitHub. Por eso el
centro de mando vive **dentro** de Jarvis (proyectos e ideas en
`data/users/<id>/jarvis/`), y Claude Code los siembra o sincroniza con esta
memoria usando ArtifactData. Jarvis no crea proyectos nuevos: eso pasa por la
memoria y `relevo`.

## Historial
- 2026-11-15/16: Fase 1, modo voz, voz del copiloto y versión manos libres.
- 2026-12-02: nota creada; panel Mando integrado y publicado en DEV; luego
  logo ERA en Mando y modo escritorio fase A (ver [[sesiones/2026-12-02-agentic-os]]).
- 2026-12-03: página Panel en DEV: calendario y agenda, alertas de Claude Code
  y Spotify (ver [[sesiones/2026-12-03-era-panel]]).
