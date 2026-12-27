import json,os,sys,numpy as np
from scipy.optimize import least_squares
from cam import proj,cam
F='./leg/f/'
k=lambda s:s.lower().replace('i','l').replace('1','l').replace('0','o'); fs=os.listdir(F); real=lambda n:F+[f for f in fs if k(f[:-4])==k(n)][0]
q=1280/946; q2=1280/957
def c(ox,oy,L): return [(p,((u-ox)*q,(v-oy)*q)) for p,(u,v) in L]
O={'impreza':dict(
A=('GVZcTI8-GHM_maxresdefault',1.57,[((.885,-1.26,.32),(362.5,501)),((.885,1.26,.32),(932.5,506)),((.562,-.42,1.262),(557.5,296.5)),((.73,-1.14,.935),(392.5,364)),((.72,.80,.862),(807.5,377.5)),((.74,-1.86,.785),(255,391.5)),((.79,1.90,.685),(1042.5,420)),((.55,-1.41,.985),(352.5,356))]),
B=('GVZcTI8-GHM_maxres2',0.0,[((.81,1.95,.685),(96.7,280)),((-.81,1.95,.685),(1000,286.7)),((.43,2.055,.62),(303,320)),((-.43,2.055,.62),(773,323)),((.49,2.10,.40),(263,463)),((-.49,2.10,.40),(817,467)),((.42,2.12,.24),(297,573)),((-.42,2.12,.24),(767,582)),((0,2.172,.16),(542,637)),((.66,.87,.875),(347,167)),((-.66,.87,.875),(833,167)),((.852,1.86,.50),(53,403)),((-.852,1.86,.50),(1031,403))]),
C=('lAnou3XMmgI_maxres2',-2.5,[((-.885,-1.26,.32),(494.7,495.5)),((-.885,1.26,.32),(204.3,290.8)),((-.46,-.865,1.255),(529,115.9)),((.46,-.865,1.255),(770,79.6)),((-.52,-1.39,.985),(595,261)),((-.562,-.42,1.262),(423.4,97.4)),((-.33,-2.065,.735),(842.6,426))]))}
out={}
for K in O:
    r={};ph={}
    for n,(f,a,L) in O[K].items():
        if not L: continue
        def res(v,full=0):
            d=np.array([proj(v,np.array(P),1280,720)[0]-uv for P,uv in L]); return d if full else np.r_[np.clip(d,-3000,3000).ravel(),(v[0]-7.4)*6,(v[2]-.05)*(900 if (K,n)==('p911','A') else 4)]
        b=None
        for da in(-.3,0,.3):
          for lf in(6.9,7.6):
            for el in(.05,.3):
                o=least_squares(res,[lf,a+da,el,0,np.log(np.exp(lf)*4/1150),0,0],loss='soft_l1',f_scale=8,max_nfev=300)
                if b is None or o.cost<b.cost:b=o
        r[n]=b.x.tolist(); ph[n]=real(f); print(K,n,'az %.0f el %.0f'%tuple(np.degrees(b.x[1:3])),np.hypot(*res(b.x,1).T).round(0))
    json.dump(dict(cams=r),open(f'cam_{K}.json','w')); json.dump(ph,open(f'fotos_{K}.json','w'))
