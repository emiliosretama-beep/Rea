---
name: debug-sistematico
description: "Método de depuración con causa raíz para bugs en los juegos y apps web de Emilio. Úsala cuando algo esté roto, lance errores, vaya lento, haga lag, se congele, atraviese paredes, falle solo en el celular o \"antes funcionaba\", cuando pida \"debuggea\" o \"diagnostica\", o pegue un error de consola. Va antes de proponer cualquier arreglo. Si es un juego de ERAGames, apóyate en las referencias de eragames-dev para el contexto. Si algo funciona pero \"se siente raro\" (manejo, salto, cámara), es ajuste de game feel: eragames-dev."
---

# Debug sistemático

Adaptada para juegos de navegador a partir de tres skills de skills.sh: `systematic-debugging` y `verification-before-completion` (obra/superpowers, auditorías Pass) y `diagnosing-bugs` (mattpocock/skills). La idea de fondo de ambas es la misma y es la que manda aquí.

**Regla central: no se propone ningún arreglo antes de entender la causa.** Parchar el síntoma casi siempre mueve el bug de lugar y le añade otro. Si algo falla, el trabajo es averiguar por qué, no probar cosas hasta que parezca que anda.

Responde en español, directo. Reconoce tus errores sin rodeos.

## Fase 1: Reproducir con una señal clara

Todo depende de tener una forma confiable de ver el bug fallar. Con una señal clara, encontrar la causa es mecánico; sin ella, mirar el código no alcanza.

- Pregunta o deduce: qué pasa, qué esperaba, cuándo empezó, qué cambió justo antes, si pasa siempre o a veces, y en qué dispositivo y navegador (un bug solo en iPhone apunta a eventos táctiles, Safari o memoria).
- Convierte el bug en algo observable: un mensaje en consola, un valor que se sale de rango, una posición que cambia de golpe. Si es intermitente, busca cómo provocarlo a propósito (bajar el framerate, acelerar el tiempo, repetir la acción 50 veces).
- Si no puedes reproducirlo, no lo "arregles a ciegas": agrega registros para capturar el momento y pide a Emilio que lo reproduzca.
- Si Emilio pega logs o capturas, quita cualquier clave, token o dato privado antes de citarlos (`<REDACTED>`).

## Fase 2: Reunir evidencia

- Lee el error completo, con el archivo y la línea. Casi siempre dice más de lo que parece.
- Revisa qué cambió recientemente (la última función agregada, una librería, un asset).
- Sigue el dato hacia atrás desde donde se ve el síntoma hasta donde nace el valor malo, en vez de quedarte donde explota.
- Si hay varias partes involucradas (entrada, física, render, audio), pon registros temporales en cada frontera para ver en cuál se corrompe el dato.

## Fase 3: Comparar con lo que sí funciona

Busca algo parecido que sí ande (otro enemigo, otra pantalla, la versión estable anterior) y lista las diferencias, aunque parezcan pequeñas. Entiende las dependencias del código que falla: qué supone que ya existe o que tiene cierto valor.

## Fase 4: Una hipótesis a la vez

Formula una sola causa probable por escrito ("creo que X falla porque Y"), diseña el cambio mínimo que la confirme o la descarte y pruébalo cambiando una sola cosa. Si no se confirma, descártala y vuelve a la evidencia en vez de apilar parches. Si no entiendes algo, dilo; no finjas.

### Sospechosos frecuentes en juegos de navegador

- Lógica atada a los FPS en lugar de usar delta time: va bien en tu equipo y mal en un celular.
- Objetos que atraviesan paredes porque se mueven más que su grosor en un frame (colisión por túnel). Ojo: usar delta time por sí solo no lo arregla, porque con un frame largo el paso sigue siendo mayor que la pared. La solución suele ser revisar todo el trayecto entre la posición anterior y la nueva (raycast o prueba de segmento) o dividir el movimiento en subpasos, y además limitar el delta máximo por frame.
- Estados que se pisan: banderas booleanas que deberían ser una máquina de estados.
- Listeners, geometrías, texturas o intervalos que no se liberan, causando lag que crece con el tiempo.
- Eventos táctiles distintos a los del mouse, zoom o scroll de página que interfiere, y audio bloqueado hasta un gesto del usuario en Safari.
- Contexto de canvas o WebGL perdido, o escalas de pantalla (devicePixelRatio) mal manejadas.
- Orden de actualización: algo que se lee antes de que se calcule en ese frame.

## Reconocer antes de actuar (cuando hay navegador)

Si puedes abrir el juego o la página con Playwright, primero mira y después toca: captura la pantalla o lee el DOM ya renderizado, descubre qué elementos y selectores existen de verdad, y solo entonces simula entradas. En páginas dinámicas espera a que termine de cargar (red quieta) antes de inspeccionar, o verás un estado a medias. Captura siempre los errores de consola y de página durante la prueba: muchas veces el bug ya está escrito ahí.

## Fase 5: Corregir y verificar

1. Arregla la causa raíz con el cambio más pequeño posible, sin aprovechar para reordenar otras cosas.
2. Verifica contra la misma señal de la Fase 1: el bug ya no debe aparecer, y lo que antes funcionaba debe seguir funcionando.
3. Si el bug era importante o puede volver, deja una comprobación o un registro permanente que lo detecte.
4. **Puerta de evidencia antes de decir "arreglado"**: (a) identifica el comando o la acción que demuestra el arreglo, (b) ejecútalo de nuevo *ahora*, no confíes en una corrida anterior, (c) lee la salida completa y el código de salida, (d) comprueba que lo que vas a afirmar coincide con lo que viste y (e) reporta mostrando esa evidencia. Que el linter pase no prueba que el juego corra, y lo que dijo otro proceso o un intento anterior tampoco cuenta.
5. Cuenta en pocas líneas: causa, arreglo, y qué debe probar Emilio. Si no se pudo verificar tú mismo, di "falta probar X" en lugar de asegurar que quedó.

## Si tres arreglos fallan

Detente. Tres intentos fallidos sugieren que el problema es de diseño y no de un detalle. Explica a Emilio qué has descartado, qué sigue sin explicarse y si conviene cambiar la estructura de esa parte del código, y decidan juntos antes de seguir.

## Señales de que te estás saltando el método

"Pruebo esto rápido a ver si sirve", "seguro es X" sin evidencia, cambiar varias cosas a la vez, o proponer un arreglo sin haber visto el error completo. Cuando te descubras en eso, vuelve a la Fase 1.
