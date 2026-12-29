# Autos low-poly desde fotos: deforma una carrocería base hasta los puntos medidos, la simplifica y recorta faros, parrillas y vidrios con el contorno de la foto.
# python3 lp4.py puma|lancia|fiesta|clio [caras de medio cuerpo]
import sys,os,json,importlib,subprocess,types,numpy as np
from scipy.interpolate import RBFInterpolator
K=sys.argv[1]; CARAS=int(sys.argv[2]) if len(sys.argv)>2 else 420; AQUI=os.path.dirname(os.path.abspath(__file__)) or '.'
import cam; cam.D[K]=dict(W=1280,H=720,s=1,wb=2.6)
import motor,comun; from motor import Sopa,planos,espejo
from scipy.spatial import cKDTree
from shapely.geometry import Polygon,LineString; from shapely.ops import unary_union
import mapbox_earcut as ear
D=importlib.import_module('m_'+K); M=comun; L=types.SimpleNamespace(PINT=('pintura',))
src=open(AQUI+'/polo_src.py').read(); a=src.index('def cambia('); b=src.index('car=L.arma('); exec(src[a:b])     # mismas herramientas de recorte que los tres primeros autos
PINT=set()
from motor import extruye,torno,tubo,caja,mueve,rot
V=dict(derecho=(0,1,(1,1),(2,-1)),izquierdo=(0,-1,(1,-1),(2,-1)),arriba=(2,1,(1,1),(0,1)),frente=(1,1,(0,-1),(2,-1)),atras=(1,-1,(0,1),(2,-1))); HW,HH,HP=4096,3200,.06
def hoja(lo,hi): l,an,z=hi[1]-lo[1],hi[0]-lo[0],hi[2]-lo[2]; e=min(HW/(l+an+3*HP),HH/(2*z+an+4*HP)); return e,dict(derecho=(HP,HP),izquierdo=(HP,2*HP+z),arriba=(HP,3*HP+2*z),frente=(2*HP+l,HP),atras=(2*HP+l,2*HP+z))
def hpx(k,X,lo,hi,e,o): _,_,(a,sa),(b,sb)=V[k]; u=X[...,a]-lo[a] if sa>0 else hi[a]-X[...,a]; v=X[...,b]-lo[b] if sb>0 else hi[b]-X[...,b]; return np.stack([(u+o[k][0])*e,(v+o[k][1])*e],-1)
def base():
    if hasattr(D,'cuerpo'): return plano(D.cuerpo())
    d=np.load(f'{AQUI}/base_{D.BASE}.npz'); P=d['P'].astype(float); par=np.array(D.PARES,float).reshape(-1,2,3); s,t=par[:,0],par[:,1]; m=s[:,0]>1e-6; s=np.r_[s,s[m]*[-1,1,1]]; t=np.r_[t,t[m]*[-1,1,1]]
    _,i=np.unique(s.round(3),axis=0,return_index=True); f=RBFInterpolator(s[i],(t-s)[i],kernel='thin_plate_spline',smoothing=getattr(D,'SUAVE',.002),degree=1); q=P.reshape(-1,3); u,inv=np.unique(q.round(5),axis=0,return_inverse=True); w=u+f(u); w[np.abs(u[:,0])<1e-4,0]=0; w[:,0]=np.maximum(w[:,0],0); print(' error de puntos (mm): media %.0f máx %.0f'%tuple(1000*np.array([(e_:=np.linalg.norm(s[i]+f(s[i])-t[i],axis=1)).mean(),e_.max()])))
    if hasattr(D,'ajusta'): w=D.ajusta(w)
    X,T,_=ns['suelda'](w[inv.ravel()].reshape(-1,3,3),np.zeros(len(P),int)); X=ns['aplana'](X,T,np.ones(len(T),bool),vueltas=10,sn=.22,tope=.012)
    n=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); vn=np.zeros_like(X); [np.add.at(vn,T[:,j],n) for j in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12)
    with open(f'_{K}.bin','wb') as g: g.write(np.array([len(X),3,T.size],'u4').tobytes()+X.astype('f4').tobytes()+vn.astype('f4').tobytes()+np.array([.004]*3,'f4').tobytes()+T.astype('u4').tobytes())
    print(' base',subprocess.run(['node',AQUI+'/simplifica.mjs',f'_{K}.bin',f'_{K}.out',str(CARAS),'0.2'],capture_output=True,text=True,check=True).stdout.strip()); return plano(X[np.fromfile(f'_{K}.out','u4').reshape(-1,3)])
