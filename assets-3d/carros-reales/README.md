# Autos de rally modelados a partir de fotos de Emilio

Hyundai i20 N Rally1, Škoda Fabia RS Rally2 y Peugeot 208 Rally4 (más el 206 WRC, versión 1), sin logos ni patrocinadores. No están en ningún juego.

- `glb/*_ligero.glb`: versión para juegos (70–85 mil triángulos, 3.4–3.9 MB).
- La versión alta (190–215 mil triángulos, 9–10 MB) se genera con el código; no se guarda aquí por tamaño.
- Convención: 1 unidad = 1 m, Y arriba, frente hacia −Z, suelo en Y = 0, centrado entre ejes.
- Ruedas separadas: `rueda_DI`, `rueda_DD`, `rueda_TI`, `rueda_TD` (pivote en el cubo: `rotation.x` rueda, `rotation.y` gira).
- Colores por material: `pintura` es el principal (`acento` en el i20, `negro` en el Fabia, `rin` en todos).

## Cómo se hicieron
`generador/cam.py` deduce la cámara de cada foto con las ruedas, las medidas oficiales y puntos simétricos;
`med.py` convierte píxeles en metros; `motor.py` arma la carrocería y recorta faros, parrillas y vidrios sobre el contorno de la foto.
Regenerar: `cd generador && pip install numpy scipy scikit-image fast-simplification mapbox_earcut && python3 pe.py` (o `sk.py`, `hy.py`).

El i20 (v2) se rehízo con 6 fotos: `multi.py` resuelve todas las cámaras juntas y lleva zonas de color sin logos (`marino`, `celeste`, `rojo`, `rin`, `rin_tras`).
El Fabia (v2) se rehízo con 5 fotos (`multisk.py`), error de 1–2 px.
El 208 Rally4 se hizo con 6 fotos y un plano acotado del 208 (`recortes` del plano como 4 vistas más): `multi208.py` resuelve las 10 cámaras,
`ext208.py` saca contornos en metros y `p208.py` arma el modelo (`python3 p208.py` alta, `python3 p208.py ligero`). Zonas de color: `pintura`, `oscuro`, `gris`, `marino`, `rojo`.
El 206 se quedó en su versión 1, hecha con una sola foto; Emilio lo cambió por el 208 y ya no sale en el garaje.

En ese, lo que no se ve en la foto (zaga, techo por atrás, piso) está aproximado.

⚠️ El diseño y los nombres pertenecen a sus marcas: para publicar o vender un juego hace falta licencia o cambiar el diseño.

## Autos blancos y libreas
`glb/` del i20, Fabia y 208 son autos **blancos** (90–95 mil triángulos, 4.4–4.6 MB): toda la carrocería es el material `pintura` con coordenadas de textura.
La decoración va aparte en `libreas/<auto>_librea.png` (4096×3200) y `<auto>_plantilla.png` sirve para dibujar otras. Vistas de la hoja: lado derecho, lado izquierdo, arriba, frente y atrás.
En Three.js: `flipY = false`, `colorSpace = SRGBColorSpace`, y se asigna a `material.map` de `pintura`. Rines del i20 con librea: `rin` #e8251f, `rin_tras` #26282c.
Regenerar: `python3 libreas.py hy|sk|p208`.

### Patrocinadores (ficticios)
`libreas/<auto>_librea.png` lleva marcas inventadas, números y placas; `<auto>_librea_lisa.png` son solo los colores; `libreas/logos/` trae cada marca suelta.
Orden: `python3 libreas.py <auto>` → `node decora.mjs` (Playwright; fuentes libres `@fontsource/{russo-one,racing-sans-one,black-ops-one,kanit,bungee,orbitron,audiowide}`) → `python3 aplica.py`.
Los nombres se buscaron en internet sin encontrar marcas iguales, pero no es una búsqueda legal de marcas registradas.

