# Resuelve juntas las cámaras de varias fotos y los puntos 3D del auto (simétrico). python3 camaras.py puma
import sys,json,importlib,numpy as np
from scipy.optimize import least_squares
from cam import cam,proj
def resuelve(M,ver=True):
    V=list(M.FOTOS); N=list(M.PTS); WH={k:M.FOTOS[k].get('wh',(1280,720)) for k in V}; wb=M.WB/2
    P0=np.array([M.PTS[n][0] for n in N],float); C0=np.array([M.FOTOS[k]['c0'] for k in V],float); nv=7*len(V)
    fijo={'eje_d':(None,wb,M.RZ),'eje_t':(None,-wb,M.RZ)}
    def des(v): return v[:nv].reshape(-1,7),v[nv:].reshape(-1,3)
    def res(v,rep=False):
        C,P=des(v); e=[]; r={}
        for i,n in enumerate(N):
            for k,obs in M.PTS[n][1].items():
                for u,w,s in obs:
                    q=proj(C[V.index(k)],P[i]*[s,1,1],*WH[k])[0]-[u,w]; q=q*720/WH[k][1]; e+=list(np.clip(q,-900,900)); r.setdefault(n,{}).setdefault(k,[]).append(round(float(np.hypot(*q)),1))
            for a,f in enumerate(fijo.get(n,())):
                if f is not None: e.append((P[i,a]-f)*600)
        e+=list(((P-P0)*[14,9,14]).ravel()); e+=[(P[N.index(n),0]-P0[N.index(n),0])*200 for n in getattr(M,'ANCHOS',())]; e+=[(C[V.index(k),2]-C0[V.index(k),2])*90 for k in getattr(M,'NIVEL',())]; D=C-C0; e+=list(D[:,3]*12)+list(D[:,0]*1.5)+list(D[:,5:].ravel()*.5)
        return r if rep else np.array(e)
    o=least_squares(res,np.r_[C0.ravel(),P0.ravel()],loss='soft_l1',f_scale=3,x_scale='jac',max_nfev=300); C,P=des(o.x); r=res(o.x,True)
    if ver:
        print('costo',round(o.cost,1))
        for k,c in zip(V,C): f,_,p=cam(c); print(k,'f=%.0f'%f,'cam',p.round(2),'az %.0f el %.1f rol %.1f'%tuple(np.degrees(c[1:4])))
        for n,p in zip(N,P): print('%-10s %6.3f %6.3f %6.3f'%(n,*p),r.get(n))
    return {k:list(map(float,c)) for k,c in zip(V,C)},dict(zip(N,P))
if __name__=='__main__':
    K=sys.argv[1]; C,P=resuelve(importlib.import_module('m_'+K)); json.dump(dict(cams=C,pts={k:list(map(float,v)) for k,v in P.items()}),open(f'cam_{K}.json','w'))
