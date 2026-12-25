---
name: relevo
description: "Cierre y relevo de sesión: resume lo que se hizo en el chat dentro de la memoria del repo (`memoria/`, compatible con Obsidian), actualiza la nota del proyecto y deja el siguiente paso listo para pegar en el próximo chat. Úsala cuando Emilio diga \"guarda la sesión\", \"relevo\", \"cierra la sesión\", \"qué quedó pendiente\", \"deja todo listo para el próximo chat\" o \"apunta esto en la memoria\", y al cerrar un trabajo grande hecho en modo bucle. En respuestas rápidas no hace falta."
---

# Relevo (session handoff)

Emilio trabaja desde iPhone/iPad con un chat por tarea. Cada chat nuevo empieza sin
recuerdos: lo único que pasa de uno a otro es lo que quede escrito en `memoria/` y en
git. Esta skill deja ese relevo bien hecho.

## Si pregunta "qué quedó pendiente" (solo leer)
1. Lee `memoria/inicio.md`, la nota del proyecto y las 3 entradas más nuevas de
   `memoria/sesiones/index.md`.
2. Responde en una lista corta: pendientes por proyecto y el siguiente paso de cada uno.
   No escribas nada salvo que lo pida.

## Si dice "guarda la sesión" o "relevo" (escribir)
1. **Reúne los hechos de este chat**: qué se hizo (archivos, commits con `git log`),
   decisiones tomadas, qué falló o no se probó, qué quedó a medias. Solo hechos
   comprobados; lo dudoso se marca `❓ por confirmar`.
2. **Identifica el proyecto** (nota en `memoria/proyectos/`). Si no existe y es un
   proyecto nuevo, créala con las secciones: Qué es · Estado · Links · Siguiente paso ·
   Decisiones tomadas · Historial, y enlázala en `memoria/inicio.md`.
3. **Actualiza la nota del proyecto**:
   - `Estado` y `Siguiente paso` reemplazan lo anterior (no se acumulan).
   - `Decisiones tomadas` e `Historial` se añaden (no se borra lo anterior).
   - Si fue un trabajo en modo bucle, añade en `Historial` qué faltó saber para
     hacerlo bien a la primera (1 a 3 líneas), solo si sirve para la próxima vez.
   - Cambia `actualizado:` en el encabezado a la fecha de hoy.
4. **Crea la entrada de sesión** `memoria/sesiones/AAAA-MM-DD-tema-corto.md` copiando
   `memoria/sesiones/_plantilla-sesion.md`. Enlaza el proyecto con `[[nota]]`. El
   "Siguiente paso" lleva un **prompt listo para pegar** en el próximo chat, concreto
   (qué archivo, qué probar, qué rama).
5. **Añádela arriba** en `memoria/sesiones/index.md`.
6. Si cambió el estado de un proyecto, actualiza la tabla de `memoria/inicio.md`.
7. **Commit y push** a la rama del chat: `git add memoria && git commit -m "memoria: relevo <tema>"`.
   Si no hay permiso para hacer push, dilo.
8. **Responde a Emilio** con 3 cosas: qué quedó guardado (rutas), el siguiente paso y
   el prompt para el próximo chat en un bloque fácil de copiar.

## Reglas
- Español, frases cortas; las notas se leen en el celular.
- Enlaces Obsidian `[[nombre]]` sin la extensión `.md`; nunca enlaces a notas que no existen.
- Nada de secretos, claves ni datos personales de clientes (el repo está en GitHub).
- Si el panel Centro de mando tiene datos más nuevos que la nota (Emilio los editó
  desde el iPhone), pregúntale cuál vale antes de sobrescribir. Si tienes la
  herramienta `ArtifactData`, puedes leerlos de la colección `proyectos` del panel
  (URL en `memoria/inicio.md`).
