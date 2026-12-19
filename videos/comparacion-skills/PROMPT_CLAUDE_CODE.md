# Prompt para Claude Code (pégalo tal cual)

Quiero comparar 4 skills de video haciendo EL MISMO video: una avioneta low poly en 3D, 16:9, 40 s, 30 fps, 1920x1080, atardecer en todo el recorrido, pasando por Mónaco → Italia → Francia → España → Portugal, con título de cada país y música.

Proyecto base en esta carpeta: E_plane (Remotion + three, ya tiene el mundo, la avioneta, la cámara y los títulos) y F_charlie (versión HTML + three.js). Ejecuta `npm install` en E_plane.

Paso 0: instala las 4 skills de verdad (no solo leerlas):
  npx skills add remotion-dev/skills
  npx skills add Vincentwei1021/video-shotcraft
  npx skills add charlie947/motion-graphics-skills
  npx ffmpeg-skill setup
Reinicia la sesión para que carguen.

Haz 4 videos y guárdalos en una carpeta `comparacion/`:
1. V1_remotion-dev.mp4 → usa la skill remotion-dev (reglas de 3D) sobre E_plane (composición "Flight").
2. V2_video-shotcraft.mp4 → usa la skill video-shotcraft: cortes al ritmo (120 bpm), crash zoom, títulos tipo slam, marco que cambia de color (composición "Shot" ya empezada en src/Shot.tsx; mejórala siguiendo la skill).
3. V3_charlie947.mp4 → usa la skill de charlie947: una cámara lenta y constante, bloom sutil, título abajo a la izquierda con palabra clave en naranja, música escrita en código (carpeta F_charlie).
4. V4_ffmpeg-skill.mp4 → ffmpeg-skill NO genera 3D: renderiza primero la composición "Clean" de E_plane (sin títulos ni música) y sobre esa toma usa ffmpeg-skill para color, títulos, música, volumen y exportación.

Reglas:
- Cada video debe decir al final qué skill usó de verdad y qué parte hizo.
- Revisa cuadros al segundo 1, a la mitad y en el último segundo de cada video antes de darlo por bueno.
- Render con `--concurrency=2`, un video a la vez.
- Al final dime cuál quedó mejor y por qué, sin inflar nada.
