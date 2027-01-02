# Video navideño de Born to Rally (24/12/2026)

Emilio pidió "uno así" con el reel navideño de Rally Vendetta como referencia. Se copió solo la idea: nieve, luces de Navidad y texto
palabra por palabra que pasa detrás del carro. **No** se usó su canción ("Last Christmas" tiene derechos).

- Letra: "Jingle Bells" (1857, dominio público), con un chiste propio: "in a five-hundred-horse open sleigh" (el Titán tiene 500 hp o más).
- Música: "Make some Noise this Christmas!", de Michael Ramir C. (Mixkit, licencia gratis para videos; no guardar el archivo en el repo).
- Las luces de los pinos se agregan en el video (`luces.py`); no están en el juego.

Pasos: `LISTA=navidad/lista.cjs node semana/tomas.cjs 2 crudo`, `luces.py crudo tomas <clip>`, `arma.py`, y luego `voz.py`, `textos.cjs`,
`audio.py` (con `--pista 1005.mp3 140 15.42`) y `render.py` con `GUION=navidad/guion.json`.

## Versión para la canción original (`arma_app.py`)

Emilio quiere "Last Christmas". La grabación y la letra tienen derechos, así que no van en el archivo: él agrega la canción desde la música
de Instagram o TikTok al publicar. Este montaje va sin música ni voz, con cortes a 107.1 bpm, y el texto es una historia propia. La primera
palabra cantada debe entrar cerca del segundo 0.5.

### Capa del carro para CapCut

`CAPA=1 render.py ...` con `guion_limpio.json` saca solo el carro sobre magenta. Orden en CapCut: video limpio abajo, texto en medio y esta capa
arriba (superposición, clave de color magenta), las dos desde el segundo 0. Así el texto que ponga Emilio pasa por detrás del carro.
