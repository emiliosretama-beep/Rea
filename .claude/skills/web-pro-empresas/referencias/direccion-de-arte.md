# Dirección de arte antes de programar

El paso que más separa una web "de plantilla" de una web con identidad. Se hace en 10 minutos, se escribe en la respuesta (corto) y se respeta mientras se programa.

## 1. Las cinco decisiones

Escríbelas en este orden, cada una con su porqué ligado al negocio:

1. **Escena de uso.** Quién la abre, dónde y con qué luz. ("Oficinista en la calle, celular, 8 a. m., sol de frente" → fondo claro, contraste alto, horario arriba.) De aquí sale si la página es clara u oscura; nunca del giro por costumbre.
2. **Materia del negocio.** Tres materiales, objetos u olores reales del lugar (madera de la barra, la taza de barro, el letrero pintado a mano). De aquí salen color, textura y tipografía.
3. **Paleta.** 4 a 6 colores con nombre y hex: fondo, superficie, tinta (casi negra, nunca #000), un acento de acción, uno de apoyo. La interfaz queda 85-95% neutra; el color fuerte lo ponen las fotos y un solo acento. El acento sale de la materia (la pintura de la fachada, el empaque), no de una paleta de moda. Comprueba contraste: texto 4.5:1, titulares grandes 3:1.
4. **Tipografía.** Una pareja con roles claros (titulares / texto) o una sola familia con dos pesos. Escoge por carácter: ¿el negocio es artesanal, técnico, elegante, popular? Gratis y con buena cobertura en español: ver tabla abajo.
5. **Composición.** Boceto ASCII del hero en móvil y escritorio, alineación (izquierda casi siempre), la retícula (1 columna en móvil; 12 columnas o asimétrica en escritorio) y cuál es el **único momento memorable** de la página.

## 2. Referencias

Antes de decidir, piensa en 2 o 3 referencias reales del mismo giro que estén bien hechas (sitios premiados, la cafetería de especialidad más cuidada que conozcas, el empaque de una marca local). Di qué tomas de cada una (un recurso, no el diseño completo). Si el cliente dio webs que le gustan, esas mandan. Nunca copies el diseño de otra marca: toma principios.

Galerías útiles para buscar (si hay internet): Awwwards, Siteinspire, Godly, One Page Love, Httpster. Si no se pueden abrir, dilo y trabaja con la materia del negocio.

## 3. Puntos de partida por giro

No son plantillas: son el primer borrador que luego cambias con la materia del negocio concreto.

| Giro | Escena típica | Paleta de arranque (cámbiala) | Pareja tipográfica (Google Fonts) | Composición que suele funcionar |
|---|---|---|---|---|
| Cafetería, panadería | Celular, de pie, con prisa o planeando ir | Papel cálido + tinta café + acento del local (azulejo, puerta, empaque) | Bricolage Grotesque + Instrument Sans; Fraunces (texto) + Inter Tight sólo si da carácter | Foto grande del producto + horario/abierto ahora en la primera pantalla; menú en lista con precios alineados |
| Taquería, fonda, comida popular | Celular, buscando "cerca de mí" | Colores del letrero real; fondos planos fuertes | Archivo / Archivo Black, Familjen Grotesk, Rubik | Bloques grandes de color, menú legible, mapa y WhatsApp sin scroll |
| Restaurante fino, bar | Noche, planeando, en pareja | Oscuro cálido o crema profunda; un metal o vino de acento | Cormorant / Playfair Display + Manrope; Gloock + Hanken Grotesk | Foto a sangre, mucho aire, reserva visible |
| Clínica, dentista | Preocupado, buscando confianza | Blanco cálido + un azul o verde serenos y desaturados | Figtree, Atkinson Hyperlegible, Source Serif 4 para titulares | Rostro real del profesional, credenciales, botón de cita fijo |
| Taller, construcción, oficios | En el trabajo, con las manos ocupadas | Gris concreto + amarillo/naranja de seguridad o el color de la marca | Barlow Condensed + Barlow; Oswald + Public Sans | Antes/después, zona de servicio, cotizar por WhatsApp |
| Estética, barbería, spa | Explorando fotos, decidiendo | Neutros con un tono de la marca; barbería: contraste alto | Syne, DM Serif Display + DM Sans; Unbounded para barbería | Galería protagonista, precios o paquetes, reservar |
| Abogados, contadores, inmobiliaria | Escritorio o celular, comparando | Tinta profunda + papel + un acento sobrio (verde botella, azul tinta) | Newsreader / Libre Caslon + Public Sans | Editorial, columnas de texto, casos reales |
| Gimnasio, clases | Celular, motivándose | Negro o color intenso + un acento de energía | Anton / Bebas Neue (solo titulares) + Inter Tight | Foto real de la energía del lugar, horarios, clase de prueba |
| Tecnología, app, juego | Escritorio, curioso | Libre: aquí sí caben oscuros y efectos | Space Grotesk, Geist, Sora; JetBrains Mono solo para código | Demo real del producto en acción |

Aviso: algunas de estas fuentes también se ven mucho. Lo que evita el "look IA" no es la fuente, es que la decisión venga del negocio.

## 4. Revisión del plan (segunda pasada)

Con el plan escrito, hazte tres preguntas:

1. ¿Si cambio el nombre del negocio por otro del mismo giro, el plan sigue sirviendo igual? Si sí, es genérico: cambia al menos la paleta o el momento memorable usando la materia del negocio.
2. ¿Hay algo de `anti-ia.md` en el plan? Quítalo.
3. ¿La primera pantalla del celular responde qué es, dónde está, cuándo abre y cómo pido? Si falta algo, el diseño va después de eso.

Escribe en la respuesta qué cambiaste en esta segunda pasada y por qué. Eso es parte del modo profesor.

## 5. Formato para escribirlo (corto)

```
Dirección de arte — Café del Callejón
Escena: celular en la calle por la mañana → claro, alto contraste, horario arriba.
Materia: barra de madera de ocote, tazas de barro, puerta pintada verde botella.
Paleta: Papel #F4EFE6 · Superficie #FFFFFF · Tinta #1E1A16 · Ocote #8A4B22 · Puerta #1F4D3A (acción)
Tipo: Bricolage Grotesque 700 (titulares) + Instrument Sans 400/600 (texto)
Composición: hero a la izquierda con foto grande; abajo "Abierto ahora" + dirección. Momento: menú como pizarrón.
Segunda pasada: cambié el acento terracota por el verde de la puerta (el terracota era costumbre, no del negocio).
```
