# Comparación de 4 skills de video: el mismo vuelo en avioneta low poly

Todos los videos: 16:9, 1920x1080, 30 fps, 40.0 s, atardecer, Mónaco → Italia → Francia → España → Portugal,
con título por país y música. Cada uno termina con una tarjeta que dice qué skill se usó y qué hizo.
Los MP4 no se suben a git (pesan 34–49 MB cada uno); se regeneran con los comandos de abajo.

| Video | Skill | Qué hizo la skill de verdad | Sonoridad |
|---|---|---|---|
| V1_remotion-dev.mp4 | remotion-dev/skills | Reglas de `3d.md` (ThreeCanvas con width/height, todo con `useCurrentFrame`), `remotion-markup` (títulos como `Interactive.Div` con `translate`, créditos en su propio componente), `<Audio>` de `@remotion/media`, render por CLI | −11.9 LUFS |
| V2_video-shotcraft.mp4 | Vincentwei1021/video-shotcraft | Rejilla de 120 BPM medida con librosa (120.01 BPM, desfase 16 ms); tarjetas `crash-zoom-punch` (×2), `slam-entrance-moves` (score-slam en los 5 títulos, anillo ×2), `brand-frame-snap` (marco de 60 px, 1 cambio de color); límites de la skill: ≤2 zooms, ≤2 slams, ≤3 impactos de pantalla | −21.0 LUFS |
| V3_charlie947.mp4 | charlie947/motion-graphics-skills (`title-sequence-3d` + MOTION.md) | Una sola cámara lenta, bloom sutil, títulos abajo a la izquierda con la palabra clave en naranja, sombra bajo el título, música escrita en código (`tools/music_charlie.py`: base, golpe por país, subida final) | −15.3 LUFS |
| V4_ffmpeg-skill.mp4 | ffmpeg-skill 4.40.40 | Solo posproducción sobre la toma `Clean`: `color.py` (contraste, saturación, balance cálido), `render.py` con `graphics` (5 lower-thirds), `overlays` (créditos), `audio` (música, volumen, fundido), `loudness` −14 LUFS, `export` youtube, `check` youtube = OK | −13.9 LUFS |

## Cómo se renderizó

```bash
bash tools/render_remotion.sh Flight comparacion/V1_remotion-dev.mp4
bash tools/render_remotion.sh Shot   comparacion/V2_video-shotcraft.mp4
bash tools/render_charlie.sh         comparacion/V3_charlie947.mp4      # 2 navegadores = concurrencia 2
bash tools/render_remotion.sh Clean  V4_ffmpeg/clean.mp4 --no-audio
# V4 (desde V4_ffmpeg/): background.py --duration 3.2 --width 1920 --height 1080 --fps 30 --color 0x14081E -o veil.mp4
#     color.py clean.mp4 --correct --temperature 5200 --contrast 1.08 --saturation 1.12 --gamma 0.96 --lift -0.03 --gain 0.04 --legalize bt709 -o graded.mp4
#     render.py project.json   (silence.wav: 40 s de silencio, la toma Clean no trae audio)
```

**Fallo encontrado en este contenedor:** con `--concurrency=2`, Chrome (WebGL por software) a veces captura el
cuadro como un mosaico repetido (3x3 o similar). Con concurrencia 1 no pasa. Los scripts renderizan con
concurrencia 2, detectan esos cuadros (`tools/detect_tiles.py`) y vuelven a renderizar solo esos con concurrencia 1.
Al final cada MP4 se revisó también con `tools/detect_spikes.py` (cuadro distinto de sus dos vecinos): 0 en los cuatro.

Otras notas honestas:
- remotion-render pide usar el navegador propio de Remotion; `remotion.media` no responde desde aquí, se usó el Chrome del sistema.
- video-shotcraft: los efectos de sonido se generaron en código (`tools/sfx_shot.py`) en lugar de Freesound (no hay clave de API).
  No se hizo el desenfoque de movimiento del crash zoom, ni la revisión final con un subagente independiente, ni la versión sin música que pide la skill.
- La música de V2 (`music_shot.wav` del kit) viene mezclada más baja: por eso suena más bajo que los otros.
