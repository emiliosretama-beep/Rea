# Descarga datos de OpenStreetMap (c) colaboradores de OSM, licencia ODbL.
# Uso: python3 -I tools/descargar_osm.py SUR NORTE OESTE ESTE salida.json
# Pide la zona en cuadros de 0.01 grados a la API de OSM; si un cuadro es demasiado
# grande (demasiados nodos), lo parte en cuatro y lo vuelve a pedir.
import urllib.request, urllib.error, time, sys, xml.etree.ElementTree as ET, json

S, N, W, E = map(float, sys.argv[1:5]); out = sys.argv[5]
nodes = {}; ways = {}

def pedir(s, w, n, e, nivel=0):
    bb = f"{w:.5f},{s:.5f},{e:.5f},{n:.5f}"
    req = urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox=" + bb, headers={"User-Agent": "ERAGames-map-prototype/0.1"})
    for intento in range(3):
        try:
            x = urllib.request.urlopen(req, timeout=180).read(); break
        except urllib.error.HTTPError as err:
            if err.code in (400, 509) and nivel < 3:
                ms, mw = (s + n) / 2, (w + e) / 2
                for a in ((s, w, ms, mw), (s, mw, ms, e), (ms, w, n, mw), (ms, mw, n, e)): pedir(*a, nivel + 1)
                return
            print("error", bb, err, flush=True); time.sleep(3)
        except Exception as err:
            print("error", bb, err, flush=True); time.sleep(3)
    else:
        print("FALLÓ", bb, flush=True); return
    r = ET.fromstring(x)
    for nd in r.iter('node'): nodes[nd.get('id')] = (float(nd.get('lat')), float(nd.get('lon')))
    for wy in r.iter('way'):
        t = {k.get('k'): k.get('v') for k in wy.iter('tag')}
        if 'highway' in t or 'leisure' in t or 'landuse' in t or ('building' in t and t.get('name')) or 'waterway' in t \
                or 'railway' in t or 'amenity' in t or 'tourism' in t or 'historic' in t or 'place' in t or 'natural' in t:
            ways[wy.get('id')] = {'tags': t, 'nds': [nd.get('ref') for nd in wy.iter('nd')]}
    print("ok", bb, len(x) // 1024, "KB", flush=True)
    time.sleep(1)

step = 0.01
la = S
while la < N - 1e-9:
    lo = W
    while lo < E - 1e-9:
        pedir(la, lo, min(la + step, N), min(lo + step, E)); lo += step
    la += step

res = []
for i, w in ways.items():
    ids = [n for n in w['nds'] if n in nodes]
    pts = [nodes[n] for n in ids]
    if len(pts) >= 2: res.append({'id': i, 'tags': w['tags'], 'pts': pts, 'ids': ids})
json.dump(res, open(out, 'w'))
print("ways", len(res))
