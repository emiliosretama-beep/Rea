# Percha · estilista con IA

App web de estilista personal (idea parecida a las apps de "AI stylist"), con
identidad propia. Un solo archivo: `index.html`.

- **Hoy**: eliges ocasión y clima y la IA arma un outfit con tu ropa, que se ve
  en 3D sobre un maniquí invisible y se gira con el dedo.
- **Armario**: subes fotos de tu ropa y cada una se **escanea en 3D**
  (`garment3d.js`, three.js r128): se separa la prenda del fondo, se calcula su
  volumen con un mapa de distancia y el relieve fino sale de la luz de la foto.
  La textura es la foto real recortada. La IA lee tipo, tela, colores y logo, y
  ubica la prenda en el maniquí. También hay un "modelo ideal" paramétrico.
- **Estilista**: chat que también califica tu outfit en una foto.
- **Mi estilo**: perfil que la IA usa para acertar más.

Versión online: <https://claude.ai/artifact/PKe3biq9Xuf4DSHEfLyChf>
(usa la cuenta de Claude de quien la abre, como ERA Studio). Fuera de claude.ai
funciona en modo demo y guarda en `localStorage`.

## Escáner 3D

`scanner.js` recorta la prenda con un modelo de IA que corre en el navegador
(U²-Net pequeño, Apache-2.0, con onnxruntime-web 1.17.3, MIT). Si no carga, se
usa el recorte por color del fondo. Los archivos pesan ~26 MB y no van en git:
corre `bash get-models.sh` antes de publicar desde los archivos.

## Búsqueda automática de la foto de catálogo

Al agregar una prenda, si tienes el conector **Percha Fotos** (carpeta
`connector/`, ver su README), Percha busca sola la misma prenda con fondo
blanco, Claude la compara con tu foto y el modelo 3D sale de esa foto. Sin el
conector, queda el botón para buscar en Google Imágenes a mano.
