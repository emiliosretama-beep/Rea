# Video navideño de Born to Rally (24/12/2026)

Emilio pidió "uno así" con el reel navideño de Rally Vendetta como referencia. Se copió solo la idea: nieve, luces de Navidad y texto
palabra por palabra que pasa detrás del carro. **No** se usó su canción ("Last Christmas" tiene derechos).

- Letra: "Jingle Bells" (1857, dominio público), con un chiste propio: "in a five-hundred-horse open sleigh" (el Titán tiene 500 hp o más).
- Música: "Make some Noise this Christmas!", de Michael Ramir C. (Mixkit, licencia gratis para videos; no guardar el archivo en el repo).
- Las luces de los pinos se agregan en el video (`luces.py`); no están en el juego.

Pasos: `LISTA=navidad/lista.cjs node semana/tomas.cjs 2 crudo`, `luces.py crudo tomas <clip>`, `arma.py`, y luego `voz.py`, `textos.cjs`,
`audio.py` (con `--pista 1005.mp3 140 15.42`) y `render.py` con `GUION=navidad/guion.json`.