## Versión de juego (`glb/*_juego.glb`)
Carrocería de 13,580 a 13,598 triángulos (todo el nodo `carroceria`: pintura, vidrios, luces y molduras) y 22 mil con las cuatro ruedas, ~0.85 MB.
Paneles planos con aristas vivas. Conserva nodos, pivotes, materiales y la misma hoja de textura: las libreas de `libreas/` sirven sin cambios.
`python3 libreas.py <auto>` y luego `python3 baja.py hy|sk|p208 [triángulos]` (necesita `npm i meshoptimizer`); `python3 valida.py` compara contra el auto blanco.
Cómo: las tablas de medidas pasan a tramos rectos, un filtro aplana cada panel, meshoptimizer simplifica sin mover los bordes entre materiales y cada triángulo toma la vista de la hoja que tenía en el auto original.

## Versión low-poly (`glb/*_lowpoly.glb` en blanco, `*_lowpoly_librea.glb` decorada)
Caras planas a la vista: 7,860 (i20), 8,019 (Fabia) y 8,530 (208) triángulos con ruedas; ~0.45 MB en blanco. La silueta, faros, parrillas y ventanas se recortan con las cámaras resueltas de las fotos de referencia.
Mismos nodos, pivotes, materiales y hoja de textura: las libreas de `libreas/` sirven sin cambios.
`python3 polo.py hy|sk|p208 [caras de medio cuerpo, 420]` (después de `libreas.py` y `baja.py`); `python3 valida_polo.py` compara contra el auto blanco.

## Cabinas en primera persona (`glb/*_cabina.glb`)
| Archivo | Triángulos | Peso | Va con |
|---|---|---|---|
| `skoda_fabia_rs_rally2_cabina.glb` | 14,453 | 1.2 MB | `skoda_fabia_rs_rally2_lowpoly.glb` |
| `peugeot_208_rally4_cabina.glb` | 15,788 | 1.3 MB | `peugeot_208_rally4_lowpoly.glb` |
| `hyundai_i20n_rally1_cabina.glb` | 17,489 | 1.4 MB | `hyundai_i20n_rally1_lowpoly.glb` |

La cabina y su auto comparten origen: se ponen en la misma posición y encajan (el cofre y los espejos los pone el auto).
Nodos: `camara_piloto` (ojos, mira a −Z), `volante` (`rotation.z`, + = izquierda), `palanca_cambios` y `freno_mano` (`rotation.x` + = hacia el piloto), `pedal_embrague|freno|acelerador` (`rotation.x` + = pisar), `forro` (interior sacado de la carrocería).
Pantallas: `pantalla_tablero` (y `pantalla_central` en el Fabia y el i20) son planos con su textura en `emissiveMap`; en el juego se cambia por un `CanvasTexture` (`flipY = false`).
Conviene `camera.near` ≈ 0.03. Los rótulos dicen ERA en lugar de las marcas de las fotos.
`generador/cabina/`: `base.js` trae las herramientas comunes y `cabina_<auto>.js` cada diseño (`fabia`, `p208`, `i20`).
Regenerar: `python3 mide_int.py <archivo_del_auto> <auto>`, `python3 forro.py <auto>`, `node arma.mjs <auto>` (three 0.160, three-mesh-bvh, Playwright); `python3 choca.py <auto>` revisa que nada atraviese la carrocería y `arma.mjs` deja una captura con fondo magenta para buscar rendijas.
La del i20 sale de cámaras a bordo del Rally1 (videos `JanCYYs7zrA`, `aqc-DyJR4qQ`, `1Id6joSi7Ek` de YouTube). La placa del volante y la botonera central vienen de `pfz9i2Q_H-M`, que parece ser el Rally2; asientos por detrás, pedales y zaga son genéricos.

## Puma Rally1, Ypsilon Rally2, Fiesta Rally3 y Clio Rally4 (solo low-poly)
`glb/<auto>_lowpoly.glb` (blanco), `<auto>_lowpoly_librea.glb`, `<auto>_cabina.glb` y `libreas/<auto>_librea.png`, con las mismas convenciones de nodos, pivotes y hoja de textura.

| Auto | Triángulos auto | Triángulos cabina | Ancho y batalla usados |
|---|---|---|---|
| `ford_puma_rally1` | 5,380 | 12,164 | 1.875 / 2.60 m |
| `lancia_ypsilon_rally2` | 5,350 | 12,128 | 1.82 / 2.55 m |
| `ford_fiesta_rally3` | 5,570 | 12,791 | 1.735 / 2.49 m |
| `renault_clio_rally4` | 6,128 | 13,241 | ~1.80 / 2.579 m |

