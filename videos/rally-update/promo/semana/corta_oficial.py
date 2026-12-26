#!/usr/bin/env python3
"""Corta una narración de una sola toma por frase SIN mover nada: cada frase conserva su sitio y sus pausas (el segundo del video = el segundo del audio).
   corta_oficial.py <audio.wav> <historia.json> <W> <anclas.json>    necesita <audio.wav>.palabras.json (revisa_historia.py)
   anclas.json: {"frase": {"ini": s, "fin": s, "palabras": {"n": s}}}, medidas en los silencios reales; las demás palabras salen del reconocedor.
   -> W/voz/<id>.wav, W/voz/tiempos.json y W/voz/entradas.json"""
import sys,json,os,difflib,numpy as np,soundfile as sf
from estricto_es import sin,son
from scipy.signal import resample_poly
A,HF,W,AN=sys.argv[1:5]; a,sr=sf.read(A,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; a=a if sr==48000 else resample_poly(a,48000//sr,1).astype(np.float32); sr=48000; AN=json.load(open(AN)); os.makedirs(W+'/voz',exist_ok=True)
F=[(i,t) for b in json.load(open(HF)) for i,t in b['f']]; T=[(i,n,p) for i,t in F for n,p in enumerate(q for q in t.split() if sin(q))]; O=[(son(sin(p)[0]),t) for p,t in json.load(open(A+'.palabras.json')) if sin(p)]
t0=[None]*len(T)
for o,i,j,k,l in difflib.SequenceMatcher(None,[son(''.join(sin(p))) for *_,p in T],[p for p,_ in O],autojunk=False).get_opcodes():
    if o=='equal':
        for x in range(j-i): t0[i+x]=O[k+x][1]
TI={}; EN={}
for f,t in F:
    q=AN[f]; idx=[k for k,x in enumerate(T) if x[0]==f]; m={0:q['ini'],**{int(k):v for k,v in q.get('palabras',{}).items()}}; an=sorted(m.items())+[(len(idx),q['fin'])]
    for k in idx:
        n=T[k][1]
        if n in m or t0[k] is None: continue
        x=max(v for v in an if v[0]<n); y=min(v for v in an if v[0]>n)
        if x[1]+.05*(n-x[0])<=t0[k]<=y[1]-.05*(y[0]-n): m[n]=t0[k]   # el reconocedor solo cuenta si cabe entre sus anclas
    K=sorted(m); ts=[float(np.interp(n,K+[len(idx)],[m[k] for k in K]+[q['fin']])) for n in range(len(idx))]; assert all(x<y for x,y in zip(ts,ts[1:])),(f,ts)
    i0,i1=max(0,q['ini']-.05),q['fin']+.12; y=a[int(i0*sr):int(i1*sr)].copy(); r=int(.012*sr); y[:r]*=np.linspace(0,1,r); y[-r:]*=np.linspace(1,0,r); sf.write(f'{W}/voz/{f}.wav',y,sr)
    EN[f]=round(i0,3); TI[f]=dict(dur=round(q['fin']-i0,3),palabras=[[T[k][2],round(x-i0,3)] for k,x in zip(idx,ts)])
json.dump(TI,open(W+'/voz/tiempos.json','w'),ensure_ascii=False,indent=1); json.dump(EN,open(W+'/voz/entradas.json','w'))
for f in TI: print(f,EN[f],TI[f]['dur'],' '.join(f'{p}@{EN[f]+t:.2f}' for p,t in TI[f]['palabras']))
