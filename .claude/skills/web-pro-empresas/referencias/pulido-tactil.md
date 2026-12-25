# Pulido: los detalles que nadie nota y todos sienten

Pensado primero para el dedo (iPhone, iPad) y después para el mouse. Úsalo al programar; no hace falta anunciarlo.

## 1. Espaciado

- Usa una escala fija y no te salgas de ella: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px. Guárdala en variables (`--s-1` … `--s-10`).
- Regla de proximidad: lo que va junto, muy junto; lo que es distinto, muy separado. Un título está más cerca de su texto que de la sección anterior (más espacio arriba que abajo).
- Márgenes laterales en móvil: 20 px (mínimo 16). Los bordes izquierdo y derecho del contenido coinciden en toda la página.
- Secciones: 64-96 px de separación en móvil, 96-160 px en escritorio. Si todo tiene el mismo espacio, nada se agrupa.
- Ancho de lectura: 60-70 caracteres (`max-width: 65ch`) para párrafos.

## 2. Tipografía fina

- Titulares grandes con interletrado un poco cerrado (`letter-spacing: -0.02em`; no menos de -0.04em) y `text-wrap: balance` para que no quede una palabra sola.
- Párrafos con `text-wrap: pretty`, interlineado 1.5-1.7, mínimo 16 px en móvil.
- Precios y horarios con `font-variant-numeric: tabular-nums` para que las cifras se alineen.
- Un número nunca se separa de su unidad: usa espacio duro (`8:00&nbsp;a.&nbsp;m.`, `$45&nbsp;MXN`).
- Comillas tipográficas (« » o “ ”) y rayas bien puestas.

## 3. Sombras y bordes

- Sombra = luz que viene de arriba: siempre con desplazamiento vertical y difuminado amplio, color del fondo oscurecido (no gris puro ni negro). Ejemplo: `0 1px 2px rgb(40 30 20 / .06), 0 8px 24px -8px rgb(40 30 20 / .18)`.
- Dos niveles de sombra bastan (reposo y elevado). Si todo flota, nada flota.
- Bordes finos con el color de la tinta al 10-15% de opacidad, no `#ccc`.
- Radios coherentes: elige una familia (recta 2-4 px, suave 8-12 px o redonda 16-24 px) según la dirección de arte. Radio interior = radio exterior − padding, para curvas concéntricas.

## 4. Estados de cada control

Todo lo que se toca necesita: reposo, hover (solo mouse), presionado, foco de teclado, deshabilitado y, si aplica, cargando / error / éxito.

```css
.btn { transition: transform 160ms var(--ease-out), background-color 200ms ease; }
.btn:active { transform: scale(0.97); }            /* se hunde al tocar: funciona en iPhone */
@media (hover: hover) and (pointer: fine) {        /* hover solo con mouse */
  .btn:hover { background-color: var(--accion-hover); }
}
:focus-visible { outline: 2px solid var(--accion); outline-offset: 3px; border-radius: 4px; }
```

- Sin `@media (hover: hover)` el efecto se queda "pegado" en iPhone después de tocar.
- `-webkit-tap-highlight-color: transparent` solo si diste tu propio estado `:active`; si no, déjalo.
- Nunca quites el foco (`outline: none`) sin poner otro visible.
- Formularios: error junto al campo que falla, en texto ("Falta tu número de WhatsApp"), no solo en rojo; botón que dice "Enviando…" mientras envía y un mensaje de éxito que diga qué sigue.

## 5. Táctil (iPhone y iPad)

- Zona de toque mínima de 44 × 44 px (48 mejor para el botón principal). Un enlace pequeño puede crecer su zona con padding sin crecer su aspecto.
- Separación mínima de 8 px entre dos cosas tocables.
- La acción principal al alcance del pulgar: en móvil, una barra fija abajo o un botón flotante (con `padding-bottom: env(safe-area-inset-bottom)` para no chocar con la barra del iPhone).
- `viewport-fit=cover` solo si usas las zonas seguras; altura de pantalla con `100dvh`/`100svh`, no `100vh`.
- Campos de formulario con `font-size: 16px` o más: con menos, Safari hace zoom al tocar. Usa `inputmode` y `autocomplete` correctos (`tel`, `email`, `name`).
- `touch-action: manipulation` en botones para quitar el retraso de doble toque.
- Galerías: deslizar con `scroll-snap-type: x mandatory` y que se vea un pedazo de la siguiente foto para que se entienda que hay más.
- Menú móvil: se cierra al tocar un enlace, al tocar fuera y con Escape; bloquea el scroll del fondo mientras está abierto.

## 6. Movimiento sutil

¿Se anima? Depende de cuántas veces lo verá la persona: lo que se repite mucho (abrir el menú 20 veces) va rápido o sin animación; lo que se ve una vez (la entrada del hero) puede lucirse.

Curvas (guárdalas como variables):

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* entradas y respuestas: arranca rápido */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* algo que se mueve en pantalla */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* cajones y hojas tipo iOS */
```

| Qué | Duración |
|---|---|
| Presionar un botón | 100-160 ms |
| Tooltip, menú desplegable | 150-250 ms |
| Menú móvil, modal, cajón | 250-400 ms |
| Entrada del hero (una vez) | 500-900 ms en total, escalonada 40-80 ms |

- Nada aparece desde `scale(0)`: empieza en `scale(0.96)` + `opacity: 0`.
- Salida más rápida que la entrada.
- Nunca `ease-in` en interfaz (se siente lento). Nunca `transition: all`.
- Solo `transform` y `opacity` (y `clip-path`/`filter` con cuidado). `IntersectionObserver` para revelar, nunca listeners de scroll.
- El contenido debe ser visible aunque falle el JS: la animación parte de un estado ya visible o se activa con una clase que pone el JS.
- `@media (prefers-reduced-motion: reduce)`: sin desplazamientos; como mucho, fundido corto.

## 7. Microinteracciones que sí valen la pena

- Botón de WhatsApp que abre con mensaje prellenado según lo que la persona estaba viendo ("Hola, quiero pedir un capuchino").
- "Abierto ahora / Cierra a las 21:00" calculado con la hora local (con el horario como texto real debajo, por si falla el JS).
- Copiar la dirección con un toque y confirmar "Dirección copiada" durante 2 s.
- Menú del día con pestañas o anclas que se quedan visibles al hacer scroll en móvil.

Una o dos por página. Más se vuelve juguete.

## 8. Superficies del navegador

Lo que el navegador dibuja por defecto también se diseña; es la señal más barata de que alguien cuidó la página:

```css
::selection { background: var(--acento-suave); color: var(--tinta); }
html { caret-color: var(--accion); accent-color: var(--accion); scroll-padding-top: 80px; }
a { text-underline-offset: 0.2em; text-decoration-thickness: 1px; }
```

Más `theme-color` en el `<head>` con el color de la barra, y un favicon propio.
