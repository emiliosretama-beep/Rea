---
tipo: sesion
fecha: 2026-12-04
proyecto: sim-bosque-real
rama: claude/beautiful-ptolemy-whcwyl
---
# 2026-12-04 · Simulador de neuroevolución en el KBR Bosque Real

Proyecto: [[sim-bosque-real]]

## Qué se hizo
- Trazado real desde la API de OSM (Overpass no respondía por el proxy; se permitieron overpass-api.de y api.openstreetmap.org en el entorno).
- Página DEV `sim/bosque-real/index.html` publicada: <https://claude.ai/artifact/Y36ZPZPKqsmF5fQP2KMFQR>.
- Prueba de 5 semillas: el trazado se repite en 4 de 5; vértices a ±3 m en 11 de 17 curvas.
## Decisiones
- Ver la nota del proyecto (física corregida, salida única gas/freno, vuelta grabada).
## Quedó pendiente
- [ ] Emilio: probar en iPhone/iPad y decir en qué sentido se corre normalmente.
- [ ] Mejorar la IA (usa poco el ancho y casi no frena).
## Siguiente paso (para el próximo chat)
> Prompt listo para pegar:
> "Abre sim/bosque-real/index.html (rama claude/beautiful-ptolemy-whcwyl). Mejora la IA para que use todo el ancho y el freno sin romper la física; repite la prueba con tools/semillas.cjs y republica el artifact Y36ZPZPKqsmF5fQP2KMFQR."

Volver a [[sesiones/index|Sesiones]].
