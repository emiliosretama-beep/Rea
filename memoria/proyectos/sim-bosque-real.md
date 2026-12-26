---
tipo: proyecto
paraguas: eragames
estado: dev
actualizado: 2026-12-04
---
# Simulador Bosque Real (neuroevolución de kart)

Volver a [[inicio]] · Relacionado: [[born-to-rally]] (prototipo de IA de rivales; el juego no se tocó)

## Qué es
Página única `sim/bosque-real/index.html` (sin build): 100-200 karts con una red de 11→12→2 aprenden por selección + mutación el trazado real del KBR Kartódromo Internacional (Huixquilucan). Trazado de OpenStreetMap (vías 768597170, 768597163, 768597876; © OpenStreetMap contributors, ODbL). Incluye física de kart ajustable, línea de mínima curvatura con perfil de velocidad, marcas F/V/S por curva y consejos.

## Estado
DEV publicado: <https://claude.ai/artifact/Y36ZPZPKqsmF5fQP2KMFQR>. Probado en Chromium a 360/390/768/1440 px; ❓ falta probar en iPhone/iPad real.

## Datos clave
- OSM: pista profesional 1,325 m (oficial 1,350–1,400 m), corta 813 m, renta 435 m (oficial 400–450 m). Ancho oficial 9 m (10 m en recta). Curvas: sin cifra oficial; el simulador detecta 17 (umbral radio < 45 m).
- Kart por defecto: X30 Senior en chasis OTK (~30 hp, 158 kg con piloto, freno trasero). Referencia 59.00 s.
- IA modo guiado (la red elige punto del ancho y velocidad; piloto automático ejecuta): 61.40–64.48 s en 5 semillas × 120 gen; vértices ±3 m en 11 de 17 curvas.
- Antes (kart de renta, modo directo): referencia 84.93 s; IA 95.95–99.16 s, usaba la mitad del ancho y no frenaba.
- ❓ Sentido de carrera habitual y altitud exacta (se usa 2,600 m).

## Siguiente paso
Probar en iPhone. Mejora posible: que la IA abra más a la salida de curva (queda a 2–3 m del borde exterior). El modo guiado sirve de base para la IA de rivales de Born to Rally.

## Decisiones tomadas
- 2026-12-04: la física de derrape se corrigió (la IA hacía trampa frenando por derrape con agarre extra).
- 2026-12-04: gas y freno en una sola salida; separarlos no mejoró (probado con 3 semillas).
- 2026-12-04: el resultado precalculado se guarda como vuelta grabada, no como red (la red es caótica: un redondeo la saca de pista; Safari puede dar `tanh` distinto).
- 2026-12-04: los consejos salen de la línea de referencia; la IA se muestra como comparación.

- 2026-12-04: (pedido de Emilio) kart X30 Senior OTK por defecto; IA con sensores de anticipación, pianos/pasto en vez de muerte al tocar el borde, poda con fantasma, cruce y mutación autoadaptable, y modo guiado (por defecto). Probado: el modo directo con esos cambios casi no mejoraba; el guiado aprende ~5-10 veces más rápido.

## Herramientas
`node sim/bosque-real/tools/semillas.cjs pro x30 120 1,2,3,4,5 guiado` repite la prueba de semillas con el núcleo de la página.

## Historial
- 2026-12-04: creado en [[sesiones/2026-12-04-sim-bosque-real]].
