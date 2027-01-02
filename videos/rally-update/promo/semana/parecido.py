#!/usr/bin/env python3
"""Qué tan cerca está una toma del ESTILO de las referencias (no de la persona): tono, cuánto se mueve, énfasis y ritmo. parecido.py <corvette|palabras|karting> tomas.wav...   (vozlab)"""
import sys,numpy as np,parselmouth
R=dict(corvette=dict(tono=127,rango=15.0,mov=6.2,pico=7.6),palabras=dict(tono=135,rango=15.5,mov=9.5,pico=7.0),rodrigo=dict(tono=130,rango=15.5,mov=10.1,pico=11.3),karting=dict(tono=145,rango=17.4,mov=11.0,pico=9.9)); PESO=dict(tono=1/3.,rango=1/3.,mov=1/2.,pico=1/2.)
def perfil(f):
    s=parselmouth.Sound(f).convert_to_mono(); p=s.to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=420,voicing_threshold=.5); h=p.selected_array['frequency']; v=h[h>0]; loc=[]
    for i in range(0,max(1,len(h)-60),30):
        z=h[i:i+60]; z=z[z>0]
        if len(z)>15: loc.append(12*np.log2(np.percentile(z,90)/np.percentile(z,10)))
    m=np.median(v); sal=np.abs(np.diff(12*np.log2(np.maximum(h,1))))[(h[1:]>0)&(h[:-1]>0)]
    return dict(tono=float(m),rango=float(12*np.log2(np.percentile(v,95)/np.percentile(v,5))),mov=float(np.median(loc)) if loc else 0,pico=float(12*np.log2(np.percentile(v,97)/m)),saltos=float((sal>4).sum()/s.duration),dur=s.duration)
def lejos(q,r): r=R[r]; return sum(PESO[k]*(12*abs(np.log2(q[k]/r[k])) if k=='tono' else abs(r[k]-q[k])) for k in PESO)+.5*q['saltos']   # 0 = mismo estilo; cuenta igual quedarse corto que pasarse de actuado
if __name__=='__main__':
    for f in sys.argv[2:]: q=perfil(f); print(f.split('/')[-1].ljust(24),'lejos %.2f'%lejos(q,sys.argv[1]),{k:round(x,1) for k,x in q.items()})
