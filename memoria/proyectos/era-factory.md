---
tipo: proyecto
estado: estable
actualizado: 2026-12-02
---
# ERA Factory

Volver a [[inicio]]

## Qué es
Fábrica de canales de YouTube: equipo de agentes de IA que investiga, decide,
escribe, narra, diseña miniaturas y monta los videos. Emilio supervisa y
aprueba desde un centro de operaciones que funciona en iPhone, iPad y escritorio.

## Estado
**Estable v1.1.0** (fase 5: Analista de rendimiento + vista Oficina).
7 agentes funcionando; narrador y productor solo con servidor.
Conexión automática con YouTube Analytics: pendiente (necesita servidor).

## Links
- Estable (la que usa Emilio): <https://claude.ai/artifact/BsRfL98pX2iei5NMYQH5km>
- DEV: <https://claude.ai/artifact/1Hxr13yjW6waE1Bq9ZFEbm>
- Código: rama `claude/stoic-darwin-n42jqt`, carpeta `era-factory/`.

## Siguiente paso
❓ por confirmar

## Decisiones tomadas
- Lo nuevo se prueba primero en DEV (artifact aparte, con datos aparte) y pasa a la URL estable solo cuando Emilio lo autoriza.
- Cada versión estable lleva tag `era-factory-vX.Y.Z`.
- Los agentes de fases futuras se muestran como planificados y no se ejecutan (nada de botones decorativos).

## Historial
- 2026-12-02: nota creada en [[sesiones/2026-12-02-agentic-os]] a partir del README de su rama.
