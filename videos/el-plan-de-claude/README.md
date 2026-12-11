# El Plan de Claude (reel)

Reel vertical 9:16 (1080x1920, 30 fps, 30 s) para ERAGames: parodia ORIGINAL en español
con el ritmo de un trap lento (77 BPM). Letra propia en karaoke palabra por palabra, sin voz
sintética. Nada de la canción ni de la letra originales: el beat se sintetiza aquí con numpy.

Imágenes reales de **Born to Rally** (repo `emiliosretama-beep/Rally`, rama
`claude/voicestudio-repo-ywqzyr`, la versión DEV del 15 nov 2026), grabadas con Playwright.

## Escenas
| Tiempo | Letra | Imagen |
|---|---|---|
| 0–3 s | Son las tres de la mañana y el juego no corre… | Reloj 3:00 + consola con error rojo |
| 3–6 s | Abro el chat: “Claude, ¿qué onda?” | Chat genérico con el error pegado |
| 6–9.4 s | El carro atraviesa la pared… | Clip del bug: el carro se mete en la fachada, se congela, sello BUG |
| 9.4–14 s | me dijo “mide primero”… / encontró el bug… | Código real del juego (`collide()`, líneas 4459–4464) con las líneas marcadas |
| 14–26.5 s | Coro | Juego arreglado derrapando, un corte cada 2 tiempos, destello en cada compás |
| 26.5–30 s | ERAGames… juégalo gratis… | Logo ERA (placa blanca) + “Juégalo gratis en itch.io” |

El coro cae exacto en el segundo 14.0: la rejilla está en `src/ritmo.ts` y `scripts/generar_beat.py`.

## Cómo se grabó el bug
En una COPIA local temporal del juego (no se commitea, el juego original no se tocó) se comentaron
dos líneas de `collide()`: `collideBar(car)` (muros y biondas) y `collideSolids(car)` (casas).
El piloto automático del juego maneja y el script fuerza el volante a la derecha entre 1.2 s y el
final. El error de la consola (0–3 s) es una dramatización que apunta a esas líneas reales.

## Cómo renderizarlo
```bash
cd videos/el-plan-de-claude && npm install
python3 scripts/generar_beat.py public/musica.wav 30

# clips del juego (necesita la carpeta del juego servida en el puerto 8765)
#   python3 -m http.server 8765 --bind 127.0.0.1   (desde la carpeta de Born to Rally)
PLAYWRIGHT_PATH=$(node -p "require.resolve('playwright')") \
  node scripts/grabar_juego.mjs index-bug.html 9 /tmp/clip-bug 80 4.2 '[[1.2,9,0.6]]'
node scripts/grabar_juego.mjs index.html 0 /tmp/clip-bosque 330 9 '[]'
node scripts/grabar_juego.mjs index.html 6 /tmp/clip-fin 150 12 '[]'
# cuadros -> public/clips/{bug,bosque,finlandia}.mp4 con ffmpeg; bug-final.jpg = cuadro 27 del bug;
# fondo-cierre.jpg = cuadro 320 del bosque

npm run render              # out/el-plan-de-claude.mp4 (con beat)
npm run render:sin-musica   # out/el-plan-de-claude-sin-musica.mp4 (para voz propia o audio de tendencia)
```
Tramos: 9 = Col des Lacets (pueblo con fachadas), 0 = Bosque de pinos, 6 = Harjuvaara.

En la nube no se puede descargar el Chrome de Remotion: `remotion.config.ts` usa el de Playwright
(variable `REMOTION_CHROME` para cambiarlo). Los MP4, los clips y `musica.wav` no se guardan en el repo.

## Texto del post
Ver `texto-del-post.txt`.