Las referencias son portadas y tomas automáticas de YouTube (los ids están en cada `m_<auto>.py` y `cabina_<auto>.js`); no se guardan aquí porque son de sus autores.
`generador/desde-video/`: `camaras.py <auto>` resuelve las cámaras, `base.py hy|sk|p208` saca la carrocería de partida (se corre desde `generador/`), `lp4.py <auto>` la deforma a los puntos medidos y recorta faros, parrillas y vidrios sobre la foto, `hojas.py` + `decora5.mjs` pintan las libreas (marcas inventadas) y `enc.mjs <auto>` encima el modelo en las fotos.
Las cabinas comparten `generador/cabina/casco.js` (piso, puertas, jaula, pedales) y cada una trae su tablero, volante y palancas.

Las libreas de estos cuatro siguen los colores y las formas de un auto real (Puma de M-Sport, Ypsilon oficial, Fiesta de presentación de M-Sport Poland, Clio de presentación) con marcas inventadas. `calca.py <auto>` proyecta las fotos sobre la hoja con cuadrícula en metros y `decora5.mjs` dibuja los trazos en esas medidas.

### Libreas de pilotos
`libreas/pilotos/` trae 20 libreas para Ypsilon, Fabia, Fiesta, 208 y Clio, inspiradas en autos reales de esos mismos modelos y con marcas inventadas; `libreas.json` dice auto, color de rines y referencia. Se dibujan con `generador/desde-video/pilotos/`: `arma20.py` une `cuerpo.txt` con las ayudas de `decora5.mjs`, y `monta.py` las mete en los `.glb`.

`glb/renault_clio_rally4_era28.glb` lleva además calcas sobre los vidrios (material `calcas`), puestas con `calcas.py`.

## Rally Legend: 037, Quattro S1 E2, Stratos y 911
`glb/<auto>_legend_lowpoly.glb` (blanco), `_lowpoly_librea.glb`, `_cabina.glb` y 16 libreas en `libreas/legend/`. `categorias.json` lista las cinco categorías y sus autos.
Las carrocerías no salen de deformar otro auto: `generador/legend/loft.py` las arma por cuadernas con las medidas de cada `m_<auto>.py`, y `camleg.py` + `encl.mjs` las encima en las fotos. `cuerpoL.txt` dibuja las libreas (marcas inventadas).
Las cabinas usan `generador/cabina/leyenda.js`: casco encogido a cada auto y relojes con agujas móviles (`aguja_rpm`, `aguja_velocidad`).

## Polo R de rally
`glb/polo_r_rally_lowpoly.glb` (blanco), `_lowpoly_librea.glb`, `_cabina.glb` y 4 libreas en `libreas/polo_r/`. Medidas reales (3.976 × 1.820 × 1.356 m, 2.480 m entre ejes); forma sacada de fotos con `generador/legend/m_polo.py`. Sin logos de la marca.

Hyundai i20 N Rally1 y Ford Puma Rally1 tienen 4 libreas extra cada uno en `libreas/pilotos/` (se dibujan con `cuerpo21.txt`, `arma21.py` y `monta21.py`).

Impreza de dos puertas (1998): `glb/subaru_impreza_legend_*`, 5 libreas en `libreas/impreza/` (98, roja, 2004, 99 y 95) y todo junto en `entregas/impreza.zip`. Se hace con `generador/impreza/`. La 2004 es solo la decoración.


Evo VI de rally: `glb/mitsubishi_evo6_legend_*`, 5 libreas en `libreas/evo6/` y todo junto en `entregas/evo6.zip`. Se hace con `generador/evo6/`.

206 WRC: `glb/peugeot_206_legend_*`, 5 libreas en `libreas/p206/` y todo junto en `entregas/p206.zip`. Se hace con `generador/p206/`.


Yaris Rally1 (segunda versión, por partes: `yar_comun.py`): `glb/toyota_yaris_rally1_*`, 5 libreas en `libreas/yaris/` y todo junto en `entregas/yaris.zip`. Se hace con `generador/yaris/`.


Yaris Rally2 (segunda versión): `glb/toyota_yaris_rally2_*`, 8 libreas en `libreas/yaris2/` y todo junto en `entregas/yaris2.zip`. Se hace con `generador/yaris2/`.
