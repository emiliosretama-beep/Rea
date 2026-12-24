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
