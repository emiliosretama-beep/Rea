# Convierte los datos de OpenStreetMap de Coapa en el mapa del juego.
# Datos (c) colaboradores de OpenStreetMap, licencia ODbL.
# Uso: python3 -I tools/osm_a_mapa.py tools/osm/coapa_ways.json src/mapa-coapa.json
#
# Coordenadas del juego: metros, X = este, Z = sur (norte es -Z), origen en ORIGEN.
# El mapa se comprime ESCALA veces respecto a la realidad para que caminarlo
# en un teléfono no sea eterno; los anchos de calle NO se comprimen.
import json, math, random, sys
from collections import defaultdict

ENTRADA, SALIDA = sys.argv[1], sys.argv[2]
ESCALA = 3.0
ORIGEN = (19.297, -99.1365)          # lat, lon (cerca de Paseo Acoxpa)
LIM = (19.282, 19.312, -99.158, -99.115)  # S, N, O, E
random.seed(7)

KX = 111320 * math.cos(math.radians(ORIGEN[0])) / ESCALA
KZ = 110574 / ESCALA
def xy(lat, lon): return ((lon - ORIGEN[1]) * KX, -(lat - ORIGEN[0]) * KZ)
MINX, MAXX = xy(0, LIM[2])[0], xy(0, LIM[3])[0]
MINZ, MAXZ = xy(LIM[1], 0)[1], xy(LIM[0], 0)[1]

# clase OSM -> (código, ancho en metros del juego)
CLASES = {
  'motorway': (0, 20), 'trunk': (1, 16), 'primary': (2, 14), 'secondary': (3, 12),
  'tertiary': (4, 9), 'motorway_link': (5, 7), 'primary_link': (5, 7), 'secondary_link': (5, 7),
  'trunk_link': (5, 7), 'tertiary_link': (5, 6), 'residential': (6, 6), 'living_street': (6, 5),
  'unclassified': (6, 6), 'pedestrian': (7, 4),
}

ways = json.load(open(ENTRADA))
def dentro(x, z, m=0): return MINX - m <= x <= MAXX + m and MINZ - m <= z <= MAXZ + m

# ---------- calles: grafo con cruces ----------
calles = [w for w in ways if w['tags'].get('highway') in CLASES and w['tags'].get('area') != 'yes']
coord = {}
uso = defaultdict(int)
for w in calles:
    for i, (nid, p) in enumerate(zip(w['ids'], w['pts'])):
        coord[nid] = xy(*p)
        uso[nid] += 1 if 0 < i < len(w['ids']) - 1 else 2  # extremos siempre son nodos

def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
    dmax, imax = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dz * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L
        if d > dmax: dmax, imax = d, i
    if dmax <= tol: return [a, b]
    return dp(pts[:imax + 1], tol)[:-1] + dp(pts[imax:], tol)

nombres, idx_nombre = [], {}
def nid_nombre(n):
    if not n: return -1
    if n not in idx_nombre: idx_nombre[n] = len(nombres); nombres.append(n)
    return idx_nombre[n]

nodos, idx_nodo, tramos = [], {}, []
def nodo(osm_id):
    if osm_id not in idx_nodo:
        idx_nodo[osm_id] = len(nodos); nodos.append(coord[osm_id])
    return idx_nodo[osm_id]

for w in calles:
    cod, ancho = CLASES[w['tags']['highway']]
    n = nid_nombre(w['tags'].get('name'))
    ids = w['ids']
    ini = 0
    for i in range(1, len(ids)):
        if uso[ids[i]] >= 2 or i == len(ids) - 1:
            tramo_ids = ids[ini:i + 1]
            pts = dp([coord[k] for k in tramo_ids], 0.6)
            if any(dentro(*p, 40) for p in pts) and len(tramo_ids) >= 2 and tramo_ids[0] != tramo_ids[-1]:
                tramos.append({'a': nodo(tramo_ids[0]), 'b': nodo(tramo_ids[-1]), 't': cod, 'w': ancho, 'n': n,
                               'p': [round(v, 1) for q in pts[1:-1] for v in q]})
            ini = i

