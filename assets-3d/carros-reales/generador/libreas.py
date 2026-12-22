# Separa la pintura en: auto blanco (con coordenadas de textura) + librea en PNG.  python3 libreas.py hy|sk|p208
import sys,io,importlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import distance_transform_edt as edt
import motor
from motor import Sopa
import os; os.makedirs('salida',exist_ok=True)
K=sys.argv[1]; NOM=dict(hy='hyundai_i20n_rally1',sk='skoda_fabia_rs_rally2',p208='peugeot_208_rally4')[K]
PINT=dict(hy=('marino','celeste','rojo'),sk=('pintura','negro'),p208=('pintura','oscuro','gris','marino','rojo'))[K]
M=importlib.import_module(dict(hy='hy2',sk='sk2',p208='p208')[K]); W,H=4096,3200; P=.06
# vistas del atlas: eje de la normal, signo, (eje u, signo), (eje v, signo)
V=dict(derecho=(0,1,(1,1),(2,-1)),izquierdo=(0,-1,(1,-1),(2,-1)),arriba=(2,1,(1,1),(0,1)),frente=(1,1,(0,-1),(2,-1)),atras=(1,-1,(0,1),(2,-1)))
def junta_pintura(car,mats):
    d=car.nodos['carroceria']; L=[(m,d.pop(m)) for m in mats if m in d]; S=Sopa(np.concatenate([x.P for _,x in L]),np.concatenate([x.N for _,x in L])); return S,np.concatenate([np.full(len(x.P),i) for i,(_,x) in enumerate(L)]),[m for m,_ in L]
def plano(lo,hi):   # rectángulo de cada vista en metros
    L,A,Z=hi[1]-lo[1],hi[0]-lo[0],hi[2]-lo[2]; e=min(W/(L+A+3*P),H/(2*Z+A+4*P)); o=dict(derecho=(P,P),izquierdo=(P,2*P+Z),arriba=(P,3*P+2*Z),frente=(2*P+L,P),atras=(2*P+L,2*P+Z)); return e,o
def px(k,X,lo,hi,e,o):
    _,_,(a,sa),(b,sb)=V[k]; u=X[...,a]-lo[a] if sa>0 else hi[a]-X[...,a]; v=X[...,b]-lo[b] if sb>0 else hi[b]-X[...,b]; return np.stack([(u+o[k][0])*e,(v+o[k][1])*e],-1)
def carta(S):       # a qué vista va cada triángulo
    g=np.cross(S.P[:,1]-S.P[:,0],S.P[:,2]-S.P[:,0]); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12); n=S.N.mean(1); n=n+g*.5; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); q=np.stack([n[:,V[k][0]]*V[k][1]*dict(arriba=.95,frente=.9,atras=.9).get(k,1) for k in V],1); return q.argmax(1),q
def pinta(S,col,lo,hi,e,o,base=(255,255,255),todo=False):
    im=Image.new('RGB',(W,H),base); d=ImageDraw.Draw(im); ma=Image.new('L',(W,H)); dm=ImageDraw.Draw(ma); c,q=carta(S)
    for i,k in enumerate(V):
        m=np.flatnonzero(q[:,i]>.12); ax,sg=V[k][:2]; prof=S.P[m].mean(1)[:,ax]*sg; m=m[np.lexsort((prof,(c[m]==i) if not todo else np.zeros(len(m))))]; Q=px(k,S.P[m],lo,hi,e,o)
        for t,j in zip(Q,m): p=[tuple(x) for x in t]; d.polygon(p,fill=col[j]); dm.polygon(p,fill=255)
    return np.array(im),np.array(ma)>0
def arma(h=None,tris=None):
    car=M.haz(h=h,tris=tris) if h else M.haz(); return car
hx=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5))
if __name__=='__main__':
    car=arma(); S,z,ms=junta_pintura(car,PINT); lo,hi=S.P.reshape(-1,3).min(0),S.P.reshape(-1,3).max(0); e,o=plano(lo,hi)
    col=[hx(M.MATS[ms[i]][0]) for i in z]; A,ma=pinta(S,col,lo,hi,e,o)
    ds,ix=edt(~ma,return_indices=True); B=A[ix[0],ix[1]]; B[ds>14]=255; lib=Image.fromarray(B); lib.save(f'salida/{NOM}_librea_4096.png',optimize=True); l2=lib.resize((W//2,H//2),Image.LANCZOS); b=io.BytesIO(); l2.save(b,'PNG',optimize=True); png=b.getvalue(); open(f'{K}_librea.png','wb').write(png)
    # plantilla para dibujar: zonas pintables en blanco, lo demás en gris, líneas de panel
    R=[(S,(255,255,255))]+[(x,{'junta':(40,40,40),'vidrio':(150,160,175)}.get(m,(205,208,212))) for m,x in car.nodos['carroceria'].items() if m not in('lente',)]
    T=Sopa(np.concatenate([x.P for x,_ in R]),np.concatenate([x.N for x,_ in R])); tc=[c for x,c in R for _ in range(len(x.P))]; G,_=pinta(T,tc,lo,hi,e,o,(235,236,240),True); G=Image.fromarray(G); d=ImageDraw.Draw(G)
    try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',46)
    except OSError: f=ImageFont.load_default(46)
    for k,t in dict(derecho='LADO DERECHO',izquierdo='LADO IZQUIERDO',arriba='ARRIBA (frente a la derecha)',frente='FRENTE',atras='ATRAS').items(): d.text((o[k][0]*e+8,o[k][1]*e-46 if o[k][1]*e>60 else 2),t,fill=(240,78,35),font=f)
    G.save(f'salida/{NOM}_plantilla_4096.png',optimize=True)
    BL=dict(M.MATS); BL.update(pintura=('#f4f5f6',.0,.28,dict(laca=1.)),rin=('#f1f2f4',.05,.35)); 
    if 'rin_tras' in BL: BL['rin_tras']=BL['rin']
    def sale(car,S,suf):
        c,_=carta(S); U=np.zeros((len(S.P),3,2))
        for i,k in enumerate(V): m=c==i; U[m]=px(k,S.P[m],lo,hi,e,o)/[W,H]
        S.U=U; car.nodos['carroceria']['pintura']=S; car.guarda(f'{K}_blanco{suf}.glb',NOM,BL); 
        if suf: car.guarda(f'{K}_librea{suf}.glb',NOM,{**BL,**{x:M.MATS[x] for x in('rin','rin_tras') if x in M.MATS}},{'pintura':png})
    sale(car,S,''); motor.REF[0]=3.4; car=arma(.012,9000); S,_,_=junta_pintura(car,PINT); sale(car,S,'_ligero')
