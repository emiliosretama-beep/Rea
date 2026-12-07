# Carros low-poly (prueba, NO integrados en ningún juego)

Tres carros genéricos hechos con primitivas de Three.js r160 (plan B: Forma no se pudo ejecutar en la sesión).

| Archivo | Qué es |
|---|---|
| `carros.js` | Generador: `crearRally()`, `crearPickup()`, `crearDeportivo()` |
| `glb/*.glb` | Modelos exportados (80–135 KB cada uno) |
| `index.html` | Visor táctil (selector, girar, pellizcar, "Mover ruedas") |
| `exportar.html` | Exporta los .glb desde el navegador (botones de descarga) |
| `herramientas/exportar.mjs` | Exporta los .glb y toma capturas con Playwright |
| `capturas/` | Vistas quad (frente, lado, atrás, 3/4) y capturas de iPhone y iPad |

## Convención
- 1 unidad = 1 metro, Y arriba, **frente hacia −Z**, origen en el suelo y centrado.
- Ruedas como nodos separados: `rueda_DI`, `rueda_DD`, `rueda_TI`, `rueda_TD`,
  con el pivote en el centro del cubo: `rotation.x` = rodar, `rotation.y` = girar (delanteras).
- Materiales con nombre: `pintura`, `acento`, `vidrio`, `llanta`, `rin`, `faro`, `calavera`, `negro`, `metal`.

## Regenerar
```
python3 -m http.server 8765   # dentro de esta carpeta
node herramientas/exportar.mjs http://localhost:8765/
```
