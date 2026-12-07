# Carros low-poly (prueba, NO integrados en ningún juego)

Tres carros genéricos hechos con código en Three.js r160 (plan B: Forma no se pudo ejecutar en la sesión).

**Versión 2:** la carrocería es una sola malla hecha con secciones transversales (loft), con huecos
de rueda, habitáculo con vidrios enmarcados, pintura en dos tonos por cara, llantas redondeadas
con rines de rayos y texturas de canvas (números, parrillas). Medidas de referencia:

| Carro | Carrocería (L × A × Al) | Entre ejes | Rueda |
|---|---|---|---|
| Rally | 4.00 × 1.78 × 1.45 m | 2.50 m | Ø 0.66 m |
| Pickup 4x4 | 4.90 × 1.90 × 1.88 m | 3.00 m | Ø 0.80 m |
| Deportivo | 4.45 × 1.95 × 1.18 m | 2.65 m | Ø 0.67 m |

(La caja envolvente es un poco mayor por espejos, defensas, faros extra y alerones.)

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

## Garaje en línea (artifact)
- <https://claude.ai/artifact/TJQMGpUu6e9rZCeyVTJemn> — visor + botón "Pídele un modelo a Claude" (abre un comentario).
- Fuente: `artifact/garaje.html`. claude.ai no sirve `.glb`, así que publica `artifact/modelos/*.json`
  (glTF con el buffer incrustado), generados con `python3 herramientas/glb-a-gltf.py`.
- Para agregar una pieza: modelarla en `carros.js` (o un archivo nuevo), exportar el .glb, convertirlo
  y sumar su entrada a `MODELOS` en `garaje.html`.
