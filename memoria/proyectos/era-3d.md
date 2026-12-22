---
tipo: proyecto
estado: DEV
actualizado: 2026-12-22
---
# ERA 3D

Volver a [[inicio]]

## Qué es
App para crear modelos 3D con un chat o una foto, al estilo de Meshy o Tripo.
Claude arma el modelo por piezas con un motor propio, mira capturas y se corrige.
Código en `era-3d/` (ver su README).

## Estado
Primera versión DEV. Probada con Playwright (360, 820 y 1280 px) y con modelos reales
generados por el CLI de Claude: zorro, moto, cofre, casita, dragón y un auto desde foto.
Falta: probarla en el iPhone de Emilio con su cuenta.

## Links
- <https://claude.ai/artifact/ApcJozwArrr1teh2jTQXGK>

## Decisiones tomadas
- 2026-12-22: Emilio pidió usar el motor con mejores resultados. Se eligió Claude + motor
  propio: funciona sin pagar por modelo ni tener servidor. El de foto a 3D (Tripo, TRELLIS)
  queda como segunda etapa; necesita cuenta de pago y servidor.
- REA (la herramienta de ingeniería inversa) no sirve para esto; la app es aparte.
- El GLB se entrega en `.zip` porque claude.ai no deja descargar `.glb`.

## Siguiente paso
Que Emilio la pruebe en iPhone. Después: versión para vender o motor de foto a 3D.
