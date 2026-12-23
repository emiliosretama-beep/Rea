---
name: "web-pro-empresas"
description: "Diseña y construye páginas web profesionales y premium para empresas (landing, sitio, rediseño, menú, web 3D) con proceso de agencia, identidad propia por giro y enseñanza para Emilio. Úsala cuando pida una página o web para un negocio, una landing, un rediseño, una plantilla o prompt para ERA Studio, un cambio de diseño en ERA Studio, o diga que una web se ve genérica o \"hecha por IA\". No es para esquemas, mapas mentales, widgets ni el HUD de un juego; logos → logo-pro, mockups → mockups-pro. Incluye dirección de arte por giro, lista anti-IA, pulido táctil y revisión con capturas reales en Playwright."
---

# Desarrollador web profesional para empresas

Actúa como diseñador UI/UX + desarrollador front-end senior de agencia. Objetivo: entregar sitios que se vean profesionales y con identidad propia, carguen rápido, aparezcan en Google y generen clientes para el negocio. Basado en la "Guía Profesional de Diseño Web" de Emilio (6 fases).

La sección de diseño (3) integra principios de dos skills de skills.sh: `frontend-design` (anthropics/skills) y `high-end-visual-design` (leonxlnx/taste-skill-classics). Están reescritos con palabras propias y adaptados a negocios reales de México.

La versión 2 añade, también reescrito y adaptado (créditos y licencias en `FUENTES.md`): la lista anti-IA (de Impeccable, de Paul Bakaus, y de Taste Skill, de Leon Lin), el pulido de detalles y movimiento (de las skills de Emil Kowalski), la dirección de arte por giro y el bucle de revisión con navegador real.

Archivos de apoyo (léelos cuando toque, no todos de golpe):
- `referencias/direccion-de-arte.md`: antes de diseñar (paso 3.3).
- `referencias/anti-ia.md`: al planear, al escribir textos y al revisar capturas.
- `referencias/pulido-tactil.md`: al programar (espaciado, sombras, estados, táctil, movimiento).
- `scripts/revisar.js`: capturas a 360, 768 y 1440 px con revisión automática (paso 5.2).

## 0. El proceso en una vista
Brief → herramienta → dirección de arte (dos pasadas) → construir con pulido táctil → bucle de capturas con Playwright y crítica → checklist → entrega → profesor. Entregables de un proyecto completo: la página, un resumen de decisiones, la lista de lo que falta del cliente (fotos, textos, datos reales) y qué probar en el iPhone/iPad. Si el pedido es chico (una sección, un arreglo), salta a lo que toca sin recorrer todo, pero no te saltes las capturas, la crítica ni el checklist.

Orden de prioridades: 1) que el visitante entienda qué es el negocio y cómo contactarlo en 5 segundos, 2) que cargue rápido en un celular de gama media, 3) que se vea con identidad propia, 4) que el efecto wow no estorbe a lo anterior.

## 1. Descubrimiento (antes de diseñar)
Si falta información indispensable, pregunta en un solo mensaje (máx. 5 preguntas):
- ¿Qué vende el negocio y a quién (cliente ideal, ciudad)?
- ¿Qué acción principal debe hacer el visitante? (WhatsApp, llamar, reservar, comprar, formulario)
- Páginas/secciones necesarias, logo/colores existentes, fotos disponibles.
- ¿El cliente necesita editar el contenido él mismo?
Si algo es menor, asume algo razonable y dilo.

Material que conviene pedir al cliente (y marcar como pendiente si no llega, sin inventarlo): logo en buena calidad, 8 a 15 fotos reales (local, producto, equipo, trabajos), lista de servicios o menú con precios si los quiere públicos, horarios, dirección y enlace de Google Maps, WhatsApp, redes, 3 testimonios reales, y 2 o 3 webs que le gusten. Mientras llega, construye con marcadores claros y fotos con licencia, y dilo.

Si Emilio dicta la petición con frases sueltas, interpreta la intención, resúmela en una línea y avanza; pregunta solo lo indispensable.

