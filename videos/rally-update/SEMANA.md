# Tres videos para la semana: mecánicas de Born to Rally

Verticales (1080x1920), de 20 a 25 s, voz en inglés, para TikTok, Instagram y Shorts.
Todo está comprobado en el juego (`bb38593`), y las tres mecánicas ya existen también en la estable (`index.html`).
Mismas reglas del reel: nada de marcas reales, sin clasificación online, sin golpes metálicos de cuchillo ni silbidos finos.

## 1. "30 minutos": el daño se siente
> So, in my rally game, if you crash... you feel it.
> Bend the steering, and the car pulls to one side.
> Smash the front, and the engine loses power.
> In the championship, you get thirty minutes to fix it, and sometimes, that's not enough for everything.
> So, engine, or steering? What are you saving?

- Datos: motor 5 min por cada 10 % de daño, dirección 4, trasera 2; 30 min en total, solo en el campeonato.
- Termina con una pregunta que se contesta con una palabra: es la que más comentarios puede traer.

## 2. "El copiloto": ¿podrías correr solo escuchando?
> This guy sees the road before you do.
> Low number, slow corner. High number, fast corner.
> Left two? Brake. Right five? Keep your foot in.
> He even warns you about jumps, and ice.
> So, could you drive at night, just listening to him?

- Datos: notas del 1 (más cerrada) al 6 (más rápida), horquillas, saltos y hielo. Se oye la voz real del copiloto del juego.
- No decir que somos los únicos con copiloto.

## 3. "La horquilla": cómo se toma
> This corner is going to catch you out.
> Go in too fast, and the car just goes straight on.
> So, brake early, in a straight line.
> Turn in, pull the handbrake, just for a moment.
> Let go, and full gas!
> Now you try.

- Datos: es el consejo que da el propio juego en Controles.
- Primero se ve mal hecha y luego bien hecha, en la misma curva y con la misma cámara.

Cierre de los tres: logo, PLAY FREE y `eragames.itch.io`.

Estilo elegido por Emilio (24/12/2026): gameplay como el reel. Misma voz, trap "Need for speed" y textos grandes.
Se arman con `promo/semana/`: `arma.py` escribe los guiones, `tomas.cjs` graba el juego y `video.sh` hace el video.

## Calendario y textos para publicar

Emilio pidió uno al día. En su calendario, a las 7:00 pm: 25/12 daño, 26/12 copiloto, 27/12 horquilla y 28/12 el reel de la
actualización, solo si la versión nueva ya está en itch.io (por eso va al final). El 29/12, con qué carro empezar.

**1. Daño**
> Hit something and the car remembers. 30 minutes to fix it, and it's not always enough. 🔧
> ENGINE or STEERING? Comment one 👇
> Play free in your browser: eragames.itch.io
> #rally #rallycar #cars #carlovers #racinggame

**2. Copiloto**
> Could you drive this at night just by listening? 🎧
> 1 = super tight. 6 = keep your foot in.
> Play free in your browser: eragames.itch.io
> #rally #rallycar #codriver #cars #racinggame

**3. Horquilla**
> How to take a hairpin in 3 steps. Save it for later 📌
> Brake. Handbrake. Full gas.
> Play free in your browser: eragames.itch.io
> #rally #handbrake #drift #cars #racinggame

**4. Con qué carro empezar** (pedido el 25/12/2026: "explique algo del juego y al final diga comments")
> New to rally? Don't start with the fastest car. Start with Rally 3 🟢
> What should I explain next? Comment below 👇
> Play free in your browser: eragames.itch.io
> #rally #rallycar #cars #racing #racinggame

- Datos del menú "Choose a class": Rally 3 "Easiest to start with", Rally 2 "Fast and balanced", Rally 1 "for experts". Están también en la estable.
- Montaje: `promo/semana/arma4.py`.

