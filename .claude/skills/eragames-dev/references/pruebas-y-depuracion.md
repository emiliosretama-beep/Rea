# Pruebas y depuración

## Depurar con causa raíz

Regla central: no se propone ningún arreglo antes de entender la causa. Parchar el síntoma casi siempre mueve el bug de lugar. Método (adaptado de `systematic-debugging` y `diagnosing-bugs` de skills.sh):

1. **Reproducir con una señal clara**. Pregunta o deduce: qué pasa, qué esperaba, cuándo empezó, qué cambió justo antes, si pasa siempre o a veces y en qué dispositivo (un bug solo en iPhone apunta a eventos táctiles, Safari o memoria). Convierte el bug en algo observable: un mensaje de consola, un valor fuera de rango, una posición que salta. Si es intermitente, provócalo a propósito (bajar FPS, acelerar el tiempo, repetir 50 veces). Si no puedes reproducirlo, no lo arregles a ciegas: agrega registros y pide que lo reproduzca.
2. **Reunir evidencia**. Lee el error completo con su archivo y línea. Revisa qué cambió recientemente. Sigue el dato hacia atrás desde el síntoma hasta donde nace el valor malo. Si hay varias partes (entrada, física, render, audio), pon registros temporales en cada frontera para ver dónde se corrompe.
3. **Comparar con lo que sí funciona**: otra pantalla, otro enemigo o la versión estable. Lista las diferencias.
4. **Una hipótesis a la vez**, por escrito ("creo que X falla porque Y"), con el cambio mínimo que la confirme o la descarte. Cambia una sola cosa. Si no se confirma, vuelve a la evidencia; no apiles parches.
5. **Corregir y verificar**: arregla la causa con el cambio más pequeño, comprueba contra la misma señal y que lo demás siga funcionando, y deja una comprobación o registro si puede volver.

Si tres arreglos fallan, detente: probablemente es un problema de diseño. Explica qué descartaste y decidan juntos si conviene reestructurar esa parte.

Cuando muestres logs o capturas de salida, quita cualquier clave, token o dato privado (`<REDACTED>`).

### Sospechosos frecuentes

- Lógica atada a los FPS en lugar de usar delta time o paso fijo.
- Objetos que atraviesan paredes (túnel).
- Estados que se pisan: banderas booleanas que deberían ser una máquina de estados.
- Entrada atorada: eventos de soltar que se pierden al cambiar de foco o cancelar un toque.
- Fugas: listeners, geometrías, texturas o intervalos sin liberar; el lag crece con el tiempo.
- Safari: audio bloqueado hasta un gesto, `100vh`, zoom o scroll por toques, memoria limitada.
- Contexto de canvas o WebGL perdido; `devicePixelRatio` mal manejado.
- Orden de actualización: algo se lee antes de calcularse en ese frame.

## Probar el juego de verdad (Playwright)

Si tienes shell (no en modo llamada de voz), prueba el juego en un navegador sin pantalla. Esto atrapa errores de consola, pantallas rotas y flujos que no avanzan, aunque no sustituye jugar en un iPhone o iPad real.

Receta mínima en Python (ajusta la ruta, los selectores y las teclas al juego):

```python
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = b.new_context(viewport={"width": 844, "height": 390}, has_touch=True, device_scale_factor=2)
    page = ctx.new_page()
    errores = []
    page.on("pageerror", lambda e: errores.append(str(e)))
    page.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
    page.goto("file:///ruta/al/juego.html")
    page.wait_for_timeout(1500)
    page.screenshot(path="01-menu.png")
    page.keyboard.press("Enter")          # o page.tap("#boton-jugar")
    page.wait_for_timeout(3000)
    page.screenshot(path="02-juego.png")
    print("Errores:", errores or "ninguno")
    b.close()
```

Qué comprobar y reportar:

- No hay errores de consola ni excepciones.
- Cada pantalla del flujo se alcanza y se ve bien (mira las capturas, no asumas).
- Reconoce antes de actuar: captura o lee el DOM primero, descubre los selectores reales y luego simula la entrada; espera a que la página termine de cargar antes de inspeccionar.
- Los controles responden (teclas y toques simulados).
- Repite en viewport de móvil vertical y horizontal, y en escritorio.
- Si el WebGL no corre en el entorno sin pantalla, dilo: no afirmes que se vio bien si no pudiste verlo.

Siempre di qué pruebas hiciste, cuáles fallaron y qué quedó sin verificar.

## Lista de playtest antes de entregar

- Arranca sin errores y llega a jugar en pocos toques.
- Controles responden bien en táctil y teclado, sin entradas atoradas.
- Se puede perder, reiniciar y volver al menú sin romper nada.
- El rendimiento es estable en el dispositivo más modesto que tenga Emilio.
- Textos completos en los dos idiomas.
- Audio funciona tras el primer toque y se puede silenciar.
- Guardado funciona (y el juego no se rompe si no puede guardar).
