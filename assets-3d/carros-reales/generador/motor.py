# Motor de modelado: campo implícito por mapas (costado/planta/frente) -> malla suave -> recortes por contorno.
# Ejes de trabajo: x = lado (0 = centro, se modela medio carro y se refleja), y = adelante, z = arriba. Metros.
import json, struct, numpy as np
from scipy.interpolate import PchipInterpolator as Pch
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
import fast_simplification as fs, mapbox_earcut as earcut
from cam import cam, D
CAM=json.load(open('cam.json'))

def smax(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.maximum(a,b)+h*h*k*.25
def smin(a,b,k): return -smax(-a,-b,k)
def suave(p,it=2,q=.18):          # redondea esquinas (Chaikin)
    p=np.asarray(p,float)
    for _ in range(it):
        n=np.roll(p,-1,0); p=np.stack([p*(1-q)+n*q,p*q+n*(1-q)],1).reshape(-1,p.shape[1])
    return p
def curva(p,n=8,cerrada=True):    # Catmull-Rom por los puntos
    p=np.asarray(p,float); m=len(p); out=[]
    R=range(m) if cerrada else range(m-1)
    for i in R:
        g=(lambda j:p[j%m]) if cerrada else (lambda j:p[min(max(j,0),m-1)])
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.arange(n)/n: out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not cerrada: out.append(p[-1])
    return np.array(out)
def sdpoly(poly,Q):               # distancia con signo a un polígono (neg = dentro)
    poly=np.asarray(poly,np.float64); Q=np.asarray(Q,np.float64); sh=Q.shape[:-1]; Q=Q.reshape(-1,2)
    d=np.full(len(Q),1e9); c=np.zeros(len(Q),bool); B=np.roll(poly,-1,0)
    for a,b in zip(poly,B):
        e=b-a; w=Q-a; L=e@e
        if L<1e-14: continue
        t=np.clip(w@e/L,0,1); r=w-t[:,None]*e; d=np.minimum(d,(r*r).sum(1))
        k=(a[1]>Q[:,1])!=(b[1]>Q[:,1])
        with np.errstate(divide='ignore',invalid='ignore'): c^=k&(Q[:,0]<(b[0]-a[0])*(Q[:,1]-a[1])/(b[1]-a[1])+a[0])
    return (np.sqrt(d)*np.where(c,-1,1)).reshape(sh)

REF=[1.0]   # densidad de los recortes (1 = alta, >1 = versión ligera)
class Campo:
    def __init__(s,h=.009,x1=1.02,y=(-2.25,2.3),z=(.03,1.5)):
        s.h=h; s.x=np.arange(-3,int(x1/h)+1)*h; s.y=np.arange(y[0],y[1],h); s.z=np.arange(z[0],z[1],h); s.ax=np.abs(s.x)
        s.f=None
    def tabla(s,ejes,kA,kB,V):    # V[a][b]; ejes 'yz','yx','xz' -> mapa 2D
        G={'x':s.ax,'y':s.y,'z':s.z}; kA=np.array(kA,float); kB=np.array(kB,float); V=np.array(V,float)
        if kA[0]>kA[-1]: kA=kA[::-1]; V=V[::-1]
        if kB[0]>kB[-1]: kB=kB[::-1]; V=V[:,::-1]
        a=np.clip(G[ejes[0]],kA[0],kA[-1]); b=np.clip(G[ejes[1]],kB[0],kB[-1])
        return Pch(kB,Pch(kA,V,axis=0)(a),axis=1)(b)
    def linea(s,eje,k,v): 
        k=np.array(k,float); v=np.array(v,float); 
        if k[0]>k[-1]: k=k[::-1]; v=v[::-1]
        return Pch(k,v)(np.clip({'x':s.ax,'y':s.y,'z':s.z}[eje],k[0],k[-1]))
    def _n(s,M): 
        a,b=np.gradient(M,s.h); return np.sqrt(1+np.minimum(a*a+b*b,9))
    def costado(s,W): return ((s.ax[:,None,None]-W[None])/s._n(W)[None]).astype('f4')          # W[y,z]
    def arriba(s,T): return ((s.z[None,None,:]-T.T[:,:,None])/s._n(T).T[:,:,None]).astype('f4')  # T[y,x]
    def frente(s,Y): return ((s.y[None,:,None]-Y[:,None,:])/s._n(Y)[:,None,:]).astype('f4')      # Y[x,z]
    def atras(s,Y): return ((Y[:,None,:]-s.y[None,:,None])/s._n(Y)[:,None,:]).astype('f4')
    def poli(s,vista,p):          # prisma infinito: contorno en vista 'yz','xz','xy'
        G={'x':s.ax,'y':s.y,'z':s.z}; Q=np.stack(np.meshgrid(G[vista[0]],G[vista[1]],indexing='ij'),-1); m=sdpoly(p,Q).astype('f4')
        return {'yz':m[None],'xz':m[:,None,:],'xy':m[:,:,None]}[vista]
    def rango(s,eje,a,b):
        v={'x':s.ax[:,None,None],'y':s.y[None,:,None],'z':s.z[None,None,:]}[eje].astype('f4'); return np.maximum(a-v,v-b)
    def cil(s,yc,zc,R): return (np.hypot(s.y[None,:,None]-yc,s.z[None,None,:]-zc)-R).astype('f4')
    def val(s,P):
        P=np.asarray(P); c=np.stack([(P[...,0]-s.x[0])/s.h,(P[...,1]-s.y[0])/s.h,(P[...,2]-s.z[0])/s.h]); return map_coordinates(s.f,c.reshape(3,-1),order=1,mode='nearest').reshape(P.shape[:-1])
    def sep(s,S,A,B):             # parte la malla donde A=B (cabina: A<B)
        f=s.f; s.f=(A-B).astype('f4'); w=lambda P:s.val(P); S=S.refina(lambda P:np.abs(w(P)),.03); d=w(S.P); s.f=f; a,b,_=S.corta(d); return a,b
    def normal(s,P,e=.006):
        g=np.stack([s.val(P+np.eye(3)[i]*e)-s.val(P-np.eye(3)[i]*e) for i in range(3)],-1); return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
    def malla(s,tris=45000):
        f=np.pad(s.f,1,constant_values=.05); v,t,_,_=marching_cubes(f,0); v=(v-1)*s.h+[s.x[0],s.y[0],s.z[0]]
        for _ in range(2): v=v-np.clip(s.val(v),-.004,.004)[:,None]*s.normal(v)
        v,t=fs.simplify(v.astype('f4'),t.astype('i4'),target_count=min(tris,len(t)-1),agg=3)
        P=v[t].astype(float); fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); L=np.linalg.norm(fn,axis=1); ok=L>1e-10; P=P[ok]; fn=fn[ok]/L[ok,None]
        if (s.normal(P.mean(1))*fn).sum(1).mean()<0: P=P[:,::-1]; fn=-fn
        c=P.mean(1,keepdims=True); d=c-P; q=P+d*np.minimum(.5,.012/np.maximum(np.linalg.norm(d,axis=2,keepdims=True),1e-6))
        N=s.normal(q); mal=(N*fn[:,None]).sum(2)<.72; N[mal]=np.repeat(fn[:,None],3,1)[mal]
        S=Sopa(P,N); return S.corta(-S.P[...,0])[0]