# ---------- índice espacial de segmentos de calle ----------
CEL = 30
rejilla = defaultdict(list)
segs = []
for t in tramos:
    P = [nodos[t['a']]] + [(t['p'][i], t['p'][i + 1]) for i in range(0, len(t['p']), 2)] + [nodos[t['b']]]
    for a, b in zip(P, P[1:]):
        s = len(segs); segs.append((a, b, t['w'] / 2, t['n'], t['t']))
        x0, x1 = sorted((a[0], b[0])); z0, z1 = sorted((a[1], b[1]))
        for cx in range(int(math.floor(x0 / CEL)) - 1, int(math.floor(x1 / CEL)) + 2):
            for cz in range(int(math.floor(z0 / CEL)) - 1, int(math.floor(z1 / CEL)) + 2):
                rejilla[(cx, cz)].append(s)

def dist_seg(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1e-9
    u = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2))
    return math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dz), math.atan2(dx, dz)

def libre(p):
    """distancia libre al borde de la calle más cercana y ángulo de esa calle"""
    best, ang = 1e9, 0
    for s in rejilla.get((int(math.floor(p[0] / CEL)), int(math.floor(p[1] / CEL))), []):
        a, b, hw, _, _ = segs[s]
        d, an = dist_seg(p, a, b)
        if d - hw < best: best, ang = d - hw, an
    return best, ang

# ---------- tren ligero, parques, agua ----------
def poli(w): return [round(v, 1) for p in w['pts'] for v in xy(*p)]
tren = [poli(w) for w in ways if w['tags'].get('railway') == 'light_rail']
parques = []
for w in ways:
    t = w['tags']
    if (t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass',)) and w['ids'][0] == w['ids'][-1]:
        P = [xy(*p) for p in w['pts']]
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:]))) / 2
        if area > 150 and any(dentro(*p) for p in P):
            parques.append({'n': t.get('name', ''), 'p': [round(v, 1) for q in dp(P, 0.8) for v in q]})

def en_poligono(p, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > p[1]) != (P[j][1] > p[1]) and p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1] + 1e-12) + P[i][0]:
            c = not c
        j = i
    return c
parques_pts = [[(q['p'][i], q['p'][i + 1]) for i in range(0, len(q['p']), 2)] for q in parques]

