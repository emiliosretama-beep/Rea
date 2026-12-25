# Carpeta de Instagram (25/12/2026)

Fotos sacadas del juego (DEV `3497e87`) a 2160 px y reducidas a 1080: posts de 1080x1440 (3:4, igual que la cuadrícula del perfil) y portadas de reel de 1080x1920.
Sin IA. Se ajustó color y contraste, y se quitaron el polen y los cristales del aire. En el lodo la suciedad está al máximo y en el choque hay más abolladuras que en un golpe normal.

| Pieza | Cuándo subirla |
|---|---|
| `1-grecia/` (carrusel de 5), `3-campeonato` | Ya: dicen "Coming soon" |
| `2-montecarlo-noche`, `4-lodo` | Ya, con su texto ("next update") |
| `5-dano`, `7-once-carros` | Cuando en itch.io esté la estable del 24 de diciembre (11 carros y asistencia de 30 minutos) |
| `6-salto-suecia` | Cuando quieras |
| `portadas-reels/` | Con su video. Lo importante cae dentro del recorte 3:4 |

Reemplaza los posts de `portadas/` (rama `claude/rally-portadas` del juego): ahí salía "Red Dunes", un tramo que ya no existe.

Rehacer: `cd taller && python3 fotos.py f.json && node foto.cjs f.json raw 4 3 && python3 capas.py raw && RAW=$PWD/raw/ SAL=$PWD/hd/ EXT=.png node componer.cjs piezas.cjs && ./exporta.sh $PWD/hd $PWD/..`
Hace falta el juego en `RALLY=` (con `tools/video/base.js`) y `NODE_PATH` con Playwright. La letra es Saira Condensed (OFL), la misma del juego.