class Sopa:                       # triángulos sueltos con normal por esquina
    def __init__(s,P=None,N=None): s.P=np.zeros((0,3,3)) if P is None else np.asarray(P,float); s.N=np.zeros((0,3,3)) if N is None else np.asarray(N,float)
    def __add__(s,o): return Sopa(np.r_[s.P,o.P],np.r_[s.N,o.N])
    def corta(s,d):               # d por esquina; devuelve (d<=0, d>0, segmentos del borde)
        P,N=s.P,s.N; n=(d<=0).sum(1); A=[P[n==3]],[N[n==3]]; B=[P[n==0]],[N[n==0]]; seg=[]
        for k,uno,dos in((1,A,B),(2,B,A)):
            m=n==k
            if not m.any(): continue
            p,q,e=P[m],N[m],d[m]; i=np.argmax((e<=0) if k==1 else (e>0),1); r=np.arange(len(p))
            o=np.stack([i,(i+1)%3,(i+2)%3],1); p=p[r[:,None],o]; q=q[r[:,None],o]; e=e[r[:,None],o]
            def I(j): t=(e[:,0]/(e[:,0]-e[:,j]))[:,None]; return p[:,0]*(1-t)+p[:,j]*t,q[:,0]*(1-t)+q[:,j]*t
            (a,na),(b,nb)=I(1),I(2)
            uno[0].append(np.stack([p[:,0],a,b],1)); uno[1].append(np.stack([q[:,0],na,nb],1))
            dos[0].extend([np.stack([a,p[:,1],p[:,2]],1),np.stack([a,p[:,2],b],1)]); dos[1].extend([np.stack([na,q[:,1],q[:,2]],1),np.stack([na,q[:,2],nb],1)])
            s1=np.stack([a,b],1); sn=np.stack([na,nb],1)
            seg.append((s1,sn) if k==1 else (s1[:,::-1],sn[:,::-1]))
        S=(np.concatenate([x[0] for x in seg]),np.concatenate([x[1] for x in seg])) if seg else (np.zeros((0,2,3)),np.zeros((0,2,3)))
        return Sopa(np.concatenate(A[0]),np.concatenate(A[1])),Sopa(np.concatenate(B[0]),np.concatenate(B[1])),S
    def refina(s,cerca,L):
        L=L*REF[0]*1.25
        # subdivide por arista (decisión simétrica => malla sin grietas). cerca(P)->distancia en m
        a=s; fuera=[]
        for _ in range(9):
            P,N=a.P,a.N; mp=(P+np.roll(P,-1,1))/2; e=np.linalg.norm(P-np.roll(P,-1,1),axis=2); g=e>L
            if g.any(): g[g]=cerca(mp[g])<e[g]*.75
            k=g.sum(1); fuera.append(Sopa(P[k==0],N[k==0]))
            if not (k>0).any(): break
            mn=N+np.roll(N,-1,1); mn/=np.maximum(np.linalg.norm(mn,axis=2,keepdims=True),1e-9); op,on=[],[]
            def ad(*t): op.append(np.stack([x[0] for x in t],1)); on.append(np.stack([x[1] for x in t],1))
            for c in(1,2,3):
                m=k==c
                if not m.any(): continue
                p,q,mm,nn,gg=P[m],N[m],mp[m],mn[m],g[m]; i=np.argmax(gg,1) if c!=2 else (np.argmin(gg,1)+1)%3; r=np.arange(len(p))[:,None]; o=np.stack([i,(i+1)%3,(i+2)%3],1); p,q,mm,nn=p[r,o],q[r,o],mm[r,o],nn[r,o]
                V=[(p[:,x],q[:,x]) for x in range(3)]; M=[(mm[:,x],nn[:,x]) for x in range(3)]
                if c==1: ad(V[0],M[0],V[2]); ad(M[0],V[1],V[2])
                elif c==2: ad(M[0],V[1],M[1]); ad(V[0],M[0],V[2]); ad(M[0],M[1],V[2])
                else: ad(V[0],M[0],M[2]); ad(M[0],V[1],M[1]); ad(M[2],M[1],V[2]); ad(M[0],M[1],M[2])
            a=Sopa(np.concatenate(op),np.concatenate(on))
        else: fuera.append(a)
        return Sopa(np.concatenate([x.P for x in fuera]),np.concatenate([x.N for x in fuera]))
    def filtra(s,m): return Sopa(s.P[m],s.N[m]),Sopa(s.P[~m],s.N[~m])

