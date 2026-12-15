# Calle Sombra 1.2

Simulador 3D ficticio de ERAGames (Three.js) en una Ciudad de México estilizada:
Coapa, Coyoacán/CU y el Centro, con calles reales de OpenStreetMap.
Todos los productos, personajes y organizaciones son inventados; el juego solo
tiene mecánicas de comercio, deuda y persecución.

- **Jugar sin internet:** abrir `dist/calle-sombra-1.2.html` (Three.js va dentro del archivo).
- **Respaldos anteriores:** `dist/calle-sombra-1.1.html`, `dist/calle-sombra-1.0.html` y `dist/calle-sombra-0.2-dev.html`.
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

## Novedades de la 1.2 (protagonista)
- Protagonista nuevo con modelo propio: sudadera con capucha, cangurera cruzada, gorra, tenis, cara y manos con forma.
- Esqueleto con codos y rodillas: animación de reposo, caminar y correr con balanceo de cadera y hombros.
- Sombra de contacto suave bajo los pies y bordes suavizados (antialias) siempre activos.

## Novedades de la 1.1 (pasada visual)
- Casas y edificios pegados a la banqueta, alineados con la calle, con fachadas dibujadas: 8 estilos (rosa mexicano, añil, ladrillo, colonial del Centro…), tienditas con letrero, zaguanes, ventanas que se encienden de noche.
- Banquetas con textura, guarniciones (algunas amarillas), pasos de cebra, rayas de carril, asfalto con grietas.
- Postes con cables, faroles con charco de luz de noche, autos estacionados, puestos con lona, bancas, botes, jardineras, tinacos y antenas en las azoteas.
- Cielo con volcanes (Popocatépetl e Iztaccíhuatl), Ajusco, nubes, sol, luna y estrellas; sombras en tiempo real y tono de color cinematográfico.
- Cámara más baja que mira la calle y HUD compacto.
- Rendimiento: la ciudad se divide en bloques de 160 m y solo se dibuja lo cercano (~300k triángulos por cuadro con sombras).

## Estructura
| Archivo | Qué hace | Quién |
|---|---|---|
| `src/main.js` | Ciclo de juego, economía, misiones, clientes, policía, autos, zonas, HUD, guardado | Director |
| `src/mundo.js` | Construye calles, árboles, lugares, colisiones, grafo peatonal y vehicular, y el minimapa | Director |
| `src/ciudad.js` | Edificios con fachadas (shader), banquetas, cruces, postes, cables y objetos de calle por bloques | Director |
| `src/controles.js` | Joystick táctil, arrastrar para girar la cámara, teclado | Director |
| `src/audio.js` | Efectos, sirena y motor con Web Audio | Director |
| `tools/zonas.py`, `tools/osm_a_mapa.py` | Configuran y convierten OSM → `src/mapas/<zona>.json` (escala comprimida ×3) | Director |
| `src/visual.js`, `src/ui.css` | Paleta, luces, cielo, atlas de fachadas, texturas de suelo, objetos de calle, autos, monumentos, interfaz | Sonnet |
| `src/textos.js` | Diálogos, misiones, nombres, avisos | Haiku |

Mapa: datos © colaboradores de OpenStreetMap (ODbL), simplificados. Los parques
de Viveros y Chapultepec son polígonos aproximados.

## Controles
- **Táctil:** joystick izquierdo para moverte, arrastra la pantalla para girar la cámara, botón grande para la acción y "Correr" mantenido. En el auto, el joystick apunta hacia donde quieres ir.
- **Computadora:** WASD o flechas, Shift para correr, E, Espacio o Enter para la acción, y Q/R para girar.
