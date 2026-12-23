# Versión de juego: carrocería de 12-15 mil triángulos, paneles planos y aristas marcadas.
# Mismos nodos, mismos materiales y misma hoja de textura que el auto blanco.   python3 baja.py hy|sk|p208 [objetivo]
import sys,os,json,subprocess,numpy as np
K=sys.argv[1]; META=int(sys.argv[2]) if len(sys.argv)>2 else 13600; sys.argv=['x',K]
import motor,libreas as L
from motor import Sopa,espejo,suaviza,planos
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
PIEL={*L.PINT,'junta','vidrio'}; PLACAS=int(os.environ.get('PLACAS',0))
AQUI=os.path.dirname(os.path.abspath(__file__))
# 1) la hoja de textura se calcula igual que en libreas.py, con el auto de alta
at=f'atlas_{K}.npz'
if not os.path.exists(at):
    S,_,_=L.junta_pintura(L.arma(),L.PINT); g=np.cross(S.P[:,1]-S.P[:,0],S.P[:,2]-S.P[:,0]); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12)
    np.savez_compressed(at,lo=S.P.reshape(-1,3).min(0),hi=S.P.reshape(-1,3).max(0),c=S.P.mean(1).astype('f4'),n=g.astype('f4'),v=L.carta(S)[0].astype('u1'))
AT=np.load(at); lo,hi=AT['lo'],AT['hi']; e,o=L.plano(lo,hi)
motor.REF[0]=3.4; c=L.arma(.012,9000); RU={k:v for k,v in c.nodos.items() if k!='carroceria'}; PIV=c.pivotes
# 2) carrocería para simplificar: medio auto, líneas de panel al ras y huecos con una sola pared
medio=[]; C=motor.Carro
def pon(s,m,S,nodo='carroceria',sim=True):
    s.nodos.setdefault(nodo,{})
    if nodo=='carroceria' and len(S.P): medio.append((m,S,sim))
orig=C.parche
def parche(s,S,poly,mat,vista='foto',hondo=.004,cond=None,borde='plastico',it=2,q=.18,deja=False,L=.024):
    if abs(hondo)<.0125: hondo=0
    if K=='hy' and mat=='plastico' and vista=='S+' and hondo==.03: hondo=0          # toma lateral: al ras
    if K=='hy' and ((mat=='plastico' and hondo==.04) or (mat=='calavera' and vista=='xz')):   # ranura del cofre y tira de luz: placas propias (medidas en el auto actual)
        if mat=='calavera': placa=motor.extruye([(0,-1.8745),(.2,-1.8715),(.35,-1.8645),(.46,-1.8535),(.46,-1.80),(0,-1.80)],'xy',.836,.859,.001)
        else: h=np.array([0,.0035,.005]); q=[np.array(p)+h for p in((0,1.938,.6525),(0,1.975,.627),(.066,1.975,.627),(.088,1.964,.634),(.076,1.944,.648),(.058,1.938,.6525))]; placa=planos([[q[0],a,b] for a,b in zip(q[2:],q[1:-1])]); placa=placa if placa.N[0,0,2]>0 else Sopa(placa.P[:,::-1],-placa.N)
        medio.append((mat,placa,True)); return (S,Sopa()) if deja else S
    n=len(medio); r=orig(s,S,poly,mat,vista,hondo,cond,borde,it,q,deja,L)
    if hondo:  # de cada pared doble queda la cara que mira hacia dentro del hueco
        ps=[i for i in range(n,len(medio)) if medio[i][0]==borde and len(medio[i][1].P)]; ps=ps[-2:] if len(ps)>=2 else []
        if ps:
            c=medio[ps[0]][1].P.reshape(-1,3).mean(0)
            a,b=(medio[i][1] for i in ps); ka=((c-a.P.mean(1))*a.N[:,0]).sum(1)>0; kb=((c-b.P.mean(1))*b.N[:,0]).sum(1)>0
            medio[ps[0]]=(borde,a.filtra(ka)[0],True); medio[ps[1]]=(borde,b.filtra(kb)[0],True)
    return r
oj=C.junta
def junta(s,S,linea,ancho=.005,vista='foto',cond=None,hondo=.008,mat='junta'):
    n=len(medio); r=oj(s,S,linea,max(ancho,.007),vista,cond,0,mat); 
    if len(medio)>n: medio[n+1:]=[]          # sin paredes: la línea va pintada en la piel
    return r
# tramos rectos entre medidas: se quitan las estaciones que una recta ya explica (error < TOL) y se unen con aristas vivas
TOL=float(os.environ.get('TOL',.009)); FILO=float(os.environ.get('FILO',.85 if K=='hy' else .2))
def nudos(k,V,tol):
    q=list(range(len(k)))
    while len(q)>2:
        def err(i): z=[x for x in q if x!=i]; return max(np.abs(np.interp(k,k[z],v[z])-v).max() for v in V.T)
        es=[(err(i),i) for i in q[1:-1]]; e_,i=min(es)
        if e_>tol: break
        q.remove(i)
    return q
