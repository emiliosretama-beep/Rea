# Forro interior: triángulos de la carrocería que se ven desde dentro (sin vidrios), volteados
import numpy as np,json,sys
K=sys.argv[1]; LEG=K in('l037','stratos','p911','quattro'); ZF=dict(l037=.72,stratos=.62,p911=1.05,quattro=1.15).get(K,9); YO=dict(l037=1.0,stratos=.90,p911=1.05,quattro=1.08).get(K,1.05)
d=np.load(f'../rc/{K}_tri.npz'); T=d['T'];M=d['M']; e1=T[:,1]-T[:,0]; e2=T[:,2]-T[:,0]; vis=np.zeros(len(T),int)
k=np.arange(5000)+.5; ph=np.arccos(1-2*k/5000); th=np.pi*(1+5**.5)*k; D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
for C in ([(-.34,YO,.1),(.34,.6,.1),(0,.5,-.4),(-.34,YO-.1,-.2),(.34,YO,.3)] if LEG else [(-.36,1.05,.1),(.36,.7,.1),(0,.6,-.5),(0,.9,.9),(0,.6,1.2),(-.36,.6,.6)]):
    s=np.array(C)-T[:,0]; q=np.cross(s,e1); tn=(e2*q).sum(1)
    for c in np.array_split(D,40):
        h=np.cross(c[:,None],e2[None]); a=(e1*h).sum(-1); a=np.where(abs(a)<1e-12,1e-12,a); U=(s*h).sum(-1)/a; V=(c@q.T)/a; t=tn/a
        t=np.where((U>=0)&(V>=0)&(U+V<=1)&(t>0),t,9e9); i=t.argmin(1); np.add.at(vis,i[t.min(1)<9e9],1)
# + los chicos que ningún rayo tocó: rayo directo a varios puntos de cada triángulo
c=T.mean(1); zona=(M!='vidrio')&(c[:,2]>-1.12)&(c[:,1]>.22); idx=np.where(zona&(vis==0))[0]
for C in ([(-.34,YO,.1),(.34,YO,.1),(0,.5,-.4),(.2,YO,-.1),(-.34,YO-.05,-.3),(.34,YO-.05,-.3)] if LEG else [(-.36,1.05,.1),(.36,1.0,.1),(0,.6,-.5),(0,.9,.9),(0,.6,1.2),(-.36,.6,.6),(.2,1.1,-.2),(-.36,1.0,-.5),(.36,1.0,-.5)]):
    C=np.array(C); s=C-T[:,0]; q=np.cross(s,e1); tn=(e2*q).sum(1)
    for w in [(1/3,1/3,1/3),(.8,.1,.1),(.1,.8,.1),(.1,.1,.8)]:
        idx=idx[vis[idx]==0]; d_=np.einsum('k,nkj->nj',np.array(w),T[idx])-C
        for ii,c_ in zip(np.array_split(idx,30),np.array_split(d_,30)):
            if not len(ii): continue
            h=np.cross(c_[:,None],e2[None]); a=(e1*h).sum(-1); a=np.where(abs(a)<1e-12,1e-12,a); U=(s*h).sum(-1)/a; V=(c_@q.T)/a; t=tn/a
            t=np.where((U>=0)&(V>=0)&(U+V<=1)&(t>0),t,9e9); vis[ii]+=(t.min(1)>.985)
ok=(c[:,2]<ZF)&(vis>0)&(M!='vidrio')&(c[:,2]>-1.12)&(c[:,1]>.22)
from collections import Counter; print(ok.sum(),Counter(M[ok]))
F=T[ok][:,[0,2,1]]; json.dump(dict(pos=F.round(4).reshape(-1).tolist(),alto=(c[ok][:,1]>.9).astype(int).tolist(),plas=(M[ok]!='pintura').astype(int).tolist()),open(f'forro_{K}.json','w'))
