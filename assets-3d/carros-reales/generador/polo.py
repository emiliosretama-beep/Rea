# Autos LOW-POLY: carrocería de pocas caras planas + ventanas, faros y parrillas recortados con líneas rectas exactas de las fotos.
# python3 polo.py hy|sk|p208 [caras de medio cuerpo]
import sys,os,subprocess,numpy as np
K=sys.argv[1]; CARAS=int(sys.argv[2]) if len(sys.argv)>2 else 420; sys.argv=['x',K]
import motor,comun,libreas as L
from motor import Sopa,planos,espejo
from scipy.spatial import cKDTree
from shapely.geometry import Polygon,LineString,MultiPolygon
from shapely.ops import unary_union
import mapbox_earcut as ear
M=L.M; AQUI=os.path.dirname(os.path.abspath(__file__)); AT=np.load(f'atlas_{K}.npz'); lo,hi=AT['lo'],AT['hi']; e,o=L.plano(lo,hi)
def cambia(n,f):
    for m in(motor,comun,M):
        if hasattr(m,n): setattr(m,n,f)
def plano(P): P=np.asarray(P,float).reshape(-1,3,3); return planos(P)
# ---- formas auxiliares con pocos lados y sin suavizar
O={n:getattr(motor,n) for n in('extruye','torno','tubo','smax','smin')}
cambia('suave',lambda p,it=2,q=.18:np.asarray(p,float)); cambia('curva',lambda p,n=8,cerrada=True:np.asarray(p,float)); cambia('suaviza',lambda S,ang=40:plano(S.P))
cambia('extruye',lambda p,v,a,b,bisel=0:O['extruye'](p,v,a,b,0)); cambia('torno',lambda p,n=48,eje='x':O['torno'](p,16 if n>=36 else 8)); cambia('tubo',lambda p,r,n=8:O['tubo'](p,r,8 if n>12 else 4))
cambia('smax',lambda a,b,k:O['smax'](a,b,max(k*.25,.004))); cambia('smin',lambda a,b,k:O['smin'](a,b,max(k*.25,.004)))
# ---- tablas con tramos rectos y pocas estaciones
TOLT=float(os.environ.get('TOL',.012))
def nudos(k,V,tol):
    q=list(range(len(k)))
    while len(q)>2:
        es=[(max(np.abs(np.interp(k,k[[x for x in q if x!=i]],v[[x for x in q if x!=i]])-v).max() for v in V.T),i) for i in q[1:-1]]; e_,i=min(es)
        if e_>tol: break
        q.remove(i)
    return q
def recta(k,V,x): return np.stack([np.interp(x,k,v) for v in V.T],1)
def tabla(s,ejes,kA,kB,V):
    G={'x':s.ax,'y':s.y,'z':s.z}; kA=np.array(kA,float); kB=np.array(kB,float); V=np.array(V,float)
    if kA[0]>kA[-1]: kA=kA[::-1]; V=V[::-1]
    if kB[0]>kB[-1]: kB=kB[::-1]; V=V[:,::-1]
    q=nudos(kA,V,TOLT); w=nudos(kB,V.T,TOLT); return recta(kB[w],recta(kA[q],V[np.ix_(q,w)],G[ejes[0]]).T,G[ejes[1]]).T
motor.Campo.tabla=tabla
# ---- malla base: pocas caras
om=motor.Campo.malla
ns={}; src=open(AQUI+'/baja.py').read(); i=src.index('def suelda('); j=src.index('def procesa('); exec('import numpy as np\nfrom scipy.sparse import csr_matrix\nPLACAS=0\nimport os\n'+src[i:j],ns)
def malla(s,tris=0):
    S=om(s,26000); X,T,_=ns['suelda'](S.P,np.zeros(len(S.P),int)); X=ns['aplana'](X,T,np.ones(len(T),bool),vueltas=10,sn=.22,tope=.010)
    n=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); vn=np.zeros_like(X); [np.add.at(vn,T[:,i],n) for i in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12)
    with open(f'_{K}p.bin','wb') as f: f.write(np.array([len(X),3,T.size],'u4').tobytes()+X.astype('f4').tobytes()+vn.astype('f4').tobytes()+np.array([.004]*3,'f4').tobytes()+T.astype('u4').tobytes())
    print(' base',subprocess.run(['node',AQUI+'/simplifica.mjs',f'_{K}p.bin',f'_{K}p.out',str(CARAS),'0.2'],capture_output=True,text=True,check=True).stdout.strip()); T=np.fromfile(f'_{K}p.out','u4').reshape(-1,3); return plano(X[T])
