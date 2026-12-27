#!/usr/bin/env python3
"""Lluvia sobre el coche hecha por código (sin licencias): ruido filtrado + gotas sueltas. lluvia.py -> $VIDEOS_TMP/sfx/Lluvia_codigo.wav (14 s)"""
import os,numpy as np,soundfile as sf
from scipy import signal
SR=48000; n=14*SR; r=np.random.default_rng(8); f=lambda x,h,k: signal.sosfilt(signal.butter(2,h,k,fs=SR,output='sos'),x,axis=-1)
y=f(r.standard_normal((2,n)),[900,7000],'band')*.5+f(r.standard_normal((2,n)),[180,700],'band')*.35
m=1+.18*f(r.standard_normal(n),1.2,'low')/.01*.4; y*=np.clip(m,.75,1.3)
for _ in range(1500):
    k=int(r.integers(0,n-2500)); d=int(r.integers(300,1800)); t=np.arange(d)/SR; g=np.sin(2*np.pi*r.uniform(700,3200)*t)*np.exp(-t*r.uniform(180,520))*r.uniform(.05,.5)*r.random(); p=r.uniform(.2,.8); y[0,k:k+d]+=g*(1-p)*2; y[1,k:k+d]+=g*p*2
sf.write(os.environ['VIDEOS_TMP']+'/sfx/Lluvia_codigo.wav',(y/np.abs(y).max()*.7).T,SR); print('ok')
