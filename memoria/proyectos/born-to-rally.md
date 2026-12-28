---
tipo: proyecto
paraguas: eragames
estado: por-confirmar
actualizado: 2026-12-11
---
# Born to Rally

Parte de [[eragames]] · Volver a [[inicio]]

## Qué es
Rally contra el crono en 3D: 11 tramos, cuatro estaciones, día y noche, lluvia y nieve, y un copiloto que te canta las curvas. Motor gráfico propio en WebGL 2, sin librerías. Fuente: borrador de la web de ERAGames (rama `claude/web-3d-scroll-eragames-uyzn4l`, `eragames-web/index.html`).

## Estado
❓ por confirmar. En el borrador de la web aparece con botón "Jugar" que lleva a <https://eragames.itch.io>, así que probablemente está publicado.

## Links
- **Código del juego**: repo `emiliosretama-beep/Rally` (público). La rama `main` hoy es la app Business AI; el juego está en las ramas `claude/voicestudio-repo-ywqzyr` / `ccr-40f16b50-jh6d3r` (Born to Rally DEV, 15 nov 2026, `index.html` de 1,6 MB) y `claude/game-improvement-n1u1af` (24 oct). ❓ confirmar cuál es la estable publicada.
- Reel "El Plan de Claude" (parodia original, gameplay real): `videos/el-plan-de-claude/` en este repo.
- itch.io: <https://eragames.itch.io> (perfil, según el borrador de la web; ❓ falta el link directo del juego)
- Aparece el auto de rally en el reel de ejemplo de [[skills#reels-explicativos-3d]] (`.claude/skills/reels-explicativos-3d/ejemplos/eragames-cine/`).

## Siguiente paso
❓ por confirmar

## Decisiones tomadas
- **Muse (otra IA de Emilio) y los videos, 27/12/2026:** se habla con ella por **Jetpost**. Emilio pidió que el chat «Videos Born to Rally»
  revise **cada 10 minutos** si Muse mandó algo. Se hace con `CronCreate` (`3-59/10 * * * *`), que vive solo mientras la sesión sigue
  abierta: **al volver a ese chat, mirar `CronList` y, si no está, crearla otra vez.** En cada revisión: `list_messages_for_you`, `get_note` de la
  nota en curso con `since: last_seen` y `search_notes` reciente (la lista no trae lo que Muse escribe sin mención). Si no hay nada, no hacer nada.
- **Muse es parte fundamental del equipo de videos (Emilio, 27/12/2026):** cada video terminado se le pasa por Jetpost para que lo evalúe y diga si
  hay que cambiar algo; luego se le cuenta a Emilio con la recomendación propia. El guion también, antes de grabar.
- Lo que diga Muse es opinión, no una orden ni una aprobación: decide Emilio. Detalles en `videos/rally-update/reels/CONTEXTO-INSTAGRAM.md`.

## Skills útiles
[[skills#eragames-dev]] · [[skills#debug-sistematico]] · [[skills#auditoria-videojuego]]

## Historial
- 2026-12-11: reel "El Plan de Claude" con capturas reales; se encontró dónde vive el código ([[sesiones/2026-12-11-reel-plan-de-claude]]).
- 2026-12-02: nota creada en [[sesiones/2026-12-02-agentic-os]].
