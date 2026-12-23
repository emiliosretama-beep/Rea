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
