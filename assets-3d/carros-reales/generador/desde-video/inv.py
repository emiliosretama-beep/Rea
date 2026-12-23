import json,numpy as np,sys
from cam import cam
def carga(K): return json.load(open(f'cam_{K}.json'))['cams']
def inv(C,u,v,eje,val,wh=(1280,720)):   # rayo del píxel cortado con el plano eje=val
    f,R,c=cam(np.array(C)); d=np.array([(u-wh[0]/2)/f,(v-wh[1]/2)/f,1.])@R; i='xyz'.index(eje); t=(val-c[i])/d[i]; return c+d*t
def lista(K,L):
    C=carga(K)
    for n,vista,eje,val,pts in L:
        print(n,vista,f'{eje}={val}',' '.join('(%.2f,%.2f,%.2f)'%tuple(inv(C[vista],u,v,eje,val)) for u,v in pts))
