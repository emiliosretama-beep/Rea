# Oficina de agentes

Oficina 3D donde cada sesión y subagente de Claude es un trabajador animado.
Página privada: <https://claude.ai/artifact/5k2tRmai9kgC1vETttswUM>
(artifact `2666b30f-6474-4450-b296-3bec570444aa`). Se edita `index.html` y se
vuelve a publicar en el mismo artifact.

## De dónde salen los datos

La página solo lee su base privada (reglas: solo el dueño lee y escribe). La
llena la sesión "Recepcionista de la oficina" (Haiku), con `db_write`:

- `agentes/<id de sesión>` o `agentes/<id de sesión>~<slug del subagente>`
  - `nombre`: título completo; `corto`: 2 o 3 palabras para la placa
  - `estado`: `trabajando` | `esperando` (bloqueada, necesita a Emilio) | `terminado`
  - `haciendo`: una frase en español de qué hace, qué necesita o qué entregó
  - `modelo` (opcional), `jefe` (id de la sesión madre, solo subagentes)
  - `actividad`: hora ISO del último movimiento; `url`: `https://claude.ai/code/<id>`
- `oficina/estado`: `{ actualizado: hora ISO }`, se escribe al final.

La tarea programada "Reporte de la oficina" despierta a la recepcionista cada
hora. La página también la dispara sola al abrirse y cada 10 minutos mientras
está a la vista, si el último reporte ya tiene 10 minutos; "Pedir reporte" la
dispara al momento.

Lugares: 8 escritorios, 7 en la fila y 8 de descanso; los demás salen solo en
la lista "Equipo".

## Copia en un solo archivo

`hacer-archivo.py` genera un `.html` que abre con doble clic en navegadores
viejos (la Mac de Emilio no abre el artifact). Lleva los datos adentro, así que
es una foto fija y no se sube al repositorio.
