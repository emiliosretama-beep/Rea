# Lista anti-IA: lo que delata una web hecha en automático

Léela antes de programar y otra vez con las capturas delante. Una sola señal no condena una página; varias juntas, sí. Cada punto trae qué hacer en su lugar, porque prohibir un vicio sin dar la alternativa hace que salga el vicio vecino.

Excepción que manda sobre todo: si el cliente ya tiene esa marca (su logo es morado, su tipografía es Poppins), se respeta. La lista es para cuando el diseño está libre.

`scripts/revisar.js` detecta automáticamente las marcadas con (auto). Las demás se revisan a ojo.

## 1. Estructura de la página

| Vicio | Ejemplo típico | En su lugar |
|---|---|---|
| Todo centrado (auto) | Cada sección: título centrado, párrafo centrado, botones centrados | Alinea a la izquierda casi todo; centra solo un momento (el cierre o una cita) |
| La plantilla de sección | Etiqueta + título + subtítulo + 3 tarjetas, repetido 5 veces | Da a cada sección la forma que pide su contenido: lista, foto grande con texto al lado, tabla de horarios, una sola frase grande |
| Tarjetas idénticas (auto) | 3 tarjetas con icono redondo + título + 2 líneas | Si son pocas ideas, escríbelas como lista o como texto. Las tarjetas son para cosas que se pueden tocar (un producto, un plan) |
| Tarjetas dentro de tarjetas | Un recuadro blanco con otros recuadros dentro | Una sola capa de contenedor; separa con espacio, no con cajas |
| La tira de cifras | "+10 años · +5,000 clientes · 98% satisfechos" bajo el hero | Solo datos reales que dio el cliente, dentro de una frase ("Abrimos a las 7:30") |
| Hero sin el producto | Un titular sobre fondo liso y dos botones | El hero enseña lo que se vende (foto real, menú, el lugar) y el dato útil (horario, ubicación) |
| Números de sección | 01 / 02 / 03 sobre secciones que no son pasos | Numera solo procesos reales (pasos para pedir) |
| Testimonios inventados | Tres citas perfectas con nombre y estrellas | Solo reseñas reales con su fuente (Google Maps); si no hay, la sección no existe |

## 2. Superficie (color, tipo, adornos)

| Vicio | Ejemplo | En su lugar |
|---|---|---|
| Degradado morado-azul (auto) | Fondo o botón violeta a azul | Color sacado del negocio: la fachada, el empaque, el producto |
| Paleta por costumbre | Crema + terracota; negro + verde neón; blanco + azul SaaS | La paleta de la dirección de arte (`direccion-de-arte.md`), con razón ligada al giro |
| Texto con degradado (auto) | El titular con `background-clip: text` | Énfasis con tamaño o peso |
| Etiquetas en MAYÚSCULAS espaciadas (auto) | "NUESTROS SERVICIOS" pequeñito sobre cada título | Quítala. El título ya dice de qué va la sección |
| Una palabra en cursiva o de color | "Café hecho con *pasión*" | Un titular que se sostenga solo, sin truco |
| Emoji como iconos (auto) | ☕ 🚀 ✨ en tarjetas o botones | Iconos SVG de una sola familia y grosor, o ningún icono |
| Flecha en todos los botones (auto) | "Ver más →", "Contactar →", "Menú →" | Flecha solo en la acción principal, si acaso |
| Fuente por defecto (auto) | Inter, Roboto, Poppins, Montserrat, Arial | Una pareja elegida por el giro (ver dirección de arte) |
| Brillo como sombra | Sombra de color sin desplazamiento (halo) | Sombra con desplazamiento vertical y difuminado suave, del color del fondo oscurecido |
| Cristal y desenfoque de adorno | Tarjetas translúcidas sobre un fondo liso | Cristal solo en la barra fija y solo si hay algo detrás que desenfocar |
| Barra de color en un lado | Tarjeta con borde izquierdo grueso de color | Borde completo, fondo teñido o nada |
| Fotos de banco que no son del negocio | Gente sonriendo con laptops | Fotos reales del cliente; mientras llegan, marcos claros "[Foto real: barra]" |
| Navegador sin diseñar | Selección azul, scrollbar gris, foco azul por defecto | Tiñe `::selection`, `caret-color`, `accent-color` y el anillo de foco con la paleta |

## 3. Textos (copy)

Frases que suenan a máquina porque sirven para cualquier negocio (auto, parcial):

- "Hecho con pasión", "calidad que se nota", "mucho más que un café", "experiencia única", "lleva tu negocio al siguiente nivel", "somos líderes en…", "en el corazón de…", "descubre…", "¿Listo para…?", "Lo que dicen nuestros clientes", "cuidamos cada detalle".
- Palabras de relleno: innovador, integral, de vanguardia, sin igual, excelencia, soluciones, potenciar, transformar.
- Formas: "No es solo X, es Y"; preguntas que se contestan solas ("¿El resultado? …"); dos fragmentos con punto ("Buen café. Buena gente."); remates graciosos al final de cada párrafo.
- Detalles inventados para parecer reales: "Lote 047", "desde 1987", "98% de clientes felices". Si el cliente no lo dio, no existe.
- La página hablando de sí misma: "En esta sección encontrarás…".
- Todas las tarjetas con el mismo largo de texto. El texto real es desigual.

En su lugar: sustantivos concretos del negocio (nombre del platillo, la calle, la hora de apertura), verbos de acción en los botones ("Pedir por WhatsApp", "Cómo llegar"), y la voz del dueño. Si no sabes un dato, escribe el marcador "[confirmar con el cliente]".

## 4. Movimiento

| Vicio | En su lugar |
|---|---|
| Cada sección "aparece y sube" al hacer scroll | Un momento orquestado (la entrada del hero) y el resto quieto |
| Hover que levanta todas las tarjetas | Hover solo en lo que se puede tocar, y solo con mouse (`@media (hover:hover)`) |
| `transition: all .3s ease` (auto) | Propiedades exactas (`transform`, `opacity`) y una curva propia |
| Contadores que suben de 0 a 5,000 | El número quieto, dentro de una frase |

## Cómo usar esta lista

1. Antes de programar: revisa el plan de diseño contra las secciones 1 y 2.
2. Al escribir textos: sección 3.
3. Con las capturas de `revisar.js`: repasa todo; corrige cada "IA" del informe o justifica por qué se queda (por ejemplo, el cliente lo pidió).