def recta(k,V,x): return np.stack([np.interp(x,k,v) for v in V.T],1)
ot=motor.Campo.tabla
def tabla(s,ejes,kA,kB,V):
    if ejes=='xz' and min(kB)>=.8: return ot(s,ejes,kA,kB,V)      # parabrisas y medallón: vidrio curvo, sin facetas
    G={'x':s.ax,'y':s.y,'z':s.z}; kA=np.array(kA,float); kB=np.array(kB,float); V=np.array(V,float)
    if kA[0]>kA[-1]: kA=kA[::-1]; V=V[::-1]
    if kB[0]>kB[-1]: kB=kB[::-1]; V=V[:,::-1]
    q=nudos(kA,V,TOL); w=nudos(kB,V.T,TOL); return recta(kB[w],recta(kA[q],V[np.ix_(q,w)],G[ejes[0]]).T,G[ejes[1]]).T
if TOL>0:
    motor.Campo.tabla=tabla; sm,sn_=motor.smax,motor.smin
    L.M.smax=lambda a,b,k:sm(a,b,max(k*FILO,.004)); L.M.smin=lambda a,b,k:sn_(a,b,max(k*FILO,.004))
C.pon,C.parche,C.junta=pon,parche,junta; motor.REF[0]=2.4; motor.BAJO=True; L.arma(.012,14000)
# 3) una sola malla soldada con la etiqueta de material por vértice
mats=sorted({m for m,_,_ in medio}); una=lambda sim:[(m,S) for m,S,x in medio if x==sim and len(S.P)]
def suelda(P,m):
    v=np.round(P.reshape(-1,3)*2e4).astype(np.int64); _,pi=np.unique(v,axis=0,return_inverse=True); pi=pi.reshape(-1); n=pi.max()+1; X=np.stack([np.bincount(pi,P.reshape(-1,3)[:,i],n) for i in range(3)],1)/np.bincount(pi,minlength=n)[:,None]; T=pi.reshape(-1,3); ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); return X,T[ok],m[ok]
def placas(N,A,c,vec,k,vueltas=14):
    """Reparte la piel en k planos conectados (variational shape approximation) y devuelve el plano de cada triángulo."""
    import heapq; n=len(N); rng=np.random.default_rng(3); sem=[int(np.argmax(A))]; d=np.full(n,9.)
    while len(sem)<k: d=np.minimum(d,((c-c[sem[-1]])**2).sum(1)+.10*((N-N[sem[-1]])**2).sum(1)); sem.append(int(np.argmax(d*np.sqrt(A))))
    pro=N[sem].copy(); ini,fin=vec
    for v in range(vueltas):
        R=np.full(n,-1); q=[]; cto=np.zeros((k,3))
        for i,f in enumerate(sem): cto[i]=c[f]; heapq.heappush(q,(0.,f,i))
        while q:
            e,f,i=heapq.heappop(q)
            if R[f]>=0: continue
            R[f]=i
            for g in fin[ini[f]:ini[f+1]]:
                if R[g]<0: D=N[g]-pro[i]; heapq.heappush(q,(A[g]*((D*D).sum()+.012*((c[g]-cto[i])**2).sum()),int(g),i))
        ok=R>=0; M=np.stack([np.bincount(R[ok],(A*N[:,j])[ok],k) for j in range(3)],1); pro=M/np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-12); w=np.bincount(R[ok],A[ok],k); ce=np.stack([np.bincount(R[ok],(A*c[:,j])[ok],k) for j in range(3)],1)/np.maximum(w,1e-12)[:,None]
        if v<vueltas-1:
            e=np.where(ok,((N-pro[R])**2).sum(1)+.05*((c-ce[R])**2).sum(1),9e9); od=np.lexsort((e,R)); _,p=np.unique(R[od],return_index=True); u=R[od][p]; [sem.__setitem__(int(a),int(b)) for a,b in zip(u,od[p]) if a>=0]
    return R,pro
