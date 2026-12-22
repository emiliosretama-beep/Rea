# Instrucciones de Emilio para este repositorio

Este repo contiene REA (copia de morluto/rea) y, en `rea-lovable/`, ERA Studio,
el constructor de webs de Emilio. Sus instrucciones de desarrollo están en
`AGENTS.md`; aquí van las reglas propias de Emilio, que se suman a esas.

## Diseño: usar siempre la skill `web-pro-empresas`

Siempre que diseñes o construyas algo visual (una página web, una landing, una
interfaz, un rediseño, una plantilla o una propuesta para un cliente), carga
primero la skill `anthropic-skills:web-pro-empresas` y sigue su proceso
completo: descubrimiento, elección de herramienta, diseño mobile-first, código,
checklist de calidad, publicación, negocio y modo profesor.

Esto incluye diseñar páginas para usarlas dentro de ERA Studio (por ejemplo,
escribir el prompt que Emilio pegará en la app) y cambios de diseño en la
propia ERA Studio.

## ERA Studio

- La marca es **ERA Studio** (no "Rea"): logo del sol que forma una E,
  naranja ERA `#f04e23` y azul noche. La carpeta se sigue llamando
  `rea-lovable` y la clave de localStorage `rea-studio:projects`; no las
  cambies sin migrar los datos guardados.
- La versión online se publica en
  <https://claude.ai/artifact/Rmc1e7R2W8YoAvtNt3BGR7> y se genera con
  `npm run build:online` desde `rea-lovable/public/`. Edita siempre los
  archivos de `public/`, nunca `online/rea-studio.html` a mano.
- Emilio usa sobre todo iPhone y iPad: prueba cada cambio de interfaz en
  pantalla táctil y a 360 px de ancho.

## Videos (sesiones de video)

- Todo lo de video vive en **una sola skill: `videos`** (`.claude/skills/videos/`).
  Cárgala para cualquier video, reel, short o animación; ahí están los 15
  estilos (guía de cada uno en `references/`), la voz en español y los trucos.
- Emilio pasa el guion. Antes de producir, pregúntale **siempre** qué estilo
  de animación quiere (no lo elijas tú): low-poly, ps2, roblox, minecraft,
  sims, zach-d-films, stick-figure, kurzgesagt, vox, anthropic, breakdown,
  map-route, graph, dan-koe, minimalistic-graphics, o videos con
  Remotion/IA (skill `videos-verticales-ia`). Puede mezclar varios.
- Los estilos vienen de <https://github.com/artemnovitckii/claude-animation-skills>
  (MIT). El contenedor es efímero: en cada sesión nueva corre
  `bash videos/setup.sh` (clona el repo, Playwright 1.63.0 y la voz Kokoro;
  no correr `playwright install`). Ya no se enlazan las 16 skills sueltas.
- Voz: Kokoro en español (`lang="es"`, voces `em_alex`, `ef_dora`, `em_santa`)
  con los scripts de la skill; el alineador Parakeet es inglés, así que los
  tiempos de las palabras se reparten por frase (`references/espanol.md`).

## Videos de lecciones (horizontales, para estudiar)

- Cuando Emilio mande una lección de un curso (p. ej. un link de
  academy.claude.com), sigue `videos/lecciones/README.md`: corre primero
  `bash videos/setup.sh`, copia `videos/lecciones/plantilla/` (motor 1920x1080
  con la Lección 1 de Claude 101 como ejemplo) y produce un video de ≈4 min.
