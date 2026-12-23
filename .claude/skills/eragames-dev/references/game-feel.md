# Game feel: cómo se siente el juego

Lee esto cuando algo "se siente raro", o al diseñar manejo, saltos, daño, cámara o dificultad.

## Cuando la queja es vaga

"Las físicas se sienten mal" no es un bug: es un síntoma. No toques constantes al azar. Pregunta con opciones concretas (una sola pregunta corta, de opción múltiple si hay interfaz):

- **Carros/vehículos**: ¿subvira o sobrevira de más (se va de atrás o de frente)?, ¿se siente pesado o flotando?, ¿gira muy lento o muy brusco?, ¿los saltos o aterrizajes?, ¿frena muy poco o muy seco?
- **Personaje/skate**: ¿responde tarde a los botones?, ¿el salto es corto o flotante?, ¿se frena de golpe o resbala?
- **Disparos/combate**: ¿el arma no se siente potente?, ¿no se nota el impacto?, ¿el enemigo es injusto?
- **Destrucción/físicas**: ¿las cosas caen muy lento o muy rápido?, ¿se mueven raro o tiemblan?

Mientras te responde, usa lo que puedas medir (telemetría o un registro de valores) en vez de opinar.

## Panel de tuning en vivo

Para ajustar el feeling, no recompiles por cada número: expón los parámetros clave (agarre, peso, potencia, gravedad, amortiguación, velocidad de giro) en un panel de depuración con deslizadores que Emilio abra en su iPad. Que pueda probar, encontrar el punto bueno y decirte los valores. Deja el panel apagado por defecto en la versión publicada.

## Principios de manejo y movimiento

- **Responde a la entrada primero**: la latencia entre tocar y ver la reacción es lo que más se percibe. Evita suavizados que retrasen la respuesta; suaviza la salida, no el input.
- **Un solo número por sensación**: separa agarre lateral, peso, potencia y resistencia para afinarlos por separado.
- **Estabiliza antes de adornar**: el comportamiento tiene que ser predecible. El jugador perdona la dificultad, no la inconsistencia.
- **Física con paso fijo**: la simulación avanza en pasos de tiempo fijos aunque el render varíe; si no, el juego se siente distinto en cada dispositivo (ver `tecnica-web.md`).
- **Ayudas sutiles**: coyote time (permitir saltar un instante después de salir del borde), buffer de entrada (recordar un botón pulsado justo antes de poder usarlo), un poco de asistencia de dirección en pantallas táctiles.

## Juice (retroalimentación)

Cada acción importante debe sentirse en al menos dos sentidos: imagen y sonido, o imagen y movimiento. Ejemplos: pequeña sacudida de cámara en un impacto, partículas de polvo al derrapar, un parpadeo al recibir daño, un sonido distinto por superficie. Reglas:

- Que sea corto y proporcional al evento; lo que está en todas partes deja de notarse.
- Respeta el rendimiento: reutiliza partículas (pool) y limita la cantidad en móvil.
- Ofrece una opción para reducir el movimiento de cámara si hay mareo.

## Cámara

- Sigue con suavizado, pero sin retraso que maree. La cámara de un juego de carreras debe mostrar hacia dónde va el carro, no solo dónde está.
- Cambios de FOV con la velocidad dan sensación de velocidad, con moderación.
- Evita que atraviese paredes o el terreno (colisión de cámara) y que dé saltos al cambiar de objetivo.

## Dificultad y progresión

- Que las primeras partidas enseñen sin texto largo: mejor aprender haciendo.
- El fracaso debe ser claro y reiniciar rápido. Menos de unos segundos para volver a intentar.
- Recompensas visibles (medallas, desbloqueos) que den una razón para repetir.
- Ajusta con playtest real: mira cómo juega alguien que no es Emilio, si puedes.

## Prototipar para decidir

Si la duda es de diseño ("¿se siente bien este salto?"), arma un prototipo mínimo y desechable que responda esa pregunta, déjalo jugar con él y solo integra lo que funcionó. Un prototipo sirve para decidir, no para quedarse en el juego. Registra el veredicto antes de borrarlo.

## Estilos de juego (guía rápida)

- **Carreras/rally**: agarre, transferencia de peso y sensación de velocidad lo son todo; el derrape debe ser controlable y divertido, no realista.
- **Plataformas/skate**: salto con curva de subida rápida y bajada más rápida que la subida; control en el aire; buen buffer de entrada.
- **Shooter**: impacto (sonido, retroceso, hit marker), claridad de amenazas, munición y recarga con ritmo justo.
- **Destrucción/físicas (Topple-Town)**: estabilidad del motor de físicas, satisfacción del derrumbe (cámara lenta breve, sonido, polvo), y que el jugador entienda qué puede romper.
