# Conector "Percha Fotos" (búsqueda automática con fondo blanco)

La página de Percha no puede entrar a Google ni bajar imágenes de otros sitios
(el visor de claude.ai lo bloquea por seguridad). Este conector lo hace por ella:
es un servidor MCP pequeño que corre gratis en Cloudflare Workers, busca en
Google Imágenes a través de SerpApi y devuelve las fotos. Percha lo llama con tu
cuenta de Claude, Claude compara las fotos con la tuya y usa la que sea tu
misma prenda.

## Instalación (una vez, unos 15 min, desde el navegador del iPad o la compu)

1. **Clave de búsqueda**: crea cuenta en serpapi.com y copia tu *API key*.
   Tiene plan gratis con un número limitado de búsquedas al mes (revisa el
   límite actual en su página de precios; cada prenda nueva gasta 1 búsqueda).
2. **Worker**: en dash.cloudflare.com → Workers & Pages → Create → Worker
   ("Hello World"). Ponle nombre `percha-fotos`, despliega, luego *Edit code*,
   borra todo, pega `worker.js` y *Deploy*.
3. **Secretos**: en el Worker → Settings → Variables and Secrets, agrega dos
   de tipo *Secret*:
   - `SERPAPI_KEY` = tu clave de SerpApi.
   - `TOKEN` = un texto largo al azar (p. ej. 30 letras y números). Es la
     contraseña que evita que otros gasten tus búsquedas.
4. **Conector**: en claude.ai → Ajustes → Conectores → *Agregar conector
   personalizado*. Nombre exacto: **Percha Fotos**. URL:
   `https://percha-fotos.<tu-subdominio>.workers.dev/<TOKEN>/mcp`
   (sin autenticación OAuth).
5. Abre Percha, agrega una prenda y acepta cuando claude.ai pregunte si Percha
   puede usar "Percha Fotos".

## Qué hace

- `buscar_prenda {consulta, max}`: llama a SerpApi (`engine=google_images`) y
  devuelve hasta 8 candidatos con miniatura en base64, título, fuente y URL
  original.
- `foto_prenda {url}`: baja la foto original (solo https, solo imágenes,
  máx. 600 KB). Si falla, Percha usa la miniatura.

Percha descarta los candidatos cuyo borde no es blanco, le pasa a Claude tu
foto y hasta 4 candidatos, y solo cambia el modelo si Claude dice que es la
misma prenda con seguridad ≥ 0.6. Si no, se queda tu escaneo.

Nota: los nombres de campos de SerpApi (`images_results`, `thumbnail`,
`original`…) se leen de forma tolerante, pero no se pudieron comprobar contra
la API real desde el entorno de desarrollo.
