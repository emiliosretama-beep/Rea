# Instrucciones de Emilio para este repositorio

Este repo contiene REA (copia de morluto/rea) y, en `rea-lovable/`, ERA Studio,
el constructor de webs de Emilio. Sus instrucciones de desarrollo están en
`AGENTS.md`; aquí van las reglas propias de Emilio, que se suman a esas.

## Diseño: usar siempre la skill `web-pro-empresas`

Siempre que diseñes o construyas algo visual (una página web, una landing, una
interfaz, un rediseño, una plantilla o una propuesta para un cliente), carga
primero la skill `anthropic-skills:web-pro-empresas` y sigue su proceso
completo: descubrimiento, elección de herramienta, diseño mobile-first, código,
checklist de calidad, publicación, negocio y modo profesor.

Esto incluye diseñar páginas para usarlas dentro de ERA Studio (por ejemplo,
escribir el prompt que Emilio pegará en la app) y cambios de diseño en la
propia ERA Studio.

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
  remedio, usa la skill `avisar-era` (un aviso por tarea; nunca en respuestas
  rápidas).

## Memoria (`memoria/`)

- **Al empezar un chat**: lee `memoria/inicio.md` y la nota del proyecto en
  cuestión (`memoria/proyectos/<proyecto>.md`). Si el tema no es de ningún
  proyecto, basta con `inicio.md`.
- **Al terminar** (o cuando Emilio diga "guarda la sesión", "relevo" o "qué
  quedó pendiente"): usa la skill `relevo`. Actualiza la nota del proyecto y
  añade una entrada en `memoria/sesiones/`.
- No inventes: lo que no sepas, escríbelo `❓ por confirmar` y pregúntalo.

## Trabajos pesados: modo bucle

Cuando Emilio da instrucciones para un trabajo grande (un juego, una función
con varios archivos, un video, una web, una investigación larga), trabaja en
bucle hasta terminarlo de verdad:

1. Antes de empezar, escribe la lista de "terminado" con criterios que se
   puedan comprobar (pruebas, capturas a 360 px y en táctil, consola sin
   errores, el MP4 se reproduce...).
2. Bucle: un paso pequeño → compruébalo de verdad (ejecuta, prueba, mira la
   captura) → corrige → repite. No avances con algo roto.
3. Punto de control: commit en la rama correcta cada vez que algo funcione.
4. No digas "listo" sin evidencia: cada criterio se marca solo con su prueba.
5. Si el mismo problema falla 3 veces con enfoques distintos, para, explica
   qué intentaste y pregunta. Nada de bucles infinitos.
6. Pregunta solo lo que le toca decidir a Emilio; lo demás, resuélvelo y sigue.
7. Al final, entrega la lista con ✅/❌ y su evidencia, y qué debe probar él en
   su iPhone o iPad.
8. `/loop` (repetir algo cada cierto tiempo) solo si Emilio lo pide para
   vigilar algo; no es para esto.