def soldadas(P,N,*otros):       # normal promedio por vértice compartido (para hundir sin abrir grietas)
    A=np.concatenate([P.reshape(-1,3)]+[o[0].reshape(-1,3) for o in otros]); B=np.concatenate([N.reshape(-1,3)]+[o[1].reshape(-1,3) for o in otros])
    k=np.unique(np.round(A*2e5).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1); M=np.stack([np.bincount(k,B[:,i]) for i in range(3)],1); M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9); M=M[k]; r=[M[:P.shape[0]*3].reshape(P.shape)]; j=P.shape[0]*3
    for o in otros: m=o[0].size//3; r.append(M[j:j+m].reshape(o[0].shape)); j+=m
    return r
def planos(P):                    # sopa con normales planas
    P=np.asarray(P,float); n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); L=np.linalg.norm(n,axis=1); P=P[L>1e-12]; n=n[L>1e-12]/L[L>1e-12,None]
    return Sopa(P,np.repeat(n[:,None],3,1))
def suaviza(S,ang=40):            # normales suaves con quiebre por ángulo
    P=S.P; fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); A=np.linalg.norm(fn,axis=1,keepdims=True); u=fn/np.maximum(A,1e-12)
    key=np.unique(np.round(P.reshape(-1,3)*20000).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1); o=np.argsort(key,kind='stable'); f=np.repeat(np.arange(len(P)),3); N=np.zeros((len(P)*3,3)); c=np.cos(np.radians(ang))
    b=np.r_[0,np.flatnonzero(np.diff(key[o]))+1,len(o)]
    for i,j in zip(b[:-1],b[1:]):
        q=o[i:j]; U=u[f[q]]; M=(U@U.T)>c; N[q]=M@(U*np.minimum(A[f[q]],1e-3))
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12); return Sopa(P,N.reshape(-1,3,3))
def extruye(poly,vista,a,b,bisel=.004):   # placa con bisel; vista del contorno y rango en el eje restante
    p=np.asarray(poly,float); 
    if np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])<0: p=p[::-1]
    e=np.roll(p,-1,0)-p; n=np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); v=n+np.roll(n,1,0); v/=np.maximum((v*v).sum(1,keepdims=True)/2,.3); q=p-v*bisel
    if vista[0]=='x': q[np.abs(p[:,0])<1e-9,0]=0
    m=len(p); T=earcut.triangulate_float64(q,np.array([m],np.uint32)).reshape(-1,3)
    cap=lambda P,w:np.c_[P,np.full(len(P),w)]
    R=[cap(p if a==0 else q,a),cap(p,a+bisel),cap(p,b-bisel),cap(q,b)]; tr=[R[0][T[:,::-1]],R[3][T]]
    j=np.roll(np.arange(m),-1)
    for A,B in zip(R[:-1],R[1:]): tr+=[np.stack([A,A[j],B[j]],1),np.stack([A,B[j],B],1)]
    t=np.concatenate(tr); idx={'yz':[2,0,1],'xy':[0,1,2],'xz':[0,2,1]}[vista]; t=t[:,:,idx]
    if vista=='xz': t=t[:,::-1]
    return suaviza(planos(t),30)