**5. La historia de 1983** (pedido el 25/12/2026: "una historia de un carro en la vida real y luego dices que por eso lo metimos al juego")
- Datos comprobados: en 1983 un carro de tracción trasera ganó el título de marcas por 2 puntos, cuando el 4x4 empezaba a dominar; es el último
  de tracción trasera en lograrlo. En Montecarlo hizo 1-2, con paradas a media etapa para cambiar llantas. Fuentes: Wikipedia (1983 World Rally
  Championship, Lancia Rally 037), wrc.com, Goodwood.
- **No se nombra la marca ni el modelo real:** la Centella 82 se le parece y ligarlos es un riesgo. Se le pregunta a la gente si lo reconoce.
- La parte histórica va con filtro de cinta de los 80 (`retro` en `render.py`); no son imágenes reales, es el juego.
- Montaje: `promo/semana/arma5.py`.

> In 1983, a car like this was never supposed to win. It won the title by 2 points. 🏆
> Do you know the real car? Comment below 👇
> Play free in your browser: eragames.itch.io
> #rally #groupb #rallycar #classiccars #cars

## Corrección de Emilio (25/12/2026): ritmo de los videos

"Siento que los videos son muy rápidos, hazlos más largos y cuenta más, y los carros se ven muy lentos."

- **Duración:** de 45 a 70 s cuando hay historia, con tomas de 3 a 5 s y pausas entre frases (`CALMA=1` en `voz_bloques.py`, `RITMO` bajo en `corta.py`).
- **Carros a velocidad real:** grabar con `q:5` (el juego mueve el mundo a 0.8 de lo que marca el velocímetro; `q:4` y `q:3` se ven lentos), cámara baja y
  lente abierta, y sin estirar la toma en el montaje. La cámara lenta, solo para un choque.

## Doblaje al español (idea de Emilio, 25/12/2026; eligió la voz de Alex)

Pidió estudiar la voz del reel de Rally Vendetta, que narra en español. Se copia la forma de hablar, no el timbre de esa persona.
Medido con `promo/semana/prosodia.py` (mismo método para todas):

| | Vendetta | Kokoro tal cual (Alex / Santa) | Con `anima.py` (Alex / Santa) |
|---|---|---|---|
| Tono medio | 165 Hz | 132 / 129 | 163 / 162 |
| Rango del tono (semitonos) | 19 | 11.3 / 14.5 | 17.7 / 18 |
| Tiempo callado | 4% | 13% / 12% | 5% / 3% |
| Brillo (2-6 kHz contra 150-1000 Hz) | -5.7 dB | -11.3 / -10.4 | -5.2 / -5.4 |

Receta: Kokoro `em_alex` o `em_santa`, `speed=1.12`, frases con signos de admiración, pausas de 0.12 s, `anima.py <in> <out> 163 1.65` (Alex) o `1.2` (Santa)
y ecualizador con 3 y 5 kHz arriba. `prosodia.py` y `anima.py` usan `praat-parselmouth`. Emilio eligió **Alex**.
En los videos, `voz_es.py` no pone el brillo de 3 y 5 kHz porque ya lo pone `audio.py`.

### 1983 en español (`arma6es.py`, 72 s)

> En 1983, un carro así no tenía oportunidad. Ganó el título por 2 puntos. 🏆
> ¿Sabes cuál es el carro real? Coméntalo 👇
> Juega gratis en tu navegador: eragames.itch.io
> #rally #grupob #autosclasicos #carros #autos

## Video 1, versión larga (`arma7.py`, 44.7 s): reemplaza a la de 17.6 s

Grabado con la **estable del repositorio** (`GAME=<juego>/index.html`, del 24/12). OJO: falta confirmar con Emilio que esa sea la que está en itch.io; si sigue la del 15/11, esa no tiene la asistencia de 30 minutos y primero hay que subir la estable. Datos del código: motor hasta 5 pasos de 5 min (25), dirección pasos de
4 min (28 en el ejemplo), asistencia de 30 min después de los tramos 2, 4, 6 y 8, y el daño pasa al siguiente tramo.

> Every crash has a price. 💥 30 minutes to fix the car. It's never enough.
> Engine or steering: what are you fixing first? 👇
> Play free in your browser: eragames.itch.io
> #rally #rallycar #cars #carlovers #racinggame

