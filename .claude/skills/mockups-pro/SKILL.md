---
name: mockups-pro
description: Crea mockups profesionales con scripts incluidos - logos sobre productos y locales (tazas, camisetas, tarjetas, ventana, pared, paleta de marca), pantallas de webs, apps o juegos dentro de iPhone, iPad o laptop, escenas antes y después, y un PDF de presentación para el cliente. Úsala siempre que Emilio diga "mockup", "ponle mi logo a", "cómo se vería mi web/app/juego en un iPhone", "antes y después", "portada o capturas para itch.io", "presentación para el cliente" o "idea de venta", aunque no diga la palabra skill y aunque lo pida dictando.
---

# mockups-pro

Todo se hace con los scripts de `scripts/` (ya incluidos; usa la ruta de esta skill). Emilio trabaja desde iPhone/iPad: entrega siempre los resultados con SendUserFile y habla en español, corto y claro.

## 1. Decide qué mockup toca

| Pide... | Camino |
|---|---|
| Logo en productos / negocio | A. Logo |
| Su web, app o juego en un dispositivo | B. Dispositivos |
| Mostrar a un cliente | C. Paquete PDF (usa A y/o B) |

Si el pedido es vago, empieza por lo más probable y ofrece lo demás. No preguntes por detalles menores.

## A. Logo sobre productos y locales

1. Extrae el logo (necesita la imagen del logo; pídela si no la hay):
   `python scripts/extract_logo.py LOGO.png OUT/logo [--mode auto|png|flat|photo] [--primary #hex] [--accent #hex] [--crop x0,y0,x1,y1] [--erase x0,y0,x1,y1]`
   Esto produce `logo_light.png`, `logo_dark.png`, `brand.json` y `preview_*.png`. **Mira siempre los previews**: confirma que no falta ninguna pieza del logo (ya se tratan piezas separadas) y que se ve bien en fondo claro y oscuro.
   - Si imprime AVISO de contraste, el script corrigió colores para que el logo se lea; dile a Emilio.
   - Si el logo es de baja resolución, avísale: se verá borroso en tamaños grandes.
2. Renderiza:
   `python scripts/render_mockups.py OUT/logo OUT/mockups [--only paleta,tazas,vasos,camisetas,ventana,pared,tarjeta] [--primary] [--accent] [--name --role --phone --email --web]`
   Crea además `_hoja_de_contacto.jpg`. **No incluyas `gorras` por defecto** (es el render más débil); solo si lo pide y avisando.
3. Revisa las imágenes (Read) antes de entregar. Reglas de realismo que ya aplica el motor y que debes respetar si ajustas algo: una sola luz (arriba-izquierda), sombra de contacto en todo lo que toca una superficie, tinta impresa (~70-95% de opacidad, algo desaturada), el logo sigue la forma de la superficie, tamaños reales y estilo coherente en todo el set.

## B. Web, app o juego en dispositivos

1. Capturas:
   `python scripts/shoot.py index.html OUT/capturas [--only phone,tablet,laptop,phone_land] [--tap "#jugar"] [--keys "Enter"] [--wait 1500]`
   - Para juegos usa `phone_land` y `--tap`/`--keys` para pasar el menú y capturar gameplay real; revisa la captura (si sale una pantalla vacía o solo el fondo, el juego no arrancó: ajusta tap/keys/wait).
   - Las URLs públicas suelen estar bloqueadas en el entorno: si falla, pide a Emilio capturas de pantalla o usa el archivo local.
2. Escenas:
   `python scripts/device_mockups.py OUT/dev --scene hero|phone|tablet|laptop|trio|antes-despues|all --laptop L.png --phone P.png --tablet T.png --phones A.png,B.png,C.png --before X.png --after Y.png --title "..." --subtitle "..." --bg "#c1,#c2" --accent "#hex" [--landscape] [--tilt N] [--device laptop|phone (para antes-despues)] [--format jpg|png]`
   Usa `--landscape` para juegos. Colores `--bg` a juego con la marca. Lienzo 1920x1200.
3. Mira cada imagen: texto que no choque con dispositivos, nada pegado a los bordes, pantalla legible.

Los marcos son genéricos, **no oficiales de Apple**; dilo si es para algo comercial. Para portada de itch.io recorta/ajusta al tamaño que pida la plataforma (verifica el tamaño actual con búsqueda web si dudas).

## C. Paquete para el cliente (PDF)

`python scripts/make_pack.py OUT/propuesta.pdf --title "Cliente" --subtitle "Propuesta" --logo OUT/logo/logo_light.png --color "#hex" --client "Para: Nombre" "img1.jpg::Pie 1" "img2.jpg::Pie 2"`
Agrega portada y una nota final: son ayudas de presentación, no pruebas de color de imprenta.

**Idea de venta con web-pro-empresas**: captura la web actual del negocio (o la que da el cliente) como `--before` y la nueva que construyas como `--after`, haz la escena `antes-despues` y mételo al PDF junto con los mockups del logo.

## Límites honestos (dilos cuando apliquen)
- Son composiciones 2D por código, no fotos reales. Para realismo fotográfico (modelos, locales reales) sugiere plantillas tipo Canva o Placeit; si el conector de Canva está disponible, se puede ofrecer.
- Probada con logos y páginas de prueba; si el resultado con el logo real se ve raro (logo con degradados, texto fino, fondo complejo), dilo y ajusta con `--mode`, `--crop` y `--erase`.
- No afirmes que algo se ve perfecto sin haber revisado la imagen.

## Puerta de entrega
Antes de mandar, abre CADA imagen y comprueba: el logo está completo y legible, no toca bordes, sombras y luz coherentes, textos sin choques, datos de ejemplo (teléfono, correo) marcados como relleno y colores iguales a los de su manual de marca (no inventes colores). Si alguna falla, corrígela o déjala fuera y dilo.

## Entrega
Manda con SendUserFile solo lo útil: hoja de contacto o las 3-6 mejores imágenes y el PDF si lo hay. Cierra con 2-3 líneas: qué hiciste, avisos honestos y un siguiente paso.
