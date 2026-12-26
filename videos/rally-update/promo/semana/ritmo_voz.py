#!/usr/bin/env python3
"""Cambia las pausas de una narración sin tocar la voz: ritmo_voz.py entrada.wav salida.wav normal[,p1,p2...]
   'normal' = segundos para todas las pausas; con más números, una por una en orden (el último se repite)."""
import sys,numpy as np,soundfile as sf
a,sr=sf.read(sys.argv[1],dtype='float32'); P=[float(x) for x in sys.argv[3].split(',')]; n=int(.005*sr); e=np.sqrt(np.convolve(a**2,np.ones(2*n)/(2*n),'same'))[::n]; c=e<np.percentile(e,95)*.045; Z=[]; i=0
while i<len(c):
    if c[i]:
        j=i
        while j<len(c) and c[j]: j+=1
        if (j-i)*.005>=.11: Z.append((i*n,j*n))
        i=j
    else: i+=1
ini=Z[0][1] if Z and Z[0][0]<.05*sr else 0; fin=Z[-1][0] if Z and Z[-1][1]>len(a)-.05*sr else len(a); Z=[z for z in Z if z[0]>ini and z[1]<fin]; m=int(.025*sr); s=[]; p=max(0,ini-m)
def tr(x): x=x.copy(); q=int(.008*sr); x[:q]*=np.linspace(0,1,q); x[-q:]*=np.linspace(1,0,q); return x
for k,(z0,z1) in enumerate(Z): s+=[tr(a[p:z0+m]),np.zeros(int(max(0,P[min(k,len(P)-1)]-.05)*sr),np.float32)]; p=z1-m
s.append(tr(a[p:min(len(a),fin+3*m)])); o=np.concatenate(s); sf.write(sys.argv[2],o,sr); print(sys.argv[2].split('/')[-1],'pausas antes',[(round(x/sr,2),round((y-x)/sr,2)) for x,y in Z],'dura',round(len(o)/sr,2))
