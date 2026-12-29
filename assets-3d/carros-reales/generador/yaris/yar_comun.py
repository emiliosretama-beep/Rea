# Yaris de rally por partes: cuerpo angosto por líneas + salpicaderas anchas con escalón + defensas que salen de ellas
import numpy as np, mapbox_earcut as ear
from scipy.interpolate import PchipInterpolator as PCH
def tri(T): T=np.array(T,float); A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); return T[A>1e-7]
def quad(a,b,c,d): return [[a,b,c],[a,c,d]] if np.linalg.norm(a-c)<=np.linalg.norm(b-d) else [[a,b,d],[b,c,d]]
def nucleo(EST,Lin):
    E=np.array(EST); G=np.zeros((len(E),len(Lin),3))
    for j,l in enumerate(Lin):
        k=np.array([(*p,0) if len(p)==3 else p for p in l],float); k=k[k[:,0].argsort()]; f=(lambda i:PCH(k[:,0],k[:,i])(np.clip(E,k[0,0],k[-1,0]))) if j>=3 else (lambda i:np.interp(E,k[:,0],k[:,i]))
        G[:,j,0]=f(1);G[:,j,2]=f(2);G[:,j,1]=E+f(3)
    T=[]; n,m=G.shape[:2]
    for i in range(n-1):
        for j in range(m-1): T+=quad(G[i,j],G[i+1,j],G[i+1,j+1],G[i,j+1])
    return T,G
def rejilla(C,fuera):          # C[columna][fila]=(x,y,z); fuera(p) da hacia dónde mira la cara
    C=np.array(C,float); T=[]
    for i in range(len(C)-1):
        for j in range(C.shape[1]-1):
            for t in quad(C[i,j],C[i+1,j],C[i+1,j+1],C[i,j+1]):
                t=np.array(t); n=np.cross(t[1]-t[0],t[2]-t[0]); T.append(t if n@fuera(t.mean(0))>=0 else t[::-1])
    return T
def aplana(S,ang=9.,fijo=None):   # caras vecinas casi planas comparten normal: paneles limpios en vez de triángulos sueltos
    P=S.P; k=np.unique(np.round(P.reshape(-1,3)*5000).astype(int),axis=0,return_inverse=True)[1].reshape(-1,3); A=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); L=np.linalg.norm(A,axis=1); N=A/np.maximum(L,1e-12)[:,None]; E={}
    for i,t in enumerate(k):
        for x,y in((0,1),(1,2),(2,0)): E.setdefault(tuple(sorted((t[x],t[y]))),[]).append(i)
    ve=[[] for _ in P]; [(ve[a].append(b),ve[b].append(a)) for z in E.values() if len(z)==2 for a,b in[z]]
    g=np.full(len(P),-1); R=S.N.copy(); c=np.cos(np.radians(ang))
    for s in np.argsort(-L):
        if g[s]>=0: continue
        g[s]=s; m=A[s].copy(); pila=[s]; dentro=[s]
        while pila:
            for b in ve[pila.pop()]:
                if g[b]<0 and N[b]@m>c*np.linalg.norm(m): g[b]=s; m+=A[b]; pila.append(b); dentro.append(b)
        R[dentro]=m/np.linalg.norm(m)
    S.N=R; return S
def cinta(car,g,sec,mat='plastico'):                 # une secciones cerradas de igual número de puntos
    P=np.array(sec,float); n=P.shape[1]; T=[]
    for i in range(len(P)-1):
        for j in range(n): a,b,q,d=P[i,j],P[i+1,j],P[i+1,(j+1)%n],P[i,(j+1)%n]; T+=[[a,b,q],[a,q,d]]
    for e,s in((P[-1],1),(P[0],-1)): T+=[[e[0],e[j],e[j+1]][::s] for j in range(1,n-1)]
    T=tri(T); N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); C=T.mean(1); q=P.mean(1); d=np.array([q[np.linalg.norm(q-x,axis=1).argmin()] for x in C])
    if (N*(C-d)).sum()<0: T=T[:,::-1]
    car.pon(mat,g['plano'](T))