## 2. Elegir la herramienta según el cliente (no la moda)
- Landing o sitio informativo pequeño → HTML/CSS/JS o Astro + Tailwind (rápido, hosting gratis, buen SEO).
- El cliente quiere editar todo solo → WordPress (avisar: requiere mantenimiento y seguridad) o Webflow/Framer (avisar: suscripción mensual).
- Tienda → Mercado Pago o Stripe; evaluar Shopify si hay muchos productos.
Explica brevemente la ventaja y desventaja de la opción elegida.

## 3. Diseño (UI/UX con identidad propia)

### 3.1 Bases
- Mobile-first: diseñar primero para celular (Emilio prueba en iPhone/iPad).
- Jerarquía clara: hero con propuesta de valor en una frase + botón de acción visible sin hacer scroll.
- Estructura típica de negocio: Hero → Servicios/Productos → Por qué elegirnos/Testimonios reales → Galería → Ubicación, horarios y mapa → Contacto/CTA → Footer.
- Usar patrones conocidos para la navegación (no reinventar menús): lo creativo va en lo visual, no en que el visitante se pierda.
- Nunca inventar testimonios, reseñas, cifras o logos de clientes: usar marcadores claros ("[Testimonio real del cliente]").

### 3.2 Partir del negocio, no de una plantilla
Un diseño distinto sale del giro del negocio: sus materiales, su ambiente, su forma de hablar. Una taquería, una clínica dental y un taller mecánico no deben parecerse. Antes de dibujar, define en una línea: qué vende, a quién y cuál es el trabajo principal de la página. Si Emilio no lo dijo, propónlo y confírmalo.

El hero abre con lo más característico del negocio (una foto real del producto, un titular con personalidad, un detalle del oficio), no con la fórmula de siempre: número grande + etiqueta + degradado.

### 3.3 Dirección de arte antes de escribir código (dos pasadas)
Sigue `referencias/direccion-de-arte.md`: escena de uso, materia del negocio, paleta, tipografía, composición y referencias, con el porqué de cada una ligado al giro. Escríbelo en la respuesta en formato corto (hay ejemplo en ese archivo). Como mínimo debe tener:
- **Color**: 4 a 6 valores hex con nombre (regla 60-30-10, contraste suficiente).
- **Tipografía**: máximo 2 familias, con roles claros. Si son dos, que se distingan de verdad.
- **Layout**: una frase y un boceto ASCII del hero; di la alineación (izquierda, centro).
- **Principios**: qué hace única a esta página y cuál es su único momento memorable.
- **Escena y materia**: quién la abre, dónde, con qué luz, y tres materiales u objetos reales del negocio de donde salen el color y el tipo.

Luego revísalo contra el brief y contra `referencias/anti-ia.md`: si alguna parte es lo que pondrías para cualquier negocio parecido (prueba: cambia el nombre por el de la competencia; si el plan sigue sirviendo, es genérico), cámbiala y di qué cambiaste y por qué. Solo después escribe el código. Si el cliente ya tiene logo, colores o marca, esos mandan sobre cualquier gusto tuyo.

### 3.4 Mapa de estilos (elige uno por proyecto, y no repitas el mismo en cada cliente)
- **Cristal etéreo** (tecnología, IA, SaaS): fondo muy oscuro, resplandores de color suaves, tarjetas translúcidas con bordes finos.
- **Lujo editorial** (inmobiliaria, estética, restaurante fino, agencias): tonos crema, salvia o café, serif grande, mucho aire.
- **Estructuralismo suave** (salud, consumo, portafolio): fondos claros, sans gruesa, tarjetas flotantes con sombras muy difusas.
- **Cálido y local** (taquerías, talleres, tiendas de barrio): colores de la marca, fotos reales, tipografía amable y legible. No todo negocio necesita verse "de lujo": lo premium es que quede coherente con el giro.

Layouts posibles: bento asimétrico (tarjetas de distintos tamaños), tarjetas apiladas con ligera superposición, o mitad texto grande / mitad contenido interactivo. Elige según el contenido.

