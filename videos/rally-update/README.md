# Video de novedades de Born to Rally (montaje)

Herramienta para armar un video de showcase a partir de clips del juego + narración en inglés (voz Kokoro `am_michael`).

```bash
bash videos/setup.sh                      # una vez por contenedor
cd <carpeta con clips/ y plan.json>
/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python videos/rally-update/montar.py plan.json
```
Salida: `build/<out>.mp4` (1080p) y `build/<out>_720p.mp4`.

`plan.json`: `{"voice":"am_michael","out":"nombre","bpm":126,"scenes":[...]}`. Cada escena:
- `clip` + `ss` o `clips:[{file,ss,t,speed}]` (varias cámaras dentro de una escena)
- `narration` (inglés; la duración de la escena sale de la voz), `min`, `dur`, `zoom`, `transition`
- `overlays`: `title`, `lower` (kicker+text), `badge`, `stat` (big+text), `list` (head+items), `end`; cada uno con `at` y `for` en segundos.
Usa decimales con cero (`0.4`, no `.4`): JSON no acepta `.4`.
Subtítulos quemados automáticos (`"subtitles": false` para quitarlos). Música sintetizada (`--sin-musica` la omite).

## Verificar antes de entregar

```bash
S=~/.claude/skills/ffmpeg-skill/scripts
python3 $S/check.py build/<out>.mp4 --platform youtube   # volumen, picos, formato
python3 $S/look.py build/<out>.mp4 --tiles 4x5 --width 2400   # hoja de cuadros
```

El montaje lo hace `montar.py` (rótulos con estilo propio, varias cámaras por
escena y tiempos sacados de la voz). La skill se usa solo para revisar.

## Vertical (TikTok, Reels, Shorts)

Pon `"vertical": true` en `plan.json`: sale en 1080x1920, con cortes en el
pulso (120 bpm), música desde el segundo 0 y textos dentro de la zona segura.
Rótulo extra: `{"type": "word", "text": "NEW CARS"}` (palabra gigante). `"at": "s1"`
hace aparecer un rótulo cuando empieza la segunda frase de la voz. Si el
material es horizontal, cada clip acepta `"x"` (0 a 1) para elegir el recorte.
El estilo de referencia está en `NOTAS-ESTILO-WRC.md`. El reel actual se arma con `promo/`.
