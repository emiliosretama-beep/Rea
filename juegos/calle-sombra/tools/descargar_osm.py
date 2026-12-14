# Descarga datos de OpenStreetMap (c) colaboradores de OSM, licencia ODbL, para la zona de Coapa.
# Uso: python3 -I tools/descargar_osm.py tools/osm/coapa_ways.json
import urllib.request, time, sys, os, xml.etree.ElementTree as ET, json
out=sys.argv[1]
S,N,W,E=19.282,19.312,-99.158,-99.115
step=0.01
nodes={};ways={}
la=S
while la<N-1e-9:
  lo=W
  while lo<E-1e-9:
    bb=f"{lo:.4f},{la:.4f},{min(lo+step,E):.4f},{min(la+step,N):.4f}"
    req=urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox="+bb,headers={"User-Agent":"ERAGames-map-prototype/0.1"})
    try:
      x=urllib.request.urlopen(req,timeout=120).read()
    except Exception as e:
      print("fail",bb,e);lo+=step;continue
    r=ET.fromstring(x)
    for n in r.iter('node'): nodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
    for w in r.iter('way'):
      t={k.get('k'):k.get('v') for k in w.iter('tag')}
      if 'highway' in t or 'leisure' in t or 'landuse' in t or 'building' in t and t.get('name') or 'waterway' in t or 'railway' in t or 'amenity' in t:
        ways[w.get('id')]={'tags':t,'nds':[n.get('ref') for n in w.iter('nd')]}
    print("ok",bb,len(x)//1024,"KB",flush=True)
    time.sleep(1); lo+=step
  la+=step
res=[]
for i,w in ways.items():
  pts=[nodes[n] for n in w['nds'] if n in nodes]
  ids=[n for n in w['nds'] if n in nodes]
  if len(pts)>=2: res.append({'id':i,'tags':w['tags'],'pts':pts,'ids':ids})
json.dump(res,open(out,'w'))
print("ways",len(res))
