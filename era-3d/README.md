# ERA 3D

Crea modelos 3D describiéndolos en un chat o con una foto, al estilo de Meshy o Tripo, pero con otro método:
Claude arma el modelo **pieza por pieza** con un motor propio, ve capturas de lo que hizo y se corrige.

- `public/motor.js`: geometría. Lee una lista de piezas (cajas, tornos, extrusiones, tubos y volúmenes fundidos tipo arcilla), nunca ejecuta código de la IA.
- `public/prompt.js`: instrucciones para crear, cambiar y revisar. La respuesta es JSON por líneas para verlo aparecer en vivo.
- `public/estudio.js`: luces, lámina de cuatro vistas (lo que ve la IA) y miniaturas.
- `public/exportar.js`: GLB dentro de un `.zip` (claude.ai no permite descargar `.glb` suelto), STL y JSON.
- `public/guardar.js`: cuenta de Claude de la persona (`data/users/<id>/m-…`) o el navegador. **No cambies** la clave `era3d:modelos` ni ese prefijo sin migrar lo guardado.
- `public/app.js`, `index.html`, `estilos.css`: la app.

Es un Artifact de claude.ai con las capacidades `sample` (con imágenes), `downloads`, `db` y `user`: cada pedido gasta el uso de Claude de quien la abre.

## Ejes
Metros, Y arriba, frente hacia −Z, apoyado en y = 0. Las partes móviles son nodos con nombre y pivote.

## Pruebas
Necesitan Playwright y una copia local de three 0.160 (`THREE_DIR`). `SAL` es la carpeta de salida.
- `node pruebas/app.mjs`: recorre toda la app a 360, 820 y 1280 px con respuestas grabadas.
- `node pruebas/glb.mjs`: abre el GLB y el STL descargados.
- `node pruebas/generar.mjs <id> "<petición>" [detallado|caricatura|lowpoly] [rondas]`: genera de verdad con el CLI de Claude (gasta uso). `FOTO=ruta` para probar con imagen.

Los ejemplos de `public/ejemplos/` salieron del generador, sin retoques a mano.
