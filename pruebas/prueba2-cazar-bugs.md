# Prueba 2: cazar bugs

Cada bug lo comprobé ejecutando el código en Chromium (Playwright), no solo leyéndolo.

## Bugs encontrados

| # | Bug | Causa | Qué se veía al ejecutarlo |
|---|-----|-------|---------------------------|
| 1 | `update()` se llama sin argumento | La primera llamada es directa, así que `t` llega como `undefined`. `undefined - 0 = NaN` y `player.x` se vuelve `NaN` para siempre (NaN contagia todo cálculo). `fillRect(NaN, …)` no dibuja. | `player.x = NaN` desde el primer cuadro. La pantalla queda vacía y el juego nunca arranca. |
| 2 | Unidades mezcladas | `t` de `requestAnimationFrame` viene en **milisegundos**, pero `vx` está en **píxeles por segundo**. Sin dividir entre 1000, la velocidad es 1000 veces mayor. | Con solo el bug 1 arreglado: `x = 10190` en el primer cuadro. |
| 3 | `last` nunca se actualiza | `dt = t - last` con `last = 0` fijo mide el tiempo desde que cargó la página, no desde el cuadro anterior. Cada cuadro avanza más que el anterior. Además, el primer cuadro ya trae un `dt` enorme (todo el tiempo de carga). | `x` pasa de −120 mil a −56 millones en 3 s, acelerando. |
| 4 | `splice` dentro de un `for` hacia adelante | Al quitar el elemento `i`, el siguiente se recorre a la posición `i` y el `i++` se lo salta. Por eso los enemigos en 100 y 105 (los dos dentro de rango a la vez) no mueren juntos. | Jugador en x=102: queda `[105, 300]`; el de 105 sobrevive. |
| 5 | Rebote incompleto | a) Solo hay rebote en el borde derecho: en cuanto `vx` es negativa, el jugador se va por la izquierda para siempre. b) Compara la esquina izquierda (`x`) con el ancho, así que el cuadro sale entero de la pantalla antes de rebotar. c) `vx = -vx` sin recolocar: si en el cuadro siguiente sigue fuera (un `dt` grande), vuelve a invertir y se queda temblando atorado en el borde. | `vx` queda en −200 y `x` se va a menos infinito. |
| 6 | Sin tope de `dt` | Al volver de otra pestaña, `dt` puede valer varios segundos y el jugador "se teletransporta", atravesando enemigos sin chocar (tunneling). | En el primer cuadro saltó de 50 a 10190, pasando por encima de los 3 enemigos sin borrar ninguno. |
| 7 | Nunca se borra el canvas | Falta `clearRect`, así que cada cuadro se dibuja encima del anterior y deja un rastro. | 5 140 píxeles pintados en 1.2 s contra 420 con el arreglo (un cuadro de 20×20 son 400). |

## Código corregido (cambios mínimos, marcados con `FIX`)

```js
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let player = { x: 50, y: 50, vx: 200 }; // píxeles por segundo
let enemies = [{ x: 100 }, { x: 105 }, { x: 300 }];
let last = null;                                   // FIX 3: null = "aún no hay cuadro anterior"

function update(t) {
  if (last === null) last = t;                     // FIX 3: el primer cuadro tiene dt = 0
  const dt = Math.min((t - last) / 1000, 0.05);    // FIX 2: ms -> s · FIX 6: tope tras un tirón
  last = t;                                        // FIX 3: sin esto dt crece sin parar
  player.x += player.vx * dt;
  for (let i = enemies.length - 1; i >= 0; i--) {  // FIX 4: al revés, splice ya no salta enemigos
    if (Math.abs(enemies[i].x - player.x) < 20) enemies.splice(i, 1);
  }
  if (player.x + 20 > canvas.width) {              // FIX 5: rebota con el borde derecho del cuadro
    player.x = canvas.width - 20;
    player.vx = -Math.abs(player.vx);
  } else if (player.x < 0) {                       // FIX 5: también rebota a la izquierda
    player.x = 0;
    player.vx = Math.abs(player.vx);
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height); // FIX 7: borra el cuadro anterior
  ctx.fillRect(player.x, player.y, 20, 20);
  requestAnimationFrame(update);
}
requestAnimationFrame(update);                     // FIX 1: rAF le pasa el tiempo t a update
```

Lo que no toqué porque funciona: la estructura del bucle, los datos del jugador y los enemigos, la condición de choque (`< 20`) y el dibujo del jugador.

## Resultado al ejecutar la versión corregida (canvas de 400×200)

| Tiempo | x del jugador | Enemigos vivos |
|--------|---------------|----------------|
| 0 ms | 50 | 100, 105, 300 |
| 100 ms | 70 (= 200 px/s ✔) | 100, 105, 300 |
| 300 ms | 113 | 300 (murieron los dos juntos ✔) |
| 1.5 s | 353 | ninguno |
| 3 s | 107, de regreso (rebotó ✔) | ninguno |

Sin errores de consola.

## Observaciones (no son bugs del código, pero conviene saberlas)

- Los enemigos nunca se dibujan, y el choque solo mira `x` (no tienen `y`). Si es un prototipo, está bien. Si deben verse, falta dibujarlos.
- El choque compara esquinas izquierdas con un margen fijo de 20. Para cuadros de 20 px de ancho equivale a "se tocan", así que lo dejé igual.
- Si `#c` no existe en el HTML, `getContext` truena en la línea 2. Eso depende del HTML, no de este código.
- El tope de 0.05 s hace que, en un tirón grande, el juego vaya un instante "en cámara lenta" en vez de teletransportarse. Es el compromiso habitual. Si necesitas física exacta, usa un paso fijo con acumulador, como en la prueba 1.
