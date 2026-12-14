export const TEXTOS = {
  titulo: 'Calle Sombra',
  subtitulo: 'Debes quince mil pesos, tienes diez días y el barrio no perdona.',
  notaInicio: 'Obra de ficción de ERAGames. Joystick a la izquierda para caminar, botón de acción a la derecha para tratar.',
  productos: [
    { id: 'p1', nombre: 'Chispa Azul', descripcion: 'Chispas de fantasía que brilla un ratito. Barato y fácil de vender.' },
    { id: 'p2', nombre: 'Cometa Neón', descripcion: 'Brillo de neón en una bolsita sellada. Todos lo quieren, neta.' },
    { id: 'p3', nombre: 'Gema Lunar', descripcion: 'Gemas de fantasía que cambian de color. Caro, pero deja buena ganancia.' }
  ],
  intro: [
    'Güey, le debes quince mil pesos a El Flaco. Tienes diez días para pagar.',
    'Consigue mercancía con el proveedor de la noche. No preguntes de dónde sale.',
    'Véndela en la calle, junta el dinero y guárdalo en el escondite.',
    'Y ojo: no llames la atención de la policía, chale. Aguas con las patrullas.'
  ],
  flaco: {
    nombre: 'El Flaco',
    saludo: [
      'Mira nomás quién llega. ¿Traes la lana o vienes a dar lástima?',
      'Ya sabes cuánto me debes, carnal. Quince mil, ni un peso menos.',
      'Habla rápido, que tengo prisa y tú no eres el único deudor.'
    ],
    pagoParcial: [
      'Abono recibido. Bien ahí, pero todavía me debes algo, güey.',
      'Con eso ya me calmo un poco. Pero no te confíes, eh.'
    ],
    pagoTotal: [
      'Liquidado. Hasta me caes bien, neta. Ahora lárgate de mi vista.'
    ],
    sinDinero: [
      '¿Y el dinero? Neta que no me hagas perder el tiempo, carnal.',
      'Sin lana no hay trato. Tráeme algo de efectivo y luego hablamos.'
    ],
    recordatorio: [
      'Oye, te quedan {dias} días para pagarme. No se me olvida, eh.',
      'Son {dias} días, carnal. El reloj no se detiene por nadie.',
      'Quedan {dias} días. Aguas, que mis muchachos ya te andan buscando.'
    ],
    plazoVencido: 'Se acabó el plazo y no pagaste. El Flaco ya no quiere verte en la calle, carnal.'
  },
  proveedor: {
    nombre: 'El Tío Pulgas',
    saludo: [
      'Psst, tú. ¿Vienes por lo que no se pregunta? Acércate despacio.',
      'Aquí no vendemos nada del día, eso es pa los turistas de Tlalpan.',
      'Si traes la lana, hacemos negocio. Si no, pues ya ni modo.'
    ],
    compra: [
      'Mercancía lista, güey. Te la doy al precio de siempre, no me hagas regatear.',
      'Aquí tienes. Cuídala, que es delicada y el barrio está lleno de chismosos.'
    ],
    sinDinero: [
      'Sin billete no hay mercancía, carnal. Regresa cuando tengas la lana.',
      'Chale, no me alcanza para fiarte. Ve a juntar y te espero.'
    ],
    cerrado: 'De día no atiendo, carnal. Búscame de ocho de la noche a cinco de la mañana.'
  },
  escondite: {
    nombre: 'La bodega de la tía Chona',
    guardar: 'Guardaste el dinero detrás de los botes de chiles. Nadie lo va a buscar ahí, neta.',
    sacar: 'Sacaste lo que necesitabas. Ojo, que la tía Chona lleva la cuenta de todo.',
    descanso: 'Dormiste un rato en la bodega. El calor bajó y ya te sientes con más ánimo.'
  },
  clientes: [
    {
      nombre: 'Guadalupe Ríos', apodo: 'La Lupi', personalidad: 'tacaña',
      saludo: 'Ay, mijo, ¿qué traes? Pero no me cobres de más, que la pensión no alcanza.',
      acepta: 'Va, va. Pero ya sabes, esto es nomás pa hoy.',
      rechaza: 'No, no, mijo. Yo con eso no me meto, ni de chiste.',
      regatea: 'Mijo, está carísimo. Te doy la mitad y me la llevo, ¿sí o no?'
    },
    {
      nombre: 'Brandon Ocampo', apodo: 'El Brando', personalidad: 'presumido',
      saludo: 'Wey, soy el rey de la colonia y todos me conocen. Dame lo mejor, carnal.',
      acepta: 'Órale, eso sí es de calidad. Te pago y todos van a saber quién soy.',
      rechaza: 'Nah, eso es para gente de menos clase. Yo ando con otra onda, carnal.',
      regatea: 'Mmm, ese precio no me va. Yo ya tengo fama, tú baja un poco.'
    },
    {
      nombre: 'Xóchitl Ramírez', apodo: 'La Xochi', personalidad: 'nerviosa',
      saludo: 'Shh, ¿eres tú? Háblame bajito, que ahorita pasa una patrulla.',
      acepta: 'Ya, ya, dámela rápido. Ay, nomás no me vayas a delatar.',
      rechaza: 'No, no, mejor no. Me da mucho miedo, perdón.',
      regatea: 'Es mucho dinero para mí, ¿no me la das un poquito más barata?'
    },
    {
      nombre: 'Jesús Mancilla', apodo: 'El Abuelo', personalidad: 'amable',
      saludo: 'Hijo, siéntate un rato. ¿Qué te hace falta en esta vida tan pesada?',
      acepta: 'Gracias, hijo. Dios te bendiga, aquí tienes tu lana.',
      rechaza: 'Ay, hijo, ya no me acuerdo de esas cosas. Mejor cuéntame de ti.',
      regatea: 'Hijo, con mi pensión no llego. ¿Me haces precio de amigo?'
    },
    {
      nombre: 'Karen Ballesteros', apodo: 'La Güera', personalidad: 'desconfiada',
      saludo: 'Oye, ¿y tú de dónde sales? No me des mala espina, ¿eh?',
      acepta: 'Está bien, pero si me sale mal, te busco y te lo cobro.',
      rechaza: 'No, no me late. Tu cara no me da confianza, carnal.',
      regatea: 'Antes de pagar quiero probarla. Y luego vemos el precio.'
    },
    {
      nombre: 'Tomás Ruiz', apodo: 'El Tomi', personalidad: 'fiestero',
      saludo: '¡Qué onda, carnal! Hoy es noche de fiesta en Coapa, ¿traes algo bueno?',
      acepta: '¡Simón! Con esto la fiesta va a estar épica, nos vemos después.',
      rechaza: 'Ahorita no, carnal, que ya traigo la cruda de ayer.',
      regatea: 'Sale, sale, pero bájale un poquito, que aún no cobro la quincena.'
    },
    {
      nombre: 'Nidia Ortega', apodo: 'La Nidia', personalidad: 'chismosa',
      saludo: 'Ay, ¿tú eres el muchacho nuevo? Ya me contaron todo lo del barrio, ¿sabías?',
      acepta: 'Va, va. Pero no le digas a nadie que me vendiste, ¿eh?',
      rechaza: 'No, mejor no. Ya sabes cómo es la gente aquí, todos hablan.',
      regatea: 'Te pago bien si me cuentas quién más anda comprando, ¿trato?'
    },
    {
      nombre: 'Francisco Villalba', apodo: 'El Pancho', personalidad: 'despistado',
      saludo: 'Perdón, ¿qué decías? Estaba viendo el celular, se me fue la onda.',
      acepta: 'Ah, sí, sí. ¿Cuánto era? Espérame, que busco en la cartera.',
      rechaza: 'Ya se me olvidó para qué era. Mejor otro día, carnal.',
      regatea: 'Uy, ¿tanto? ¿Me lo dejas en la mitad? Así ya me acuerdo de todo.'
    },
    {
      nombre: 'Valeria Monroy', apodo: 'La Vale', personalidad: 'coqueta',
      saludo: 'Hola, guapo. Me dijeron que tú tienes lo que nadie más tiene.',
      acepta: 'Ay, qué suerte la mía. Toma tu dinero y no me hagas esperar.',
      rechaza: 'Mmm, no gracias. Mejor sigue buscando clientes, que aquí no hay tanta lana.',
      regatea: 'Si me das descuento, te invito un café en la esquina, ¿va?'
    },
    {
      nombre: 'Ramiro Sánchez', apodo: 'El Maestro', personalidad: 'enojón',
      saludo: '¿Y tú qué quieres? No tengo tiempo para perder con muchachos.',
      acepta: 'Ya, ya, ni modo. Dame eso y lárgate, que tengo trabajo.',
      rechaza: 'Ni de chiste, carnal. Me caes gordo y no vuelvas a pararte aquí.',
      regatea: 'Está muy caro para lo que es. Te doy la mitad o me voy.'
    },
    {
      nombre: 'Mariana Ledesma', apodo: 'La Marce', personalidad: 'amable',
      saludo: 'Hola, ¿cómo estás? Ando de turno, así que nomás me das un minuto.',
      acepta: 'Gracias, de verdad. Me ayuda mucho para aguantar la semana.',
      rechaza: 'Gracias, pero no. Tengo a mis hijos y no quiero problemas.',
      regatea: 'Yo sí quiero, pero el sueldo no da para tanto. ¿Me lo bajas un poco?'
    },
    {
      nombre: 'Eduardo Lomelí', apodo: 'Lalo el Chistoso', personalidad: 'bromista',
      saludo: 'Órale, ¿ya viniste a traer la alegría del barrio? Pues dame, dame.',
      acepta: 'Jajaja, qué buena onda. Ya, ya, te pago con puro chiste.',
      rechaza: 'Jajaja, ni de chiste, carnal. Te lo pago cuando me hagas reír de verdad.',
      regatea: 'Ese precio es un chiste, ¿eh? Mejor te doy la mitad y nos reímos.'
    },
    {
      nombre: 'Graciela Espinoza', apodo: 'La Chela', personalidad: 'curiosa',
      saludo: '¿Y eso qué es lo que traes en la mochila, mijo? Ándale, enséñame.',
      acepta: 'Ay, qué bonito. Aquí está tu lana, y no le digas a mi hija.',
      rechaza: 'No, mijo, yo no me meto en esas cosas. Ya me voy con mis tamales.',
      regatea: 'Mijo, sólo tengo para la mitad. ¿Me fías un poquito, por favor?'
    },
    {
      nombre: 'Rodrigo Tapia', apodo: 'El Rodri', personalidad: 'impaciente',
      saludo: 'Ya, ya, ¿qué onda? Tengo cinco minutos antes de que me corran.',
      acepta: 'Sale, aquí va el billete. Dámela rápido que el tiempo corre.',
      rechaza: 'No hay tiempo, güey. Me voy, no me esperes.',
      regatea: 'Ese precio no, rápido, dame algo más bajo y ya.'
    },
    {
      nombre: 'Ernestina Cruz', apodo: 'Doña Erna', personalidad: 'tímida',
      saludo: 'Perdone, ¿usted es el que vende? Es que me da pena preguntar, la verdad.',
      acepta: 'Ay, gracias. Aquí tiene, no me vaya a juzgar, por favor.',
      rechaza: 'Perdone, pero no. Me da mucha pena, de verdad.',
      regatea: 'Pues nomás tengo esto. ¿Le alcanza, o lo dejamos así?'
    },
    {
      nombre: 'Gerardo Salinas', apodo: 'El Licenciado', personalidad: 'educado',
      saludo: 'Buenas noches. Vengo a tratar un asunto de negocios, si me permite.',
      acepta: 'Muy bien, el trato está hecho. Le agradezco la discreción, joven.',
      rechaza: 'Lo siento, pero mi reputación no lo permite. Buenas noches.',
      regatea: 'Le ofrezco un precio más razonable. Tómelo o déjelo, joven.'
    }
  ],
  policia: {
    alerta: [
      '¡Alto ahí! Oye, tú, ven para acá. Nomás quiero platicar contigo.',
      'Ya te vi, güey. Esa mochila no me late nada, aguas.',
      'Ni te hagas, carnal. Te estamos viendo desde la patrulla.'
    ],
    persecucion: [
      '¡Ya párate, carnal! No corras que no llegas a ningún lado.',
      '¡Ahí va! ¡Que no se escape por el callejón del mercado!'
    ],
    perdido: [
      'Se nos fue en una combi. Ya ni lo vemos, pero no se me pierda el rastro.',
      'Chale, se bajó y se metió entre la gente. Lo perdimos por ahora.'
    ],
    atrapado: 'Te agarraron, carnal. Te quitaron parte de la mercancía y del dinero, y ni modo de negociar.'
  },
  avisos: {
    noTienesMerca: 'No traes mercancía, carnal. Ve con el proveedor primero.',
    ventaHecha: '¡Venta hecha! El dinero ya está en tu bolsa.',
    calorAlto: 'Mucho calor encima. La policía anda cerca, aguas.',
    amanecer: 'Amaneció. Te quedan {dias} días para pagarle a El Flaco.',
    anochecer: 'Anocheció. Hora de trabajar, el proveedor ya abrió.',
    guardado: 'Dinero guardado en el escondite. Ya no lo traes encima.',
    cerca: 'Estás cerca de alguien que quiere comprar.',
    inventarioLleno: 'Ya no cargas más, güey. Vende o guarda algo primero.'
  },
  lugares: {
    estadio: 'Se oye la porra desde el Estadio Azteca. Hoy hay partido, carnal.',
    plazaCoapa: 'Plaza Coapa a esta hora: puestos cerrando y perros callejeros.',
    acoxpa: 'Acoxpa huele a tacos y a camión. Mucha gente con prisa.',
    tren: 'El Tren Ligero pasa retumbando y tapa cualquier plática.',
    periferico: 'El Periférico ruge con tráfico. Mejor no cruces por aquí.',
    tlalpan: 'Tlalpan: claxons, puestos y gente que nunca se queda quieta.',
    alameda: 'La Alameda del Sur, tranquila: parejas, señoras y perros paseando.',
    hueso: 'Calzada del Hueso: humo de carnitas, vendedores y mucho ojo sobre ti.',
    perisur: 'Perisur: aparadores brillantes, señoras con bolsas y guardias atentos.',
    cuicuilco: 'Cuicuilco: pirámide vieja, pasto alto y parejas que no se quieren ir.',
    rectoria: 'Rectoría: murales enormes, estudiantes con prisa y mucha plática.',
    biblioteca: 'La biblioteca huele a papel viejo. Mejor habla bajito, güey.',
    olimpico: 'El Olímpico Universitario se oye desde lejos. Hoy hay entrenamiento.',
    parroquia: 'La parroquia tiene campanas y un señor rezando en la banca de atrás.',
    viveros: 'Los Viveros: árboles altos, corredores madrugadores y perros sueltos.',
    zocalo: 'El Zócalo: banderas, turistas y vendedores por todos lados, güey.',
    catedral: 'La Catedral se ve enorme. Aquí nadie quiere problemas, carnal.',
    palacio: 'El Palacio: patio con murales, guardias y mucho turista tomando fotos.',
    torreLatino: 'La Torre Latinoamericana se ve desde todas partes, carnal.',
    bellasArtes: 'Bellas Artes brilla de noche. Se oye música de algún concierto.',
    angel: 'El Ángel: pura gente celebrando, güey. Ahí se respira libertad.',
    chapultepec: 'Chapultepec: bosque, lago y familias comiendo elote bajo los árboles.',
    reforma: 'Reforma: camiones, edificios altos y gente bien vestida, con prisa.'
  },
  escondites: {
    coapa: 'La bodega de la tía Chona',
    coyoacan: 'La troje de don Chucho, detrás de los costales de maíz',
    centro: 'La lavandería de don Toño, en el cuarto de atrás'
  },
  zonas: {
    coapa: { nombre: 'Coapa', llegada: 'Coapa otra vez. Los puestos huelen a tacos y los perros ya te conocen.' },
    coyoacan: { nombre: 'Coyoacán–CU', llegada: 'Coyoacán: calles empedradas, jardines y universitarios con mochila pesada.' },
    centro: { nombre: 'Centro', llegada: 'El Centro: claxons, vendedores y gente con traje que no te quita el ojo.' }
  },
  personajes: {
    tuercas: {
      nombre: 'El Tuercas',
      saludo: [
        'Órale, ¿tú eres el de Coapa? Pues apúrate, que el partido ya empezó.',
        'Vengo por lo mío, carnal. Tres unidades y no me hagas esperar.'
      ]
    },
    maestra: {
      nombre: 'La Maestra',
      saludo: [
        'Mijo, siéntate. Aquí en Coyoacán las cosas se hacen con calma y buen gusto.',
        'Yo sé quién eres. Dime qué traes y te digo qué te conviene.'
      ],
      compra: [
        'Esto sí me sirve. Te lo pago justo, y no vuelvas a venderle a mi sobrino.',
        'Bien hecho. Aquí tienes tu lana, y ojo con los de CU, que son muy chismosos.'
      ],
      sinDinero: [
        'Sin dinero no hay tratos, mijo. Vuelve cuando traigas algo de lana.',
        'No te puedo fiar, la vida está muy cara. Ve a juntar y regresa.'
      ]
    },
    cuca: {
      nombre: 'Doña Cuca',
      saludo: [
        'Ay, mijo, ¿tú eres el que va a llevar el sobre? Cuidado con el camino.',
        'Toma, es para El Flaco. No lo abras, que me dan miedo esas cosas.'
      ]
    },
    ramiro: {
      nombre: 'Don Ramiro',
      saludo: [
        'Pásele, joven. Un hombre como usted no llega al Centro por casualidad.',
        'Me han hablado de usted. Espero que sea tan puntual como dicen.'
      ],
      compra: [
        'Excelente calidad. Le pago lo justo, y no lo haga esperar a El Flaco.',
        'Muy bien. Con gente como usted sí vale la pena hacer negocios.'
      ],
      pago: [
        'Aquí tiene su parte, joven. Recuerde que en el Centro todo se sabe.',
        'Esto es suyo. Siga así y tendrá más amigos que deudas, créame.'
      ]
    },
    rubio: {
      nombre: 'Comandante Rubio',
      gritos: [
        '¡Ya te tengo en la mira, carnal! Ni te escondas, que no te salvas.',
        '¡Alto a la policía! ¡Cuidado con los Cuervos, que también te buscan!',
        '¡Te voy a agarrar, güey, aunque tenga que seguirte hasta Coyoacán!'
      ]
    }
  },
  clientesZona: {
    coyoacan: [
      {
        nombre: 'Paola Mendieta', apodo: 'La Pao', personalidad: 'tacaña',
        saludo: 'Ay, qué onda. Sólo traigo lo justo para el camión, ¿sí me entiendes?',
        acepta: 'Ya va, toma el billete. Pero no me lo cobres de más, eh.',
        rechaza: 'Mejor no, güey. Mi mamá me mata si llego con cosas raras.',
        regatea: 'Está carísimo. Te doy la mitad y ya, ni me pidas más.'
      },
      {
        nombre: 'Iván Salazar', apodo: 'El Iván', personalidad: 'nervioso',
        saludo: 'Hola... ¿estás seguro de que aquí no hay policías? Háblame bajito.',
        acepta: 'Ya, ya, dámela rápido. Nomás no le digas a nadie que compré.',
        rechaza: 'No, no, perdón. Me da mucho miedo, de verdad.',
        regatea: 'Es mucho para mí, ¿no me la das más barata? Por favor, carnal.'
      },
      {
        nombre: 'Ximena Ordaz', apodo: 'La Xime', personalidad: 'presumida',
        saludo: 'Mira nomás, un vendedor. Yo ya tengo galería y todos me conocen.',
        acepta: 'Órale, esto sí va con mi estilo. Te pago y me tomo una foto.',
        rechaza: 'Nah, no va con mi onda. Eso es para gente de otra colonia.',
        regatea: 'Mmm, no me convence ese precio. Baja un poco, que yo ya soy famosa.'
      },
      {
        nombre: 'Héctor Bautista', apodo: 'Don Chayo', personalidad: 'amable',
        saludo: 'Hijo, siéntate a tomar un agua de horchata. Hace mucho calor, ¿verdad?',
        acepta: 'Gracias, hijo. Dios te bendiga, aquí tienes tu billete.',
        rechaza: 'Ay, hijo, ya no me metas en esos rollos. Mejor cuéntame de ti.',
        regatea: 'Con mi jubilación no llego, hijo. ¿Me haces precio de vecino?'
      },
      {
        nombre: 'Renata Villegas', apodo: 'La Rena', personalidad: 'desconfiada',
        saludo: 'Oye, ¿y tú no eres de los que andan con la patrulla? Dime la verdad.',
        acepta: 'Está bien, pero si me sale mal, te busco en CU y te lo cobro.',
        rechaza: 'No me late tu cara, güey. Mejor me voy por otro lado.',
        regatea: 'Antes de pagar la quiero probar. Y luego vemos el precio.'
      },
      {
        nombre: 'Alonso Quiroz', apodo: 'El Alonsito', personalidad: 'fiestero',
        saludo: '¡Qué onda, carnal! Hoy hay fiesta en el jardín, ¿traes algo bueno?',
        acepta: '¡Simón! Con esto la peda va a estar épica, nos vemos en la noche.',
        rechaza: 'Ahorita no, carnal, que mañana tengo examen de Cálculo.',
        regatea: 'Sale, pero bájale un poquito, que aún no cobro la beca.'
      },
      {
        nombre: 'Mónica Peñaloza', apodo: 'La Moni', personalidad: 'chismosa',
        saludo: 'Ay, tú eres el muchacho nuevo del barrio, ¿verdad? Ya me contaron.',
        acepta: 'Va, va. Pero no le digas a mi vecina que te compré, ¿eh?',
        rechaza: 'No, mejor no. Aquí todos hablan y luego se arma el pleito.',
        regatea: 'Te pago bien si me dices quién más anda vendiendo, ¿trato?'
      },
      {
        nombre: 'Emiliano Serrano', apodo: 'El Emi', personalidad: 'bromista',
        saludo: 'Órale, ¿ya viniste a traer el chisme del día? Pues dame, dame.',
        acepta: 'Jajaja, qué buena onda. Te pago con puro chiste, ¿va?',
        rechaza: 'Jajaja, ni de chiste, güey. Te lo pago cuando me hagas reír de verdad.',
        regatea: 'Ese precio es un chiste, ¿eh? Mejor te doy la mitad y nos reímos.'
      },
      {
        nombre: 'Lucía Trejo', apodo: 'La Lu', personalidad: 'tímida',
        saludo: 'Perdón, ¿usted vende? Es que me da pena preguntar, la verdad.',
        acepta: 'Ay, gracias. Aquí tiene, no me vaya a juzgar, por favor.',
        rechaza: 'Perdón, pero no. Me da mucha pena, de verdad.',
        regatea: 'Pues nomás tengo esto. ¿Le alcanza, o lo dejamos así?'
      },
      {
        nombre: 'Ricardo Ocaña', apodo: 'El Richi', personalidad: 'despistado',
        saludo: 'Perdón, ¿qué decías? Estaba viendo el libro, se me fue la onda.',
        acepta: 'Ah, sí, sí. ¿Cuánto era? Espérame, que busco en la mochila.',
        rechaza: 'Ya se me olvidó para qué era. Mejor otro día, carnal.',
        regatea: 'Uy, ¿tanto? ¿Me lo dejas en la mitad? Así ya me acuerdo de todo.'
      }
    ],
    centro: [
      {
        nombre: 'Sergio Landa', apodo: 'El Güero Sergio', personalidad: 'nervioso',
        saludo: 'Shh, aquí no. Pasa rápido, que mi jefe anda en la oficina de enfrente.',
        acepta: 'Va, dámela y lárgate. Si me ven, nunca te conocí.',
        rechaza: 'No, no, perdón. Me van a correr si me ven con eso.',
        regatea: 'Es mucho para lo que gano. ¿Me das un descuento, por favor?'
      },
      {
        nombre: 'Abril Cervantes', apodo: 'La Abril', personalidad: 'presumida',
        saludo: 'Ay, mira, un vendedor. Yo trabajo en un corporativo, ¿sabías?',
        acepta: 'Órale, esto sí va con mi estilo. Te pago y se lo cuento a todas.',
        rechaza: 'Nah, eso es para otra clase de gente, carnal.',
        regatea: 'No manches, ese precio. Baja un poco que yo ya tengo fama aquí.'
      },
      {
        nombre: 'Mario Jiménez', apodo: 'Don Mario', personalidad: 'tacaño',
        saludo: 'Oiga, ¿y eso cuánto cuesta? Nomás dígame el precio, pero no me engañe.',
        acepta: 'Bueno, bueno. Aquí tiene, pero es la última vez que pago tanto.',
        rechaza: 'No, joven. Yo ya tengo mis proveedores de confianza.',
        regatea: 'Eso está carísimo. Le doy la mitad y se la lleva o la deja.'
      },
      {
        nombre: 'Verónica Solís', apodo: 'La Vero', personalidad: 'curiosa',
        saludo: 'Hola, soy de Puebla y vine de paseo. ¿Qué traes en esa mochila?',
        acepta: 'Ay, qué padre. Aquí tienes tu dinero, y no le digas a mi esposo.',
        rechaza: 'No, gracias. Ya me voy a ver la Catedral, con permiso.',
        regatea: 'Pues nomás traigo para la mitad. ¿Me la das a ese precio?'
      },
      {
        nombre: 'Jorge Ibarra', apodo: 'El Chucho', personalidad: 'bromista',
        saludo: '¡Órale, músico del Centro aquí! ¿Traes algo para alegrar la tocada?',
        acepta: 'Jajaja, qué buena onda. Te pago con una cancioncita, ¿va?',
        rechaza: 'Jajaja, ni de chiste, carnal. El público es muy exigente.',
        regatea: 'Ese precio es un chiste, ¿eh? Mejor te doy la mitad y tocamos.'
      },
      {
        nombre: 'Nora Escobedo', apodo: 'Doña Nora', personalidad: 'amable',
        saludo: 'Hijo, ¿quieres un dulce mientras platicamos? Vendo desde hace años.',
        acepta: 'Gracias, hijo. Dios te bendiga, aquí tienes tu billete.',
        rechaza: 'Ay, hijo, mejor no. Ya no me meto en esas cosas.',
        regatea: 'Con las ventas de hoy no llego, hijo. ¿Me haces precio de paisano?'
      },
      {
        nombre: 'Tavo Pedraza', apodo: 'El Tavo', personalidad: 'impaciente',
        saludo: 'Ya, ya, ¿qué onda? Tengo que llegar al otro puesto en cinco minutos.',
        acepta: 'Sale, aquí va el billete. Dámela rápido que se me hace tarde.',
        rechaza: 'No hay tiempo, güey. Me voy, no me esperes.',
        regatea: 'Ese precio no, rápido, dame algo más bajo y ya.'
      },
      {
        nombre: 'Beatriz Olvera', apodo: 'La Bety', personalidad: 'coqueta',
        saludo: 'Hola, guapo. Me dijeron que tú siempre tienes lo que nadie más tiene.',
        acepta: 'Ay, qué suerte la mía. Toma tu lana y no me hagas esperar.',
        rechaza: 'Mmm, no gracias. Mejor sigue buscando clientes, guapo.',
        regatea: 'Si me das descuento, te invito un café en la esquina, ¿va?'
      },
      {
        nombre: 'Fausto Lerma', apodo: 'El Faus', personalidad: 'fiestero',
        saludo: '¡Qué onda, carnal! Hoy hay mariachi en la plaza, ¿traes algo bueno?',
        acepta: '¡Simón! Con esto la noche va a estar épica, nos vemos en la plaza.',
        rechaza: 'Ahorita no, carnal, que aún traigo la cruda de ayer.',
        regatea: 'Sale, sale, pero bájale un poquito, que ya gasté en la tocada.'
      },
      {
        nombre: 'José María Barrera', apodo: 'El Chema', personalidad: 'desconfiado',
        saludo: '¿Y tú de dónde vienes? No me das buena espina, ¿eh?',
        acepta: 'Está bien, pero si sale algo raro, te busco y te lo cobro.',
        rechaza: 'No me late, carnal. Tu cara no me da confianza.',
        regatea: 'Antes de pagar la quiero ver bien. Y luego hablamos del precio.'
      }
    ]
  },
  viaje: {
    boton: 'Viajar',
    titulo: 'Taxi de sitio',
    bloqueado: 'Aún no conoces ese rumbo. Vende en Coapa para abrir la ruta, güey.',
    costo: 'El taxi de sitio cobra {dinero} por el viaje. ¿Te subes, carnal?'
  },
  auto: {
    subir: 'Subir',
    bajar: 'Bajar',
    aviso: 'Usa el joystick para apuntar a dónde quieres ir y el botón Frenar para parar.'
  },
  ayuda: [
    'Usa el joystick de la izquierda para caminar. Empuja más fuerte para correr.',
    'Gira la cámara arrastrando el dedo sobre la pantalla, güey.',
    'Vender barato vende rápido; justo deja buena lana; caro espanta a los clientes.',
    'Mucho calor encima llama a la policía. Cambia de calle o escóndete, aguas.',
    'Guarda tu dinero en el escondite para que no te lo quiten si te atrapan.',
    'Viaja en taxi de sitio desde la parada. En el vocho, usa Frenar para parar.'
  ],
  misiones: {
    primerTrato: {
      titulo: 'Primer trato',
      intro: [
        'Güey, si quieres juntar lana, primero necesitas mercancía.',
        'El Tío Pulgas atiende de noche. Búscalo y no hagas preguntas.'
      ],
      objetivo: 'Compra mercancía con El Tío Pulgas (solo de noche)',
      exito: 'Ya traes mercancía en la mochila. Ahora a venderla, carnal.'
    },
    calleSombra: {
      titulo: 'Primera venta',
      intro: [
        'Ya traes la mercancía. Ahora toca salir a la calle a venderla.',
        'Coapa es buen lugar, pero aguas con las patrullas, eh.'
      ],
      objetivo: 'Vende 5 unidades en Coapa',
      exito: 'Cinco ventas hechas. El barrio ya sabe quién eres, güey.'
    },
    primerAbono: {
      titulo: 'Primer abono',
      intro: [
        'Ya juntaste algo de lana. Llévasela a El Flaco antes de que se enoje.',
        'Mil pesos no le quitan el enojo, pero sí lo calman un rato, carnal.'
      ],
      objetivo: 'Abona $1,000 a El Flaco',
      exito: 'Le diste mil pesos a El Flaco. Todavía le debes el resto, güey.'
    },
    entregaEstadio: {
      titulo: 'Entrega en el Estadio',
      intro: [
        'El Tuercas está cerca del Estadio Azteca y tiene prisa por su pedido.',
        'Llévale tres unidades antes de que se le acabe la paciencia, güey.'
      ],
      objetivo: 'Lleva 3 unidades a El Tuercas en menos de 4 horas',
      exito: 'El Tuercas quedó contento. Ahora sí te respeta, carnal.'
    },
    elVocho: {
      titulo: 'Tu vocho',
      intro: [
        'Dejaste el vocho escondido junto a la bodega. Ya es hora de recogerlo.',
        'Con carro el negocio se mueve más rápido, carnal. Maneja con cuidado.'
      ],
      objetivo: 'Recoge tu vocho junto al escondite y ve a Plaza Coapa',
      exito: 'Ya traes tu vocho. Ahora sí puedes moverte por la ciudad, güey.'
    },
    nuevosRumbos: {
      titulo: 'Nuevos rumbos',
      intro: [
        'Coapa ya te queda chico. En Coyoacán hay más clientes y más lana.',
        'Ve a la parada, toma el taxi de sitio y busca a La Maestra, carnal.'
      ],
      objetivo: 'Viaja a Coyoacán y habla con La Maestra',
      exito: 'La Maestra te recibió. Dice que aquí hay buena clientela, carnal.'
    },
    universitarios: {
      titulo: 'Universitarios',
      intro: [
        'Los de CU compran rápido y pagan puntual, cuando no están de examen.',
        'Vende 8 unidades por Coyoacán y Ciudad Universitaria, güey.'
      ],
      objetivo: 'Vende 8 unidades en Coyoacán–CU',
      exito: 'Ocho ventas entre Coyoacán y CU. Ya te conocen hasta en la biblioteca.'
    },
    soplon: {
      titulo: 'Soplón',
      intro: [
        'Los Cuervos te soltaron con la policía. Alguien les dio tu nombre, güey.',
        'Corre y despista a la patrulla antes de que te agarren, aguas.'
      ],
      objetivo: 'Escapa de la policía y despista a la patrulla',
      exito: 'Los perdiste en el callejón. Pero ya sabes quién te vendió, carnal.'
    },
    paqueteViveros: {
      titulo: 'El sobre',
      intro: [
        'Doña Cuca tiene un sobre para El Flaco. Recógelo cerca de los Viveros.',
        'Ni se te ocurra abrirlo, carnal. Llévalo derechito a Coapa.'
      ],
      objetivo: 'Recoge el sobre en los Viveros y llévalo a Coapa',
      exito: 'El sobre llegó a El Flaco. Te miró raro, pero no dijo nada, güey.'
    },
    alCentro: {
      titulo: 'Al Centro',
      intro: [
        'Don Ramiro quiere conocerte. Es el jefe de El Flaco y tiene fama de elegante.',
        'Búscalo cerca de la Torre Latinoamericana. Ve bien vestido, carnal.'
      ],
      objetivo: 'Viaja al Centro y habla con Don Ramiro',
      exito: 'Don Ramiro te miró largo. Ahora tienes que ganarte su confianza, carnal.'
    },
    granVenta: {
      titulo: 'Gran venta',
      intro: [
        'Don Ramiro quiere ver cuánto vales. Demuéstraselo en el Centro.',
        'Diez ventas en el Centro y tu deuda empieza a verse chiquita, güey.'
      ],
      objetivo: 'Vende 10 unidades en el Centro',
      exito: 'Diez ventas en el Centro. Don Ramiro ya te tiene en la mira, neta.'
    },
    salirDeLaSombra: {
      titulo: 'Salir de la sombra',
      intro: [
        'Ya juntaste lo que debes. Ahora toca salir de este mundo para siempre.',
        'Liquida tu deuda con El Flaco y camina hasta el Ángel, carnal.'
      ],
      objetivo: 'Liquida tu deuda y llega al Ángel de la Independencia',
      exito: 'Pagaste hasta el último peso. Ya no eres de la sombra, carnal.'
    }
  },
  fin: {
    victoria: {
      titulo: 'Deuda saldada',
      texto: 'Pagaste hasta el último peso a El Flaco. Ya no te debe nada el barrio, carnal. Qué buen negocio.',
      epilogo: [
        'Pagaste hasta el último peso a El Flaco. Ya no le debes nada y saliste de la sombra, carnal.',
        'Dejaste atrás la bodega, los Cuervos y las patrullas. Tu nombre ya no suena en las esquinas de Coapa.',
        'Parado en el Ángel, respiraste hondo. La vida empieza de nuevo, güey, y ahora sí es tuya.'
      ]
    },
    derrotaDeuda: {
      titulo: 'Se acabó el plazo',
      texto: 'No juntaste los quince mil a tiempo. El Flaco ya no quiere saber nada de ti, güey. Ni modo.'
    },
    derrotaPolicia: {
      titulo: 'Te atraparon tres veces',
      texto: 'La patrulla ya te tiene fichado en la colonia. Sin mercancía ni dinero, tuviste que salir de la calle.'
    }
  }
};
