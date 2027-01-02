# Carpeta de Instagram (25/12/2026)

Fotos sacadas del juego (DEV `3497e87`) a 2160 px y reducidas a 1080: posts de 1080x1440 (3:4, igual que la cuadrícula del perfil) y portadas de reel de 1080x1920.
Sin IA. Se ajustó color y contraste, y se quitaron el polen y los cristales del aire. En el lodo la suciedad está al máximo y en el choque hay más abolladuras que en un golpe normal.

Emilio confirmó el 25/12 que Grecia ya está en el juego, así que las piezas dicen "Play it now" y todas se pueden subir. En el repositorio, Grecia sigue solo en la DEV.
Para anunciar algo que aún no se juega: `PRONTO=1` al correr `componer.cjs` (pone "Coming soon"). Las portadas de `portadas-reels/` van con su video; lo importante cae dentro del recorte 3:4.

Reemplaza los posts de `portadas/` (rama `claude/rally-portadas` del juego): ahí salía "Red Dunes", un tramo que ya no existe.

Rehacer: `cd taller && python3 fotos.py f.json && node foto.cjs f.json raw 4 3 && python3 capas.py raw && RAW=$PWD/raw/ SAL=$PWD/hd/ EXT=.png node componer.cjs piezas.cjs && ./exporta.sh $PWD/hd $PWD/..`
Hace falta el juego en `RALLY=` (con `tools/video/base.js`) y `NODE_PATH` con Playwright. La letra es Saira Condensed (OFL), la misma del juego.