**Hashtags (Emilio, 25/12/2026):** nada de #indiegame, #indiedev, #gamedev ni parecidos; van de carros y rally. Se queda #racinggame para que se sepa que es un juego.

## Video 6: presentación del Nopal R2 (25/12/2026, 20.4 s, sin voz)

Referencia de Emilio: el reel de presentación de un carro de Rally Vendetta. Se copió la estructura (nombre por sílabas a oscuras, luz, detalles, acción, logo), no el
carro, las letras, el lugar ni la música. Emilio eligió Nopal R2, bengalas rojas y pidió cambiar la librea: va la **Frenazzo 22**.

- Carpeta `promo/presenta/`: `letras.mjs` (letras 3D desde la fuente del juego), `escena.cjs` (las mete en el juego, bengalas y faros), `tomas.cjs`, `arma.py`.
- La canción va a su tempo real (`--pista ... 150 12.02` = sin estirar, 140.04 bpm); todo cae en sus golpes. En `render.py`, `crudo` deja pasar el neón casi sin filtro.
- Sale Grecia y el Montecarlo nuevo: solo se sube si esa versión está en itch.io.

> NO. PAL. R2. 🌵🔥
> 290 hp, 4×4. Would you take it to Monte Carlo at night?
> Play free in your browser: eragames.itch.io
> #rally #rallycar #cars #carlovers #racinggame

### Versión 2 (la buena), pedida por Emilio el 25/12/2026

"Todo debe de ser de noche, quita la música, el cabrón choca, que vaya rápido", "y todo en Montecarlo". En la versión 1 el freno de mano estrellaba el carro en el cierre.

- `tomas-noche.cjs` + `arma_noche.py` (14.56 s). `escena.cjs` dice al final de cada toma si hubo golpes: **no se entrega ninguna que diga CHOCA**.
- Canción: "Audio original" de digiglow_agency en Instagram; la app dice que puede contener *galangbr - My Pride*. La agrega Emilio desde Instagram, empezando en 0:00;
  no va dentro del video ni en el repositorio. Golpe fuerte cada 1.213 s, cambio en 4.85 s y caída en 9.70 s.

## Voz en español: ya no es Alex (25/12/2026)

Emilio: "corrige la voz de Alex, se escucha como tartamuda, corrige y prueba hasta que suene de verdad". La causa era `anima.py`: al subirle el tono le metía saltos y microcortes.
**No volver a usar `voz_es.py` ni `anima.py`.** Ahora: Supertonic 3, voz `M1`, sin retocar el tono (`voz_es2.py`), 4 tomas por frase y `juez_es.py` elige la mejor.

| | Alex en el video | Voz nueva |
|---|---|---|
| Naturalidad (DNSMOS P.808, de 5) | 3.7 a 3.8 | 3.5 a 4.5, casi todas cerca de 4 |
| Saltos de tono por segundo | 0.3 a 0.7 | 0 en 22 de 26 frases |

- `oye_es.py` transcribe en español (Whisper small): **siempre se corre sobre la mezcla final antes de entregar**.
- "Rallies" se escribe "ralis" en el texto para la voz; "Born to Rally" se genera aparte en inglés con la misma voz.
- La licencia (OpenRAIL) pide decir que la voz está hecha con IA: activar esa etiqueta al publicar o ponerlo en la descripción.

### Segunda corrección de la voz (26/12/2026)

Emilio: "está mucho mejor, pero hay veces donde falla con las pausas, las emociones y las pronunciaciones, revisa".

- **Se graba por bloques, no por frases** (`historia1983es.json` + `graba_es.py`): la emoción y las pausas siguen de una frase a otra. Cada bloque lleva su intención (suspenso, fuerza, euforia...).
- **`juez2_es.py`** revisa palabra por palabra, si hay pausa donde hay puntuación y si el tono corresponde a la intención. `monta_voz_es.py` deja cada pausa en su medida y `arma6es2.py` hace que las escenas sigan a la voz.
- **No escribir "rallies" en guiones en español**: la voz le mueve el acento. Se dice "carreras".
- **Ojo con `estricto_es.py`**: en clips cortos inventa sílabas repetidas ("pero-ero") y se salta los números. Antes de creerle, repetir con medio segundo de silencio delante o con el bloque completo, y comparar con `oye_es.py`.
- La toma tiene que coincidir con lo que se dice: en "ya ni siquiera se presentó" la carretera va vacía.

