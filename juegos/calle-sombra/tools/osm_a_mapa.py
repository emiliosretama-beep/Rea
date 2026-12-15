# Convierte los datos de OpenStreetMap de Coapa en el mapa del juego.
# Datos (c) colaboradores de OpenStreetMap, licencia ODbL.
# Uso: python3 -I tools/osm_a_mapa.py ZONA   (coapa | coyoacan | centro)
#   lee tools/osm/ZONA_ways.json y escribe src/mapas/ZONA.json
#
# Coordenadas del juego: metros, X = este, Z = sur (norte es -Z), origen en ORIGEN.
# El mapa se comprime ESCALA veces respecto a la realidad para que caminarlo
# en un teléfono no sea eterno; los anchos de calle NO se comprimen.
import json, math, random, sys
from collections import defaultdict

import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zonas import ZONAS
ZONA = sys.argv[1]
CFG = ZONAS[ZONA]
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRADA, SALIDA = f'{RAIZ}/tools/osm/{ZONA}_ways.json', f'{RAIZ}/src/mapas/{ZONA}.json'
ESCALA = 3.0
LIM = CFG['lim']                      # S, N, O, E
ORIGEN = ((LIM[0] + LIM[1]) / 2, (LIM[2] + LIM[3]) / 2)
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
for L in CFG['lugares']:
    if 'osm' in L:
        nombre_osm, k, v = L['osm']
        cx, cz, sx, sz = centro(nombre_osm, lambda t, k=k, v=v: t.get(k) == v)
    else:
        cx, cz = xy(*L['ll']); sx, sz = 0, 0
    lugares.append({'id': L['id'], 'tipo': L['tipo'], 'nombre': L['nombre'], 'x': cx + L.get('dx', 0), 'z': cz + L.get('dz', 0),
                    'sx': L.get('sx', sx), 'sz': L.get('sz', sz), 'r': L.get('r', 0), 'col': L.get('col', 'rect'),
                    **({'libre': L['libre']} if 'libre' in L else {})})
for P in CFG.get('parquesExtra', []):
    pts = [xy(*q) for q in P['ll']]
    parques.append({'n': P['n'], 'p': [round(v, 1) for q in pts for v in q]})
    parques_pts.append(pts)
vistas = set()
for w in ways:
    t = w['tags']
    if CFG.get('estaciones') and t.get('railway') == 'platform' and t.get('name') and t['name'] not in vistas:
        vistas.add(t['name'])
        P = [xy(*p) for p in w['pts']]
        c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
        lugares.append({'id': 'tren', 'tipo': 'estacion', 'col': 'none', 'nombre': CFG.get('prefijoEstacion', 'Estación ') + t['name'], 'x': c[0], 'z': c[1], 'sx': 10, 'sz': 40, 'r': ang_tren(c)})

# letreros viales a media vía de las avenidas famosas
for nombre, texto in CFG['letreros']:
    if nombre not in idx_nombre: continue
    cand = [s for s in segs if s[3] == idx_nombre[nombre] and dentro(*s[0], -60)]
    if not cand: continue
    a, b, hw, _, _ = max(cand, key=lambda s: math.dist(s[0], s[1]))
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    lugares.append({'id': 'letrero', 'tipo': 'letrero', 'col': 'none', 'nombre': texto, 'x': m[0], 'z': m[1], 'sx': hw * 2, 'sz': 0,
                    'r': math.atan2(b[0] - a[0], b[1] - a[1])})

for l in lugares:
    for k in ('x', 'z', 'sx', 'sz'): l[k] = round(float(l[k]), 1)
    l['r'] = round(l['r'], 3)

def ocupado(p, margen):
    for l in lugares:
        if l['tipo'] in ('letrero',) or l['col'] == 'none' and l['tipo'] not in ('estacion', 'angel', 'zocalo', 'parque'): continue
        if l['tipo'] in ('estacion', 'angel'):
            if math.dist(p, (l['x'], l['z'])) < 24 + margen: return True
            continue
        m = margen + l.get('libre', 0)   # espacio abierto alrededor (estacionamientos, explanadas)
        if abs(p[0] - l['x']) < l['sx'] / 2 + m and abs(p[1] - l['z']) < l['sz'] / 2 + m: return True
    return False

def en_tren(p, margen):
    for L in tren:
        P = [(L[i], L[i + 1]) for i in range(0, len(L), 2)]
        for a, b in zip(P, P[1:]):
            if dist_seg(p, a, b)[0] < margen: return True
    return False

# ---------- edificios: casas y edificios pegados a la banqueta ----------
# Formato por edificio: x, z, ancho (a lo largo de la calle), fondo, alto, ángulo, estilo (columna del atlas)
# El ángulo hace que el eje X local del edificio siga la calle; así las fachadas dan a la banqueta.
edificios = []
OCU = 1.0
ocupadas = set()
ESTILOS = CFG.get('estilos', [0, 1, 2, 3, 4, 5, 6])   # columnas del atlas de fachadas que usa la zona
PISO = 3.2

def celdas_rect(c, ux, uz, f, d):
    """muestras dentro del rectángulo (centro c, eje u a lo largo de la calle, eje n hacia adentro)"""
    nx, nz = -uz, ux
    pts = []
    na, nb = max(2, int(f / OCU) + 1), max(2, int(d / OCU) + 1)
    for i in range(na):
        for j in range(nb):
            a = -(f / 2 - 0.55) + (f - 1.1) * i / (na - 1); b = -(d / 2 - 0.55) + (d - 1.1) * j / (nb - 1)
            pts.append((c[0] + ux * a + nx * b, c[1] + uz * a + nz * b))
    return pts

