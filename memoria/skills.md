---
tipo: indice
actualizado: 2026-12-23
---
# Skills de Emilio

Cuándo usar cada una. Volver a [[inicio]].
(El Centro de mando, con un botón por skill, ahora vive dentro de [[jarvis|ERA]].)

> Hay dos tipos: las de tu cuenta (salen en cualquier chat) y las del repo
> (`.claude/skills/`, solo en la rama donde estén). Varias del repo viven en ramas
> `claude/...` sin fusionar a `master`: en un chat nuevo desde `master` no aparecen.
> Desde el 2026-12-23 hay copia en `.claude/skills/` de esta rama de todas las de
> la cuenta salvo mi-letra (ver [[sesiones/2026-12-23-limpieza-instrucciones]]).
>
> Límites para que no se pisen: bug o lag → debug-sistematico (eragames-dev da el
> contexto del juego); "se siente raro" → eragames-dev; auditoría completa →
> auditoria-videojuego. Reel explicativo 3D o cinematográfico → reels-explicativos-3d;
> otros reels → videos-verticales-ia. Web → web-pro-empresas; logo → logo-pro;
> mockups → mockups-pro.

## Juegos
### eragames-dev
Crear o mejorar juegos de navegador: mecánicas, físicas, controles táctiles,
HUD, sonido, rendimiento en iPhone/iPad, publicar en itch.io.
Proyectos: [[born-to-rally]] · [[born-to-skate]] · [[topple-town]] · [[44meterfrontage]]

### debug-sistematico
Algo está roto, lanza errores, va lento o "antes funcionaba". Busca la causa
raíz antes de arreglar.

### auditoria-videojuego
Auditoría exigente antes de publicar: diseño, bugs, UX, código, calificación y plan.

## Webs y negocio
### seo-web
SEO técnico, títulos, JSON-LD, negocio local, vista previa al compartir. Al cerrar una web de cliente o la página de un juego.
(Del repo, rama `claude/relaxed-albattani-zybtxk`.)

### web-pro-empresas
Webs para negocios, landings, rediseños, plantillas o prompts para ERA Studio y
cambios de diseño en [[era-studio]]. No para esquemas, mapas mentales, widgets
ni el HUD de un juego (regla en CLAUDE.md).
v2 (2 dic 2026): dirección de arte por giro, lista anti-IA, pulido táctil y
bucle de capturas con Playwright (`scripts/revisar.js`). Copia en
`.claude/skills/web-pro-empresas/`. La cuenta tenía la v1: paquete v2 entregado
el 2026-12-23, ❓ confirmar que Emilio la subió.

### logo-pro
Logos con proceso de estudio: 3 conceptos SVG, pruebas y manual de marca.
Antes de la web si el cliente no tiene marca.

### mockups-pro
Mockups: logo en productos, web o juego dentro de iPhone/iPad/laptop, antes y
después, PDF para el cliente, capturas para itch.io.

### radar-oportunidades-ia
Qué productos digitales con IA pide la gente ahora: oportunidades de negocio.

## Contenido y redes
### videos-verticales-ia
Reels, TikToks y Shorts 9:16: guiones, prompts de video IA o video con Remotion.
Desde el 2026-12-26 también califica 3 ganchos antes de grabar y desarma un reel que funcionó para escribir uno propio.
También hace guiones de datos curiosos para el canal, con fuentes (sin mezclarlo con ERAGames).

### animacion
Todas las de animación y video en una: monitos, 3D tipo Zack D. Films, kurzgesagt, mapa con ruta, Remotion, lecciones horizontales. En su rama manda sobre `videos-verticales-ia`.
(Del repo, rama `claude/tender-allen-ybmj33`.)

### marketing-psychology
Psicología aplicada al marketing: anclaje, prueba social, escasez, encuadre, y si una táctica es honesta.
(Del repo, ramas `claude/bold-heisenberg-vdm4qe` y `claude/tender-allen-ybmj33`.)

### reels-explicativos-3d
Reel explicativo 3D terminado (voz, subtítulos, sonidos, portada) o estilo
escritorio cinematográfico. En el repo: `.claude/skills/reels-explicativos-3d/`
(en construcción).

## Escuela
### mi-letra
PDFs con la letra a mano de Emilio (apuntes, tareas, respuestas sobre la página
del libro). Solo en la cuenta.

## Investigación y herramientas
### agent-reach-pro
Leer Reddit, YouTube, GitHub, X, itch.io y webs completas. Solo lectura.
En el repo: `.claude/skills/agent-reach-pro/`.

### skills-scout
Buscar skills en skills.sh y revisar si son seguras antes de instalarlas.

### auditoria-botones
Recorre cada botón de punta a punta: los que "no hacen nada", fallan en iPhone o dejan la app rota. Antes de publicar.
(Del repo, rama `claude/relaxed-albattani-zybtxk`.)

### pulido-interfaz
Pase fino: radios concéntricos, sombras, áreas táctiles de 44 px, animaciones de presión. Último paso de web-pro-empresas o para el HUD de un juego.
(Del repo, rama `claude/relaxed-albattani-zybtxk`.)

### teach
Aprender un tema en varias sesiones (se invoca con `/teach`).
(Del repo, ramas `claude/bold-heisenberg-vdm4qe` y `claude/tender-allen-ybmj33`.)

### chief-of-staff
Delegar trabajo a subagentes y guardar lo aprendido en una wiki. Su regla es usar una wiki compartida si existe: que use esta carpeta `memoria/`.
(Del repo, ramas `claude/bold-heisenberg-vdm4qe` y `claude/tender-allen-ybmj33`; se invoca con `/chief-of-staff`.)

### avisar-era
Deja un aviso en [[jarvis|ERA]] (sonido y voz) al terminar una tarea, al dejar
algo para revisar, al esperar una decisión o si algo falla. En el repo:
`.claude/skills/avisar-era/`.

### relevo
Cerrar un chat: resume la sesión en esta memoria y deja el siguiente paso.
Frases: "guarda la sesión", "relevo", "qué quedó pendiente".
En el repo: `.claude/skills/relevo/`.