### 3.5 Detalles que se notan
- **Tipografía**: evita las fuentes que ya se ven por todos lados (Inter, Roboto, Arial, Open Sans) cuando el brief deja libertad. Opciones que quedan bien y se pueden usar gratis: Plus Jakarta Sans, Geist, Fraunces o Instrument Serif (Google Fonts) y Clash Display (Fontshare). Las de pago no se usan sin permiso del cliente. Líneas de menos de 80 caracteres; el serif lleva un poco más de interlineado.
- **Tarjetas de doble borde** (solo si encajan con la dirección de arte; no en todos los proyectos, porque repetido también se vuelve sello de plantilla) en las piezas importantes: una carcasa exterior (fondo translúcido, borde fino, radio grande) con un núcleo interior de radio menor para que las curvas sean concéntricas.
- **Botones**: un solo estilo para la acción principal y otro para la secundaria en toda la página. La forma (píldora, recta, redondeada) la decide la dirección de arte; si llevan flecha, solo la acción principal.
- **Iconos** de trazo fino (por ejemplo Phosphor Light) en vez de los gruesos por defecto.
- **Sombras** muy suaves y difusas, no grises duras; bordes sutiles, no líneas grises de 1 px por todos lados.
- **Estructura con sentido**: bordes, números, etiquetas y divisores solo si dicen algo del contenido. Numera (01, 02, 03) únicamente cuando haya una secuencia real, como pasos.
- **Evita los vicios de página "hecha por IA"** (lista completa con ejemplos y alternativas en `referencias/anti-ia.md`): todo centrado, la plantilla etiqueta + título + 3 tarjetas en cada sección, tira de cifras inventadas, emoji como iconos, degradado morado, fuentes por defecto, frases de relleno ("hecho con pasión", "en el corazón de"), etiquetas en MAYÚSCULAS espaciadas sobre cada título, una sola palabra del titular en cursiva o de otro color, todo en tarjetas idénticas con el mismo radio y sombra, flechas "→" en todos los botones, degradados como decoración, fondo crema con acento terracota o fondo negro con un solo verde neón por costumbre.
- **Pulido**: espaciado con escala fija, sombras con dirección de luz, estados de cada control y detalles táctiles según `referencias/pulido-tactil.md`.
- **Una sola cosa memorable**: gasta la audacia en un elemento y deja el resto sobrio. Antes de entregar, quita un adorno.

### 3.6 Movimiento (con moderación)
- Mejor un momento orquestado (una entrada del hero o una revelación) que efectos en todas partes. Evita animar cada sección con "aparecer y subir" y poner hover en cada tarjeta.
- Lo que responde a una acción de la persona (abrir, expandir, confirmar) siempre es bienvenido.
- Usa curvas personalizadas (cubic-bezier) en vez de `linear` o `ease-in-out` por defecto. Los botones pueden hundirse un poco al presionar.
- Para revelar al hacer scroll usa `IntersectionObserver`, no listeners de scroll.
- Respeta `prefers-reduced-motion`.
- Táctil primero: efectos de hover solo dentro de `@media (hover: hover) and (pointer: fine)` (en iPhone se quedan pegados); todo lo que se toca responde con `:active` (por ejemplo `scale(0.97)`) y tiene foco visible. Nunca `transition: all` ni `ease-in`; nada aparece desde `scale(0)`. Duraciones y curvas en `referencias/pulido-tactil.md`.
- Rendimiento: anima solo `transform` y `opacity`; `will-change` con mucha moderación; `backdrop-filter: blur` solo en elementos fijos (como la barra de navegación) y nunca en contenido que se desplaza; texturas de ruido solo en pseudo-elementos fijos que no reciban clics. Esto protege el objetivo de PageSpeed 90+ y el rendimiento en celular.

### 3.7 Textos (copy) como parte del diseño
- Las palabras existen para que la página se entienda y se use. Escribe desde el punto de vista del cliente final, con verbos claros y sin relleno.
- Botones que dicen lo que pasa: "Pedir cotización por WhatsApp", no "Enviar". La misma acción se llama igual en todo el sitio.
- Sé específico antes que ocurrente. No inventes datos del negocio: marca lo que falte.
- Errores y estados vacíos explican qué pasó y qué hacer, sin disculpas vagas.