motor.Campo.malla=malla
def sep(s,S,A,B):      # separa cabina y cuerpo por donde se cruzan, buscando el punto exacto en cada arista
    f=s.f; s.f=(A-B).astype('f4'); v=s.val; d=v(S.P); a,b=[],[]
    def cruce(p,q):
        if tuple(p)>tuple(q): return cruce(q,p)
        t=np.linspace(0,1,33); g=v(p+(q-p)*t[:,None]); i=np.flatnonzero((g[1:]<=0)!=(g[:-1]<=0)); i=i[0] if len(i) else 16; w=g[i]/(g[i]-g[i+1]) if g[i]!=g[i+1] else .5; return p+(q-p)*(t[i]+w/32)
    for P,h in zip(S.P,d):
        n=h<=0
        if n.all(): a.append(P); continue
        if not n.any(): b.append(P); continue
        i=int(np.flatnonzero(n if n.sum()==1 else ~n)[0]); p,q,r=P[i],P[(i+1)%3],P[(i+2)%3]; u,w=cruce(p,q),cruce(p,r); x,y=(a,b) if n.sum()==1 else (b,a); x.append([p,u,w]); y+= [[u,q,r],[u,r,w]]
    s.f=f; return plano(a) if a else Sopa(),plano(b) if b else Sopa()
motor.Campo.sep=sep; motor.Sopa.refina=lambda s,c,L_:s
# ---- recorte exacto: cada cara se intersecta en 2D con el contorno de la foto y regresa a su plano
C=motor.Carro; EJ={'yz':(1,2,0),'xz':(0,2,1),'xy':(0,1,2)}
class Vista:
    def __init__(v,car,n):
        v.car,v.n=car,n; v.foto=car.esfoto(n)
        if v.foto: p,W,H,sg=car._c(n); v.f,v.R,v.C=motor.cam(np.array(p)); v.W,v.H,v.sg=W,H,np.array([sg,1,1.]); v.ojo=v.C*v.sg; v.e=car.esc(n)
        else: v.e=1.; v.ix=EJ[n]
    def pl(v,P): return v.car.px(P,v.n) if v.foto else P[...,list(v.ix[:2])]
    def sube(v,q,p0,n):
        q=np.asarray(q,float)[:,:2]
        if v.foto: d=np.c_[(q-[v.W/2,v.H/2])/v.f,np.ones(len(q))]@v.R*v.sg; t=((p0-v.ojo)@n)/(d@n); return v.ojo+d*t[:,None]
        a,b,c=v.ix; r=np.zeros((len(q),3)); r[:,a],r[:,b]=q[:,0],q[:,1]; r[:,c]=p0[c]-((q[:,0]-p0[a])*n[a]+(q[:,1]-p0[b])*n[b])/n[c]; return r
def poligonos(g):
    if g.is_empty: return []
    return [x for x in(g.geoms if hasattr(g,'geoms') else [g]) if x.geom_type=='Polygon' and x.area>0]
