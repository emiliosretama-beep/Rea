#!/usr/bin/env python3
"""Exagera la entonación de una muestra de REFERENCIA (nunca del audio final: eso causó el tartamudeo de Alex). exagera_ref.py entrada.wav salida.wav <arriba> <abajo> <tono_objetivo_Hz>   (vozlab)"""
import sys,numpy as np,parselmouth; from parselmouth.praat import call; from scipy.ndimage import gaussian_filter1d
s=parselmouth.Sound(sys.argv[1]).convert_to_mono(); ar,ab,obj=map(float,sys.argv[3:6]); M=call(s,'To Manipulation',.01,75,420); P=call(M,'Extract pitch tier'); n=call(P,'Get number of points'); t=np.array([call(P,'Get time from index',i+1) for i in range(n)]); f=np.array([call(P,'Get value at index',i+1) for i in range(n)]); m=np.median(f); d=12*np.log2(f/m); g=np.r_[0,np.where(np.diff(t)>.06)[0]+1,n]; d2=d.copy()
for a,b in zip(g[:-1],g[1:]): d2[a:b]=gaussian_filter1d(d[a:b],1.2) if b-a>4 else d[a:b]   # suaviza dentro de cada tramo con voz
e=np.where(d2>0,d2*ar,d2*ab); e=np.clip(e,-9,14); call(P,'Remove points between',0,s.duration)
for x,y in zip(t,e): call(P,'Add point',float(x),float(obj*2**(y/12)))
call([P,M],'Replace pitch tier'); call(M,'Get resynthesis (overlap-add)').save(sys.argv[2],'WAV')