# ---------- lugares reconocibles (centros medidos de OSM / Nominatim) ----------
def centro(nombre, clave):
    for w in ways:
        if w['tags'].get('name') == nombre and clave(w['tags']):
            P = [xy(*p) for p in w['pts']]; xs = [p[0] for p in P]; zs = [p[1] for p in P]
            return ((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2, max(xs) - min(xs), max(zs) - min(zs))
    raise SystemExit('no encontré ' + nombre)

def ang_tren(p):
    best, ang = 1e9, 0
    for L in tren:
        P = [(L[i], L[i + 1]) for i in range(0, len(L), 2)]
        for a, b in zip(P, P[1:]):
            d, an = dist_seg(p, a, b)
            if d < best: best, ang = d, an
    return ang

lugares = []
cx, cz, sx, sz = centro('Estadio Banorte (Estadio Azteca)', lambda t: t.get('leisure') == 'stadium')
lugares.append({'id': 'estadio', 'tipo': 'estadio', 'nombre': 'Estadio Azteca', 'x': cx, 'z': cz, 'sx': sx, 'sz': sz, 'r': 0})
cx, cz, sx, sz = centro('Galerías Coapa', lambda t: t.get('shop') == 'mall')
lugares.append({'id': 'plazaCoapa', 'tipo': 'plaza', 'nombre': 'Plaza Coapa', 'x': cx, 'z': cz, 'sx': sx, 'sz': sz, 'r': 0})
cx, cz, sx, sz = centro('Paseo Acoxpa', lambda t: t.get('landuse') == 'retail')
lugares.append({'id': 'acoxpa', 'tipo': 'plaza', 'nombre': 'Paseo Acoxpa', 'x': cx, 'z': cz, 'sx': 60, 'sz': 80, 'r': 0})
cx, cz, sx, sz = centro('Alameda del Sur', lambda t: t.get('leisure') == 'park')
lugares.append({'id': 'alameda', 'tipo': 'parque', 'nombre': 'Alameda del Sur', 'x': cx, 'z': cz, 'sx': sx, 'sz': sz, 'r': 0})
vistas = set()
for w in ways:
    t = w['tags']
    if t.get('railway') == 'platform' and t.get('name') and t['name'] not in vistas:
        vistas.add(t['name'])
        P = [xy(*p) for p in w['pts']]
        c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
        lugares.append({'id': 'tren', 'tipo': 'estacion', 'nombre': 'Tren Ligero ' + t['name'], 'x': c[0], 'z': c[1], 'sx': 10, 'sz': 40, 'r': ang_tren(c)})

# letreros viales a media vía de las avenidas famosas
for nombre, texto in [('Anillo Periférico', 'Periférico Sur'), ('Calzada de Tlalpan', 'Calz. de Tlalpan'),
                      ('Calzada Acoxpa', 'Calz. Acoxpa'), ('Calzada del Hueso', 'Calz. del Hueso'),
                      ('Avenida Canal de Miramontes', 'Canal de Miramontes'), ('Avenida División del Norte', 'División del Norte')]:
    if nombre not in idx_nombre: continue
    cand = [s for s in segs if s[3] == idx_nombre[nombre] and dentro(*s[0], -60)]
    if not cand: continue
    a, b, hw, _, _ = max(cand, key=lambda s: math.dist(s[0], s[1]))
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    lugares.append({'id': 'letrero', 'tipo': 'letrero', 'nombre': texto, 'x': m[0], 'z': m[1], 'sx': hw * 2, 'sz': 0,
                    'r': math.atan2(b[0] - a[0], b[1] - a[1])})

for l in lugares:
    for k in ('x', 'z', 'sx', 'sz'): l[k] = round(l[k], 1)
    l['r'] = round(l['r'], 3)

def ocupado(p, margen):
    for l in lugares:
        if l['tipo'] in ('letrero',): continue
        if l['tipo'] == 'estacion':
            if math.dist(p, (l['x'], l['z'])) < 24 + margen: return True
            continue
        if abs(p[0] - l['x']) < l['sx'] / 2 + margen and abs(p[1] - l['z']) < l['sz'] / 2 + margen: return True
    return False

def en_tren(p, margen):
    for L in tren:
        P = [(L[i], L[i + 1]) for i in range(0, len(L), 2)]
        for a, b in zip(P, P[1:]):
            if dist_seg(p, a, b)[0] < margen: return True
    return False

# ---------- edificios procedurales en las manzanas ----------
edificios = []
PASO = 13
x = MINX
while x < MAXX:
    z = MINZ
    while z < MAXZ:
        p = (x + random.uniform(-2.5, 2.5), z + random.uniform(-2.5, 2.5))
        d, ang = libre(p)
        if d > 5.5 and not ocupado(p, 6) and not en_tren(p, 10) and not any(en_poligono(p, P) for P in parques_pts):
            lado = min(PASO - 1.5, 2 * (d - 3.0) / 1.42)
            if lado >= 6:
                sx = round(random.uniform(0.75, 1.0) * lado, 1); sz = round(random.uniform(0.75, 1.0) * lado, 1)
                cerca_avenida = any(segs[s][4] <= 3 for s in rejilla.get((int(math.floor(p[0] / CEL)), int(math.floor(p[1] / CEL))), [])
                                     if dist_seg(p, segs[s][0], segs[s][1])[0] < 40)
                h = random.choice([4, 4, 6, 6, 7, 9]) if not cerca_avenida else random.choice([7, 9, 12, 15, 18])
                edificios += [round(p[0], 1), round(p[1], 1), sx, sz, h, round(ang, 2), random.randrange(8)]
        z += PASO
    x += PASO

# ---------- árboles: parques y camellones de avenidas ----------
arboles = []
for P in parques_pts:
    xs = [q[0] for q in P]; zs = [q[1] for q in P]
    area = (max(xs) - min(xs)) * (max(zs) - min(zs))
    for _ in range(int(min(60, area / 220))):
        q = (random.uniform(min(xs), max(xs)), random.uniform(min(zs), max(zs)))
        if en_poligono(q, P) and libre(q)[0] > 2: arboles += [round(q[0], 1), round(q[1], 1)]
for a, b, hw, n, t in segs:
    if t in (2, 3) and random.random() < 0.5:
        L = math.dist(a, b)
        for k in range(int(L // 18)):
            u = (k + 0.5) * 18 / L
            px, pz = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
            for s in (1, -1):
                q = (px + nx * s * (hw + 1.5), pz + nz * s * (hw + 1.5))
                if dentro(*q) and libre(q)[0] > 0.8 and not ocupado(q, 2): arboles += [round(q[0], 1), round(q[1], 1)]

# ---------- puntos del juego (en banquetas de calles residenciales reales) ----------
def punto_en_calle(objetivo, clase_max=6, clase_min=4):
    mejor = None
    for a, b, hw, n, t in segs:
        if not (clase_min <= t <= clase_max) or n < 0: continue
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        d = math.dist(m, objetivo)
        if math.dist(a, b) > 20 and (mejor is None or d < mejor[0]): mejor = (d, a, b, hw, n)
    _, a, b, hw, n = mejor
    L = math.dist(a, b); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
    return {'x': round(m[0] + nx * (hw + 2), 1), 'z': round(m[1] + nz * (hw + 2), 1), 'calle': nombres[n]}

puntos = {
    'inicio': punto_en_calle((60, -40)),        # junto a Paseo Acoxpa
    'escondite': punto_en_calle((160, 60)),     # Villa Coapa
    'proveedor': punto_en_calle((-560, 120)),   # Santa Úrsula / Huipulco
    'flaco': punto_en_calle((560, 120)),        # Narciso Mendoza / CTM
}

# despejar edificios que tapen los puntos
def lejos_de_puntos(x, z): return all(math.dist((x, z), (p['x'], p['z'])) > 9 for p in puntos.values())
ed2 = []
for i in range(0, len(edificios), 7):
    if lejos_de_puntos(edificios[i], edificios[i + 1]): ed2 += edificios[i:i + 7]
edificios = ed2

salida = {
    'fuente': 'Datos (c) colaboradores de OpenStreetMap (ODbL). Simplificado y comprimido x%d.' % ESCALA,
    'escala': ESCALA, 'origen': ORIGEN,
    'limites': [round(MINX), round(MAXX), round(MINZ), round(MAXZ)],
    'nombres': nombres,
    'nodos': [round(v, 1) for p in nodos for v in p],
    'tramos': [[t['a'], t['b'], t['t'], t['w'], t['n'], t['p']] for t in tramos],
    'tren': tren, 'parques': parques, 'lugares': lugares, 'puntos': puntos,
    'edificios': edificios, 'arboles': arboles,
}
json.dump(salida, open(SALIDA, 'w'), ensure_ascii=False, separators=(',', ':'))
print('nodos', len(nodos), 'tramos', len(tramos), 'edificios', len(edificios) // 7, 'arboles', len(arboles) // 2,
      'parques', len(parques), 'lugares', len(lugares), 'limites', salida['limites'])
print('puntos', puntos)
