# Videos en español: voz, subtítulos y trucos

Lo aprendido al hacer los 15 estilos en español (diciembre 2026). Los scripts
están en `/home/user/Rea/.claude/skills/videos/scripts/`.

## Voz Kokoro en español
- Voces: `em_alex` (la que usamos), `ef_dora`, `em_santa`. Siempre `lang="es"`.
- `tts_kokoro.py` del repo está fijo en inglés; usa `scripts/tts_es.py [voz] [velocidad]`
  (por defecto `em_alex 1.08`). Lee `script.json` (lista de frases) y escribe
  `audio/vo_kokoro.wav` y `audio/lines.json` (inicio y duración de cada frase).
- Python de la voz: `/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python`.

## Tiempos de las palabras (el alineador Parakeet solo entiende inglés)
`scripts/align_es.py` reparte el tiempo de cada frase entre sus palabras según
su número de letras, a partir de `audio/lines.json`. Es aproximado: los
subtítulos pueden adelantarse o atrasarse un poco dentro de la frase; revisa
con audio.

## stick-figure en español
1. `cp -r $SKILL_DIR/engine/template <carpeta>` y borra `audio/vo_kokoro.wav`.
   **No borres `audio/words_ref.json`**: son los tiempos con los que se
   cronometraron las tomas; `align_es.py` estira las tomas frase por frase
   (mismo número de frases que el original) para que caigan en la voz nueva.
2. Traduce `script.json` frase por frase (mismo número de frases) y
   `captions.json` (`{"veinticinco": "25"}`). Traduce los textos dibujados en
   `web/shots.js` (busca `text(ctx, '…'`).
3. `"$PY" scripts/tts_es.py && cp audio/vo_kokoro.wav audio/vo.wav`
4. `WORKERS=2 bash scripts/make_es.sh <carpeta>` (es `make.sh` con la voz y el
   alineador en español). Pesa ~60 MB: comprímelo.
- Si cambias la historia (no solo el idioma), borra `audio/words_ref.json` y
  vuelve a cronometrar `shots.js` contra `audio/words_new.json`.

## zach-d-films en español
El motor viene sin voz y con tomas ya cronometradas (29.5 s).
1. `cp -R $SKILL_DIR/engine <carpeta> && ln -s $KIT/node_modules <carpeta>/node_modules`
2. `script.json` = `[[inicio, fin, "frase"], ...]`, una frase por hueco de tomas.
3. `"$PY" scripts/vo_slots_es.py` genera la voz dentro de cada hueco (acelera si
   no cabe) y `audio/captions_es.js` (1 a 3 palabras). Pega ese `CAPTIONS`
   sobre el de `src/shots.js`.
4. `node render.mjs stills 1,7.5,14,23,27 stills` para revisar; luego
   `node render.mjs video silent.mp4 30` y el `ffmpeg` del paso 7 de la guía.

## anthropic: si el render se traba
hyperframes se rinde si un cuadro tarda más de 60 s ("capture stalled"), y con
WebGL por software algunos mundos lo hacen. Solución:
```bash
cd <carpeta>/.work/<nombre> && python3 -m http.server 8765 &
for w in 0 1 2; do node /home/user/Rea/.claude/skills/videos/scripts/frames.cjs \
  http://localhost:8765/index.html <carpeta>/frames 30 4.4 $w 3 & done; wait
ffmpeg -framerate 30 -i <carpeta>/frames/f_%04d.png -c:v libx264 -crf 18 -pix_fmt yuv420p <nombre>.mp4
```
(`.work/<nombre>` lo deja `build.py` aunque falle). Sirve para cualquier estilo
que use `hf-seek`.

## Cuidado
- No borres la carpeta `work-*` de un render en curso: ahí escribe el video
  (así perdimos un render de anthropic). Para saber si avanza, mira el tamaño
  de `work-*/video-only.mp4` o el proceso `ffmpeg -f image2pipe`.
- El `package.json` de Rea tiene `"type": "module"`: scripts de Node con
  `require` deben terminar en `.cjs`.
