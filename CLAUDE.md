# Instrucciones de Emilio para este repositorio

Este repo contiene REA (copia de morluto/rea) y, en `rea-lovable/`, ERA Studio,
el constructor de webs de Emilio. `AGENTS.md` trae las reglas de los autores de
REA (en inglés) y solo rige el código de REA (`src/`, `native/`, `bridge/`,
`docs/`...). Para ERA Studio, ERA, los juegos y `memoria/` mandan estas reglas.

## Qué skill usar en diseño

- Webs y landings para negocios, rediseños, plantillas o prompts para ERA
  Studio y cambios de diseño en la propia ERA Studio → `web-pro-empresas`.
- Logos e identidad visual → `logo-pro`. Mockups y presentaciones con
  mockups → `mockups-pro`.
- Lo demás visual (esquemas, mapas mentales, widgets, el HUD de un juego,
  gráficas) no usa `web-pro-empresas`.
- En cambios pequeños sigue solo los pasos de la skill que apliquen; el proceso
  completo es para webs nuevas o rediseños.

## ERA Studio

- La marca es **ERA Studio** (no "Rea"): logo del sol que forma una E,
  naranja ERA `#f04e23` y azul noche. La carpeta se sigue llamando
  `rea-lovable` y la clave de localStorage `rea-studio:projects`; no las
  cambies sin migrar los datos guardados.
- La versión online se publica en
  <https://claude.ai/artifact/Rmc1e7R2W8YoAvtNt3BGR7> y se genera con
  `npm run build:online` desde `rea-lovable/public/`. Edita siempre los
  archivos de `public/`, nunca `online/rea-studio.html` a mano.
- Emilio usa sobre todo iPhone y iPad: prueba cada cambio de interfaz en
  pantalla táctil y a 360 px de ancho.

## Videos (sesiones de video)

- Emilio pasa el guion. Antes de producir, pregúntale **siempre** qué estilo
  de animación quiere (no lo elijas tú): `/stick-figure`, `/zach-d-films`,
  `/map-route`, `/graph`, `/breakdown`, `/minimalistic-graphics`,
  `/low-poly`, `/minecraft`, `/kurzgesagt`, `/dan-koe`, o videos con
  Remotion/IA (skill `videos-verticales-ia`). Puede mezclar varios.
- Las skills vienen de <https://github.com/artemnovitckii/claude-animation-skills>.
  El contenedor es efímero: en cada sesión nueva hay que clonarlo en
  `/home/user/artemnovitckii/claude-animation-skills`, enlazar `skills/*` en
  `~/.claude/skills/`, `npm install` en `kit/` y luego
  `npm install playwright@1.63.0` (coincide con el Chromium de `/opt/pw-browsers`;
  no correr `playwright install`). Para voz: `kit/setup.sh --voice` sin el
  paso de Playwright (crea `kit/.venv` y baja ~1 GB de modelos).
- Voz: Kokoro (thewh1teagle/kokoro-onnx). En español usa `lang="es"` y las
  voces `ef_dora`, `em_alex` o `em_santa` (`tts_kokoro.py` viene fijo en
  inglés). El alineador Parakeet es inglés: usa sus tiempos pero el texto del
  guion para los subtítulos.

## Videos de lecciones (horizontales, para estudiar)

- Cuando Emilio mande una lección de un curso (p. ej. un link de
  academy.claude.com), sigue `videos/lecciones/README.md`: corre primero
  `bash videos/setup.sh`, copia `videos/lecciones/plantilla/` (motor 1920x1080
  con la Lección 1 de Claude 101 como ejemplo) y produce un video de ≈4 min.

## Videos de Born to Rally

- Antes de nada, lee `videos/rally-update/EMPIEZA-AQUI.md`: arranque, gustos de
  Emilio, voz oficial, pendientes y calendario.
- Voz oficial en español: Gemini TTS `es-es-concierge-4`
  (`promo/semana/gemini_voz.py`). Mándale el audio completo y espera su sí
  antes de renderizar.
- Los efectos y la canción son de Mixkit: se bajan con `promo/prepara.sh` y no
  se suben al repositorio.

## ERA, el asistente (antes Jarvis)

- La app de chat, voz, tareas, centro de mando y modo escritorio se llama
  **ERA** (antes Jarvis). Definitiva: <https://claude.ai/artifact/4GyWYdNgpvJHMSHF59nhor>;
  pruebas: <https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9> (ERA DEV).
- La carpeta sigue siendo `jarvis/`, las claves `jarvis:…` y los datos
  `data/users/<id>/jarvis/`: no los cambies sin migrar lo guardado.
- Los cambios van primero a DEV (`online/jarvis-dev.html`) y a la definitiva
  (`online/jarvis.html`) solo cuando Emilio lo pide.
- **Avisos a ERA**: al terminar una tarea que Emilio pidió, al dejar algo listo
  para revisar, al detenerte a esperar una decisión suya o si algo falla sin
  remedio, usa la skill `avisar-era`. Un aviso por tarea; en respuestas
  rápidas, no.

## Memoria (`memoria/`)

- **Al empezar un chat**: lee `memoria/inicio.md` y la nota del proyecto en
  cuestión (`memoria/proyectos/<proyecto>.md`). Si el tema no es de ningún
  proyecto, basta con `inicio.md`.
- **Al cerrar un trabajo grande** (modo bucle) o cuando Emilio diga "guarda la
  sesión", "relevo" o "qué quedó pendiente": usa la skill `relevo`. Actualiza
  la nota del proyecto y añade una entrada en `memoria/sesiones/`. En preguntas
  rápidas no hace falta.
- No inventes: lo que no sepas, escríbelo `❓ por confirmar` y pregúntalo.

## Trabajos pesados: modo bucle

Cuando Emilio da instrucciones para un trabajo grande (un juego, una función
con varios archivos, un video, una web, una investigación larga), trabaja en
bucle hasta terminarlo de verdad:

1. Antes de empezar, escribe la lista de "terminado" con criterios que se
   puedan comprobar (pruebas, capturas a 360 px y en táctil, consola sin
   errores, el MP4 se reproduce...). Lo que se pueda medir lleva una meta con
   número y cómo se mide (por ejemplo, "60 FPS en Bosque con calidad Media en
   el iPhone de Emilio").
2. Bucle: un paso pequeño → compruébalo de verdad (ejecuta, prueba, mira la
   captura) → corrige → repite. No avances con algo roto.
3. Punto de control: commit en la rama correcta cada vez que algo funcione.
4. No digas "listo" sin evidencia: cada criterio se marca solo con su prueba.
5. Si el mismo problema falla 3 veces con enfoques distintos, para, explica
   qué intentaste y pregunta. Nada de bucles infinitos.
6. Pregunta solo lo que le toca decidir a Emilio; lo demás, resuélvelo y sigue.
7. Antes de publicar un trabajo grande o pasarlo a la versión estable, que lo
   revise un solo chat o subagente que no lo haya programado: recibe los
   criterios y el resultado, e intenta romperlo. En cambios chicos no hace falta.
8. Al final, entrega la lista con ✅/❌ y su evidencia, y qué debe probar él en
   su iPhone o iPad. Lo que solo se pueda medir ahí va como ⏳ pendiente de que
   él lo pruebe, no como cumplido.
9. Al cerrar, escribe en 1 a 3 líneas qué información habría permitido hacerlo
   bien a la primera; si sirve para la próxima vez, guárdala en la nota del
   proyecto (skill `relevo`).
10. `/loop` (repetir algo cada cierto tiempo) solo si Emilio lo pide para
    vigilar algo; no es para esto.