## Manejar a ciegas (26/12/2026, 7:00 pm)

"Could you drive blind?", 18 s, Montecarlo de noche desde la cabina, sin música, con las llamadas reales del copiloto (`presenta/tomas-ciegas.cjs`, `arma_ciegas.py`). Lo oscuro va aclarado para que se distinga en un celular con luz de día.

### Voces de referencia que pidió Emilio (26/12/2026)

Reels: Corvette (narrador de historia), 12 palabras (explicador rápido), karting (retador). Se copia la **forma de hablar**, nunca se clona la voz: de base solo se usa voz sintética propia.

| | Corvette | 12 palabras | Karting |
|---|---|---|---|
| Tono (Hz) | 127 | 135 | 145 |
| Movimiento del tono (semitonos) | 6.2 | 9.5 | 11.0 |
| Pausa mediana / máxima (s) | 0.57 / 1.45 | 0.15 / 0.18 | 0.50 / silencio para jugar |
| Brillo 5-10 kHz (dB) | -27 | -22 | -21 |

Receta: `cbx_es.py` (Chatterbox multilingüe con base de Supertonic M1; tarda 1 min por frase) -> `ritmo_voz.py` (pausas del estilo) -> `pule_voz.sh` (cuerpo, brillo, volumen parejo, a 48 kHz). La voz nunca se baja a 24 kHz: por eso sonaba apagada.
Pendiente: que Emilio elija estilo; con ese se rehace la historia de 1983.

### Emilio eligió: la voz del Corvette (25/12/2026, noche)

"La quiero idéntica a esta" (reel DhXiKAIuFV0). **No se clona la voz de esa cuenta**; se iguala el estilo. **No renderizar ningún video hasta que Emilio apruebe la voz** (lo pidió así).

- Ese narrador tiene **acento de España** (la c/z suena unos 12 dB más floja que la s). Con base latina nunca iba a sonar igual.
- Receta: `base_corvette.py` -> `graba_cbx.py` (3 tomas, elegir con `parecido.py corvette`) -> `ritmo_voz.py` -> `pule_corvette.sh`.
- Medido, muestra contra Corvette: tono 131/127 Hz, énfasis 8.0/7.6, hueco mediano 0.56/0.57 s, cuerpo 2.6/2.5 dB.

**Versión 2 ("aún más parecida"):** la primera estaba demasiado actuada. Ahora `EXA=.6 graba_cbx.py base_seria.wav ...` (narrador serio), `atempo=1.05` y `pule_corvette.sh`. Distancia de estilo: 4.33 -> 1.58 (el propio Corvette da 1.51 con la misma regla). Pendiente: aprobación de Emilio antes de renderizar.

**Casting de voces (Emilio: "no me gusta, todavía no se parece").** Con el estilo igualado, lo que oye distinto es el timbre. Se le mandaron 6 narradores sintéticos con la misma frase: 1 `am_onyx` (92 Hz), 2 `bm_lewis` (110), 3 `am_michael` (126), 4 `em_alex` (132, única base nativa en español), 5 `bm_george` (138), 6 `am_fenrir` (140). Se hace con `bases_casting.py` -> `casting_es.py` -> `iguala_casting.py`. Otras salidas: voz de catálogo con licencia o la propia voz de Emilio, con su permiso.

**Encontrada: la voz del Corvette es (casi seguro) "Rodrigo", del catálogo de ElevenLabs.** Emilio dijo que la había oído en muchos videos, y eso dio la pista. Comparando con 254 muestras públicas, las 3 primeras son Rodrigo: Spanish Commercial `HfvB83WfJmz9muzlBPPN`, Entertainment Host `Ol36Ik3IUXEnXKMyM7Sr`, Documentary Narrator `v2UIb6nJm38uahTHNpTv`. Parecido 0.950 contra el promedio de Rodrigo (el reel consigo mismo: 0.963; nuestra versión 2: 0.702).

