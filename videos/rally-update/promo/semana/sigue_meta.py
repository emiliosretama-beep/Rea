#!/usr/bin/env python3
"""El juego recoloca el coche al cruzar la meta. Aquí sigue recto a la velocidad con que cruzó (los tiempos no cambian). sigue_meta.py pista.json"""
import json,sys,math
p=sys.argv[1]; R=json.load(open(p))
for v in R.values():
    o=v['o']; i=int(v['fin']*30)-1; a,b=o[i-6],o[i]; d=[(b[j]-a[j])/6 for j in (0,1,8)]
    for k in range(i+1,len(o)): q=list(b); n=k-i; q[0]=round(b[0]+d[0]*n,2); q[1]=round(b[1]+d[1]*n,2); q[8]=round(b[8]+d[2]*n,1); q[4]=q[5]=q[6]=0; o[k]=q
json.dump(R,open(p,'w'))
