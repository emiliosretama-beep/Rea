# Percha · estilista con IA

App web de estilista personal (idea parecida a las apps de "AI stylist"), con
identidad propia. Un solo archivo: `index.html`.

- **Hoy**: eliges ocasión y clima y la IA arma un outfit con tu ropa, que se ve
  en 3D sobre un maniquí invisible y se gira con el dedo.
- **Armario**: subes fotos de tu ropa; la IA las examina (tipo, mangas, cuello,
  corte, largo, tela, patrón, colores, logo) y la prenda se arma como modelo 3D
  (`garment3d.js`, three.js r128). La foto no se guarda: solo un recorte pequeño
  de la tela y del logo para texturizar el modelo.
- **Estilista**: chat que también califica tu outfit en una foto.
- **Mi estilo**: perfil que la IA usa para acertar más.

Versión online: <https://claude.ai/artifact/PKe3biq9Xuf4DSHEfLyChf>
(usa la cuenta de Claude de quien la abre, como ERA Studio). Fuera de claude.ai
funciona en modo demo y guarda en `localStorage`.
