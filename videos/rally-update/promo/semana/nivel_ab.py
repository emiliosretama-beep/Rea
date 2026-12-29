#!/usr/bin/env python3
"""Iguala el volumen del motor A y del B para que nadie gane por sonar más fuerte. nivel_ab.py <W>   (después de arma_ayuda.py; hay que volver a armar)
Pasa cada motor por la misma cadena de audio.py (tope de 50 ms a .25, presencia, eco, x.33) y busca la ganancia que los deja a los dos en OBJ LUFS. -> W/nivel.json"""
import sys,json,numpy as np,soundfile as sf,pyloudnorm as pyln
from scipy import signal
W=sys.argv[1]; OBJ=-12.4; R=json.load(open(W+'/ab.json')); SR=48000; L=pyln.Meter(SR); G={}
filt=lambda x,f,k='low',o=2: signal.sosfilt(signal.butter(o,np.array(f)/(SR/2),k,output='sos'),x,axis=-1)
for v in 'AB':
    x,sr=sf.read(f'{W}/m{v}/motor_mot.wav'); assert sr==SR; x=x.T; e=np.sqrt(signal.fftconvolve((x**2).mean(0),np.ones(2400)/2400,'same').clip(0)); x=x*.25/e.max(); x=x[:,int(R['sm']*SR):int((R['sm']+R['AB'])*SR)]; x=x+filt(x,[1300,5200],'band',1)*.8; G[v]=round(10**((OBJ-L.integrated_loudness((x*.33).T))/20),3)
    m=x.mean(0); h=int(.4*SR); print(v,'ganancia',G[v],'dB cada .4 s',[round(20*np.log10(np.sqrt((m[i:i+h]**2).mean())*.33*G[v]+1e-9),1) for i in range(0,len(m)-h+1,h)])
json.dump(G,open(W+'/nivel.json','w'))
