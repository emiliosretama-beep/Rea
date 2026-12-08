# Instrucciones de Emilio para este repositorio

Las instrucciones de desarrollo están en `AGENTS.md`; ERA Studio, el
constructor de webs de Emilio, está en `rea-lovable/` (ver su README).

## Diseño

Siempre que diseñes algo visual (web, landing, interfaz, rediseño, plantilla,
propuesta para un cliente), carga primero la skill
`anthropic-skills:web-pro-empresas` y sigue su proceso. Esto incluye los
prompts que Emilio pegará en ERA Studio y los cambios de diseño de la propia
ERA Studio.

## ERA Studio

Emilio la usa sobre todo en iPhone y iPad: prueba cada cambio de interfaz en
pantalla táctil y a 360 px de ancho.

## Videos

- Antes de producir, pregúntale **siempre** qué estilo de animación quiere; no
  lo elijas tú. Puede mezclar varios.
- Prepara el contenedor con `bash videos/setup.sh`.
- Voz en español: reutiliza `tts_es.py` y `align_es.py` de
  `videos/lecciones/plantilla/` (las herramientas del kit vienen en inglés).
- Si manda una lección de un curso (p. ej. academy.claude.com), sigue
  `videos/lecciones/README.md`.
