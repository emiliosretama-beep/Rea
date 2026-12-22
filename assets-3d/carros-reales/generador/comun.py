from motor import *
def abomba(c,W,yc,zc,R1,R2,obj,ky=1.,arriba=1.):   # salpicadera inflada suave alrededor de la rueda
    y,z=np.meshgrid(c.y,c.z,indexing='ij'); r=np.hypot((y-yc)*ky,(z-zc)*np.where(z>zc,arriba,1)); t=np.clip((R2-r)/(R2-R1),0,1); t=t*t*(3-2*t); return W+(np.maximum(obj,W)-W)*t
def elipsoide(c,r,n=18,exp=1.):
    a=np.linspace(0,np.pi,n); S=torno([(np.sin(t)**exp,-np.cos(t)) for t in a][::-1],n*2); P=S.P*r+np.array(c); N=S.N/np.array(r); 
    vol=np.einsum('ij,ij->i',S.P[:,0],np.cross(S.P[:,1],S.P[:,2])).sum(); N/=np.linalg.norm(N,axis=2,keepdims=True); N*=np.sign((N*(P-np.array(c))).sum()); 
    return Sopa(P if vol>0 else P[:,::-1],N if vol>0 else N[:,::-1])
def pasos(car,S,ys,zc,R,xin=.50,labio=.022,xmax=.95,mat='pintura',pieza=None):  # recorta huecos de rueda con borde limpio, labio y forro
    for y in ys:
        f=lambda P:R-np.hypot(P[...,1]-y,P[...,2]-zc); S=S.refina(lambda P:np.where(P[:,0]>xin-.1,np.abs(f(P)),9),.022)
        q=S.P.mean(1); z,resto=S.filtra((np.hypot(q[:,1]-y,q[:,2]-zc)<R+.25)&(q[:,0]>xin-.12)); fue,den,(sp,sn)=z.corta(f(z.P))
        S=resto+fue; m=sp.mean(1)[:,0]>xin+.05; sp=sp[m]
        def tira(sp,x2,m):
            a,b=sp[:,0],sp[:,1]; a2,b2=a.copy(),b.copy(); a2[:,0]=x2(a); b2[:,0]=x2(b); w=planos(np.concatenate([np.stack([a,b,b2],1),np.stack([a,b2,a2],1)])); ce=w.P.mean(1); s=((ce[:,1]-y)*w.N[:,0,1]+(ce[:,2]-zc)*w.N[:,0,2])>0; w.P[s]=w.P[s][:,::-1]; w.N[s]*=-1; car.pon(m,w); return np.stack([a2,b2],1)
        t=tira(sp,lambda a:a[:,0]-labio,mat); tira(t,lambda a:np.full(len(a),xin-.02),'plastico')
        d=mueve(torno([(R+.01,0),(0,0)],40),(xin,y,zc)); d=d.corta(.18-d.P[...,2])[0]; car.pon('plastico',d); car.pon('plastico',Sopa(d.P[:,::-1],-d.N))
    return S
def piso(car,S,zb):
    a,b=S.filtra((S.N.mean(1)[:,2]<-.85)&(S.P.mean(1)[:,2]<zb+.04)); car.pon('plastico',a); return b
def proyector(car,fo,uv,r,n=(.35,.93,.1),fondo=.03):   # lente redonda dentro del faro
    q=fo.P.reshape(-1,3); p=q[np.argmin(((car.px(q)-uv)**2).sum(1))]; n=np.array(n); n=n/np.linalg.norm(n); u=np.cross([0,0,1],n); u/=np.linalg.norm(u); M=np.stack([n,u,np.cross(n,u)],1); t=p-n*fondo
    car.pon('faro_luz',mueve(torno([(0,.006),(r*.35,.005),(r*.64,.0)],28),t,M)); car.pon('cromo',mueve(torno([(r*.64,.0),(r*.7,.008),(r*.95,.014),(r,.012),(r,-.02)],28),t,M))
def bajo(car,y0,y1,z=.17):     # piso plano
    car.pon('plastico',extruye([(0,y0),(.50,y0),(.50,y1),(0,y1)],'xy',z,z+.02,.002))
def lente(car,fo): car.pon('lente',fo)
BASE=dict(vidrio=('#0c1116',.0,.05,dict(laca=1.)),plastico=('#121315',0,.6),junta=('#08080a',0,.9),llanta=('#101112',0,.85),disco=('#6f7276',.9,.35),tuerca=('#33363a',.8,.4),
  faro_fondo=('#2b2f34',.7,.25),faro_luz=('#f4f7ff',.1,.1,dict(e=.55)),lente=('#dfe8f2',0,.03,dict(a=.22,laca=1.)),cromo=('#c9ced4',1.,.12),calavera=('#b40a12',.1,.15,dict(e=.35,laca=1.)),malla=('#1a1b1d',.3,.55),barra=('#5a5550',.7,.35),carbono=('#17181a',.2,.35,dict(laca=.6)))

def corre(haz,MATS,k,nombre):
    import sys
    haz().guarda(k+'.glb',nombre,MATS)
    REF[0]=2.6; haz(h=.012,tris=11000).guarda(k+'_ligero.glb',nombre,MATS)

def pasos_poly(car,S,polis,xin=.50,labio=.022,mat='pintura'):   # huecos de rueda con contorno libre (y,z)
    for pol in polis:
        pol=np.asarray(pol,float); c0=np.array([pol[:,0].mean(),.34]); f=lambda P:-sdpoly(pol,P[...,1:3])
        def cerca(P):
            d=np.full(len(P),9.); m=(P[:,0]>xin-.1)&(P[:,1]>pol[:,0].min()-.1)&(P[:,1]<pol[:,0].max()+.1); d[m]=np.abs(f(P[m])); return d
        S=S.refina(cerca,.022); q=S.P.mean(1); z,resto=S.filtra((q[:,0]>xin-.08)&(q[:,1]>pol[:,0].min()-.2)&(q[:,1]<pol[:,0].max()+.2)); fue,den,(sp,sn)=z.corta(f(z.P)); S=resto+fue; sp=sp[sp.mean(1)[:,0]>xin+.02]
        def tira(sp,x2,m):
            a,b=sp[:,0],sp[:,1]; a2,b2=a.copy(),b.copy(); a2[:,0]=x2(a); b2[:,0]=x2(b); w=planos(np.concatenate([np.stack([a,b,b2],1),np.stack([a,b2,a2],1)])); ce=w.P.mean(1); s=((ce[:,1:]-c0)*w.N[:,0,1:]).sum(1)>0; w.P[s]=w.P[s][:,::-1]; w.N[s]*=-1; car.pon(m,w); return np.stack([a2,b2],1)
        t=tira(sp,lambda a:a[:,0]-labio,mat); tira(t,lambda a:np.full(len(a),xin-.02),'plastico')
        d=extruye(np.clip(pol,[-9,.19],[9,9]),'yz',xin-.03,xin-.004,.001); car.pon('plastico',d)
    return S
def nota(t): print(t)