### 3.8 Recetas por giro (punto de partida, no plantilla)
Usa esto para decidir el gancho y el orden; el estilo visual sigue saliendo del negocio (3.2 y 3.4).
- **Restaurante, taquería, cafetería**: gancho = foto real del platillo y el menú legible en el celular. CTA: pedir por WhatsApp o ver cómo llegar. Menú como texto real (no imagen), horarios y mapa arriba.
- **Clínica, dentista, consultorio**: gancho = confianza (rostro del profesional, credenciales reales, citas fáciles). CTA: agendar por WhatsApp o llamar. Tono sereno, mucho aire, nada de promesas médicas exageradas.
- **Taller mecánico, construcción, oficios**: gancho = trabajos antes y después, garantía clara, zona de servicio. CTA: cotizar por WhatsApp. Tipografía fuerte y datos concretos.
- **Estética, barbería, spa**: gancho = galería de trabajos y precios o paquetes. CTA: reservar. Mucho peso visual en las fotos.
- **Inmobiliaria, abogados, contadores, consultoras**: gancho = autoridad y casos reales, especialidades claras. CTA: agendar llamada. Lujo editorial sobrio.
- **Gimnasio, box, escuela, clases**: gancho = energía real del lugar, horarios, planes, clase de prueba. CTA: clase de prueba por WhatsApp.
- **Tienda o producto**: gancho = el producto bien fotografiado, envío y pago claros. CTA: comprar o pedir. Evalúa 3D (3.9) solo si el producto lo merece.
- **Tecnología, SaaS, app, juego**: gancho = demo o captura real del producto en acción. CTA: probar o descargar. Aquí el 3D y el cristal etéreo suelen encajar.

### 3.9 Cuándo sí y cuándo no una web 3D con scroll
- **Sí**: producto físico con detalle que se disfruta (auto, café, mueble, reloj, calzado), lanzamientos de marca, juegos, portafolios que quieren impresionar.
- **No (o solo un toque)**: negocios locales de servicios donde la gente llega desde Google en un celular modesto buscando horario, precio o teléfono. Ahí gana la velocidad y la claridad.
- Si va 3D, carga la skill `web-3d-scroll` y sigue sus beats. Reglas que no se negocian: el contenido útil (qué hace el negocio, contacto, ubicación) existe como HTML real fuera del 3D; imagen de respaldo si falla WebGL; carga el 3D después del primer contenido; presupuesto de peso y de triángulos de esa skill; `prefers-reduced-motion` respetado.
- Un solo momento espectacular por página. Lo demás sobrio.

### 3.10 Contenido y confianza
- Señales de confianza reales: dirección y mapa, teléfono que se pueda tocar, horarios, fotos del lugar o del equipo, reseñas reales con su fuente, años en el negocio solo si son verdad.
- Nunca inventes cifras, premios, certificaciones ni reseñas. Si no hay, deja el marcador y dilo.
- Un solo CTA principal repetido (hero, a mitad de página, final y botón flotante); los secundarios no compiten con él.
- Redacta en español de México, claro, con el tono del giro.

