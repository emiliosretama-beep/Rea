# Datos del juego para la serie (medidos por el chat del juego, 26/12/2026)

Versión 26.12-C (DEV y estable, commit d21a367). Nopal R2 (`r2`), de ida, de día, seco, piloto `botInput(...,1.4)`. Metro = `S.car.ti*SP*K`. Velocidad del velocímetro. Un intento a fondo por curva: volver a comprobar si cambia carro, clima o punto de arranque.

## ¿Frenas o le pisas?

| | Curva | Nota | Piloto | A fondo |
|---|---|---|---|---|
| a | finlandia, verano, 1220-1340 m | L6 «Izquierda 6» | 167-169, sin frenar | pasa limpia |
| b | finlandia, verano, 1570-1591 m | R3+long «Derecha 3 larga» | llega a 161, frena en m 1524, mínima 62 | se sale 15.5 m (no usar) |
| c | suecia, invierno, 1448-1493 m | caution+L6+wIce «¡Ojo! Izquierda 6 con hielo» | 145 sin frenar | 149-151, limpia: la trampa es que NO hay que frenar |
| c2 | montecarlo, invierno, 1461-1477 m | L5+wSnow enlazada | viene a 169, frena en m 1413 hasta 73 | se sale 9.3 m |

Cuándo canta: (a) 1.45 s de audio desde m 1095, quedan 2.04 s; (b) 2.03 s desde m 1398, primer freno 1.51 s después; (c) 2.91 s desde m 1335, quedan 0.81 s (congelar o cámara lenta para dar 2 s); (c2) 2.77 s desde m 1253, primer freno 1.73 s después. El número final (d70...) es la distancia a la nota siguiente.

Audios: en el HTML, `<script id="vo-data">`, `VO_DATA.es[clave]` (mp3 base64 mono). Claves: L1-L6, R1-R6, HL/HR, long, grav, wIce, wSnow, ice, snow, jump, bigJump, crest, caution, chain, go, finish, d40 a d200. Orden: caution + curva + long/grav/wIce/wSnow + distancia. Enlazadas en español: clip unido (`yR3` = «y derecha 3»). Pausa 0.05 s. Referencia: `noteKeys(nota)` y `VO.play(claves)`.

## Misma curva, otro mundo
bosque (Finlandia 2), horquilla izquierda HL, 484-511 m: de 101 a 20 km/h. Independientes: `settings.season` (primavera, verano, otono, invierno), `settings.night`, `settings.rain`. Invierno + rain = nevada. Falta ver cómo se ve en cada clima.

## Carrera de categorías (segundos / punta km/h, seco, sin golpes)

| Tramo | Lino | Nopal | Titán | Coloso |
|---|---|---|---|---|
| vallserena (2238 m) | 114.60 / 137 | 105.57 / 154 | 97.94 / 162 | 100.80 / 179 |
| bosque (2407 m) | 130.56 / 124 | 120.39 / 135 | 110.86 / 146 | 114.88 / 152 |
| portugal (2416 m) | 116.02 / 146 | 106.68 / 160 | 98.37 / 171 | 101.04 / 174 |

Gancho: el Coloso alcanza más punta que el Titán y aun así pierde.
