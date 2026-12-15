# Configuración de las zonas del juego. Coordenadas (lat, lon) verificadas con
# Nominatim / polígonos de OpenStreetMap el 2026-12-14. Los puntos del juego
# (escondite, contactos, parada) son objetivos aproximados: el convertidor los
# acomoda en la banqueta de la calle real con nombre más cercana.
import math
OESTE = -math.pi / 2   # el frente del modelo (+Z) mira al oeste

ZONAS = {
  'coapa': {
    'estilos': [0, 1, 2, 3, 4, 5, 6, 6], 'pisos': [1, 2, 2, 2, 3, 3], 'pisosAvenida': [3, 4, 4, 5, 6],
    'lim': (19.282, 19.312, -99.158, -99.115),
    'estaciones': True, 'prefijoEstacion': 'Tren Ligero ',
    'lugares': [
      {'id': 'estadio', 'tipo': 'estadio', 'nombre': 'Estadio Azteca', 'osm': ('Estadio Banorte (Estadio Azteca)', 'leisure', 'stadium'), 'col': 'elipse', 'libre': 22},
      {'id': 'plazaCoapa', 'tipo': 'plaza', 'nombre': 'Plaza Coapa', 'osm': ('Galerías Coapa', 'shop', 'mall')},
      {'id': 'acoxpa', 'tipo': 'plaza', 'nombre': 'Paseo Acoxpa', 'osm': ('Paseo Acoxpa', 'landuse', 'retail'), 'sx': 60, 'sz': 80},
      {'id': 'alameda', 'tipo': 'parque', 'nombre': 'Alameda del Sur', 'osm': ('Alameda del Sur', 'leisure', 'park'), 'col': 'none'},
    ],
    'letreros': [('Anillo Periférico', 'Periférico Sur'), ('Calzada de Tlalpan', 'Calz. de Tlalpan'),
                 ('Calzada Acoxpa', 'Calz. Acoxpa'), ('Calzada del Hueso', 'Calz. del Hueso'),
                 ('Avenida Canal de Miramontes', 'Canal de Miramontes'), ('Avenida División del Norte', 'División del Norte')],
    'puntos': {
      'inicio': (19.29809, -99.13479), 'escondite': (19.29537, -99.13193),
      'proveedor': (19.29537, -99.15249), 'jefe': (19.29537, -99.12051),
      'tuercas': (19.30053, -99.14878), 'parada': (19.29781, -99.13736),
    },
  },
  'coyoacan': {
    'estilos': [0, 1, 2, 3, 4, 5, 6, 7, 7], 'pisos': [1, 2, 2, 2, 3], 'pisosAvenida': [3, 4, 5, 6, 8],
    'lim': (19.298, 19.356, -99.197, -99.158),
    'lugares': [
      {'id': 'perisur', 'tipo': 'plaza', 'nombre': 'Perisur', 'osm': ('Perisur', 'shop', 'mall')},
      {'id': 'cuicuilco', 'tipo': 'piramide', 'nombre': 'Pirámide de Cuicuilco', 'osm': ('Pirámide de Cuicuilco', 'historic', 'ruins'), 'sx': 50, 'sz': 50, 'col': 'elipse'},
      {'id': 'rectoria', 'tipo': 'rectoria', 'nombre': 'Rectoría UNAM', 'll': (19.33238, -99.18807), 'sx': 30, 'sz': 12},
      {'id': 'biblioteca', 'tipo': 'biblioteca', 'nombre': 'Biblioteca Central', 'll': (19.33340, -99.18733), 'sx': 27, 'sz': 27},
      {'id': 'olimpico', 'tipo': 'olimpico', 'nombre': 'Estadio Olímpico Universitario', 'll': (19.33168, -99.19228), 'sx': 70, 'sz': 80, 'col': 'elipse'},
      # parroquia al este del Jardín Centenario; la fuente de los coyotes queda en su lugar real
      {'id': 'parroquia', 'tipo': 'parroquia', 'nombre': 'Centro de Coyoacán', 'll': (19.34916, -99.16355), 'dx': 37, 'r': OESTE, 'sx': 30, 'sz': 15},
      {'id': 'viveros', 'tipo': 'parque', 'nombre': 'Viveros de Coyoacán', 'll': (19.35365, -99.16990), 'sx': 133, 'sz': 158, 'col': 'none'},
    ],
    'parquesExtra': [{'n': 'Viveros de Coyoacán', 'll': [(19.3515, -99.1718), (19.3515, -99.1680), (19.3558, -99.1680), (19.3558, -99.1718), (19.3515, -99.1718)]}],
    'letreros': [('Anillo Periférico', 'Periférico Sur'), ('Avenida Insurgentes Sur', 'Insurgentes Sur'),
                 ('Avenida Universidad', 'Av. Universidad'), ('Avenida Miguel Ángel de Quevedo', 'M. Á. de Quevedo'),
                 ('Avenida División del Norte', 'División del Norte')],
    'puntos': {
      'inicio': (19.34800, -99.16700), 'parada': (19.34800, -99.16700), 'escondite': (19.34200, -99.17200),
      'jefe': (19.35050, -99.16500), 'cuca': (19.35400, -99.16600),
    },
  },
  'centro': {
    'estilos': [7, 7, 7, 4, 5, 6, 1, 0], 'pisos': [3, 3, 4, 4, 5], 'pisosAvenida': [4, 5, 6, 8, 10, 14],
    'lim': (19.416, 19.440, -99.187, -99.128),
    'lugares': [
      {'id': 'zocalo', 'tipo': 'zocalo', 'nombre': 'Zócalo', 'll': (19.43264, -99.13319), 'sx': 70, 'sz': 70, 'col': 'none'},
      {'id': 'catedral', 'tipo': 'catedral', 'nombre': 'Catedral Metropolitana', 'll': (19.43438, -99.13306), 'sx': 55, 'sz': 30},
      {'id': 'palacio', 'tipo': 'palacio', 'nombre': 'Palacio Nacional', 'll': (19.43255, -99.13126), 'r': OESTE, 'sx': 20, 'sz': 100},
      {'id': 'torreLatino', 'tipo': 'torreLatino', 'nombre': 'Torre Latinoamericana', 'll': (19.43386, -99.14061), 'sx': 16, 'sz': 16},
      {'id': 'bellasArtes', 'tipo': 'bellasArtes', 'nombre': 'Bellas Artes', 'll': (19.43550, -99.14125), 'r': OESTE, 'sx': 40, 'sz': 50},
      {'id': 'alamedaCentral', 'tipo': 'parque', 'nombre': 'Alameda Central', 'll': (19.43571, -99.14399), 'sx': 70, 'sz': 40, 'col': 'none'},
      {'id': 'angel', 'tipo': 'angel', 'nombre': 'Ángel de la Independencia', 'll': (19.42700, -99.16766), 'sx': 10, 'sz': 10},
      {'id': 'chapultepec', 'tipo': 'castillo', 'nombre': 'Castillo de Chapultepec', 'll': (19.42046, -99.18208), 'sx': 84, 'sz': 84, 'col': 'elipse'},
    ],
    'parquesExtra': [{'n': 'Bosque de Chapultepec', 'll': [(19.4160, -99.1870), (19.4160, -99.1765), (19.4235, -99.1760), (19.4245, -99.1870), (19.4160, -99.1870)]}],
    'letreros': [('Avenida Paseo de la Reforma', 'Paseo de la Reforma'), ('Eje Central Lázaro Cárdenas', 'Eje Central'),
                 ('Avenida Chapultepec', 'Av. Chapultepec'), ('Avenida 20 de Noviembre', '20 de Noviembre'),
                 ('Avenida Insurgentes Centro', 'Insurgentes')],
    'puntos': {
      'inicio': (19.43100, -99.14400), 'parada': (19.43100, -99.14400), 'escondite': (19.42900, -99.13800),
      'jefe': (19.43300, -99.14200),
    },
  },
}
