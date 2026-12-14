# Calle Sombra 1.0

Simulador 3D ficticio de ERAGames (Three.js) en una Ciudad de México estilizada:
Coapa, Coyoacán/CU y el Centro, con calles reales de OpenStreetMap.
Todos los productos, personajes y organizaciones son inventados; el juego solo
tiene mecánicas de comercio, deuda y persecución.

- **Jugar sin internet:** abrir `dist/calle-sombra-1.0.html` (Three.js va dentro del archivo).
- **Respaldo anterior:** `dist/calle-sombra-0.2-dev.html`.
- **Compilar:** `npm install` y luego `npm run build`.
- **Regenerar mapas:** descargar con
  `python3 -I tools/descargar_osm.py S N W E tools/osm/<zona>_ways.json`
  (límites en `tools/zonas.py`) y luego `npm run mapa`.

## Contenido
- **3 zonas** que se cargan una a la vez y se recorren en taxi de sitio:
  - Coapa: Estadio Azteca, Plaza Coapa, Periférico, Tren Ligero.
  - Coyoacán/CU: Parroquia de San Juan Bautista, Rectoría, Biblioteca Central, Estadio Olímpico, Cuicuilco, Viveros.
  - Centro: Zócalo, Catedral, Palacio Nacional, Torre Latinoamericana, Bellas Artes, Ángel, Castillo de Chapultepec.
- **12 misiones** con historia. El objetivo final es pagarle los $15,000 a El Flaco antes del día 10.
- **Clientes** con nombre y personalidad, distintos en cada zona.
- **Vehículos:** tu vocho, tráfico y patrullas que te persiguen si vas manejando.
- **Policía:** sube el "calor"; si te atrapan 3 veces, pierdes.
- **Día y noche** (el proveedor solo vende de 20:00 a 05:00) e intereses diarios.
- **Sonido** sintetizado, menú de pausa (sonido, calidad, ayuda, reiniciar) y guardado automático.

## Estructura
| Archivo | Qué hace | Quién |
|---|---|---|
| `src/main.js` | Ciclo de juego, economía, misiones, clientes, policía, autos, zonas, HUD, guardado | Director |
| `src/mundo.js` | Construye calles, edificios, árboles, lugares, colisiones, grafo peatonal y vehicular, y el minimapa | Director |
| `src/controles.js` | Joystick táctil, arrastrar para girar la cámara, teclado | Director |
| `src/audio.js` | Efectos, sirena y motor con Web Audio | Director |
| `tools/zonas.py`, `tools/osm_a_mapa.py` | Configuran y convierten OSM → `src/mapas/<zona>.json` (escala comprimida ×3) | Director |
| `src/visual.js`, `src/ui.css` | Paleta, luces, modelos low-poly, autos, monumentos, interfaz | Sonnet |
| `src/textos.js` | Diálogos, misiones, nombres, avisos | Haiku |

Mapa: datos © colaboradores de OpenStreetMap (ODbL), simplificados. Los parques
de Viveros y Chapultepec son polígonos aproximados.

## Controles
- **Táctil:** joystick izquierdo para moverte, arrastra la pantalla para girar la cámara, botón grande para la acción y "Correr" mantenido. En el auto, el joystick apunta hacia donde quieres ir.
- **Computadora:** WASD o flechas, Shift para correr, E, Espacio o Enter para la acción, y Q/R para girar.