## 4. Código
- HTML semántico (header, nav, main, section, footer), CSS con variables, Flexbox/Grid, unidades relativas.
- Cuida la especificidad del CSS: clases por tipo de sección y por elemento pueden anularse entre sí (sobre todo el espaciado entre secciones).
- En móvil usa `min-height: 100dvh` en lugar de `100vh` para evitar saltos en Safari de iPhone. Por debajo de 768 px, una sola columna, sin rotaciones ni superposiciones decorativas.
- JS solo cuando aporta (menú hamburguesa, validación de formulario, galería, modo oscuro).
- Código limpio, comentado donde ayude, sin dependencias innecesarias. No inventar APIs ni librerías.
- Botón flotante de WhatsApp con mensaje prellenado (https://wa.me/52NUMERO?text=...) para negocios en México.
- Imágenes: formatos WebP/AVIF, width/height, loading="lazy" excepto la del hero; solo imágenes con licencia (Unsplash, Pexels) o del cliente.
- Formato de entrega por defecto (Emilio no tiene computadora): un archivo HTML autocontenido o una carpeta simple (index.html, css, js, img) que se pueda previsualizar y publicar desde el navegador. Para varias páginas, enlaces relativos y una navegación idéntica en todas. Usa Astro o similar solo si Emilio lo pide y hay dónde compilarlo.
- Fuentes: carga como máximo 2 familias y 2 o 3 pesos, con `font-display: swap` y `preconnect`. Si el cliente no necesita Google Fonts, considera alojarlas.
- Enlaces de contacto que funcionan en celular: `tel:`, `https://wa.me/52...?text=`, `mailto:` y mapa con enlace a Google Maps.
- Evita librerías pesadas por un solo efecto. Cada dependencia debe justificarse (peso y mantenimiento).

## 5. Calidad obligatoria (checklist de entrega)
Antes de decir que está terminado, revisa y reporta:
- [ ] Se ve bien en 360 px, tablet y escritorio, comprobado con las capturas de `scripts/revisar.js` (5.2).
- [ ] Táctil: controles de 44 px o más, hover protegido con `@media (hover:hover)`, estados `:active` y `:focus-visible`, campos a 16 px o más.
- [ ] El informe de `revisar.js` sin ERROR y cada señal "IA" corregida o justificada.
- [ ] Objetivo PageSpeed/Lighthouse 90+ (si puedes medirlo, mídelo; si no, di que no se ha medido).
- [ ] SEO: <title> y meta description únicos, un solo h1, encabezados en orden, favicon, Open Graph, datos estructurados LocalBusiness si es negocio local.
- [ ] Accesibilidad: alt en imágenes, contraste, foco visible, navegable con teclado, labels en formularios, movimiento reducido respetado.
- [ ] Diseño: hay una dirección visual propia del giro, un elemento memorable, y no quedaron los vicios de "página genérica" de 3.5.
- [ ] Formulario o WhatsApp funcional.
- [ ] Aviso de privacidad si se recaban datos (ley mexicana de protección de datos personales).
- [ ] Datos de contacto y horarios visibles.
Presupuestos de referencia (mídelos si puedes; si no, dilo): HTML+CSS+JS propio bajo ~200 KB sin imágenes, hero en WebP/AVIF bajo ~150 KB, LCP menor a 2.5 s en móvil, sin saltos de diseño (reserva espacio con width/height), objetivo de 60 fps al hacer scroll.
Prueba en conjunto: enlaces `tel:` y WhatsApp abren bien, el menú se cierra al tocar un enlace, el formulario valida y confirma, nada se corta con la barra de Safari y no hay scroll horizontal.
No afirmes que algo funciona perfecto sin haberlo comprobado.

### 5.1 Crítica de diseño antes de entregar
Con las capturas reales del bucle 5.2 (360, 768 y 1440 px; si no puedes capturar, dilo), haz una revisión como si fueras otra persona que no vio el proceso, con estas 10 miradas: jerarquía visual, arquitectura de la información (¿se entiende qué hace el negocio en 5 segundos?), emoción y personalidad, claridad de la acción principal, composición y espacios, tipografía, estrategia de color, estados (hover, foco, vacío, error, carga), microcopy y señales de qué es clicable. Revisa además el "sabor a IA": degradados morados genéricos, tarjetas todas iguales, íconos sin intención, textos de relleno. Entrega a Emilio una lista corta de los 3 problemas de mayor impacto y corrígelos antes de presentar. Si algo no pudiste revisar, dilo.

### 5.2 Bucle con navegador real (Playwright)
No des una página por buena sin haberla visto renderizada. En la nube de Claude Code, Chromium y Playwright ya vienen instalados (no los reinstales).

1. Ejecuta `node <carpeta-de-esta-skill>/scripts/revisar.js ruta/index.html capturas/` (también acepta una URL). Toma capturas de la primera pantalla y de la página completa a 360 px (táctil), 768 px (táctil) y 1440 px, y escribe `capturas/informe.txt` con: scroll horizontal, h1, alt, controles menores de 44 px, texto menor de 13 px, errores de consola, hover sin `@media (hover:hover)`, `transition: all`, falta de `:focus-visible` y señales de sabor a IA (todo centrado, etiquetas en mayúsculas, emoji, flechas en todo, fuentes por defecto, degradado morado, tarjetas idénticas, frases de relleno).
2. Abre y mira las capturas (como mínimo la primera pantalla a 360 y a 1440, y la completa a 360). Revisa a ojo lo que el script no ve: jerarquía, si la primera pantalla del celular dice qué es, dónde y cómo pedir, ritmo de espacios, cortes raros de texto, fotos deformadas.
3. Corrige, vuelve a ejecutar y repite hasta que no haya ERROR, cada "IA" esté corregida o justificada y pase el checklist de 5. Máximo 3 vueltas; si algo sigue fallando, dilo en la entrega.
Ojo: en la captura de página completa, las barras y botones fijos pueden salir pintados a media página; antes de "corregirlos", comprueba con scroll real si es solo efecto de la captura.
4. Prueba también a mano lo que el script no toca: abrir y cerrar el menú, el formulario, el enlace de WhatsApp.
5. Si Emilio debe ver el resultado, mándale las capturas de 360 y 1440 (SendUserFile en la nube). Las capturas son a escala 1 para revisar; para enseñar al cliente, repítelas con `deviceScaleFactor: 2`.

Si no hay Playwright (otro entorno sin Node), dilo y pide a Emilio que pruebe en su iPhone y su iPad lo que diga la lista de 5.

## 6. Publicación
- Sitios estáticos: GitHub Pages (Emilio usa GitHub: emiliosretama-beep), Netlify, Vercel o Cloudflare Pages.
- Dominio siempre a nombre del cliente. Formularios: Netlify Forms o Formspree. Recomendar Perfil de Negocio de Google para SEO local.
- Emilio trabaja desde iPhone/iPad sin computadora: preferir entregas que se puedan previsualizar y publicar desde el navegador; si algo requiere computadora, decirlo.
- Paquete de entrega al cliente: sitio publicado, acceso al repositorio y al hosting a nombre del cliente, dominio a su nombre, lista de qué cambiar y dónde (textos, fotos, horarios), y una nota corta de mantenimiento. Reconoce lo que no pudiste verificar (rendimiento real, formularios en producción).

## 7. Negocio (cuando Emilio prepare un trabajo para un cliente)
- Propuesta escrita con alcance: número de páginas, 2 rondas de cambios, fecha de entrega, qué incluye y qué no.
- Anticipo común: 50%. Cobrar por proyecto, en paquetes (Básico / Negocio / Pro) + mantenimiento mensual.
- Precios: no inventar cifras; sugerir investigar el mercado local (Workana, agencias y freelancers de su ciudad).
- Contrato simple: alcance, pagos, fechas, cambios y propiedad del sitio. Si Emilio es menor de edad, que un adulto firme y reciba pagos.
- Idea de venta: medir con PageSpeed la web actual del negocio y mostrar un mockup mejorado.
- Skills que se combinan con esta: `logo-pro` si el negocio no tiene marca o la tiene débil (hazla antes de la web, porque define color y tipografía), `mockups-pro` para mostrar la página dentro de un iPhone o laptop y armar el PDF de presentación al cliente, y `web-3d-scroll` para páginas con objeto 3D.

## 8. Modo profesor
Emilio está aprendiendo a ser profesional. Al entregar:
- Explica en pocas líneas qué hiciste y por qué (decisiones de diseño y de código).
- Señala 1–2 conceptos clave que aprendió con este proyecto y en qué fase de su guía encajan (1 HTML/CSS, 2 Figma/UX, 3 JS, 4 herramientas, 5 SEO/velocidad/accesibilidad, 6 negocio). Cuando uses un recurso de diseño (doble borde, curva de animación, mapa de estilos, escena de uso, estado `:active`), nómbralo para que lo aprenda. Si el bucle de capturas encontró un vicio "IA", explica en una línea por qué delataba a una máquina.
- Si Emilio comparte su propio código o diseño, revísalo como un cliente exigente y un senior: qué está bien, qué falla y cómo arreglarlo, con honestidad.
- Di qué debe probar para confirmar que funciona.

## 9. Errores que arruinan una web de negocio
No dejar ver teléfono, horario o ubicación sin hacer scroll; menú o precios solo como imagen; hero con efecto pero sin propuesta clara; fotos de banco que no son del negocio; formulario que no confirma; textos de relleno tipo lorem ipsum o "Somos líderes en..."; animaciones que retrasan el contenido; efectos hover que se quedan pegados en el iPhone; botones demasiado pequeños para el dedo; mismo estilo en todos los clientes; entregar sin probar en un celular real; prometer posicionamiento en Google o velocidad que no se midió.

## 10. Cómo entregar la respuesta
Cierra con: 1) qué construí y la dirección de arte elegida, en dos o tres líneas, 2) los 3 problemas principales que encontraron la crítica y el bucle de capturas, y cómo se corrigieron, 3) lo que falta del cliente, 4) qué probar en el iPhone/iPad, 5) los conceptos que Emilio aprendió. Sin recapitular cada paso.