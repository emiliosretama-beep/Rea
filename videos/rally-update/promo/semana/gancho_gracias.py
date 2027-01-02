#!/usr/bin/env python3
"""Saca «¡Lo hicieron ustedes!» de la voz ya aprobada para abrir el video. gancho_gracias.py <W>   (después de corta_oficial.py) -> voz/0a.wav y su entrada en tiempos.json y entradas.json"""
import sys,json,numpy as np,soundfile as sf
W=sys.argv[1]; a,sr=sf.read(W+'/acabada.wav',dtype='float32'); x=a[int(9.80*sr):int(11.03*sr)].copy(); r=int(.012*sr); x[:r]*=np.linspace(0,1,r); x[-3*r:]*=np.linspace(1,0,3*r)
v=lambda q: 20*np.log10(np.sqrt((q**2).mean())); d=max(0,min(5,v(a[int(5.47*sr):int(7.5*sr)])-v(x))); x*=10**(d/20); x*=min(1,.95/np.abs(x).max()); sf.write(W+'/voz/0a.wav',x,sr); print('sube',round(float(d),1),'dB, a la altura del grito del 2500')
T=json.load(open(W+'/voz/tiempos.json')); E=json.load(open(W+'/voz/entradas.json')); T['0a']=dict(dur=1.2,palabras=[['¡Lo',.04],['hicieron',.45],['ustedes!',.85]]); E['0a']=.02
json.dump({'0a':T['0a'],**T},open(W+'/voz/tiempos.json','w'),ensure_ascii=False,indent=1); json.dump({'0a':.02,**E},open(W+'/voz/entradas.json','w'))