def torno(perfil,n=48,eje='x'):   # sólido de revolución: perfil [(radio, pos)]
    p=np.array(perfil,float); a=np.linspace(0,2*np.pi,n+1); G=np.stack([np.stack([np.full(n+1,w),r*np.cos(a),r*np.sin(a)],1) for r,w in p]); tr=[]
    for i in range(len(p)-1): A,B=G[i],G[i+1]; tr+=[np.stack([A[:-1],B[1:],A[1:]],1),np.stack([A[:-1],B[:-1],B[1:]],1)]
    return suaviza(planos(np.concatenate(tr)),35)
def tubo(pts,r,n=8):
    p=np.asarray(pts,float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); up=np.array([0,0,1.]) if abs(t[:,2]).max()<.95 else np.array([0,1.,0]); a=np.linspace(0,2*np.pi,n,endpoint=False); R=[]
    for q,d in zip(p,t): u=np.cross(d,up); u/=np.linalg.norm(u); w=np.cross(u,d); R.append(q+r*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w))
    tr=[]; j=np.roll(np.arange(n),-1)
    for A,B in zip(R[:-1],R[1:]): tr+=[np.stack([A,B,B[j]],1),np.stack([A,B[j],A[j]],1)]
    for A,sg in((R[0],1),(R[-1],-1)): c=np.repeat(A.mean(0)[None],n,0); tr.append(np.stack([c,A,A[j]] if sg>0 else [c,A[j],A],1))
    P=np.concatenate(tr); vol=np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum(); return suaviza(planos(P if vol>0 else P[:,::-1]),50)