- La voz se **contrata**, no se copia. Falta que Emilio la confirme de oído y consiga un plan con licencia comercial.
- Con los motores gratis no se insiste más: grababa por pedazos y rellenaba con silencio total, y por eso sonaban pegadas. Con Rodrigo se genera **toda la narración en una sola toma**.
- `12 palabras` se parece a Tony / Marcos / Bobby (0.95). La del karting no salió en el catálogo.

**Emilio confirmó: Rodrigo comercial** (`HfvB83WfJmz9muzlBPPN`) es la voz oficial de los videos en español. Para los de inglés se le propusieron Titan (`dtSEyYGNJqjrtBArPCVZ`, recomendada: hecha para narraciones de TikTok/YouTube y cercana a Rodrigo), Marcus (`y0s2ExEMuum3muUnA6Zd`) y Pulse (`mhgBlD8CmCSdwLDOIJpA`). `eleven.py` genera toda la narración en una toma con los tiempos de cada palabra. **Falta el acceso:** cuenta con licencia comercial y clave en el entorno (`api.elevenlabs.io`, encabezado `xi-api-key`), o que Emilio genere el audio en la página y lo mande.

**Emilio eligió Titan** (`dtSEyYGNJqjrtBArPCVZ`) para los videos en inglés. Los textos por grabar están en `TEXTOS-PARA-GRABAR.md`; primero la horquilla, que sale el 27/12.

### Voces creadas por descripción (26/12/2026)

Emilio: "investiga cómo hicieron esas voces y recréalas lo mejor que puedas". Las de catálogo son locutores reales con 30 min a 3 h de estudio y un modelo entrenado solo para cada uno (documentación de ElevenLabs). **No se clona a Rodrigo ni a nadie.** En su lugar: **Qwen3-TTS VoiceDesign 1.7B** (Apache 2.0, Hugging Face oficial) crea una voz original desde una descripción: `disena_voz.py` + `disenos_voz.json`.

- Toda la narración va en **una sola toma** (15 s de voz en 50 s), sin cortar ni rellenar pausas. Antes sonaba pegado por eso.
- Finalistas: A `baritono` semilla 24 (133 Hz, estilo 1.52; el Corvette da 1.51), B `historia` semilla 11, C `docu` semilla 21 (100 Hz).
- La misma semilla con otro texto puede dar otra persona: al grabar la historia completa, comprobar que la voz sigue siendo la elegida. Límite de largo obligatorio (a veces no para de hablar).

**Emilio eligió la B** ("me gusta la B pero todavía la podemos mejorar, que sea como Rodrigo comercial"). La B es una voz **propia**, creada por descripción; sus muestras están en `voces/`. Receta para que actúe como un comercial sin cambiar de persona ni copiar a Rodrigo:

1. `voz-B-original` bajada un poco (`asetrate=24000*0.92,aresample=24000,atempo=1.087`) = quién habla.
2. `exagera_ref.py ... 1.45 1.1 128` sobre esa muestra = cómo actúa. **Solo se exagera la referencia, nunca el audio final.**
3. `LIMPIA=<1> misma_voz.py base <2> ... ` (Qwen3-TTS Base): toda la narración en una toma; probar 3 o 4 semillas y elegir con `parecido.py rodrigo`.
4. `iguala_sonido.py` + `pule_suave.sh`: ecualiza sin comprimir (la versión anterior estaba aplastada).

| | Rodrigo comercial | B original | B mejorada |
|---|---|---|---|
| Tono (Hz) | 131 | 148 | 129 |
| Énfasis (semitonos) | 11.3 | 7.5 | 9.2 |
| Distancia de actuación | 0.2 | 4.0 | 2.5 |

Pedir más energía en la descripción cambia de persona y se va a 200 Hz: no hacerlo.

