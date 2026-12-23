# Controles, HUD y menús

## Controles táctiles

- Zonas pensadas para pulgares: acciones frecuentes abajo a los lados, grandes (al menos ~48 px de área de toque) y con separación para no tocar dos por error.
- Multitouch real: dirección y acelerador/acción deben poder usarse a la vez.
- Retroalimentación al tocar (cambio de tamaño u opacidad, y vibración si está disponible).
- Opción de mover o escalar los botones, y de elegir entre volante, joystick o inclinación si encaja con el juego.
- Evita que los controles tapen lo importante; hazlos semitransparentes cuando no se usan.
- Tamaños en unidades relativas para que funcionen en iPhone y en iPad.

## Teclado y gamepad

- Teclado cómodo y configurable cuando se pueda; muestra la tabla de teclas en el menú de ayuda.
- Soporte de gamepad si el juego lo merece (la API de gamepad del navegador).

## HUD

- Solo lo que el jugador necesita ahora, con jerarquía clara: lo vital grande, lo secundario discreto.
- Contraste alto sobre fondos cambiantes (borde o sombra suave en el texto).
- Elementos de información en las esquinas; el centro de la pantalla queda libre para jugar.
- Que sea ligero: demasiados elementos DOM o actualizaciones por frame dañan el rendimiento. Actualiza solo cuando el valor cambie.

## Menús y flujo de pantallas

- Estructura habitual: título → selección de nivel/pista → selección de vehículo/personaje → opciones → controles/ayuda → juego → resultados.
- Navegable con teclado, toque y gamepad; con foco visible.
- Primera partida rápida: llegar a jugar en pocos toques.
- Pausa accesible y volver al menú sin perder progreso.
- Un diseño coherente con la temática del juego (por ejemplo estilo rally, retro o cristal), con una sola dirección visual en todas las pantallas.

## Accesibilidad básica

- Texto legible y contraste suficiente, sin depender solo del color para dar información.
- Opciones para reducir sacudidas de cámara y efectos intermitentes, y para silenciar sonido y voz.
- `aria-label` y textos alternativos en el menú, también en el otro idioma.

## Bilingüe

- Detecta el idioma del navegador y ofrece un selector visible dentro del juego.
- Revisa unidades y formatos (por ejemplo caballos de fuerza, tiempos) y que nada quede en un solo idioma.
