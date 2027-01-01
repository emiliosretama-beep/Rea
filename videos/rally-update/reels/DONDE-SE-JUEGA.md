# «¿Es para Mac? ¿Para PC? ¿Para celular?»

Pedido por Emilio el 31/12/2026: explicar en qué aparatos se juega (vertical, horizontal, Mac, computadora) y la
calidad gráfica, «porque lo preguntan mucho». Formato del Reel que mandó (otro juego de rally): se toma la estructura
(tarjetas de color, recortes, notas a mano, cambios cada 2 o 3 s), no su verde, sus chistes ni su look.

- **Aprobado:** el guion, con la voz oficial. ⏳ Falta que apruebe la voz; luego se monta (≈ 34 s).
- No contestó lo de su letra: las notas a mano van con una letra libre de derechos.
- Voz: `es-es-concierge-4`, `estilo_donde.txt`, hecha con `gemini-3.8-flash-lite-tts` porque el modelo normal
  respondió 503 y **los intentos fallidos también gastaron el cupo del día**. Con 503, no reintentar en bucle.

## Comprobado en el código del juego (30.12-Q)

- Sin instalar: Chrome, Edge, Firefox o Safari recientes, con WebGL 2.
- Teclado: flechas o WASD, Espacio = freno de mano, F = pantalla completa. Control: gatillos y stick; avisa «Mando conectado».
- Opciones → «Botones en pantalla: Mover y agrandar»; guarda un acomodo para vertical y otro para horizontal (`settings.tl`).
- Calidad: Baja (celulares viejos), Media (celular y tableta), Alta (computadora), Ultra (computadoras potentes).
- Si va lento baja primero la resolución y después la calidad. En ahorro de batería el aparato lo limita a 30 cuadros.
- ❓ No probado en una Mac ni con un control de verdad.