**Emilio quiere a Rodrigo de verdad, no una imitación** ("sigue muy grave, quiero que sea idéntica a Rodrigo"). Dejar de imitarlo. Camino encontrado: JSON2Video deja generar con Rodrigo (y con Titan) con cuenta gratis y sin tarjeta, hasta 60 s por audio; su página dice que se puede publicar en YouTube, TikTok y anuncios. No se leyeron sus términos (edad mínima): que los revise con un adulto. Con el audio que mande: alinear palabras, ajustar escenas, enseñárselo y **no renderizar sin su visto bueno**.

**Corrección (26/12/2026): el camino gratis de JSON2Video no sirve para publicar.** Emilio lo probó: el plan gratis mete **música de fondo**, marca de agua, 500 letras por texto y la descarga sale con candado. Mandó grabaciones de pantalla; la voz sí es Rodrigo, pero vienen con música y les faltan dos pedazos (de "llenas de nieve" a "¡Quedaron primero, y segundo!" y de "tu navegador" al final). **No quitar esa música ni usar esas grabaciones en un video publicado**: es justo lo que cobra esa página. Camino recomendado: ElevenLabs Starter (1 dólar el primer mes, con licencia comercial, texto completo en una toma), a nombre de un adulto.

**Aclaración de Emilio (26/12/2026): no quiere una copia de Rodrigo, quiere su voz B con los graves y agudos de Rodrigo.** La B mejorada sonaba "muy grave" aunque el tono fuera igual: tenía 5 dB de más entre 80 y 160 Hz. Receta nueva:

1. `voz-B-ligera` (la B original con `asetrate=24000*1.06,aresample=24000,atempo=0.9434`: más joven) = quién habla.
2. `voz-B-ligera-actuacion` (`exagera_ref.py ... 1.5 1.1 140`) = cómo actúa.
3. `misma_voz.py` con `LIMPIA=`, semillas 1 a 3, y `balance.py` para el sonido (seis bandas: -3 -1 -8 -13 -26 -30 dB, sin comprimir).

Medido, Rodrigo contra B nueva 1: tono normal 130/133 Hz, sube a 225/232 Hz, énfasis 11.3/10.8. Usar siempre `gravesagudos` por bandas: "grave" para él es el retumbe, no la nota.

**Números que pidió Emilio para la voz B:** graves 80-160 Hz a -3, tono normal 130 Hz, sube hasta 225 Hz, agudos 4-7 kHz a -26. Logrado con la toma `J_1` (semilla 1): `asetrate=24000*0.973,aresample=24000,atempo=1.02775` y `balance.py` con sus valores por defecto. Medido en el archivo final con `gravesagudos.py`: -2.8, 129 Hz, 227 Hz y -25.7. Pendiente: su visto bueno para grabar la historia completa.

**Clavados (26/12/2026):** Emilio pidió cerrar las décimas. `clava.py` deja la toma `J_1` en -3.0 dB, 130 Hz, 225 Hz y -26.0 dB (medido con decimales en el archivo final): `voces/voz-B-clavada.mp3`. Mueve el tono variando la velocidad (sin PSOLA) y el sonido con ecualizador `[-14.4, -10.4, 3.0, 6.5, -7.05, -7.5]`. Las mediciones de tono bailan hasta 2 a 5 Hz con cambios mínimos: en la narración completa se buscan los mismos valores **de promedio**, no frase por frase.

### Que actúe, no solo que dé los números (26/12/2026)

Emilio aprobó grabar la historia completa con la B clavada, pero pidió más: que en "y aun así ganó el título" esté sorprendido, que estudie cómo hacen los tonos los videos con voces tipo Rodrigo y que **se sienta que alguien la está haciendo**, no solo igualar frecuencias. (Instagram no se puede explorar sin sesión: se estudiaron los tres reels que él mandó.)

Lo que hace el narrador del Corvette, frase por frase (`actua.py`):
- Deja la frase **abierta arriba** (termina 9 a 14 semitonos arriba), calla 0.14 s y **remata abajo** (-5 a -8).
- Calla 1.4 s antes del giro. Una sola palabra explota por frase. Baja el volumen en los detalles.

