---
name: videos
description: Estudio de video de Emilio en una sola skill. Hace reels y shorts verticales 9:16, videos horizontales de lecciones y animaciones en 15 estilos hechos con código (low-poly PS1, PS2, Roblox, Minecraft, Sims, monitos stick-figure, 3D tipo Zack D. Films, Kurzgesagt, Vox, Dan Koe, minimalista, gráfica que sube, mapa con ruta, vista explosionada, horizonte Anthropic), con voz en español. Úsala siempre que Emilio pida un video, reel, short, TikTok, animación, "hazlo en estilo X", pase un guion, quiera convertir una lección en video o nombre cualquiera de esos estilos (también /low-poly, /ps2, /stick-figure, etc.), aunque no diga "skill".
---

# Videos (todas las skills de video en una)

Esta skill junta las 16 skills de animación de
[claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills)
(licencia MIT, ver `references/LICENSE-claude-animation-skills.txt`) con lo que
aprendimos al usarlas en español. Cada estilo tiene su guía completa en
`references/<estilo>.md`: léela entera antes de producir ese estilo.

## 1. Preguntar antes de producir (regla de Emilio)

Emilio pasa el guion o el tema. **Pregúntale siempre qué estilo quiere; no lo
elijas tú.** Puede mezclar varios. Pregunta también lo que falte de esto:
formato (vertical 9:16 o horizontal 16:9), duración, voz (`em_alex`,
`ef_dora` o `em_santa`; sin voz también vale) y si es "escena propia de la
skill" o un tema suyo.

Si pide "el mismo video en varios estilos", cada estilo diseña su versión
**desde cero** con el mismo brief (tema, duración, formato); no hagas uno y le
cambies la piel.

## 2. Los estilos

| Estilo | Guía | Qué es | Voz | Render aquí (4 núcleos, sin GPU) |
|---|---|---|---|---|
| low-poly | `low-poly.md` | 3D PS1/N64, pixeles grandes, perro en la estación | no | ~5 min |
| ps2 | `ps2.md` | Juego de PS2, persecución de noche, "MISSION PASSED" | no | ~10 min |
| roblox | `roblox.md` | Personajes de bloques, "el piso es lava" | no | ~10 min |
| minecraft | `minecraft.md` | Voxels, casa que se arma bloque por bloque | no | ~8 min |
| sims | `sims.md` | Casa sin paredes, tostador que explota | no | ~10 min |
| zach-d-films | `zach-d-films.md` | Explicador 3D de caricatura "¿qué pasaría si…?" (antes también /zach-3d-films) | sí | ~25 min |
| stick-figure | `stick-figure.md` | Explicador con monitos de palitos, música y efectos | sí | ~30 min |
| kurzgesagt | `kurzgesagt.md` | Espacio en vector plano, planetas a escala | no | ~3 min |
| vox | `vox.md` | Collage de papel sobre mapa, "por qué…" | no | **~60 min** |
| anthropic | `anthropic.md` | Mundos que cambian alrededor de un horizonte | no | ~15 min con `frames.cjs` (ver abajo) |
| breakdown | `breakdown.md` | Vista explosionada de un teléfono con etiquetas | no | ~5 min |
| map-route | `map-route.md` | Mapa 3D con ruta, pin y tiempo de llegada | no | ~5 min |
| graph | `graph.md` | Línea que sube con un número que cuenta | no | ~2 min |
| dan-koe | `dan-koe.md` | Árbol de líneas blancas sobre negro | no | ~2 min |
| minimalistic-graphics | `minimalistic-graphics.md` | Escalones con un punto que sube | no | ~2 min |

Otros caminos de video:
- **Video con IA o Remotion** (prompts para generadores de video, Remotion): skill `videos-verticales-ia`.
- **Lección de un curso a video horizontal de ~4 min**: sigue `/home/user/Rea/videos/lecciones/README.md` y su `plantilla/`.
- **Escena nueva en un estilo** (otro tema): cada guía tiene su sección "Make another scene" / "Write a new scene". Ejemplo terminado de escena propia en low-poly: `/home/user/Rea/videos/avioneta-monaco/` (avioneta de Mónaco a Portugal, con su `build.py`).

## 3. Preparar el contenedor (cada sesión nueva)

```bash
bash /home/user/Rea/videos/setup.sh     # clona el repo, Node, Playwright 1.63.0 y la voz (~1 GB la 1.ª vez)
```
- Las guías usan `SKILL_DIR=/home/user/artemnovitckii/claude-animation-skills/skills/<estilo>` y `KIT=/home/user/artemnovitckii/claude-animation-skills/kit`.
- No corras `playwright install`: el 1.63.0 coincide con el Chromium de `/opt/pw-browsers`.
- Si cdnjs da 403, `setup.sh` ya toma GSAP de npm.

## 4. Producir

**Estilos con spec** (todos menos stick-figure y zach-d-films): escribe
`<nombre>.json` en una carpeta propia bajo `/home/user/Rea/videos/` y corre
`python3 $SKILL_DIR/build.py <nombre>.json` (`--snap 1.0,3.0` para capturas
rápidas). Deja el `.mp4` y una hoja de contacto `.sheet.jpg` con el área segura
de Instagram en rojo: revísala siempre.

**stick-figure y zach-d-films**: llevan voz; ver `references/espanol.md`.

Varios a la vez: máximo 3 en paralelo (`xargs -P 3`). Un proceso en segundo
plano se corta a los 30 min si no le das `timeout` largo; los renders de vox,
stick-figure y zach-d-films lo pasan.

## 5. En español (lo aprendido)

Lee `references/espanol.md` antes de cualquier video con voz o con texto fijo
en pantalla. Resumen:
- Los textos del spec aceptan acentos y ñ (probado en low-poly, sims, vox, kurzgesagt, zach). En ps2 escribimos "MISION" sin acento por precaución.
- Algunas plantillas traen palabras en inglés fijas en el código: kurzgesagt (planetas, "Moon…", "spare") y map-route ("Arrived", "to go"). Usa las copias traducidas: `"template": "escena.html"` con `/home/user/Rea/videos/estilos/<estilo>/escena.html`.
- Campos obligatorios que no traen valor por defecto: graph necesita `values`; map-route necesita `destination`, `minutes` y `distance`.

## 6. Antes de entregar

- Mira la hoja de contacto o capturas de varios momentos: cuadro, textos dentro del área segura, nada tapado. Dilo si no lo viste en movimiento o no escuchaste el audio.
- Comprime si pesa mucho para el iPhone: `ffmpeg -i in.mp4 -c:v libx264 -crf 22 -preset slow -c:a copy -movflags +faststart out.mp4`.
- Manda el archivo con SendUserFile. Guarda en git specs y escenas, no los `.mp4` (pesan demasiado; cada carpeta lleva `.gitignore`).
