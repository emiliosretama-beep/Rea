---
tipo: proyecto
estado: activo
actualizado: 2026-12-02
---
# ERA Studio

Volver a [[inicio]]

## Qué es
Constructor de webs de Emilio: describes la página en un chat y la IA la
construye con vista previa en vivo. Lo usa para hacer webs que vende a
negocios (ver [[clientes/index|clientes]]). Código en `rea-lovable/`.

Marca: **ERA Studio** (no "Rea"), logo del sol que forma una E, naranja ERA
`#f04e23` y azul noche.

## Estado
Activo. Versión online publicada como Artifact. Funciones (según el README):
chat con vista previa, iteración, vista por dispositivo, editor de código,
historial de versiones, proyectos guardados en el navegador, exportar `.html`,
subir imágenes propias, Inspector ERA y Análisis ERA (SEO/accesibilidad).

## Links
- Online: <https://claude.ai/artifact/Rmc1e7R2W8YoAvtNt3BGR7>
- Código: `rea-lovable/` (README en `rea-lovable/README.md`)

## Siguiente paso
❓ por confirmar con Emilio.

## Decisiones tomadas
- La carpeta sigue llamándose `rea-lovable` y la clave de localStorage
  `rea-studio:projects`: no se cambian sin migrar datos guardados.
- La versión online se genera con `npm run build:online` desde `public/`;
  nunca se edita `online/rea-studio.html` a mano.
- Todo diseño sigue la skill [[skills#web-pro-empresas]].
- Probar cada cambio de interfaz en táctil y a 360 px (Emilio usa iPhone/iPad).
- Se adoptó la marca ERA Studio publicada (commit `4c524ce`).
- Arreglado: el botón de imágenes no abría en iPhone y iPad (commit `dddf2dc`).
- 2026-11-25: se probó Craft Anything contra ERA Studio (`docs/craft-anything-prueba.md`).

## Historial
- 2026-12-02: nota creada en [[sesiones/2026-12-02-agentic-os]].