Receta: `escenas_actuadas.json` (persona fija + dirección de actor por escena) -> `disena_voz.py` actúa -> se baja al tono de la B (`asetrate=24000*0.8,atempo=1.25`) -> la B la hace suya: `misma_voz.py` imitando esa toma (más limpia, 4.15 a 4.29) o `pasa_actuacion.py` (conserva más la sorpresa, 3.8). **Siempre transcribir después**: sin bajar antes el tono, "ganó" sonaba a "que no". `balance.py` con `SINCOMP=1 LUFS=-18` para no aplastar los volúmenes.

**Referencia final de Emilio: la voz de Rally Vendetta** (reels DhX55zzguJO con 113 mil likes, DhXaSCvA3AG y DhVI1d4AKLJ): "quiero una así, con el asombro, la risa, el acento... pero ya tenemos la base de la última que hiciste". No se copia su voz ni sus frases; se aprende cómo actúa:

- Tono normal de **160 a 187 Hz** (la B clavada en 130 sonaba a documental). Pausas de 0.2 s y una grande para el golpe. Volumen que sube y baja unos 4 dB.
- **El guion está hablado, no leído**: reacciones ("y ojo", "pues no", "¿y sabes qué?"), repetir para asombrarse, risa escrita ("jajaja").

Receta que lo logró: `misma_voz.py` con `LIMPIA=<B clavada>`, referencia `voces/voz-B-sorprendida` y temperatura .95, sobre `GUION-1983-HABLADO.md`. Salió con risa real, 150 a 162 Hz y la misma persona (0.95).

**Emilio descartó la B viva (26/12/2026):** "el jaja está de la verga y otra vez está artificial, hay que quitar esta de base y hacer una nueva con lo que ya sabemos". Causa probable: demasiados pasos (bajar tono, exagerar, convertir, ecualizar hasta 14 dB). **Reglas nuevas:** nada de risas escritas; la voz nace actuada en `disena_voz.py` y casi no se procesa; como mucho UN paso de `misma_voz.py` con la muestra sin tocar. Casting nuevo en `voces_nuevas.json`.

**Casting nuevo, finalistas sin procesar** (12 voces, `voces_nuevas.json`, semillas 41 a 43; muestras en `voces/nueva-*`): 1 `dev_41` (150 Hz, la de más contraste; graves y agudos -2 2 -5 -11 -23, casi los que pidió Emilio, de nacimiento), 2 `dev_43` (180 Hz, pausas de 0.25 a 0.48 s, como Rally Vendetta), 3 `creador_42` (168 Hz, más tranquila). Solo se les ajustó el volumen. La que elija se usa **sin tocar** como muestra de `misma_voz.py` para la historia completa.

**Historia completa con las voces nuevas (una sola toma, guion fijo `historia1983hablada.json`):** voz 1 `dev_41` 70.7 s (136 Hz, la de más contraste, sin palabras perdidas), voz 3 `creador_42` 75.4 s (171 Hz, más pareja). La 2 (`dev_43`) se fue de 181 a 245 Hz en el texto largo: se regraba. **Comprobar siempre el tono de la toma larga contra la muestra.** "Born to Rally" sale con acento de España ("bon tu rali"). Pendiente: que Emilio elija.

**Emilio: "pero no tienen el tono español". Tenía razón** (26/12/2026): todas las voces de Qwen salían latinas aunque se pidiera acento de España. **Medir siempre con `acento_espana.py`** (cuánto más floja es la c/z que la s): Corvette 9.0 dB, Rally Vendetta 9.1, voz 1 de la historia completa 1.6 (latina).

Cómo se logró: descripción **en español** con acento de Valladolid y texto con "¿sabéis?", "os cuento", "vosotros" (`voces_acento.json` + `.txt`); de 5 voces solo una salió española (`esp`, semilla 53). Su parte tranquila (`voces/acento-espana.mp3`) pone el acento y la voz 1 (`voces/nueva-dev_41.mp3`) pone la persona: `LIMPIA=dev_41 MEZCLA=.78 misma_voz.py`. Resultado: 12.0 dB, 135 Hz, sube a 214. El guion también va en español de España. Acabado: `suave.sh` y nada más.

