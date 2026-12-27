#!/usr/bin/env python3
"""Reparte por carriles los coches que van cerca, para que los rebases no se encimen. carriles.py pista.json salida.json car=ventaja ...   -> añade R[car]['lat'] (metros, 30 por segundo de carrera desde t0) """
import json,sys,itertools,random,numpy as np
R=json.load(open(sys.argv[1])); H={a.split('=')[0]:float(a.split('=')[1]) for a in sys.argv[3:]}; C=list(H); t0=-max(H.values()); N=int((101-t0)*30); t=t0+np.arange(N)/30
def m(c):
    o=np.array([x[8] for x in R[c]['o']]); o=np.maximum.accumulate(o); o=np.convolve(np.pad(o,4,'edge'),np.ones(9)/9,'valid'); return np.where(t+H[c]<0,-999-50*C.index(c),np.interp((t+H[c])*30,np.arange(len(o)),o))
M={c:m(c) for c in C}; P=list(itertools.combinations(C,2)); near={p:np.clip((17-np.abs(M[p[0]]-M[p[1]]))/7,0,1) for p in P}; P=[p for p in P if near[p].max()>0]
k=np.exp(-.5*(np.arange(-36,37)/13)**2); k/=k.sum()
def arma(S):
    L={c:np.zeros(N) for c in C}
    for p,s in zip(P,S): L[p[0]]+=s*near[p]*1.5; L[p[1]]-=s*near[p]*1.5
    return {c:np.convolve(np.pad(np.clip(L[c],-2.05,2.05),36,'edge'),k,'valid') for c in C}
def choca(L):
    q=0
    for a,b in P: q+=(np.clip(4.6-np.abs(M[a]-M[b]),0,None)*np.clip(2.0-np.abs(L[a]-L[b]),0,None)).sum()
    return q
best=None
for n in range(4000):
    S=[random.choice((-1,1)) for _ in P] if n<1500 or best is None else [(-s if random.random()<.15 else s) for s in best[1]]
    L=arma(S); q=choca(L)
    if best is None or q<best[0]: best=(q,S)
    if q<.01: break
L=arma(best[1]); print('encime',round(best[0],2),'pruebas',n+1)
for a,b in P:
    z=(np.abs(M[a]-M[b])<4.5)&(np.abs(L[a]-L[b])<1.9)
    if z.any(): i=np.where(z)[0]; print('  se enciman',a,b,'t',round(t[i[0]],2),'a',round(t[i[-1]],2),'lateral min',round(np.abs(L[a]-L[b])[z].min(),2))
json.dump({c:dict(fin=R[c]['fin'],golpes=R[c]['golpes'],o=R[c]['o'],lat=[round(float(x),2) for x in L[c]],ven=H[c],t0=t0) for c in C},open(sys.argv[2],'w'))
