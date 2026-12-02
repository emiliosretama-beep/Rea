---
tipo: proyecto
estado: fase-1
actualizado: 2026-12-02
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
memoria, centro de mando (Mando) y modo escritorio (fase A). Los 11 proyectos
se copiaron a su base. La versión DEV queda para probar cambios.
Fase 1 terminada (2026-11-16). Hay además una **versión independiente manos
libres** ("Jarvis, …") en un Worker de Cloudflare, con su propia API key;
❓ por confirmar si está desplegada.
Fase 2 (resumen matutino y conexión a OpenJarvis): no empezada.

## Links
- Definitiva (ERA): <https://claude.ai/artifact/YXeo6agJJraQ6Ch1hwiiQP>
- DEV (ERA DEV): <https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9>
- Código: carpeta `jarvis/` en la rama `claude/beautiful-ptolemy-whcwyl` (fusionada
  desde `jarvis-v1`). El Worker de Cloudflare sigue desplegando desde `jarvis-v1`.

## Siguiente paso
Probar ERA en iPhone y en un iPad de pie: panel Mando, modo escritorio
(temporizador, editar botones, botón del sol para la pantalla), «anota la
idea…» por voz. Después: fase B (notas a mano y pendientes por proyecto) y fase C (botón
Claude y enlaces a Claude Code, probándolos en el iPhone).

## Decisiones tomadas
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
- Herramientas: 8 (tareas, recuerdos, ideas, proyectos). Si la vista admite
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