def aplana(X,T,sel,vueltas=14,sn=.30,pasos=26,tope=float(os.environ.get('TOPE',.008))):
    """Filtro bilateral de normales: deja cada panel plano y junta el doblez en una arista."""
    X=X.copy(); X0=X.copy(); t=T[sel]; vs=np.unique(t); fijo=np.abs(X[:,0])<1e-4
    E=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); f=np.tile(np.arange(len(t)),3); k=E[:,0].astype(np.int64)*len(X)+E[:,1]; od=np.argsort(k,kind='stable'); k=k[od]; f=f[od]; j=np.flatnonzero(k[1:]==k[:-1]); a,b=np.r_[f[j],f[j+1]],np.r_[f[j+1],f[j]]
    def geo(): n=np.cross(X[t[:,1]]-X[t[:,0]],X[t[:,2]]-X[t[:,0]]); A=np.linalg.norm(n,axis=1); return n/np.maximum(A,1e-14)[:,None],A,X[t].mean(1)
    N,A,c=geo(); sc=max(np.linalg.norm(c[a]-c[b],axis=1).mean(),.02)
    G=csr_matrix((np.ones(len(a)),(a,b)),(len(t),len(t))); G2=((G+G@G+csr_matrix((np.ones(len(t)),(range(len(t)),range(len(t))))))>0).tocoo(); a,b=G2.row,G2.col
    for _ in range(vueltas):
        w=A[b]*np.exp(-((c[a]-c[b])**2).sum(1)/(2*sc*sc))*np.exp(-((N[a]-N[b])**2).sum(1)/(2*sn*sn)); M=np.stack([np.bincount(a,w*N[b][:,i],len(t)) for i in range(3)],1); N=M/np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-14)
    od=np.argsort(a,kind='stable'); G1=G.tocsr(); 
    if PLACAS: R,pro=placas(N,A,c,(G1.indptr,G1.indices),PLACAS); N=np.where((R>=0)[:,None],pro[R],N)
    for _ in range(pasos*3):
        c=X[t].mean(1); d=np.zeros_like(X); q=np.zeros(len(X))
        for i in range(3): g=N*((c-X[t[:,i]])*N).sum(1)[:,None]*A[:,None]; np.add.at(d,t[:,i],g); np.add.at(q,t[:,i],A)
        X=X+d/np.maximum(q,1e-14)[:,None]*.8; X[fijo,0]=0; m=X-X0; l=np.linalg.norm(m,axis=1); X=X0+m*np.minimum(1,tope/np.maximum(l,1e-9))[:,None]
    print('  aplanado: mueve %.1f mm de media, %.1f máx'%(np.linalg.norm(X-X0,axis=1)[vs].mean()*1e3,np.linalg.norm(X-X0,axis=1)[vs].max()*1e3)); return X
def procesa(lista,obj,aplanar):
    P=np.concatenate([S.P for _,S in lista]); m=np.concatenate([np.full(len(S.P),mats.index(k)) for k,S in lista]); X,T,m=suelda(P,m); piel={mats.index(k) for k in L.PINT if k in mats}
    if aplanar:
        _,cc=connected_components(csr_matrix((np.ones(len(T)*3),(T.ravel(),np.roll(T,1,1).ravel())),(len(X),)*2),False); g=np.bincount(cc[T[:,0]],np.isin(m,list(piel))); X=aplana(X,T,(cc[T[:,0]]==g.argmax()))
    m2=np.where(np.isin(m,list(piel)),mats.index(L.PINT[0]),m); r,inv=np.unique(T.ravel().astype(np.int64)*100+np.repeat(m2,3),return_inverse=True); V=(r//100); mv=r%100; I=inv.reshape(-1)
    n=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); vn=np.zeros((len(V),3)); [np.add.at(vn,I.reshape(-1,3)[:,i],n) for i in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12)
    at=np.c_[vn,mv].astype('f4'); W=np.array([.010,.010,.010,0],'f4')
    with open(f'_{K}.bin','wb') as f: f.write(np.array([len(V),4,len(I)],'u4').tobytes()+X[V].astype('f4').tobytes()+at.tobytes()+W.tobytes()+I.astype('u4').tobytes())
    print(' ',subprocess.run(['node',AQUI+'/simplifica.mjs',f'_{K}.bin',f'_{K}.out',str(obj),'0.05'],capture_output=True,text=True,check=True).stdout.strip()); I=np.fromfile(f'_{K}.out','u4').reshape(-1,3); return X[V][I],mv[I[:,0]]
