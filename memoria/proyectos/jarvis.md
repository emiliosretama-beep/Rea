---
tipo: proyecto
estado: fase-1
actualizado: 2026-12-02
---
# Jarvis

Volver a [[inicio]]

## Qué es
Asistente personal de Emilio: chat con cuatro modos (General, Juegos, Escuela,
Organizar), tareas, memoria y voz (la voz del copiloto de [[born-to-rally]]),
con estética de HUD y marca ERA. Vive como artifact y usa la cuenta de Claude
de quien lo abre, sin API key.

## Estado
Fase 1 terminada (2026-11-16). Hay además una **versión independiente manos
libres** ("Jarvis, …") en un Worker de Cloudflare, con su propia API key;
❓ por confirmar si está desplegada.
Fase 2 (resumen matutino y conexión a OpenJarvis): no empezada.

## Links
- Artifact: <https://claude.ai/artifact/YXeo6agJJraQ6Ch1hwiiQP>
- Código: rama `jarvis-v1`, carpeta `jarvis/` (README completo allí).

## Siguiente paso
Decidir con Emilio cómo se integra con el Centro de mando (ver
[[sesiones/2026-12-02-agentic-os]]).

## Decisiones tomadas
- Tareas y recuerdos se guardan en `data/users/<id>/jarvis/` (privados por persona).
- Sin `sample` funciona en modo demo; sin `db` avisa que nada se guarda.
- En iPhone la página de Claude no puede abrir el micrófono: usa el dictado
  del teclado. La versión del Worker sí escucha sola.

## Límite técnico importante
Cada artifact tiene su propia base de datos y no puede leer GitHub: Jarvis no
ve los proyectos del [[inicio|Centro de mando]] ni esta memoria salvo que se
le integren dentro.

## Historial
- 2026-11-15/16: Fase 1, modo voz, voz del copiloto y versión manos libres.
- 2026-12-02: nota creada en [[sesiones/2026-12-02-agentic-os]].