def flancos(fd,df,ft,dt):       # fd/ft: secciones (labio,cresta,raíz) de salpicadera; df/dt: columnas de defensa
    def f(cy,cz=.33): return lambda p:np.array([1.,(p[1]-cy)*.6,(p[2]-cz)*1.2])
    T=rejilla(fd,f(1.28))+rejilla(ft,f(-1.28))
    T+=rejilla(df,lambda p:np.array([.55*p[0]/.9,max(.02,(p[1]-1.45)*2.2)*(1.1-p[0]*.5),.25 if p[2]>.5 else 0]))+rejilla(dt,lambda p:np.array([.55*p[0]/.9,min(-.02,(p[1]+1.40)*2.2)*(1.1-p[0]*.5),.35 if p[2]>.6 else 0]))
    return T
def retorno(car,g,fd,ft,df,dt,x=.60):   # cara interior del labio (guardafango negro)
    T=[]
    for cy,L in((1,[s[0] for s in fd]+[p for p in df[0][3:]]),(-1,[s[0] for s in ft]+[p for p in dt[0][3:]])):
        L=np.array(L,float)
        for a,b in zip(L[:-1],L[1:]):
            c,d=b*[0,1,1]+[x,0,0],a*[0,1,1]+[x,0,0]
            for t in quad(a,b,c,d): t=np.array(t); n=np.cross(t[1]-t[0],t[2]-t[0]); o=np.array([0,cy*1.28,.325])-t.mean(0); T.append(t if n[1:]@o[1:]>=0 else t[::-1])
    # rendijas: lengüeta negra que mete la raíz de la salpicadera y la defensa debajo del cuerpo
    R=[]
    for sg,sec,col in((1,fd,df),(-1,ft,dt)):
        L=np.array([s[2] for s in sec]+[c_[0] for c_ in col[1:]],float); M=L.copy(); m=len(sec); k=L[:,0]>.30; M[k,0]-=.12; M[m:,1]-=sg*.09
        for i in range(len(L)-1): R+=quad(L[i],L[i+1],M[i+1],M[i])
    R=np.array(R); n=np.cross(R[:,1]-R[:,0],R[:,2]-R[:,0]); f=(n@np.array([.35,0,1.]))<0; R[f]=R[f][:,::-1]; T=T+list(R)
    car.pon('plastico',g['plano'](tri(T)))

def cristal(S):   # cada vidrio refleja como una sola pieza
    P=S.P; A=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); N=A/np.maximum(np.linalg.norm(A,axis=1),1e-12)[:,None]; g=np.where(N[:,0]>.62,0,np.where(N[:,0]<-.62,1,np.where(N[:,1]>0,2,3))); R=S.N.copy()
    for k in range(4):
        z=g==k
        if z.any(): m=A[z].sum(0); m/=np.linalg.norm(m); R[z]=.88*m+.12*N[z][:,None]; R[z]/=np.linalg.norm(R[z],axis=2,keepdims=True)
    S.N=R; S.fijo=True; return S

def vista_yar(P,n):   # qué dibujo toma cada carita: escalones y estribos siguen el costado; la repisa de atrás, la vista trasera (0 der, 1 izq, 4 atrás)
    x=np.abs(P[:,0]); s=np.sign(P[:,0]); a=(x>.70)&(P[:,2]<.915)&(n[:,0]*s>.03)&(np.abs(n[:,1])<.75); a|=(x>.76)&(P[:,2]<.32)&(np.abs(n[:,1])<.8)
    b=(P[:,1]<-1.55)&(P[:,2]<.83)&(n[:,2]>.45); return np.where(b&~(a&(n[:,0]*s>.45)),4,np.where(a,np.where(s>0,0,1),-1))
