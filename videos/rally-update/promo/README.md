# Promo vertical

Todo sale de `guion.json`: frases, tomas, textos, golpes de música y efectos.

```bash
PY=/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python
export NODE_PATH=/home/user/artemnovitckii/claude-animation-skills/kit/node_modules
$PY -m pip install opencv-python-headless pyloudnorm   # una vez
$PV voz_chatterbox.py .75 .35 $W/frases   # voz actuada (entorno aparte, ver el archivo)
$PY voz.py $W $W/frases                   # la ajusta y saca el tiempo de cada palabra
node textos.cjs $W     # rótulos
$PY sonidos.py $S      # baja los efectos grabados y las canciones
$PY audio.py $W $S --pista $S/musica/Need_for_speed.mp3 140.04 12.02 --efectos   # mezcla.wav
$PY render.py $W <carpeta_con_las_tomas>            # unos 5 min
$PY render.py $W <carpeta> --cuadros 1.2,4.0,13.2   # solo una hoja de cuadros
```

Un pulso son 0.4 s (150 bpm, 12 cuadros): los tiempos de `tomas` y `golpes` van
en múltiplos de 0.4 para que los cortes caigan en la música.
Las fuentes son Saira Condensed (licencia SIL OFL), las mismas del juego.

## Relevo de carros

`relevo/relevo.cjs` graba la horquilla nevada de Montecarlo con cámara de TV fija: conduce
siempre el Titán y solo cambia el carro que se dibuja, así que la pasada es idéntica. Va a 1/120 s
por cuadro para tener cámara lenta real. Para otra curva, otros carros u otro encuadre: `D`, `CAR` y `TV`.

```bash
RALLY=/ruta/al/repo/Rally node relevo/relevo.cjs 2 <carpeta_de_tomas>   # 1080x1920, unos 2 min
node relevo/relevo.cjs .6 <carpeta> hoja                                # solo muestras
```

## Reel de cine (duelo de clásicos)

Orden: `semana/cine.cjs` (tomas en Ultra, con luz propia, profundidad de 16 bits, matrices y datos del motor) → `semana/cine_post.py` (desenfoque de lente)
→ `semana/motor_juego.cjs` (el motor del propio juego en WAV; copiarlo a `sfx/`) → `semana/junta_dos.py` (pantalla partida) → `semana/arma_duelo.py`
→ `textos.cjs` → `audio.py` → `PROF=<tomas> render.py` (movimiento exacto con `cine_mov.py`; unos 5 s por cuadro y proceso).

```bash
cd semana; export LISTA=./lista_duelo.cjs GAME=<index.html> RALLY=<repo del juego>
node cine.cjs 1 $W/h s_pasa,s_frente hoja      # muestras en un minuto
node cine.cjs 2 $W/t2                          # todas las tomas, unos 10 min, en segundo plano
```

- **Árboles con hojas de verdad, sin desenfoque:** `python3 semana/hojas.py <juego.html> <copia.html>` hace una copia del juego solo para grabar (hojas recortadas que dan sombra moteada, corteza, pasto en manojos, grano en el asfalto y muros de piedra; sin gente ni señales). Se graba con `GAME=<copia.html>` y en el JSON de lente cada toma lleva `"real": 1`.
- **No tapar con desenfoque:** a Emilio no le gustó («se ve todo borroso»). `k` 0 en acción, 2 a 5 en detalles y hasta 9 solo para pasar el foco; obturador `.22`. Mirar siempre un cuadro a tamaño real, no solo la hoja en miniatura.
- `CORTA=<json>` ({toma: cuadros}) evita grabar lo que el montaje no usa. Con hojas va a 1 cuadro por segundo entre los cuatro procesos: las 24 tomas tardan unos 20 min.
- El juego baja solo la calidad cuando va lento y entonces no hay profundidad: `cine.cjs` lo bloquea y se detiene si pasa.
- `lag` cerca de .8 deja nítido al coche en las pasadas; con .4 sale borroso.

## Portada para historias (4K)

Toma real del juego con el título detrás del coche. `W=$VIDEOS_TMP/whist`:

```
GAME=<index.html> LISTA=./lista_historia.cjs FPS=24 PAR=1 node cine.cjs 4 $W/f fin hoja     # 45 s; sale fin_2.jpg y fin_2.prof
node titulo_historia.cjs $W/titulo.png                                                      # título y marca (cambia ahí el texto)
python3 portada_historia.py $W/f/fin_2.jpg $W/f/fin_2.prof $W/titulo.png salida.png          # cielo, rayos, polvo, chispas, faros
```

- Hecha el 29/12/2026 y **aprobada por Emilio**: «Se vienen grandes cambios», Súbito Imperio en el salto de `bosque` (m950). El coche y el terreno son del juego; el cielo, el polvo y las chispas se pintan encima.
- Texto entre y 270 y 1700 (de 1920): arriba y abajo tapa la interfaz de Instagram.
- `luz.contra` en `cine.cjs` pone el sol detrás del coche.
