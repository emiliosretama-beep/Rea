# Promo vertical

Todo sale de `guion.json`: frases, tomas, textos, golpes de música y efectos.

```bash
PY=/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python
export NODE_PATH=/home/user/artemnovitckii/claude-animation-skills/kit/node_modules
$PY -m pip install opencv-python-headless pyloudnorm   # una vez
$PY voz.py $W          # voz y tiempo de cada palabra
node textos.cjs $W     # rótulos
$PY audio.py $W        # música, efectos y mezcla (mezcla.wav y solo_voz_efectos.wav)
$PY render.py $W <carpeta_con_las_tomas>            # unos 5 min
$PY render.py $W <carpeta> --cuadros 1.2,4.0,13.2   # solo una hoja de cuadros
```

Un pulso son 0.4 s (150 bpm, 12 cuadros): los tiempos de `tomas` y `golpes` van
en múltiplos de 0.4 para que los cortes caigan en la música.
Las fuentes son Saira Condensed (licencia SIL OFL), las mismas del juego.
