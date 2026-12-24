# Kart
Generador en Blender (`pip install bpy scikit-image scipy pillow`, Python 3.13) de un kart con piloto: carrocería, motor, casco, traje y calcomanías con marcas inventadas.
`python kart_tex.py`, `python casco.py tex` y `python piloto.py tex` dibujan los SVG; `svg2png.mjs` los pasa a PNG; `python piloto.py` arma todo (`todo.blend`, cópialo como `a.blend`) y `python saca.py salida.glb triangulos lado_textura` exporta.
El modelo personalizado no se guarda aquí porque el repositorio es público.