def triang(g):
    r=[]
    for p in poligonos(g):
        an=[np.array(p.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in p.interiors]; v=np.concatenate(an)[:,:2]; T=ear.triangulate_float64(v,np.cumsum([len(a) for a in an]).astype(np.uint32)).reshape(-1,3); r+= [v[t] for t in T]
    return r
def recorta(car,S,g,vista,cond):
    """Devuelve (resto, dentro, segmentos del borde). g: polígono de shapely en la vista."""
    v=Vista(car,vista); b=g.bounds; fuera,den,seg=[],[],[]
    if not len(S.P): return S,S,[]
    Q=v.pl(S.P); N=S.N[:,0]; ok=(Q.max(1)>=[b[0],b[1]]).all(1)&(Q.min(1)<=[b[2],b[3]]).all(1); ok&=(((v.ojo-S.P.mean(1))*N).sum(1)>1e-3) if v.foto else (np.abs(N[:,v.ix[2]])>.03)
    for i in range(len(S.P)):
        if not ok[i]: fuera.append(S.P[i:i+1]); continue
        t=Polygon(Q[i])
        if t.area<1e-12 or not t.is_valid: fuera.append(S.P[i:i+1]); continue
        a=t.intersection(g); sube=lambda q:v.sube(q,S.P[i,0],N[i])
        if a.area<t.area*1e-6: fuera.append(S.P[i:i+1]); continue
        dentro=[x for x in poligonos(a) if cond is None or bool(np.ravel(cond(sube(np.array(x.representative_point().coords)),N[i:i+1]))[0])]
        if not dentro: fuera.append(S.P[i:i+1]); continue
        w=unary_union(dentro); z=t.difference(w); ori=lambda T:np.array([T if np.cross(T[1]-T[0],T[2]-T[0])@N[i]>0 else T[::-1]])
        den+= [ori(sube(q)) for q in triang(w)]; fuera+= [ori(sube(q)) for q in triang(z)]
        l=t.buffer(1e-9).intersection(g.boundary).intersection(w.buffer(1e-6*v.e))
        for s in(l.geoms if hasattr(l,'geoms') else [l]):
            if s.geom_type=='LineString':
                c=sube(np.array(s.coords)); seg+= [(c[k],c[k+1],N[i]) for k in range(len(c)-1) if np.linalg.norm(c[k+1]-c[k])>1e-5]
    j=lambda L_:plano(np.concatenate(L_)) if L_ else Sopa(); return j(fuera),j(den),seg
def simple(p,tol): g=Polygon(p); g=g if g.is_valid else g.buffer(0); return g.simplify(tol)
def parche(s,S,poly,mat,vista='foto',hondo=.004,cond=None,borde='plastico',it=2,q=.18,deja=False,L=.024):
    if mat in PINT and deja: return S,Sopa()             # zonas de color: ya van en la librea
    esc=s.esc(vista) if s.esfoto(vista) else 1.; g=simple(poly,.006*esc); r,d,seg=recorta(s,S,g,vista,cond)
    if not len(d.P): print('  vacío',mat,vista); return (S,Sopa()) if deja else S
    if abs(hondo)<.0125: hondo=0
    if hondo:
        A=np.linalg.norm(np.cross(d.P[:,1]-d.P[:,0],d.P[:,2]-d.P[:,0]),axis=1); n=(d.N[:,0]*A[:,None]).sum(0); n/=np.linalg.norm(n); c=d.P.reshape(-1,3).mean(0); d=plano(d.P-n*hondo); W=[]
        for a,b,_ in seg:
            for t in([a,b,b-n*hondo],[a,b-n*hondo,a-n*hondo]): t=np.array(t); W.append(t if np.cross(t[1]-t[0],t[2]-t[0])@(c-t.mean(0))>0 else t[::-1])
        if W: s.pon(borde,plano(W))
    if deja: return r,d
    s.pon(mat,d); return r
def junta(s,S,linea,ancho=.005,vista='foto',cond=None,hondo=0,mat='junta'):
    esc=s.esc(vista) if s.esfoto(vista) else 1.; l=LineString(np.asarray(linea,float)).simplify(.012*esc); g=l.buffer(.0055*esc,cap_style='flat',join_style='mitre'); r,d,_=recorta(s,S,g,vista,cond); s.pon(mat,d); return r
C.parche,C.junta=parche,junta; PINT=set(L.PINT)
def hueco(car,S,g,xin,labio,mat):
    r,d,seg=recorta(car,S,g,'yz',lambda P,n:P[:,0]>xin-.02); c=np.array(g.centroid.coords)[0]; W={mat:[],'plastico':[]}
    for a,b,_ in seg:
        if min(a[0],b[0])<xin+.02: continue
        for m,x0,x1 in((mat,None,lambda p:p[0]-labio),('plastico',lambda p:p[0]-labio,lambda p:xin)):
            f=lambda p,x:p if x is None else np.array([x(p),p[1],p[2]]); q=[f(a,x0),f(b,x0),f(b,x1),f(a,x1)]
            for t in([q[0],q[1],q[2]],[q[0],q[2],q[3]]): t=np.array(t); n=np.cross(t[1]-t[0],t[2]-t[0]); W[m].append(t if n[1:]@(c-t.mean(0)[1:])>0 else t[::-1])
    [car.pon(m,plano(w)) for m,w in W.items() if w]
    p=np.array(g.exterior.coords)[:-1]; T=ear.triangulate_float64(p,np.array([len(p)],np.uint32)).reshape(-1,3); q=np.c_[np.full(len(p),xin),p[:,0],np.maximum(p[:,1],.18)][T]; q=np.array([t if np.cross(t[1]-t[0],t[2]-t[0])[0]>0 else t[::-1] for t in q]); car.pon('plastico',plano(q)); return r
def pasos(car,S,ys,zc,R,xin=.50,labio=.022,xmax=.95,mat='pintura',pieza=None):
    for y in ys: a=np.linspace(-.5,np.pi+.5,12); S=hueco(car,S,Polygon([(y+R*np.cos(t),zc+R*np.sin(t)) for t in a]+[(y-R*.95,0),(y+R*.95,0)]),xin,labio,mat)
    return S
def pasos_poly(car,S,polis,xin=.50,labio=.022,mat='pintura'):
    for p in polis: S=hueco(car,S,simple(p,.012),xin,labio,mat)
    return S
def proyector(car,fo,uv,r,n=(.35,.93,.1),fondo=.03):      # lupa del faro: justo donde la foto dice, sobre la cara del faro
    P=fo.P; q=car.px(P); uv=np.array(uv,float); mejor=None
    for t,Q in zip(P,q):
        A=np.c_[Q,np.ones(3)].T; b=np.linalg.lstsq(A,np.r_[uv,1],rcond=None)[0]; f=-min(b.min(),0)
        if mejor is None or f<mejor[0]: b=np.clip(b,0,1); mejor=(f,(b/b.sum())@t)
    n=np.array(n); n=n/np.linalg.norm(n); u=np.cross([0,0,1],n); u/=np.linalg.norm(u); R=np.stack([n,u,np.cross(n,u)],1); t=mejor[1]-n*.012; r=r*.85
    car.pon('cromo',motor.mueve(O['torno']([(0,.001),(r,.001)],8),t,R)); car.pon('faro_luz',motor.mueve(O['torno']([(0,.005),(r*.66,.004)],8),t,R))
cambia('proyector',proyector); cambia('pasos',pasos); cambia('pasos_poly',pasos_poly)
def rueda(car,nombre,pos,lado,sp):      # llanta de 16 lados, rin con rayos rectos
    if 'tras' in sp and nombre[6]=='T': sp=dict(sp,**sp['tras'])
    r,w,rr=sp['r'],sp['ancho'],sp['rr']; a=w/2; T=O['torno']; n=sp['rayos']; P={}
    P['llanta']=T([(rr,a),(r-.022,a),(r,a-.03),(r,-a+.03),(r-.022,-a),(rr,-a)],16); aro=T([(rr-.03,a-.05),(rr-.026,a-.004),(rr,a)],16); R=[]; h0=sp.get('cubo',.09)
    for i in range(n):
        A=2*np.pi*(i+.5)/n; c=np.array([np.cos(A),np.sin(A)]); t=np.array([-c[1],c[0]]); f=lambda rad,an,x:np.array([x,*(c*rad+t*an)]); b0,b1=.33/n,.19/n; x0,x1=a-.030,a-.012; q=[f(h0*.7,-b0,x0),f(h0*.7,b0,x0),f(rr-.02,b1,x1),f(rr-.02,-b1,x1)]; g=[p-[.03,0,0] for p in q]
        for z in([q[0],q[1],q[2]],[q[0],q[2],q[3]],[q[1],g[1],g[2]],[q[1],g[2],q[2]],[q[0],q[3],g[3]],[q[0],g[3],g[0]]): R.append(z)
    R=np.array(R); m=np.cross(R[:,1]-R[:,0],R[:,2]-R[:,0]); 
    if m[0,0]<0: R=R[:,::-1]
    P[sp.get('matrin','rin')]=aro+plano(R)+T([(0,a-.020),(h0,a-.024),(h0,a-.06)],10); P['tuerca']=T([(0,a-.008),(.028,a-.010),(.030,a-.024)],6); P['disco']=T([(.0,a-.075),(rr-.03,a-.075)],16); P['plastico']=T([(rr-.01,-a+.03),(0,-a+.03)],10)
    for m,S in P.items(): S=espejo(S) if lado<0 else S; car.pon(m,motor.mueve(plano(S.P),pos),nombre,sim=False)
    car.pivotes[nombre]=pos
motor.rueda=rueda; motor.BAJO=True; motor.REF[0]=1.
car=L.arma(.013,0)
for m in('cromo','metal','rin','tuerca'):          # sin emblema al centro de la parrilla
    q=car.nodos['carroceria'].get(m)
    if q is not None: c=q.P.mean(1); w=~((np.abs(c[:,0])<.12)&(c[:,1]>1.5)); car.nodos['carroceria'][m]=Sopa(q.P[w],q.N[w]); car.pon('plastico',Sopa(q.P[~w],q.N[~w]),sim=False) if (~w).any() else None
# ---- pintura en una sola pieza, con la misma hoja de textura
def corta(T,h):          # parte triángulos por el plano z=h
    ar_,ab=[],[]
    for t in T:
        for sg,sal in((1,ar_),(-1,ab)):
            p=[]
            for x,y in zip(t,np.roll(t,-1,0)):
                dx,dy=sg*(x[2]-h),sg*(y[2]-h)
                if dx>=0: p.append(x)
                if dx*dy<0: p.append(x+(y-x)*dx/(dx-dy))
            sal+=[np.array([p[0],p[k],p[k+1]]) for k in range(1,len(p)-1)]
    return np.array(ar_).reshape(-1,3,3),np.array(ab).reshape(-1,3,3)
S,_,_=L.junta_pintura(car,L.PINT); S=plano(S.P)
if K=='hy':          # la esquina baja de atrás es plástico negro en la foto
    q=S.P.mean(1); z=(np.abs(q[:,0])>.80)&(q[:,1]<-1.6)&(S.P[...,2].min(1)<.36); si,no=corta(S.P[z],.36)
    S=plano(np.concatenate([S.P[~z],si])); car.pon('plastico',plano(no),sim=False)
g=S.N[:,0]; ar=cKDTree(np.c_[AT['c'],AT['n']*.12]); vo=np.zeros((len(S.P),5))
for w in[(.6,.2,.2),(.2,.6,.2),(.2,.2,.6),(1/3,)*3]: _,ix=ar.query(np.c_[np.einsum('k,nkj->nj',np.array(w),S.P),g*.12],k=5); [np.add.at(vo,(np.arange(len(S.P)),AT['v'][ix[:,z]]),1) for z in range(5)]
from PIL import Image
hoja=np.array(Image.open(f'../entrega/{L.NOM}_librea_4096.png').convert('RGB')).astype(float)/255
def color(v,P): p=np.stack([L.px(k,P,lo,hi,e,o) for k in L.V])[v,np.arange(len(P))]; x=np.clip(p.round().astype(int),0,[L.W-1,L.H-1]); return hoja[x[:,1],x[:,0]]
W=[(a/5,b/5,1-a/5-b/5) for a in range(6) for b in range(6-a)]; W=[tuple(.92*z+.08/3 for z in w) for w in W]; er=np.zeros((len(S.P),5)); refc=color(AT['v'].astype(int),AT['c'].astype(float))
for w in W:
    p=np.einsum('k,nkj->nj',np.array(w),S.P); _,ix=ar.query(np.c_[p,g*.12]); h=refc[ix]
    for v in range(5): er[:,v]+=np.abs(color(np.full(len(p),v),p)-h).sum(1)/len(W)
frente=np.stack([S.N[:,0,L.V[k][0]]*L.V[k][1] for k in L.V],1); c=(er*1.2+(1-vo/vo.sum(1,keepdims=True))*.35+(frente<.10)*9).argmin(1); U=np.zeros((len(S.P),3,2))
for i,v in enumerate(L.V): z=c==i; U[z]=L.px(v,S.P[z],lo,hi,e,o)/[L.W,L.H]
S.U=U; car.nodos['carroceria']['pintura']=S
B=dict(M.MATS); B.update(pintura=('#f4f5f6',.0,.55),rin=('#f1f2f4',.05,.5),vidrio=('#1a222c',.0,.25)); 
if 'rin_tras' in B: B['rin_tras']=B['rin']
B={k:(v[0],v[1],max(v[2],.25),{x:y for x,y in(v[3] if len(v)>3 else {}).items() if x!='laca'}) for k,v in B.items()}
cu={n:sum(len(x.P) for x in d.values()) for n,d in car.nodos.items()}; print(K,cu,{m:len(x.P) for m,x in car.nodos['carroceria'].items()})
car.guarda(f'{K}_blanco_polo.glb',L.NOM,B)
car.guarda(f'{K}_librea_polo.glb',L.NOM,{**B,**{x:M.MATS[x] for x in('rin','rin_tras') if x in M.MATS}},{'pintura':open(f'{K}_librea2k.png','rb').read()})