unico=una(False); Pu,mu=procesa(unico,120,False) if unico else (np.zeros((0,3,3)),np.zeros(0,int))
P,m=procesa(una(True),(META-len(Pu))//2,True)
P=np.concatenate([P,(P*[-1,1,1])[:,::-1],Pu]); m=np.r_[m,m,mu]
g=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); v=np.linalg.norm(g,axis=1)>1e-12; P,m=P[v],m[v]; S=planos(P); lisa=np.isin(m,[mats.index(q) for q in PIEL if q in mats])
vid=m==(mats.index('vidrio') if 'vidrio' in mats else -1)
def normales(P,ang,vueltas):   # un plano, una normal: los triángulos delgados copian la de su vecino grande
    n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); A=np.linalg.norm(n,axis=1); N=n/A[:,None]; lar=np.linalg.norm(P-np.roll(P,1,1),axis=2).max(1); alto=A/lar; w=A*np.clip(alto/.012,0,1)**2+1e-12
    k=np.unique(np.round(P.reshape(-1,3)*2e4).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1,3); E=np.sort(np.concatenate([k[:,[0,1]],k[:,[1,2]],k[:,[2,0]]]),1); f=np.tile(np.arange(len(P)),3); q=E[:,0]*(k.max()+1)+E[:,1]; od=np.argsort(q,kind='stable'); q=q[od]; f=f[od]; z=np.flatnonzero(q[1:]==q[:-1]); a=np.r_[f[z],f[z+1],np.arange(len(P))]; b=np.r_[f[z+1],f[z],np.arange(len(P))]
    fino=np.clip(1-alto/.008,0,1)
    for _ in range(vueltas):
        sg=.045+.9*fino[a]; g=w[b]*np.exp(-((N[a]-N[b])**2).sum(1)/(2*sg*sg)); M=np.stack([np.bincount(a,g*N[b][:,i],len(P)) for i in range(3)],1); N=M/np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-14)
    v=k.ravel(); f=np.repeat(np.arange(len(P)),3); od=np.argsort(v,kind='stable'); b=np.r_[0,np.flatnonzero(np.diff(v[od]))+1,len(od)]; R=np.zeros((len(v),3)); c=np.cos(np.radians(ang))
    for i,j in zip(b[:-1],b[1:]): q=od[i:j]; U=N[f[q]]; R[q]=((U@U.T)>c)@(U*w[f[q]][:,None])
    return (R/np.maximum(np.linalg.norm(R,axis=1,keepdims=True),1e-14)).reshape(-1,3,3)
pl=lisa&~vid; S.N[pl]=normales(S.P[pl],5,3)
if vid.any(): S.N[vid]=normales(S.P[vid],40,8)
S.N[~lisa]=suaviza(Sopa(S.P[~lisa],S.N[~lisa]),28).N
# 4) materiales, coordenadas de textura y salida
car=C(K) if K!='hy' else C('hy'); car.pivotes=PIV; car.nodos={'carroceria':{},**RU}; cu={}
for i,k in enumerate(mats):
    s=m==i
    if not s.any(): continue
    q=Sopa(S.P[s],S.N[s]); q.fijo=True; k='pintura' if k in L.PINT else k; cu[k]=int(s.sum())
    if k=='pintura':
        from scipy.spatial import cKDTree
        g=np.cross(q.P[:,1]-q.P[:,0],q.P[:,2]-q.P[:,0]); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12); B=[(.6,.2,.2),(.2,.6,.2),(.2,.2,.6),(1/3,)*3]; vo=np.zeros((len(q.P),5)); ar=cKDTree(np.c_[AT['c'],AT['n']*.12])
        for w in B: p=np.einsum('k,nkj->nj',np.array(w),q.P); _,ix=ar.query(np.c_[p,g*.12],k=5); [np.add.at(vo,(np.arange(len(p)),AT['v'][ix[:,z]]),1) for z in range(5)]
        ce=q.P.mean(1); aq=np.linalg.norm(np.cross(q.P[:,1]-q.P[:,0],q.P[:,2]-q.P[:,0]),axis=1); _,ve=cKDTree(np.c_[ce,g*.10]).query(np.c_[ce,g*.10],k=7); vo/=vo.sum(1,keepdims=True); c0=vo.argmax(1)
        for _ in range(3): pe=(aq[ve]+1e-6)[...,None]; vo=.5*vo+.5*(vo[ve]*pe).sum(1)/pe.sum(1)      # sin triángulos sueltos en otra vista de la hoja
        c=np.where(aq/2<2.5e-4,vo.argmax(1),c0); U=np.zeros((len(q.P),3,2))
        for i2,v in enumerate(L.V): z=c==i2; U[z]=L.px(v,q.P[z],lo,hi,e,o)/[L.W,L.H]
        q.U=U
    car.nodos['carroceria'][k]=q
print(K,'carrocería',sum(cu.values()),cu)
B=dict(L.M.MATS); B.update(pintura=('#f4f5f6',.0,.28,dict(laca=1.)),rin=('#f1f2f4',.05,.35))
if 'rin_tras' in B: B['rin_tras']=B['rin']
car.guarda(f'{K}_blanco_juego.glb',L.NOM,B)
png=open(f'{K}_librea2k.png','rb').read() if os.path.exists(f'{K}_librea2k.png') else None
if png: car.guarda(f'{K}_librea_juego.glb',L.NOM,{**B,**{x:L.M.MATS[x] for x in('rin','rin_tras') if x in L.M.MATS}},{'pintura':png})
