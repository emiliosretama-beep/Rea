#!/usr/bin/env python3
"""Elige la mejor toma de cada frase: que se entienda todo (Whisper en español), que no se trabe (traba.py) y que suene natural (DNSMOS).
   juez_es.py oye|traba|mos <frases.json> <carpeta>   (cada uno en su entorno) y al final   juez_es.py elige <frases.json> <carpeta> <salida>"""
import sys,os,json,glob; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); M,F,D=sys.argv[1:4]; T=json.load(open(F)); L=sorted(glob.glob(D+'/*_?.wav')); k=lambda f:os.path.basename(f)[:-4]
if M=='oye':
    from oye_es import nota; R={k(f):nota(f,T[k(f)[:-2]]) for f in L}
elif M=='traba':
    from traba import mide; R={k(f):{a:float(b) for a,b in mide(f).items()} for f in L}
elif M=='mos':
    import numpy as np,soundfile as sf; from scipy.signal import resample_poly; from math import gcd; from speechmos import dnsmos; R={}
    for f in L:
        a,sr=sf.read(f,dtype='float32'); g=gcd(sr,16000); a=resample_poly(a,16000//g,sr//g); a=a/np.abs(a).max()*.7; a=np.r_[a,np.zeros(3200)]; a=np.tile(a,int(np.ceil(16000*9.1/len(a)))); r=dnsmos.run(a,16000); R[k(f)]=[float(r['ovrl_mos']),float(r['p808_mos'])]
if M!='elige': json.dump(R,open(f'{D}/{M}.json','w'),ensure_ascii=False); print(M,len(R)); sys.exit()
import shutil; O=sys.argv[4]; os.makedirs(O,exist_ok=True); A,B,C=(json.load(open(f'{D}/{q}.json')) for q in ('oye','traba','mos')); mal=[]
for i in T:
    P=[]
    for q in [x for x in A if x[:-2]==i]: b=B[q]; P.append((A[q][0]*6+C[q][1]+.5*C[q][0]-.5*b['saltos_s']-.18*b['cortes_s'],q))
    s,q=max(P); shutil.copy(f'{D}/{q}.wav',f'{O}/{i}.wav'); b=B[q]; print(f"{i:3} {q[-1]} entiende {A[q][0]:.2f} naturalidad {C[q][1]:.2f} saltos {b['saltos_s']} cortes {b['cortes_s']} | {A[q][1]}")
    if A[q][0]<.93 or C[q][1]<3.6: mal.append(i)
print('POR REVISAR',mal)
