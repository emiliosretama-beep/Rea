---
tipo: sesion
fecha: 2026-12-02
proyecto: agentic-os
rama: claude/beautiful-ptolemy-whcwyl
---
# 2026-12-02 · Agentic OS (memoria, relevo y panel)

Proyectos tocados: todos (notas creadas). Ver [[inicio]].

## Qué se hizo
- Carpeta `memoria/` compatible con Obsidian: [[inicio]], [[como-funciona]], [[skills]],
  una nota por proyecto, plantillas de idea, cliente y sesión.
- Regla en `CLAUDE.md`: leer la memoria al empezar y usar `relevo` al terminar.
- Skill `relevo` en `.claude/skills/relevo/SKILL.md`.
- Panel Centro de mando publicado: <https://claude.ai/artifact/TopPoZ65n6zvPYW8LdCuBN>
  (código en `centro-de-mando/`). Proyectos cargados en su base de datos; ideas vacías.
- Datos sacados de otras ramas del repo: [[tycoon-city-3d]], [[era-factory]],
  [[eragames-web]], [[lecciones-claude-101]] y 8 skills que viven en ramas.

- **Jarvis integrado** (segunda parte del chat): se fusionó `jarvis-v1` y Jarvis
  absorbió el centro de mando (panel Mando, 3 herramientas y 5 marcadores
  nuevos, Worker incluido). Publicado como Jarvis DEV:
  <https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9>, con los 11 proyectos
  copiados del panel. Pruebas: 39 unitarias, 8 del Worker, 3 del sitio y 17 de
  navegador, todas en verde. Ver [[jarvis]].

- **Logo oficial de ERA** (el que mandó Emilio) en el Centro de mando y en
  Jarvis DEV, sobre placa blanca porque su R azul no se ve sobre la noche. Ver [[marca]].
- **Modo escritorio, fase A** en Jarvis DEV (pedido desde el chat de videos y
  confirmado aquí): páginas deslizables, editor, reloj, temporizador de enfoque
  compartido, foco del día, pantalla encendida (Wake Lock) y guía. Pruebas: 44
  unitarias, 9 Worker, 3 sitio, 20 navegador.

- **Definitiva publicada y renombrada a ERA** (pedido de Emilio): la app
  estable (antes Jarvis v1) ahora es ERA con Mando y modo escritorio; se
  copiaron los 11 proyectos a su base. Se comprobó antes que la versión
  publicada era idéntica a la rama `jarvis-v1` (nada que se perdiera).

## Decisiones
- Nada inventado: lo desconocido va como `❓ por confirmar`.
- El panel guarda proyectos e ideas en su base de datos (editable desde el iPhone);
  las skills y accesos están fijos en el HTML. Solo el dueño y los editores escriben.
- La memoria es la fuente de verdad; el panel se sincroniza a mano con `relevo`.

- Jarvis absorbe el panel; el Centro de mando suelto queda como respaldo hasta
  aprobar Jarvis DEV.

## Quedó pendiente
- [ ] Emilio: probar ERA (definitiva) en iPhone y en un iPad de pie.
- [ ] ¿Palabra de activación «Oye ERA» para la versión manos libres?
- [ ] Modo escritorio fase B (notas a mano, pendientes por proyecto) y fase C
      (botón Claude y enlaces a Claude Code, verificados en el iPhone).
- [ ] Probar en Safari real: Wake Lock, sonido del temporizador y deslizar páginas.
- [ ] Fusionar la rama a `master` (si no, los chats nuevos no ven `memoria/`).
- [ ] Emilio: estado real y siguiente paso de cada juego; ¿44meterfrontage = FRENTE 44?;
      ¿<https://eragames.itch.io> es su perfil?
- [ ] Tras fusionar, cambiar el acceso "Memoria en GitHub" del panel a `master`.
- [ ] Probar el panel en iPhone e iPad reales (solo se probó en Chromium a 360 px y 1200 px).
- [ ] Probar Obsidian + Working Copy con este repo (pesa bastante: tiene todo REA).

## Siguiente paso (para el próximo chat)
> "Lee memoria/inicio.md. Te paso el estado real de mis juegos: [Born to Rally: …,
> Born to Skate: …, Topple-Town: …, 44meterfrontage: …]. Actualiza las notas y el
> panel Centro de mando, y abre el PR para fusionar la memoria a master."

Volver a [[sesiones/index|Sesiones]].