def cabe(pts, acera):
    for q in pts:
        if not dentro(*q, -2): return False
        if (int(q[0] // OCU), int(q[1] // OCU)) in ocupadas: return False
        if libre(q)[0] < acera: return False
    c = pts[len(pts) // 2]
    if any(ocupado(q, 3) for q in (c, pts[0], pts[-1])) or en_tren(c, 6) or any(en_poligono(q, P) for q in (pts[0], pts[-1], c) for P in parques_pts): return False
    return True

def poner(c, ux, uz, f, d, h, estilo, pts):
    for q in pts: ocupadas.add((int(q[0] // OCU), int(q[1] // OCU)))
    ang = math.atan2(-uz, ux)
    edificios.extend([round(c[0], 1), round(c[1], 1), round(f, 1), round(d, 1), round(h, 1), round(ang, 3), estilo])

def fondo_libre(p, nx, nz, acera):
    """cuánto se puede avanzar desde la banqueta hacia adentro de la manzana sin llegar a otra calle"""
    t = 0.75
    while t < 34:
        q = (p[0] + nx * t, p[1] + nz * t)
        if libre(q)[0] < acera - 0.3: return t - 0.75
        t += 0.75
    return 34

orden = sorted(range(len(segs)), key=lambda i: segs[i][4])   # primero las avenidas: se quedan las esquinas
for si in orden:
    a, b, hw, n, t = segs[si]
    if t in (5, 7): continue
    L = math.dist(a, b)
    if L < 6: continue
    ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    avenida = t <= 3
    acera = 3.0 if avenida else 2.2
    for lado in (1, -1):
        nx, nz = -uz * lado, ux * lado
        u = 0.5
        while u < L - 3:
            f = random.uniform(8, 14) if avenida else random.uniform(5, 9)
            f = min(f, L - u)
            if f < 3.5: break
            if random.random() < 0.04: u += f; continue   # lote baldío / estacionamiento
            hecho = False
            for ff in (f, f * 0.6):
                if ff < 3.5: continue
                m = (a[0] + ux * (u + ff / 2) + nx * (hw + acera), a[1] + uz * (u + ff / 2) + nz * (hw + acera))
                D = fondo_libre(m, nx, nz, acera)
                if D < 3.5: continue
                dmax = random.uniform(10, 16) if avenida else random.uniform(8, 12)
                d = min(dmax, D if D < 13 else D / 2 - 0.3)
                for dd in (d, d * 0.7):
                    if dd < 3.5: continue
                    c = (m[0] + nx * dd / 2, m[1] + nz * dd / 2)
                    pts = celdas_rect(c, ux, uz, ff, dd)
                    if cabe(pts, acera - 0.3):
                        pisos = random.choice(CFG.get('pisosAvenida', [3, 4, 4, 5, 6, 8]) if avenida else CFG.get('pisos', [1, 2, 2, 2, 3, 3, 4]))
                        poner(c, ux, uz, ff, dd, pisos * PISO + 0.6, random.choice(ESTILOS), pts)
                        hecho = True; f = ff
                        break
                if hecho: break
            u += f if hecho else 1.2

# relleno del interior de las manzanas (se ve de lejos, en el horizonte)
PASO = 12
x = MINX
while x < MAXX:
    z = MINZ
    while z < MAXZ:
        p = (x + random.uniform(-2, 2), z + random.uniform(-2, 2))
        lado = random.uniform(6, 10)
        pts = celdas_rect(p, 1, 0, lado, lado)
        if cabe(pts, 6):
            poner(p, 1, 0, lado, lado, random.choice(CFG.get('pisos', [1, 2, 2, 3])) * PISO + 0.6, random.choice(ESTILOS), pts)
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
    return {'x': m[0] + nx * (hw + 2), 'z': m[1] + nz * (hw + 2), 'calle': nombres[n], 'nx': nx, 'nz': nz, 'hw': hw,
            'r': round(math.atan2(b[0] - a[0], b[1] - a[1]), 3)}

puntos = {k: punto_en_calle(xy(*ll), 6, 2) for k, ll in CFG['puntos'].items()}
# el vocho se estaciona sobre la calle junto al escondite
e = puntos['escondite']; puntos['auto'] = {'x': e['x'], 'z': e['z'], 'calle': e['calle'], 'r': e['r']}
puntos['auto']['x'] -= e['nx'] * (e['hw'] + 2 - e['hw'] * 0.5); puntos['auto']['z'] -= e['nz'] * (e['hw'] + 2 - e['hw'] * 0.5)
for p in puntos.values():
    for k in ('nx', 'nz', 'hw'): p.pop(k, None)
    p['x'] = round(p['x'], 1); p['z'] = round(p['z'], 1)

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
    'edificios': edificios, 'arboles': arboles, 'zona': ZONA,
}
json.dump(salida, open(SALIDA, 'w'), ensure_ascii=False, separators=(',', ':'))
print('nodos', len(nodos), 'tramos', len(tramos), 'edificios', len(edificios) // 7, 'arboles', len(arboles) // 2,
      'parques', len(parques), 'lugares', len(lugares), 'limites', salida['limites'])
print('puntos', puntos)