**VOZ APROBADA POR EMILIO (26/12/2026, dijo "Sí"):** `voces/VOZ-APROBADA.flac` (+ `.txt`), 135 Hz, acento de España 12 dB. Es la voz oficial de los videos en español. Para cualquier texto nuevo se usa **esa muestra como única referencia** (`misma_voz.py base VOZ-APROBADA.wav VOZ-APROBADA.txt texto.txt Spanish salida 1,2 .85`), sin `LIMPIA` ni mezcla: con la mezcla, el texto largo se fue a 101 Hz. Comprobar siempre: acento de más de 7 dB, tono normal de 125 a 150 Hz y `revisa_historia.py`. Subtítulos del guion nuevo: `subtitulos_hablada.json`.

**Historia de 1983 completa con la voz aprobada:** `voces/historia-1983-voz.flac` (semilla 1, 64 s, 143 Hz, acento 13.8 dB, guion completo) y `...-toma2.flac` (semilla 2, 141 Hz, 11.3 dB). Acabado `suave.sh entrada salida -5 4`. Pendiente: visto bueno de Emilio al audio completo; después, montar el video con `subtitulos_hablada.json` y enseñárselo.

### ¿Hay un "ElevenLabs gratis" con mejor acabado? (26/12/2026, revisado en páginas oficiales)

Emilio oyó la historia completa y dice que estas voces "no tienen muy buen acabado".

- **ElevenLabs gratis:** 10 mil créditos al mes, sin licencia comercial, hay que poner "elevenlabs.io" en el título, algunas voces cerradas, mayores de 18.
- **Gemini 3.8 Flash TTS (Google AI Studio): la mejor opción gratis.** Entrada y salida "Free of charge", cientos de voces con acentos, dirección de estilo, etiquetas como `<laugh>`, `<gasp>`, `<short pause>`. Google no reclama la propiedad del audio. Condiciones: **mayor de 18**, uso "profesional o de negocio", lo que se escribe puede usarse para mejorar sus productos, México incluido. No clonar voces ajenas con su función de réplica.
- Google Chirp 3 HD: 1 millón de letras gratis al mes, pero pide activar cobro con tarjeta. Azure: 500 mil letras gratis al mes.

Plan: un adulto crea la clave gratis en AI Studio y la guarda en el formulario seguro (`generativelanguage.googleapis.com`, encabezado `x-goog-api-key`); luego casting de voces de España con el guion fijo, midiendo con `acento_espana.py`.

**Gemini TTS ya funciona** (clave gratis guardada por Emilio como secreto de red en el entorno Juegos, 26/12/2026; `gemini_voz.py`). 2,150 voces, 12 de hombre con acento castellano. Casting de 7; finalistas con la historia completa (guion fijo, `estilo_gemini.txt`), una sola toma, acabado `suave.sh ... -2 3`:

| Voz | Acento (dB) | Tono normal / sube | Contraste (tono, golpe, volumen) |
|---|---|---|---|
| 1 `es-es-concierge-4` (35 años) | 16.5 | 125 / 249 Hz | 4.0 / 5.6 / 2.7 |
| 2 `es-es-csagent-3` (32) | 17.7 | 111 / 197 Hz | 2.8 / 5.8 / 2.2 |
| 3 `es-es-podcaster-7` (51, radio) | 12.9 | 115 / 184 Hz | 3.4 / 4.2 / 2.1 |

Límite gratis: a la tercera petición seguida contesta 429; el programa espera y reintenta. "Born to Rally" sale con acento español en las tres (en la 2 suena a "vol en tu rally"). Pendiente: que Emilio elija.

**VOZ OFICIAL EN ESPAÑOL, elegida por Emilio (26/12/2026, "la uno está cabrona"): Gemini TTS `es-es-concierge-4`** con `estilo_gemini.txt` y acabado `suave.sh entrada salida -2 3`. Sustituye a `VOZ-APROBADA`. La historia de 1983 completa ya está grabada: `voces/google-concierge-4.mp3` (77 s). Falta: "Born to Rally" con mejor pronunciación y montar el video con `subtitulos_hablada.json`.