def caja(c,d,bisel=.006): c=np.array(c,float); d=np.array(d,float)/2; return extruye([(c[1]-d[1],c[2]-d[2]),(c[1]+d[1],c[2]-d[2]),(c[1]+d[1],c[2]+d[2]),(c[1]-d[1],c[2]+d[2])],'yz',c[0]-d[0],c[0]+d[0],bisel)
def mueve(S,t=(0,0,0),R=None):
    P,N=S.P,S.N
    if R is not None: P,N=P@R.T,N@R.T
    return Sopa(P+np.array(t,float),N)
def rot(eje,g): 
    a=np.radians(g); c,s=np.cos(a),np.sin(a); return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[eje]
def espejo(S): return Sopa((S.P*[-1,1,1])[:,::-1],(S.N*[-1,1,1])[:,::-1])

class Carro:
    def __init__(s,k): s.k=k; s.c=D[k]; s.mat={}; s.nodos={}   # partes[nodo][material]=Sopa
    def pon(s,m,S,nodo='carroceria',sim=True):
        d=s.nodos.setdefault(nodo,{}); d[m]=d.get(m,Sopa())+(S+espejo(S) if sim else S)
    def _c(s,v): return s.cams[v] if v in getattr(s,'cams',{}) else (CAM[s.k],s.c['W'],s.c['H'],s.c['s'])
    def esfoto(s,v): return v=='foto' or v in getattr(s,'cams',{})
    def px(s,P,v='foto'):         # proyecta (x positivo = lado visto) a píxeles de la vista
        p,W,H,sg=s._c(v); f,R,C=cam(np.array(p)); q=(P*[sg,1,1]-C)@R.T; return np.stack([W/2+f*q[...,0]/q[...,2],H/2+f*q[...,1]/q[...,2]],-1)
    def ojo(s,v='foto'): p,W,H,sg=s._c(v); return cam(np.array(p))[2]*[sg,1,1]
    def esc(s,v='foto'): return cam(np.array(s._c(v)[0]))[0]/np.linalg.norm(s.ojo(v)-[.5,0,.6])   # px por metro
    def parche(s,S,poly,mat,vista='foto',hondo=.004,cond=None,borde='plastico',it=2,q=.18,deja=False,L=.024):
        """Recorta de la piel S la zona dentro de poly y la mete 'hondo' m. Devuelve la piel sin ese parche (y el parche si deja=True)."""
        poly=suave(poly,it,q) if it else np.asarray(poly,float); esc=s.esc(vista) if s.esfoto(vista) else 1.; ix={'yz':[1,2],'xz':[0,2],'xy':[0,1],}.get(vista); q2=lambda P:s.px(P,vista) if s.esfoto(vista) else P[...,ix]
        lo,hi=poly.min(0)-.05*esc,poly.max(0)+.05*esc
        def cerca(P):
            Q=q2(P); d=np.full(len(Q),9.); m=((Q>lo)&(Q<hi)).all(1); d[m]=np.abs(sdpoly(poly,Q[m]))/esc
            if cond is not None and not s.esfoto(vista): pass
            return d
        S=S.refina(cerca,L); fn=S.N.mean(1); Q=q2(S.P); m=((s.ojo(vista)-S.P.mean(1))*fn).sum(1)>0 if s.esfoto(vista) else np.ones(len(S.P),bool)
        if cond is not None: m&=cond(S.P.mean(1),fn)
        bb=(Q.max(1)>=poly.min(0)).all(1)&(Q.min(1)<=poly.max(0)).all(1); z,resto=S.filtra(m&bb)
        if len(z.P)==0: print('parche vacío',mat); return (S,Sopa()) if deja else S
        d=sdpoly(poly,q2(z.P)); den,fue,(sp,sn)=z.corta(d)
        nd,sn=soldadas(den.P,den.N,(sp,sn)); met=Sopa(den.P-nd*hondo,den.N)
        if not deja: s.pon(mat,met)
        if hondo>.0005 and len(sp): 
            a,b=sp[:,0],sp[:,1]; a2,b2=a-sn[:,0]*hondo,b-sn[:,1]*hondo; w=planos(np.concatenate([np.stack([a,b,b2],1),np.stack([a,b2,a2],1)])); s.pon(borde,w); s.pon(borde,Sopa(w.P[:,::-1],-w.N))
        return (resto+fue,met) if deja else resto+fue
    def junta(s,S,linea,ancho=.005,vista='foto',cond=None,hondo=.008,mat='junta'):   # línea de panel: tira estrecha hundida
        p=np.asarray(linea,float); esc=s.esc(vista) if s.esfoto(vista) else 1.; w=ancho/2*esc; ix={'yz':[1,2],'xz':[0,2],'xy':[0,1],}.get(vista)
        def q(S): return s.px(S.P,vista) if s.esfoto(vista) else S.P[...,ix]
        def sd(Q):
            sh=Q.shape[:-1]; Q=Q.reshape(-1,2); D=np.full(len(Q),1e9); G=np.zeros(len(Q)); F=np.ones(len(Q),bool); n=len(p)-1
            for i in range(n):
                a,e=p[i],p[i+1]-p[i]; L=e@e
                if L<1e-14: continue
                t=(Q-a)@e/L; tc=np.clip(t,0,1); r=Q-a-tc[:,None]*e; dd=np.hypot(*r.T); m=dd<D-1e-9; D[m]=dd[m]; G[m]=np.where(e[0]*(Q-a)[:,1]-e[1]*(Q-a)[:,0]>0,1,-1)[m]*dd[m]; F[m]=((t<0)&(i==0)|(t>1)&(i==n-1))[m]
            return G.reshape(sh),F.reshape(sh)
        def cerca(P):
            Q=s.px(P,vista) if s.esfoto(vista) else P[...,ix]; d=np.full(len(Q),9.); mm=((Q>p.min(0)-.04*esc)&(Q<p.max(0)+.04*esc)).all(1)
            if mm.any(): d[mm]=np.abs(sd(Q[mm])[0])/esc
            return d
        S=S.refina(cerca,.022/REF[0]**.65); fn=S.N.mean(1); m=((s.ojo(vista)-S.P.mean(1))*fn).sum(1)>0 if s.esfoto(vista) else np.ones(len(S.P),bool)
        if cond is not None: m&=cond(S.P.mean(1),fn)
        Q=q(S); m&=(Q.max(1)>=p.min(0)-w).all(1)&(Q.min(1)<=p.max(0)+w).all(1); z,resto=S.filtra(m)
        if not len(z.P): print('junta vacía',p[0]); return S
        g,F=sd(q(z))
        c=((np.abs(g).min(1)/esc<.03)|((g.min(1)*g.max(1)<0)&(np.abs(g).min(1)/esc<.25)))&~F.all(1); z,r2=z.filtra(c); g=g[c]; a,arr,b1=z.corta(g-w); g2,_=sd(q(a)); aba,med,b2=a.corta(g2+w)
        nd,n1,n2=soldadas(med.P,med.N,b1,b2); s.pon(mat,Sopa(med.P-nd*hondo,med.N))
        for sp,sn in((b1[0],n1),(b2[0],n2)):
            if len(sp): u,v=sp[:,0],sp[:,1]; u2,v2=u-sn[:,0]*hondo,v-sn[:,1]*hondo; W=planos(np.concatenate([np.stack([u,v,v2],1),np.stack([u,v2,u2],1)])); s.pon(mat,W); s.pon(mat,Sopa(W.P[:,::-1],-W.N))
        return resto+r2+arr+aba
    def guarda(s,ruta,nombre,MATS,tex=None):   # tex={material: bytes PNG}; las sopas con .U llevan coordenadas de textura
        # a ejes glTF: X = x, Y = z, Z = -y (frente hacia -Z). x visible positiva = derecha; el carro es simétrico
        buf=bytearray(); bv=[]; ac=[]; me=[]; no=[]; ml=list(MATS); tot=0
        def acc(a,tipo,ct,tg,mm=False):
            while len(buf)%4: buf.append(0)
            bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=tg)); buf.extend(a.tobytes()); d=dict(bufferView=len(bv)-1,componentType=ct,count=len(a) if a.ndim>1 else a.size,type=tipo)
            if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
            ac.append(d); return len(ac)-1
        hijos=[]
        for nodo,partes in s.nodos.items():
            piv=np.array(s.pivotes.get(nodo,(0,0,0)),float) if hasattr(s,'pivotes') else np.zeros(3); pr=[]
            for m,S in partes.items():
                if not len(S.P): continue
                U=getattr(S,'U',None)
                if m in('vidrio','calavera','lente','acento','rojo','celeste') and not getattr(S,'fijo',False): S=suaviza(S,30)
                A=np.c_[(S.P-piv).reshape(-1,3)[:,[0,2,1]]*[1,1,-1],S.N.reshape(-1,3)[:,[0,2,1]]*[1,1,-1]].astype('f4')
                if U is not None: A=np.c_[A,U.reshape(-1,2)].astype('f4')
                _,i,inv=np.unique(np.round(A*np.array([2e4]*3+[200]*3+[2e4]*(A.shape[1]-6))).astype(np.int64),axis=0,return_index=True,return_inverse=True); A=A[i]; idx=inv.reshape(-1).astype('u4'); n=A[:,3:6]; n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
                t3=idx.reshape(-1,3); t3=t3[(t3[:,0]!=t3[:,1])&(t3[:,1]!=t3[:,2])&(t3[:,0]!=t3[:,2])]; tot+=len(t3)
                ix=t3.reshape(-1); ix=ix.astype('u2') if len(A)<65535 else ix
                pr.append(dict(attributes=dict(POSITION=acc(A[:,:3].copy(),'VEC3',5126,34962,True),NORMAL=acc(n.astype('f4'),'VEC3',5126,34962)),indices=acc(ix,'SCALAR',5123 if ix.dtype=='u2' else 5125,34963),material=ml.index(m)))
                if U is not None: pr[-1]['attributes']['TEXCOORD_0']=acc(A[:,6:].astype('f4').copy(),'VEC2',5126,34962)
            me.append(dict(name=nodo,primitives=pr)); no.append(dict(name=nodo,mesh=len(me)-1,translation=[piv[0],piv[2],-piv[1]])); hijos.append(len(no)-1)
        no.append(dict(name=nombre,children=hijos)); mm=[]
        for n in ml:
            c,met,ru,*ex=MATS[n]; c=[((int(c[i:i+2],16)/255)**2.2) for i in(1,3,5)]; ex=ex[0] if ex else {}
            d=dict(name=n,pbrMetallicRoughness=dict(baseColorFactor=c+[ex.get('a',1)],metallicFactor=met,roughnessFactor=ru))
            if 'a' in ex: d['alphaMode']='BLEND'
            if 'e' in ex: d['emissiveFactor']=[v*ex['e'] for v in c]
            if ex.get('doble'): d['doubleSided']=True
            if 'laca' in ex: d['extensions']=dict(KHR_materials_clearcoat=dict(clearcoatFactor=ex['laca'],clearcoatRoughnessFactor=.06))
            mm.append(d)
        im=[]
        for m,png in (tex or {}).items():
            while len(buf)%4: buf.append(0)
            bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(png))); buf.extend(png); im.append(dict(name='librea',mimeType='image/png',bufferView=len(bv)-1)); mm[ml.index(m)]['pbrMetallicRoughness']['baseColorTexture']=dict(index=len(im)-1); mm[ml.index(m)]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
        while len(buf)%4: buf.append(0)
        J=dict(asset=dict(version='2.0',generator='ERAGames carros'),scene=0,scenes=[dict(nodes=[len(no)-1])],nodes=no,meshes=me,materials=mm,accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))],extensionsUsed=['KHR_materials_clearcoat'])
        if im: J.update(images=im,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],textures=[dict(source=i,sampler=0) for i in range(len(im))])
        j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
        open(ruta,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
        print(nombre,{(a[:7]+'/'+m):len(S.P) for a,d in s.nodos.items() for m,S in d.items() if len(S.P)>2500 and a[-2:]!='DD' and a[-2:]!='TI' and a[-2:]!='TD'},'triángulos',tot,'MB %.2f'%((28+len(j)+len(buf))/1e6))

def rueda(car,nombre,pos,lado,sp):
    if 'tras' in sp and nombre[6]=='T': sp=dict(sp,**sp['tras'])
    RN=sp.get('matrin','rin')
    """sp: r, ancho, rr (radio visible del rin), rayos, forma, color de rin. Pivote en el centro del cubo; cara exterior hacia +x."""
    r,w,rr=sp['r'],sp['ancho'],sp['rr']; a=w/2; P={}
    P['llanta']=torno([(rr-.004,a-.012),(rr+.006,a-.002),(rr+.02,a),(r-.03,a-.004),(r-.010,a-.018),(r-.001,a-.034),(r,0),(r-.001,-a+.034),(r-.010,-a+.018),(r-.03,-a+.004),(rr+.01,-a),(rr-.004,-a+.012)],int(64/REF[0]**.7))
    e=sp.get('hundido',.03)
    P['rin']=torno([(rr+.008,a-.004),(rr+.002,a+.001),(rr-.008,a-.002),(rr-.014,a-.016),(rr-.018,a-.05),(rr-.03,-a+.02)],int(64/REF[0]**.7))
    h0,h1=sp.get('cubo',.075),rr-.012; n=sp['rayos']; R=[]
    for i in range(n):
        for dA,ba,bb in sp['perfil']:      # cada rayo: (desfase angular en la punta, ancho en base, ancho en punta)
            A=2*np.pi*i/n; k=6 if REF[0]<1.5 else 3; t=np.linspace(0,1,k); rad=h0-.01+(h1-h0+.014)*t; an=A+dA*t**1.2; wd=ba+(bb-ba)*t; x=a-e+(e-.012)*t**1.6-.012*(1-t)
            c=np.stack([np.cos(an)*rad,np.sin(an)*rad],1); tg=np.stack([-np.sin(an),np.cos(an)],1); g=sp.get('grosor',.03); sec=[]
            for q,v,ww,xx in zip(c,tg,wd,x):
                sec.append([[xx-g,*(q-v*ww/2)],[xx-.006,*(q-v*ww/2)],[xx,*(q-v*ww*.32)],[xx,*(q+v*ww*.32)],[xx-.006,*(q+v*ww/2)],[xx-g,*(q+v*ww/2)]])
            sec=np.array(sec); j=np.roll(np.arange(6),-1)
            for u in range(k-1): R+=[np.stack([sec[u],sec[u][j],sec[u+1][j]],1),np.stack([sec[u],sec[u+1][j],sec[u+1]],1)]
    T=np.concatenate(R); ctr=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); 
    Sx=planos(T); fr=Sx.P.mean(1)[:,0]>0; ref=(Sx.N[:,0,0]*(Sx.P.mean(1)[:,0]-(a-e/2-.02))).sum()
    if ref<0: Sx=Sopa(Sx.P[:,::-1],-Sx.N)
    P['rin']=P['rin']+suaviza(Sx,40)+torno([(0,a-e-.004),(h0*.45,a-e-.004),(h0*.8,a-e-.010),(h0+.006,a-e-.016),(h0+.006,a-e-.05)],32)
    P['tuerca']=torno([(0,a-e+.012),(.02,a-e+.012),(.026,a-e+.006),(.028,a-e-.01)],16)
    for i in range(5):
        A=2*np.pi*i/5+.3; P['tuerca']=P['tuerca']+mueve(torno([(0,a-e+.006),(.008,a-e+.006),(.010,a-e+.002),(.010,a-e-.012)],6),(0,np.cos(A)*h0*.66,np.sin(A)*h0*.66))
    P['disco']=torno([(.06,.0),(.165,.0),(.165,-.028),(.06,-.028)],40)+torno([(0,.02),(.07,.02),(.075,-.03)],20)
    P['plastico']=torno([(rr-.02,-a+.03),(0,-a+.03)],40)
    for m,S in P.items():
        m=RN if m=='rin' else m
        if lado<0: S=espejo(S)
        car.pon(m,mueve(S,pos),nombre,sim=False)
    car.pivotes[nombre]=pos
def cuatro_ruedas(car,sp,via):
    car.pivotes={}; wb=car.c['wb']/2
    x=via-sp['ancho']/2
    for n,l,y in(('rueda_DI',-1,wb),('rueda_DD',1,wb),('rueda_TI',-1,-wb),('rueda_TD',1,-wb)): rueda(car,n,(l*x,y,sp['r']),l,sp)
