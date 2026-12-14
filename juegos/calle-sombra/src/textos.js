export const TEXTOS = {
  titulo: 'Calle Sombra',
  subtitulo: 'Debes cinco mil pesos, tienes siete días y el barrio no perdona.',
  notaInicio: 'Obra de ficción de ERAGames. Joystick a la izquierda para caminar, botón de acción a la derecha para tratar.',
  productos: [
    { id: 'p1', nombre: 'Chispa Azul', descripcion: 'Polvo de fantasía que brilla un ratito. Barato y fácil de vender.' },
    { id: 'p2', nombre: 'Polvo Cometa', descripcion: 'Brillo de neón en una bolsita sellada. Todos lo quieren, neta.' },
    { id: 'p3', nombre: 'Gema Lunar', descripcion: 'Gemas de fantasía que cambian de color. Caro, pero deja buena ganancia.' }
  ],
  intro: [
    'Güey, le debes cinco mil pesos a El Flaco. Tienes siete días para pagar.',
    'Consigue mercancía con el proveedor de la noche. No preguntes de dónde sale.',
    'Véndela en la calle, junta el dinero y guárdalo en el escondite.',
    'Y ojo: no llames la atención de la policía, chale. Aguas con las patrullas.'
  ],
  flaco: {
    nombre: 'El Flaco',
    saludo: [
      'Mira nomás quién llega. ¿Traes la lana o vienes a dar lástima?',
      'Ya sabes cuánto me debes, carnal. Cinco mil, ni un peso menos.',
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
      nombre: 'Mariana Ledesma', apodo: 'La Mari', personalidad: 'amable',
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
    hueso: 'Calzada del Hueso: humo de carnitas, vendedores y mucho ojo sobre ti.'
  },
  fin: {
    victoria: {
      titulo: 'Deuda saldada',
      texto: 'Pagaste hasta el último peso a El Flaco. Ya no te debe nada el barrio, carnal. Qué buen negocio.'
    },
    derrotaDeuda: {
      titulo: 'Se acabó el plazo',
      texto: 'No juntaste el dinero a tiempo. El Flaco ya no quiere saber nada de ti, güey. Ni modo.'
    },
    derrotaPolicia: {
      titulo: 'Te atraparon tres veces',
      texto: 'La patrulla ya te tiene fichado en la colonia. Sin mercancía ni dinero, tuviste que salir de la calle.'
    }
  }
};
