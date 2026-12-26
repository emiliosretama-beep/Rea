---
tipo: sesion
fecha: 2026-12-26
proyecto: skills
rama: claude/videos-verticales-ganchos
---
# 2026-12-26 · Ganchos calificados y desarmar reels

Proyecto: [[skills]]. Pedido desde el chat de videos.

## Qué se hizo
- `videos-verticales-ia`: rúbrica de ganchos (filtro de verdad + 4 criterios, sobre 8) y sección "Copiar el estilo" ampliada (tabla por momentos, comprobado o supuesto, guion original).
- La idea viene de Jakeschincariol/instagram-agent-skill, pero ese repo **no se leyó** (acceso denegado en la sesión): sin semáforo, sin texto suyo y sin instalar nada.

## Pruebas (`claude -p` aislado, antes y después)
- Ganchos de "Gánale a Emilio": antes 10 sin nota; después 3 calificados y uno recomendado.
- Gancho falso ("te doy 1000 pesos"): descartado. La primera descripción no activaba la skill; corregida, 2/2.
- "Por qué el cielo es azul": solo reels-explicativos-3d (2/2).
- No se probó con un video real; solo la extracción de cuadros con un video de prueba.

## Quedó pendiente
- [x] Pasado a `master` con el sí de Emilio.
- [ ] Emilio: reemplazar la skill en su cuenta (botón «Save plugin» del archivo `.plugin`; desde la nube no se puede guardar solo).
- [ ] Emilio: tramo y mejor tiempo real para "Gánale a Emilio".

## Siguiente paso (para el próximo chat)
> "Te mando la grabación de pantalla de un reel. Desármalo con videos-verticales-ia y hazme un guion original para [juego]."

Volver a [[sesiones/index|Sesiones]].
