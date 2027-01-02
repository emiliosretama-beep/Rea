# «Con los ojos cerrados»

Idea escogida por Emilio el 2/1/2027, después de pedir «más ideas 10/10». «Haz el de los ojos cerrados; recuerda que nosotros hacemos los videos más cinematográficos posibles para que se vea muy bonito.»

**La honestidad del video:** nadie corrió de verdad con los ojos tapados, así que el video no lo dice. El que cierra los ojos es quien lo ve. El intento real de Emilio (pantalla del iPhone y él con los ojos tapados) sería la segunda parte.

## Cómo funciona

- **Una sola carrera continua** en Kakia (Grecia), otoño, paisaje Cálido, de los metros 131 a 765, con el Lince R1 en la Gravazul 13 (`LIBS='{"lince":4}'`). La pintura de serie del Lince se parece a una marca real: no usarla.
- Todas las tomas arrancan en el metro 130 y solo graban su pedazo (`desde:`): el cuadro n de cada una es el mismo instante. Comprobado: 0 metros de diferencia.
- **Ojos cerrados:** la luz de la cabina, borrosa y roja, a través de los párpados; la carretera dibujada con las orillas reales del juego (`bordes.json`) y la cámara de cada cuadro. Empieza desde el asiento y da la vuelta hasta la cámara de la toma que sigue: al abrir los ojos, la línea cae exacta sobre el camino.
- **Copiloto:** la voz que trae el juego, con su casco y sus propios tiempos (`corrida_copi.cjs`). No gasta cupo de Gemini.
- Se descartó Gales (`cwm`): se ve más plano y se cuelan casas.

## Rehacerlo (`promo/semana/`, carpeta `wojos`)

1. `traza_pro.cjs kakia lince otono 100 800` → `pro_ojos/k2.json`.
2. `corrida_copi.cjs <W>/toma.json <W>/run` (frases, metros por cuadro y WAV del copiloto) y `bordes.cjs`.
3. `cine.cjs` con `LISTA=./lista_ojos.cjs`: z, f, d, c, cabA, b, e, bb a escala 2; `cabR` a escala 1.
4. `textos_ojos.py` y `textos.cjs`; `monta_ojos.py` (usa `ojos_base.py` y `plan_ojos.json`).
5. `plan_sonido_ojos.py`; `VOZ=-8.5 BAJA=.3 HUECO=.5 HUECO_HZ=900,5000 SUAVE=.3 MOTOR=-10 EFECTOS=efectos_ojos.py sonido_lanza.py`.
- Crédito en el post por la cabina: «Sonido de cabina: efksound (CC BY 3.0)».

## Versión 1 (2/1/2027)

`ojos-cerrados-v1.mp4`, 28.2 s (847 cuadros), 1080x1920, −14.2 LUFS, sin congelados, 0 golpes. El motor baja 4.4 LU cuando habla el copiloto y la voz queda 6.7 LU arriba. El reconocedor entiende las notas (escribe «porquilla» por «horquilla»; sale escrita en pantalla).
- Dice «grábate **jugando**» a propósito: que nadie lo entienda como manejar de verdad con los ojos tapados.
- En la primera horquilla hay un árbol entre la cámara y el carro desde el segundo 5.9 de la carrera: por eso se corta ahí a la toma de atrás. En el cierre se colaba una casita a la derecha: `zoom` en `plan_ojos.json`.
- `monta_ojos.py --parte 19` rehace solo el final.
- ⏳ Falta que Emilio la apruebe y, si quiere, su intento real.

**2/1/2027: a Emilio no le gustó la versión 1** («No me gustó»). Todavía no dice por qué. Lo que se ve al revisarla: 10 de los 28 segundos son pantalla roja sin carro, casi no hay música y los cortes frenan la acción. No rehacerla ni publicarla hasta que diga qué falló.
