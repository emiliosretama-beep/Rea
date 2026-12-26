---
tipo: sesion
fecha: 2026-12-23
proyecto: skills
rama: claude/beautiful-ptolemy-whcwyl
---
# 2026-12-23 · Limpieza de instrucciones y skills

Proyecto: [[skills]] (también CLAUDE.md). Pedido desde el chat de videos.

## Qué se hizo
- Diagnóstico de 16 puntos (CLAUDE.md, AGENTS.md, memoria y las 14 skills). Emilio aprobó todo.
- CLAUDE.md: la regla "siempre que diseñes algo visual" pasa a "qué skill usar en
  diseño" (web → web-pro-empresas, logo → logo-pro, mockups → mockups-pro; mapas
  mentales, widgets y HUD no). Se corrigió el nombre de la skill (no existía
  `anthropic-skills:web-pro-empresas`). AGENTS.md solo rige el código de REA. relevo
  al cerrar un trabajo grande, no en cada chat.
- 13 descripciones de skills sin "siempre" ni "aunque no diga", y cada una dice a
  qué otra skill le toca lo que no es suyo. mi-letra no cambió.
- Copia en `.claude/skills/` de las skills de la cuenta (agent-reach-pro se tomó de
  la cuenta porque era más nueva). eragames-dev menciona Tycoon City 3D y Sim Bosque Real.
- Memoria: [[skills]] con los límites entre skills, mi-letra y avisar-era; en
  [[inicio]] se cerró el pendiente "completar skills" y el panel Centro de mando
  quedó marcado como antiguo.

## Pruebas de disparo (`claude -p` aislado, 14 skills, antes vs después)
| Frase | Antes | Después |
|---|---|---|
| mapa mental para la escuela | ninguna | ninguna |
| esquema de la célula | ninguna | ninguna |
| widget de navidad para iPhone | ninguna | ninguna |
| lag en Born to Rally | debug + eragames | debug + eragames (roles definidos) |
| el manejo se siente raro | eragames | eragames |
| botón de pausa en el HUD de Tycoon | eragames | eragames |
| audita Topple-Town | auditoría + eragames (2/2) | solo auditoría (2/2) |
| landing de taquería | web-pro | web-pro |
| prompt para ERA Studio | web-pro | web-pro |
| logo de taquería | logo-pro | logo-pro |
| logo en taza y camiseta | mockups-pro | mockups-pro |
| reel de por qué el cielo es azul | reels-3d + videos-verticales (1/2) | solo reels-3d (2/2) |
| TikTok de Topple-Town | videos-verticales + eragames | solo videos-verticales (2/2) |
| lee un link de Wikipedia | ninguna (con WebFetch) | ninguna |
| qué opina la gente en Reddit | agent-reach | agent-reach |
| "en qué nos metemos para vender" | radar + agent-reach (1/2) | solo radar (2/2) |
| 15% de 340 | ninguna | ninguna |
| guarda la sesión | relevo | relevo |

Ojo: con la regla vieja el mapa mental no cargaba web-pro-empresas en esta prueba;
el riesgo era más de instrucciones que de disparo.

## Decisiones
- Lag y bugs en juegos: manda debug-sistematico y eragames-dev da el contexto
  (es normal que carguen las dos).
- Las skills del repo (avisar-era, relevo, reels-explicativos-3d, skills-scout) no van a la cuenta.

## Quedó pendiente
- [ ] Emilio: subir a su cuenta los 9 paquetes (eragames-dev, debug-sistematico,
  auditoria-videojuego, logo-pro, mockups-pro, radar-oportunidades-ia,
  videos-verticales-ia, agent-reach-pro, web-pro-empresas v2).
- [ ] ❓ Confirmar si se archiva el panel Centro de mando viejo.
- [ ] Fusionar esta rama a `master` (sigue pendiente de antes).

## Siguiente paso (para el próximo chat)
> Prompt listo para pegar:
> "Ya subí las skills nuevas a mi cuenta. Revisa con `ls /root/.claude/plugins/synced/*/`
> que las descripciones de eragames-dev, debug-sistematico y web-pro-empresas coincidan con
> las de `.claude/skills/` en la rama claude/beautiful-ptolemy-whcwyl, y dime si falta alguna."

Volver a [[sesiones/index|Sesiones]].