MATS=dict(comun.BASE,pintura=('#f4f5f6',.0,.55),rin=('#f1f2f4',.05,.5),vidrio=('#1a222c',.0,.25),metal=('#8d9298',.9,.35),luz_roja=('#d8141c',.05,.25,dict(e=.6)),luz_naranja=('#e8791a',.05,.25,dict(e=.35)),negro=('#17181a',.05,.5),calavera=('#4a0509',.1,.25)); MATS.update(getattr(D,'MATS',{}))
MATS={k:(v[0],v[1],max(v[2],.25),{x:y for x,y in(v[3] if len(v)>3 else {}).items() if x!='laca'}) for k,v in MATS.items()}
def arma():
    car=motor.Carro(K); car.c=dict(wb=D.WB,W=1280,H=720,s=1); cs=json.load(open(f'{AQUI}/cam_{K}.json'))['cams'] if D.FOTOS else {}; car.cams={k+g:(c,*D.FOTOS[k].get('wh',(1280,720)),s) for k,c in cs.items() for g,s in(('+',1),('-',-1))}; car.pivotes={}
    S=base(); S=pasos_poly(car,S,[np.array(p,float) for p in D.ARCOS]); S=D.detalle(car,S,globals()); car.pon('pintura',S); D.piezas(car,globals()); motor.cuatro_ruedas(car,D.RUEDA,D.RUEDA['via']); return car
def uv(car):
    S=plano(car.nodos['carroceria']['pintura'].P); lo,hi=S.P.reshape(-1,3).min(0),S.P.reshape(-1,3).max(0); e,o=hoja(lo,hi); n=S.N[:,0]; q=np.stack([n[:,V[k][0]]*V[k][1]*dict(arriba=.80,frente=.92).get(k,1.) for k in V],1); c=q.argmax(1)
    # vecinos: una cara suelta toma la vista de la mayoría
    X,T,_=ns['suelda'](S.P,np.zeros(len(S.P),int)); E={}
    for i,t in enumerate(T):
        for x,y in((0,1),(1,2),(2,0)): E.setdefault(tuple(sorted((t[x],t[y]))),[]).append(i)
    ve=[[] for _ in T]; [(ve[a_].append(b_),ve[b_].append(a_)) for z in E.values() if len(z)==2 for a_,b_ in[z]]
    for _ in range(3):
        for i,l in enumerate(ve):
            g=[c[j] for j in l]
            if len(g)>1:
                w=max(set(g),key=g.count)
                if g.count(w)>=2 and w!=c[i] and q[i,w]>q[i].max()-.22: c[i]=w
    if hasattr(D,'vista'): v=D.vista(S.P.mean(1),S.N[:,0]); c=np.where(v>=0,v,c)
    U=np.zeros((len(S.P),3,2)); 
    for i,k in enumerate(V): z=c==i; U[z]=hpx(k,S.P[z],lo,hi,e,o)/[HW,HH]
    if hasattr(D,'aplana'): D.aplana(S,12.)
    S.U=U; car.nodos['carroceria']['pintura']=S; np.savez(f'hoja_{K}.npz',lo=lo,hi=hi,P=S.P,c=c); return lo,hi
if __name__=='__main__':
    car=arma()
    if hasattr(D,'aplana'):
        for n_,d_ in car.nodos.items():
            if n_=='carroceria': [D.cristal(d_[m_]) if m_=='vidrio' else D.aplana(d_[m_],12.) for m_ in d_]
    lo,hi=uv(car); cu={n:sum(len(x.P) for x in d.values()) for n,d in car.nodos.items()}; print(K,cu,'total',sum(cu.values()),{m:len(x.P) for m,x in car.nodos['carroceria'].items()}); print(' medidas',np.round(hi-lo,2),'y',lo[1].round(2),hi[1].round(2))
    car.guarda(f'{K}_blanco.glb',D.NOM,MATS)
    if os.environ.get('LIB'): car.guarda(os.environ['SAL'],D.NOM,{**MATS,'rin':(os.environ['RINC'],.05,.5)},{'pintura':open(os.environ['LIB'],'rb').read()}); sys.exit()
    if os.path.exists(f'{K}_librea2k.png'): car.guarda(f'{K}_librea.glb',D.NOM,{**MATS,**getattr(D,'COLOR',{})},{'pintura':open(f'{K}_librea2k.png','rb').read()})
