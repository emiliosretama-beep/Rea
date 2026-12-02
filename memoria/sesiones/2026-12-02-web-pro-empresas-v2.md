---
tipo: sesion
fecha: 2026-12-02
proyecto: skills
rama: claude/beautiful-ptolemy-whcwyl
---
# 2026-12-02 · web-pro-empresas v2

Proyecto: [[skills]] (la skill se usa en [[era-studio]] y en webs de clientes)

## Qué se hizo
- Revisadas con skills-scout las 3 skills del TikTok, en sus repos originales: emilkowalski/skill (MIT), pbakaus/impeccable (Apache-2.0) y leonxlnx/taste-skill (MIT).
- No se instaló ninguna. Ideas reescritas en español dentro de la skill:
  `referencias/anti-ia.md`, `referencias/pulido-tactil.md`, `referencias/direccion-de-arte.md`, `scripts/revisar.js` (capturas 360/768/1440 + revisión automática) y `FUENTES.md` (créditos y licencias).
- SKILL.md: pasos 3.3 (dirección de arte), 3.5, 3.6 y 5 ampliados, y 5.2 nuevo (bucle con Playwright). No se borró ninguna sección.
- Prueba: landing de una cafetería ficticia antes y después. Informe del script: 9 señales de IA antes y 0 después.
- Copia de la skill en `.claude/skills/web-pro-empresas/`.

## Decisiones
- Impeccable y Taste quedan en amarillo: al instalarlos registran hooks que ejecutan programas propios. Solo se tomaron ideas.
- Se suavizaron dos reglas de la v1 (tarjetas de doble borde y botón píldora con flecha): ahora dependen de la dirección de arte.

## Quedó pendiente
- [ ] Emilio: subir `web-pro-empresas.skill` a su cuenta para reemplazar la v1.
- [ ] ❓ por confirmar: auditorías de skills.sh (no se pudo abrir desde la nube) y la cifra de "247 webs premiadas" de Taste (no aparece en su repo).
- [ ] Probar la skill con fotos reales de un cliente (desde la nube no cargan Unsplash ni Pexels).

## Siguiente paso (para el próximo chat)
> Prompt listo para pegar:
> "Usa la skill web-pro-empresas v2 (copia en .claude/skills/web-pro-empresas de la rama claude/beautiful-ptolemy-whcwyl) para hacer la landing de [cliente real] con sus fotos. Sigue el paso 3.3 de dirección de arte y el bucle 5.2 con scripts/revisar.js, y mándame capturas a 360 y 1440."

Volver a [[sesiones/index|Sesiones]].
