# ajuste conjunto: cámaras y puntos del auto a la vez (puntos simétricos; los ejes de las ruedas quedan fijos)
import json,sys,numpy as np; from scipy.optimize import least_squares; from cam import proj
def ajusta(PR,OB,AZ,FIJO,sp=.10,sig=4.):
    N=list(PR); X0=np.array([PR[n] for n in N],float); V=list(OB); cam={}
    def rc(v,X,o):
        r=[]
        for n,s,uv in o:
            p=X[N.index(n)]*[s,1,1]; r.append(proj(v,p,1280,720)[0]-uv)
        return np.array(r)
    for k in V:     # arranque de cada cámara con los puntos supuestos
        b=None
        for da in(-.3,0,.3):
            for lf in(7.3,):
                for el in(.05,.3):
                    f=lambda v:np.r_[np.clip(rc(v,X0,OB[k]),-3000,3000).ravel(),(v[0]-7.4)*40]
                    o=least_squares(f,[lf,AZ[k]+da,el,0,np.log(np.exp(lf)*4/1100),0,0],loss='soft_l1',f_scale=10,max_nfev=200)
                    if b is None or o.cost<b.cost:b=o
        cam[k]=b.x
    nx=len(N)*3
    def tot(w):
        X=w[:nx].reshape(-1,3); r=[]
        for i,k in enumerate(V): v=w[nx+7*i:nx+7*i+7]; r+=[np.clip(rc(v,X,OB[k]),-3000,3000).ravel()/sig,[(v[0]-7.4)*6]]
        d=(X-X0)/[[.004 if n in FIJO else sp]*3 for n in N]; return np.concatenate(r+[d.ravel()])
    o=least_squares(tot,np.r_[X0.ravel(),*cam.values()],loss='soft_l1',f_scale=2.5,max_nfev=120); X=o.x[:nx].reshape(-1,3); C={k:o.x[nx+7*i:nx+7*i+7] for i,k in enumerate(V)}
    for k in V: print(k,'az %.0f el %.0f f %.0f'%(np.degrees(C[k][1]),np.degrees(C[k][2]),np.exp(C[k][0])),{n:int(round(np.hypot(*e))) for (n,_,_),e in zip(OB[k],rc(C[k],X,OB[k]))})
    for n,a,b in zip(N,X0,X): print('%-10s'%n,a.round(3),'->',b.round(3),(b-a).round(3))
    return dict(zip(N,X)),C
