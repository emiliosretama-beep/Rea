# Carrocería por cuadernas: líneas a lo largo del auto (estribo, vientre, hombro, cintura, techo, medio, centro)
import numpy as np, mapbox_earcut as ear
def cuerpo(EST,L,cambia=None,tiras=False):
    n=len(EST); G=np.zeros((n,len(L),3))
    for j,l in enumerate(L):
        k=np.array([(*p,0) if len(p)==3 else p for p in l],float); k=k[k[:,0].argsort()]
        for c,i in((0,1),(2,2)): G[:,j,c]=np.interp(EST,k[:,0],k[:,i])
        G[:,j,1]=np.array(EST)+np.interp(EST,k[:,0],k[:,3])
    if cambia: G=cambia(G)
    T=[]
    for i in range(n-1):
        for j in range(len(L)-1):
            a,b,c,d=G[i,j],G[i+1,j],G[i+1,j+1],G[i,j+1]
            T+= [[a,b,c],[a,c,d]] if np.linalg.norm(a-c)<=np.linalg.norm(b-d) else [[a,b,d],[b,c,d]]
    for i,s in((0,-1),(n-1,1)):                       # tapas de atrás y adelante
        if tiras and i:                               # frente escalonado: cada línea llega recta al centro
            for a,b in zip(G[i][:-1],G[i][1:]):
                c,d=b*[0,1,1],a*[0,1,1]
                for x in(np.array([a,b,c]),np.array([a,c,d])): T.append(x if np.cross(x[1]-x[0],x[2]-x[0])[1]>=0 else x[::-1])
            continue
        P=np.r_[G[i],[[0,G[i,-1,1],G[i,0,2]]]]; q=P[:,[0,2]]; t=ear.triangulate_float64(q,np.array([len(q)],np.uint32)).reshape(-1,3)
        for x in P[t]: T.append(x if np.cross(x[1]-x[0],x[2]-x[0])[1]*s>0 else x[::-1])
    T=np.array(T); A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); return T[A>1e-7]
def circ(y,z,r,a0=-20,a1=200,n=11): t=np.radians(np.linspace(a0,a1,n)); return [(y+r*np.cos(a),z+r*np.sin(a)) for a in t]
def arco(y,z,r): return circ(y,z,r)+[(y-r*1.02,.05),(y+r*1.02,.05)]
def disco(g,c,r,n,mat_aro='cromo',mat='faro_luz',fondo=.05,car=None,nodo='carroceria',lados=12,sim=True):   # faro redondo mirando hacia n
    n=np.array(n,float); n/=np.linalg.norm(n); u=np.cross([0,0,1],n); u/=np.linalg.norm(u); R=np.stack([n,u,np.cross(n,u)],1); T=g['O']['torno']; m=g['motor'].mueve
    car.pon(mat_aro,m(T([(r*.82,.012),(r,.0),(r,-fondo)],lados),c,R),nodo,sim); car.pon(mat,m(T([(0,.016),(r*.84,.010)],lados),c,R),nodo,sim)
