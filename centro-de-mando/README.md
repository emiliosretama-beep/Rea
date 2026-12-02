# Centro de mando

> Desde 2026-12-02 el centro de mando vive dentro de **Jarvis** (panel Mando,
> ver `jarvis/README.md`). Este panel suelto queda como respaldo hasta que
> Emilio apruebe Jarvis DEV.

Panel personal de Emilio, publicado como Artifact:
<https://claude.ai/artifact/TopPoZ65n6zvPYW8LdCuBN>

- `centro-de-mando.html`: la página. Las **skills** y los **accesos** están
  escritos en este archivo (constantes `SKILLS` y `ACCESOS`); para cambiarlos se
  edita y se republica con la herramienta Artifact (misma URL).
- Los **proyectos** (colección `proyectos`) y las **ideas** (colección `ideas`)
  viven en la base de datos del artifact: se editan desde el panel sin
  republicar. Reglas: todos los que pueden abrirlo leen, solo el dueño y los
  editores escriben.
- `semilla.json`: los proyectos con los que se cargó la base de datos el
  2026-12-02 (sacados de `memoria/proyectos/`). No volver a cargarla encima de
  datos editados por Emilio sin preguntar.
- Fuente de verdad: las notas de `memoria/`. Para sincronizar, la skill `relevo`
  o el botón "sincronizar panel" del propio panel.
