# Fuentes y licencias

Esta skill es de Emilio. La versión 2 (diciembre de 2026) toma ideas de tres skills públicas. No se instaló ninguna, no se copió código ni scripts de ellas y los textos están reescritos en español con palabras propias y adaptados a negocios locales de México y a pantallas táctiles. Lo único casi literal son tres valores de curvas `cubic-bezier` y la tabla de duraciones, que son datos técnicos.

| Fuente | Repositorio original (revisado el 2 dic 2026) | Licencia | Qué se tomó (reescrito) |
|---|---|---|---|
| Skills de Emil Kowalski | github.com/emilkowalski/skill (commit cdc447a) | MIT, © 2026 Emil Kowalski | Marco de decisión de animaciones (frecuencia, propósito, curva, duración), curvas `ease-out` fuertes, `scale(0.97)` al presionar, no animar desde `scale(0)`, hover protegido con `@media (hover:hover)`, superficies de detalle (tabular-nums, interletrado de titulares, 65ch) → `referencias/pulido-tactil.md` |
| Impeccable, de Paul Bakaus | github.com/pbakaus/impeccable (commit f278481) | Apache-2.0 | Idea del "piso de oficio": verificar contraste, sombras con desplazamiento, espaciado y estados en el render real; lista de defaults a rechazar (etiquetas sobre títulos, tarjetas iguales, texto con degradado, barra lateral de color, emoji como iconos, superficies del navegador sin diseñar, claro/oscuro por escena y no por giro) → `referencias/anti-ia.md` y `pulido-tactil.md` |
| Taste Skill, de Leon Lin (leonxlnx) | github.com/leonxlnx/taste-skill (commit 952435f) | MIT, © 2026 Leonxlnx | La clase de negocio decide todo; interfaz 90-95% neutra con un solo acento sacado del cliente; señales de texto escrito por máquina (tira de cifras, detalles inventados, voz "de la casa", plantilla de sección, testimonios pulidos) → `referencias/anti-ia.md` y `direccion-de-arte.md` |

Cambios respecto a las fuentes (requisito de Apache-2.0, sección 4b): todo el contenido tomado de Impeccable fue resumido, traducido al español y reorganizado; no se incluye ningún archivo de Impeccable.

Avisos de licencia MIT (se incluyen por cortesía aunque solo se usan ideas):

> Copyright (c) 2026 Emil Kowalski. Copyright (c) 2026 Leonxlnx. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

## Revisión de seguridad (skills-scout, 2 dic 2026)

- **emilkowalski/skill**: amarillo-verde. Solo Markdown, sin scripts ni hooks. El README apunta a `emilkowalski/skills` (posible cambio de nombre del repo).
- **pbakaus/impeccable**: amarillo. Contenido legítimo, pero al instalarse como plugin registra hooks (`SessionStart`, `PostToolUse` en cada edición y `Stop`) que ejecutan su propio programa, y trae scripts y binarios. Por eso no se instaló.
- **leonxlnx/taste-skill**: amarillo. Declara un hook `Stop` que ejecuta `scripts/gate.mjs` con Node (hasta 600 s) y trae scripts que consultan servicios externos (por ejemplo Overpass para mapas). Su regla de no mostrar teléfonos reales choca con negocios reales. Por eso no se instaló.
- No se pudieron consultar las auditorías de skills.sh (el dominio no es accesible desde la nube de esta sesión). Tampoco se pudo confirmar la cifra de "247 webs premiadas" atribuida a Taste: no aparece en su repositorio.
