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
- Kart de renta: referencia 84.93 s; IA 95.95–99.16 s en 5 semillas × 200 generaciones.
- ❓ Sentido de carrera habitual y altitud exacta (se usa 2,600 m).

## Siguiente paso
Probar en iPhone; luego mejorar la IA (más entradas de "anticipación" o currículo de velocidad) para que use todo el ancho y el freno.

## Decisiones tomadas
- 2026-12-04: la física de derrape se corrigió (la IA hacía trampa frenando por derrape con agarre extra).
- 2026-12-04: gas y freno en una sola salida; separarlos no mejoró (probado con 3 semillas).
- 2026-12-04: el resultado precalculado se guarda como vuelta grabada, no como red (la red es caótica: un redondeo la saca de pista; Safari puede dar `tanh` distinto).
- 2026-12-04: los consejos salen de la línea de referencia; la IA se muestra como comparación.

## Herramientas
`node sim/bosque-real/tools/semillas.cjs pro renta 200 1,2,3,4,5` repite la prueba de semillas con el núcleo de la página.

## Historial
- 2026-12-04: creado en [[sesiones/2026-12-04-sim-bosque-real]].
