# Técnica para juegos de navegador (con foco en iPhone/iPad)

## Bucle del juego

- Usa `requestAnimationFrame` y mide el tiempo real entre frames (`dt`).
- **Limita `dt`** (por ejemplo a 1/20 s) para que un tirón o una pestaña en segundo plano no provoque saltos enormes.
- **Simulación con paso fijo** (por ejemplo 1/60 s) con acumulador, y render con interpolación. Así la física se comporta igual en cualquier dispositivo.
- Pausa el juego y el audio al perder visibilidad (`visibilitychange`) y al abrir menús.

## Colisiones y túnel

Un objeto rápido puede atravesar una pared si en un frame se mueve más que su grosor. Delta time por sí solo no lo arregla. Soluciones:

- Revisar el trayecto completo entre la posición anterior y la nueva (raycast o prueba de segmento).
- Dividir el movimiento en subpasos.
- Limitar la velocidad máxima y engrosar los colisionadores finos.
- En motores como Matter.js, mantén el paso fijo y vigila objetos delgados y rápidos.

## Rendimiento en iPhone/iPad

- Mide antes de optimizar: revisa FPS y tiempo por frame con una medición propia o las herramientas del navegador.
- Limita la resolución: usa `devicePixelRatio` con un tope (por ejemplo 2) o un modo de calidad dinámica que baje la resolución si caen los FPS.
- WebGL: reduce llamadas de dibujo (agrupa o instancia objetos repetidos), comparte materiales y shaders, evita crear objetos nuevos cada frame, y cuida el costo de sombras y efectos de pantalla completa.
- Pools de objetos para balas, partículas, enemigos y efectos; no asignes memoria en el bucle caliente.
- Libera lo que no uses: geometrías, texturas y buffers (`dispose`), listeners e intervalos. Si el lag crece con el tiempo, sospecha de una fuga.
- Safari es más limitado en memoria que un navegador de escritorio: texturas pequeñas y comprimidas, pocos efectos simultáneos.
- Ofrece ajustes de calidad (bajo/medio/alto) y, mejor, detección automática.

## Audio

- Safari exige un gesto del usuario para iniciar el audio: crea o reanuda el contexto en el primer toque.
- Reutiliza fuentes y limita sonidos simultáneos.
- Voz narrada o música: da opción de silenciar y recuerda la preferencia.

## Entrada

- Usa eventos de puntero (Pointer Events) para unificar mouse y táctil, con soporte multitouch.
- Evita que la página haga zoom o scroll mientras se juega (`touch-action: none` en el área de juego, `user-select: none`).
- Libera todo estado de entrada al perder foco, al cancelar un toque o al cambiar de pestaña (por ejemplo una función `releaseAll()`); evita acelerador, freno o dirección "atorados".

## Pantalla

- Usa `100dvh` y no `100vh` en iOS para evitar saltos con la barra del navegador.
- Maneja redimensionado y cambio de orientación; ajusta cámara y canvas sin recrear todo.
- Respeta las áreas seguras del iPhone (`env(safe-area-inset-*)`) para botones y HUD.

## Guardado

- `localStorage` puede fallar o estar bloqueado (modo privado, iframes, itch.io): envuelve lecturas y escrituras en `try/catch` y haz que el juego funcione sin él.
- Guarda con un número de versión del formato para poder migrar datos antiguos.

## Idiomas

- Si el juego es bilingüe, todo el texto sale de una tabla de traducciones, incluidos `aria-label`, mensajes, voz del copiloto y banners. Antes de entregar, revisa que no quede ningún texto fijo en un solo idioma.

## Arquitectura

- Respeta la existente. Si el proyecto se arma con un script de build que une módulos, edita los módulos y reconstruye; no parches el archivo generado.
- Separa lo que cambia seguido (valores de ajuste, textos) de la lógica.
- Separa también el estado de la simulación (posiciones, vida, puntos, reglas) de lo que se dibuja: el estado vive en datos propios y el render solo lo lee. Así puedes cambiar gráficos, probar la lógica sin pantalla y guardar/cargar partidas sin pelear con objetos de Three.js o del canvas.
- En juegos medianos o grandes, módulos con una responsabilidad cada uno (por ejemplo simulación, física, render, entrada/app) y límites claros entre ellos; no hace falta más estructura que esa.
- Elegir motor para un juego nuevo: Phaser para 2D es una opción sólida por defecto; Three.js para 3D en navegador; un motor propio de WebGL solo cuando hay una razón concreta y el control vale el costo de mantenerlo. Explica la ventaja y desventaja de lo que recomiendas.
