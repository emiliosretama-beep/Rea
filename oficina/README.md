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

Es un edificio con un piso por área: PB Recepción (los que esperan, 7 lugares),
1 Código, 2 Diseño, 3 Video, 4 Lectura, 5 Pruebas (4 escritorios y 2 lugares de
descanso cada uno) y Azotea (8 lugares de descanso). `areaDe()` elige el piso
por palabras de `haciendo` y `nombre`; el campo opcional `area` (`codigo`,
`diseno`, `video`, `lectura`, `pruebas`) manda sobre eso. Quien no cabe sigue en
la lista Equipo.

## Copia para la Mac

`hacer-archivo.py` genera un `.html` que abre con doble clic en navegadores
viejos (la Mac de Emilio no abre el artifact). Baja `mac.txt` de esta rama cada
3 minutos. No borrar la rama `claude/clever-bohr-cr8oh7`: el archivo lee de ahí.

- `cerrar.cjs` cifra el reporte (nacl.box, llave efímera) con `llave-publica.txt`
  y escribe `mac.txt`. Lo corre la recepcionista en cada reporte.
- La llave privada solo está dentro del `.html` de Emilio. Ni ella ni el `.html`
  se suben al repositorio. Si se pierde: par de llaves nuevo y archivo nuevo.
- `nacl.min.cjs` es tweetnacl 1.0.3 (dominio público).

### App de Mac

`mac/hacer-app.py` mete ese `.html` en "Oficina de agentes.app" (Intel, macOS
10.13+): `mac/main.c` abre una ventana nativa con WKWebView. No va firmada, así
que la primera vez se abre con clic derecho → Abrir. Tampoco se sube al
repositorio, porque lleva la llave. No se ha podido ejecutar desde Linux: se
prueba en la Mac de Emilio.
