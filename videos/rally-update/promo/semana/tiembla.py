#!/usr/bin/env python3
"""Temblor en pantalla de los coches en las tomas de carrera.cjs: cuánto se aparta cada cuadro de su movimiento suave (px sobre 1080x1920). Más de 2 px de mediana se nota como tirón. tiembla.py <carpeta>"""
import json,glob,sys,numpy as np
mal=0
for f in sorted(glob.glob(sys.argv[1]+'/*.datos.json')):
    d=json.load(open(f)); r=[]
    if len(d)<30: continue
    for c in [q[0] for q in d[0]]:
        P=np.array([[q[1]*1080,q[2]*1920] if q[1]>-5 else [np.nan]*2 for fr in d for q in fr if q[0]==c]); v=np.where((P[:,0]>0)&(P[:,0]<1080)&(P[:,1]>0)&(P[:,1]<1920),1,np.nan)[:,None]; P=P*v
        a=np.abs(P[4:]-4*P[3:-1]+6*P[2:-2]-4*P[1:-3]+P[:-4]).max(1)/6; a=a[~np.isnan(a)]
        if len(a)>12: r.append((float(np.median(a)),float(np.percentile(a,95)),c))
    if r: m=max(r); mal+=m[0]>2; print(f.split('/')[-1][:-11].ljust(9),'peor coche',m[2].ljust(7),'mediana %.2f p95 %.2f'%m[:2],'<-- TIEMBLA' if m[0]>2 else '')
print('tomas que tiemblan:',mal)
