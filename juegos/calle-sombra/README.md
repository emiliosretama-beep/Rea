# Calle Sombra — v0.2 DEV

Simulador 3D ficticio de ERAGames (Three.js), en una Coapa (CDMX) estilizada.
Todos los productos, personajes y organizaciones son inventados.

- **Jugar sin internet:** abrir `dist/calle-sombra-0.2-dev.html` (Three.js va dentro del archivo).
- **Compilar:** `npm install` y luego `npm run build`.
- **Regenerar el mapa:** `python3 -I tools/descargar_osm.py tools/osm/coapa_ways.json` y luego `npm run mapa`.

## Estructura
| Archivo | Qué hace | Quién |
|---|---|---|
| `src/main.js` | Ciclo de juego, economía, clientes, policía, día/noche, HUD, guardado | Director |
| `src/mundo.js` | Construye calles, edificios, árboles, lugares, colisiones, grafo peatonal y minimapa a partir del mapa | Director |
| `src/controles.js` | Joystick táctil, arrastrar para girar la cámara, teclado | Director |
| `tools/osm_a_mapa.py` | Convierte OSM → `src/mapa-coapa.json` (escala comprimida x3) | Director |
| `src/visual.js`, `src/ui.css` | Paleta, luces, modelos low-poly, interfaz | Sonnet |
| `src/textos.js` | Diálogos, nombres, avisos | Haiku |

Mapa: datos © colaboradores de OpenStreetMap (ODbL), simplificados.

## Controles
Joystick izquierdo para caminar, arrastrar en la pantalla para girar la cámara, botón grande para la acción y "Correr" mantenido.
En computadora: WASD/flechas, Shift para correr, E/Espacio para la acción y Q/R para girar.
