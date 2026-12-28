#!/usr/bin/env python3
"""Chirrido de llantas hecho por código (el de OpenGameArt es CC-BY y obliga a poner crédito en cada publicación). chirrido.py <salida.wav>"""
import sys,numpy as np,soundfile as sf
from scipy import signal
sr=48000; N=int(4.2*sr); r=np.random.default_rng(7); t=np.arange(N)/sr
def lento(hz,am): x=r.standard_normal(N//480+4); b=signal.butter(2,min(.95,hz/50))[0:2]; x=signal.lfilter(*b,x); x/=x.std()+1e-9; return np.interp(np.arange(N)/480,np.arange(len(x)),x)*am
y=np.zeros((N,2))
for f0,g,ps in ((835,1.,.35),(1010,.7,.65),(1240,.4,.5)):   # tres llantas que chillan a la vez, cada una con su nota temblorosa
    f=f0*(1+lento(3,.018)+lento(18,.006)-.05*np.minimum(1,t/3)); ph=2*np.pi*np.cumsum(f)/sr; s=sum(np.sin(k*ph+k)*a for k,a in ((1,1),(2,.55),(3,.34),(4,.16),(5,.1),(6,.05)))
    s*=np.clip(.7+lento(5,.28)+lento(40,.16),.05,1.4)*g; y+=np.stack([s*(1-ps),s*ps],1)
n=signal.sosfilt(signal.butter(2,[900,5200],'band',fs=sr,output='sos'),r.standard_normal(N)); n2=signal.sosfilt(signal.butter(2,[180,700],'band',fs=sr,output='sos'),r.standard_normal(N))
y=y/np.abs(y).max()*.6+(n/np.abs(n).max()*.55+n2/np.abs(n2).max()*.5)[:,None]*np.clip(.8+lento(8,.25),.2,1.4)[:,None]
y=np.tanh(y*1.5); y=signal.sosfilt(signal.butter(2,6500,'low',fs=sr,output='sos'),y,axis=0); y*=np.minimum(1,t/.02)[:,None]; sf.write(sys.argv[1],(y/np.abs(y).max()*.8).astype(np.float32),sr)
