import sys,os,subprocess; from base import *; import logos as LG
T=np.array([(-.125,.104,-.112,.092,2.25),(-.118,.117,-.121,.101,2.25),(-.10,.127,-.130,.109,2.25),(-.07,.135,-.141,.1165,2.22),(-.03,.138,-.149,.1215,2.15),(.01,.134,-.153,.123,2.1),(.045,.123,-.151,.1195,2.05),(.075,.104,-.141,.1095,2),(.10,.078,-.121,.092,2),(.118,.047,-.093,.069,2),(.129,.014,-.062,.043,2),(.1345,-.012,-.036,.0125,2)])
fs=[spl(T[:,0],T[:,i]) for i in(1,2,3,4)]
def par(v): v=np.clip(v,-.125,.1345); a,b,w,n=[f(v) for f in fs]; return (a+b)/2,(a-b)/2,w,n
def k(v): t=np.clip((-.02-np.asarray(v,float))/.105,0,1); return .19*t*t*(3-2*t)
def S(th,v,off=0):
    yc,L,w,n=par(v); s,c=np.sin(th),np.cos(th); x=w*np.sign(s)*abs(s)**(2/n); y=yc+L*np.sign(c)*abs(c)**(2/n); P=np.stack(np.broadcast_arrays(x,y,v-k(v)*(y+.02)),-1)
    if np.any(off):
        e=1e-3; A=S(th+e,v)-S(th-e,v); B=S(th,np.clip(v+e,-.125,.1343))-S(th,np.clip(v-e,-.125,.1343)); N=np.cross(A,B); N/=np.linalg.norm(N,axis=-1)[...,None]+1e-12; N*=np.where((N*(P-[0,-.01,-.01])).sum(-1)<0,-1,1)[...,None]; P=P+N*np.asarray(off)[...,None] if np.ndim(off) else P+N*off
    return P
def deyz(y,z):                                    # costado (y,z) -> (ángulo, altura)
    v=np.array(z,float)
    for _ in range(12): v=np.clip(np.asarray(z)+k(v)*(np.asarray(y)+.02),-.125,.1345)
    yc,L,w,n=par(v); r=np.clip((y-yc)/L,-1,1); return np.arccos(np.sign(r)*abs(r)**(n/2)),v
def dexz(x,z):                                    # espalda (x,z)
    y=-.14; v=np.array(z,float)
    for _ in range(12): v=np.clip(np.asarray(z)+k(v)*(np.asarray(y)+.02),-.125,.1345); yc,L,w,n=par(v); r=np.clip(np.asarray(x)/w,0,1); th=np.pi-np.arcsin(r**(n/2)); y=S(th,v)[...,1]
    return th,v
def defx(x,z):                                    # frente (x,z)
    y=.12; v=np.array(z,float)
    for _ in range(12): v=np.clip(np.asarray(z)+k(v)*(np.asarray(y)+.02),-.125,.1345); yc,L,w,n=par(v); q=np.clip(np.asarray(x)/w,0,1); th=np.arcsin(q**(n/2)); y=S(th,v)[...,1]
    return th,v
W,H=4096,2048; v0,v1=-.130,.140
def px(th,v): return (.5-np.degrees(th)/360)*W,(v1-v)/(v1-v0)*H
def pinta(nombre='PILOTO'):
    N='#12308f';C='#1fb0dc';O='#f7a51c';Rj='#ee4423';B='#f6f7f5'; o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="{O}"/>']
    def den(P,n=14):
        q=[]; P=list(P)
        for a,b in zip(P,P[1:]):
            for t in np.linspace(0,1,n,endpoint=False): q.append(np.array(a)*(1-t)+np.array(b)*t)
        q.append(np.array(P[-1])); return np.array(q)
    def cam(P,cerr=True,sm=False):                 # P: [('s',y,z)|('r',x,z)|('t',grados,v)]
        q=[]
        for m,a,b in P: q.append({'s':lambda:deyz(a,b),'r':lambda:dexz(a,b),'f':lambda:defx(a,b),'t':lambda:(math.radians(a),b)}[m]())
        q=[(float(t),float(v)) for t,v in q]
        if cerr: q.append(q[0])
        return curva([(t*.12,v) for t,v in q],True,10)/[.12,1] if sm else den(q)
    def dib(Q,fill='none',st=None,g=0):
        for s in(1,-1):
            X,Y=px(s*Q[:,0],Q[:,1]); o.append(f'<path d="M'+' L'.join(f'{a:.1f} {b:.1f}' for a,b in zip(X,Y))+f'{"Z" if fill!="none" else ""}" fill="{fill}"'+(f' stroke="{st}" stroke-width="{g}" stroke-linejoin="round"' if st else '')+'/>')
    A=cam([('t',0,.0415),('t',28,.047),('s',.05,.071),('s',-.016,.091),('s',-.074,.103),('t',150,.098),('t',180,.090)],False,True); Bz=cam([('t',0,.081),('t',25,.085),('t',50,.099),('t',75,.1125),('t',100,.119),('t',140,.122),('t',180,.119)],False,True)
    top=np.array([[math.pi+.02,.14],[-.02,.14]])
    # panel azul claro de abajo, azul marino, media luna y espalda
    dib(np.r_[cam([('f',.058,-.155),('f',.064,-.12),('f',.071,-.082),('f',.077,-.071),('f',.092,-.060),('s',.066,-.047),('s',.043,-.040),('s',-.020,-.006),('s',-.034,.0),('s',-.05,-.02),('s',-.02,-.15)])],C)
    nav=[('s',.040,-.150),('s',.022,-.105),('s',-.005,-.068),('s',-.031,-.032),('s',-.040,-.010),('s',-.085,.030),('r',.095,.050),('r',.05,.0595),('r',0,.0605)]
    dib(np.r_[cam(nav,False,True),cam([('r',0,.012),('r',.075,.0),('s',-.100,-.03),('s',-.09,-.15)],False)],N)
    ex=[('s',-.004,-.150),('s',-.020,-.100),('s',-.045,-.055),('s',-.080,-.012),('r',.104,.020),('r',.074,.041),('r',.034,.050)]
    rp=[('r',.034,.050),('r',.060,.030),('r',.074,.004),('r',.077,-.03),('r',.0775,-.07),('r',.076,-.14)]
    E=cam(ex,False,True); Rr=cam(rp,False,True); dib(np.r_[E,Rr],C); dib(E,st=B,g=17); 
    P=np.r_[cam([('r',0,.012),('r',.04,.0095),('r',.0735,.001)],False,True),cam(rp[2:],False,True),np.array([[math.pi,-.14]])]; dib(P,O); dib(np.r_[P[:-1]],st=B,g=17)
    dib(cam(nav,False,True)[:42],st=B,g=16)
    # franjas rojas
    r2s=[('s',-.016,-.006),('s',-.060,.028),('s',-.100,.058),('s',-.126,.069),('r',.05,.0735),('r',0,.0735)]; r2i=[('r',0,.0605),('r',.05,.0595),('r',.095,.050),('s',-.085,.030),('s',-.040,-.010)]
    q=np.r_[cam(r2s,False,True),cam(r2i,False,True)]; dib(q,Rj); dib(cam(r2s,False,True),st=B,g=13); dib(cam(r2i,False,True),st=B,g=13)
    q=cam([('s',.018,.050),('s',-.005,.071),('s',-.075,.0955),('s',-.086,.091),('s',-.012,.063),('s',.010,.047)]); dib(q,Rj,B,12)
    q=cam([('s',.058,.058),('s',-.014,.0815),('s',-.075,.0975),('s',.012,.061),('s',.036,.036),('s',.066,.040)]); dib(q,C,B,12)
    # orilla del mentón
    m=[('f',.058,-.155),('f',.064,-.12),('f',.071,-.082),('f',.077,-.071),('f',.092,-.060),('s',.066,-.047),('s',.043,-.040),('s',-.020,-.006)]; q=cam(m,False); dib(q,st=B,g=52); dib(q,st=N,g=34)
    # arriba
    dib(np.r_[A,[[math.pi+.02,.09]],top],C); dib(np.r_[Bz,top],'#1a3aa8'); dib(Bz,st=B,g=15)
    dib(A-[0,.0012],st=N,g=20); dib(A-[0,.0042],st=B,g=13)
    # banda del nombre
    b=cam([('s',.047,-.049),('s',-.020,-.017),('s',-.094,.012)],False); dib(b,st='#f1f2f0',g=118); dib(cam([('s',.052,-.050),('s',.036,-.052),('s',.047,-.066)]),'#35b36a')
    q=cam([('s',.034,-.043),('s',-.020,-.017),('s',-.075,.005)],False)
    for s in(1,-1):
        X,Y=px(s*q[:,0],q[:,1]); X,Y=(X,Y) if X[0]<X[-1] else (X[::-1],Y[::-1]); o.append(f'<path id="n{s}" d="M'+' L'.join(f'{a:.1f} {c:.1f}' for a,c in zip(X,Y+30))+f'" fill="none"/><text font-family="Russo" font-size="84" fill="#15171b"><textPath href="#n{s}" startOffset="50%" text-anchor="middle">{nombre}</textPath></text>')
        f=cam([('s',-.080,.0065),('s',-.092,.011)],False); X,Y=px(s*f[:,0],f[:,1]); a=math.degrees(math.atan2(Y[-1]-Y[0],X[-1]-X[0])); a=a if abs(a)<90 else a-180; x,y=X.mean(),Y.mean(); o.append(f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f})"><rect x="-48" y="-30" width="32" height="60" fill="#0b7a45"/><rect x="-16" y="-30" width="32" height="60" fill="#fff"/><rect x="16" y="-30" width="32" height="60" fill="#c8102e"/><circle r="8" fill="#8a6b2f"/></g>')
    x,y=px(0,.0625); o.append(LG.pon(LG.ovalo_era(),x,y,330,196)); 
    for x in(0,W): o.append(LG.pon(LG.ovalo_era(),x,px(0,-.040)[1],300,176))
    o.append('</svg>'); open('tex/casco.svg','w').write('\n'.join(o))
def arma(P=None):
    mat('casco',rug=.22,coat=1,img=os.path.abspath('tex/casco.png')); mat('goma',(.012,.012,.013),.6); mat('forro',(.01,.01,.011),.95); mat('visor',(.050,.014,.032),.03,alpha=.72,coat=1); mat('claro',(.86,.9,.94),.04,alpha=.13,coat=1); mat('hueco',(.004,.004,.004),.9); mat('ahumado',(.33,.31,.30),.08,alpha=.42,coat=1); mat('tornillo',(.015,.015,.016),.3,.6); mat('ambar',(.85,.62,.30),.06,alpha=.16,coat=1); mat('negro_b',(.008,.008,.009),.25,coat=.6); mat('cromo',(.75,.76,.78),.15,1)
    nt,nv=192,96; th=np.linspace(-np.pi,np.pi,nt+1); v=-.125+.2595*np.linspace(0,1,nv)**.98; G=S(th[:,None],v[None,:]); V,F=malla(G,inv=True); U=np.stack(np.broadcast_arrays((.5-np.degrees(th)[:,None]/360),1-(v1-v[None,:])/(v1-v0)),-1).reshape(-1,2)
    ab=[]
    def tapa_():
        i=len(V); t=S(0,.1345); return i
    O=[]; c=obj('casco',np.r_[V,[[0,-.024,.1352]]],F+[((a+1)*nv+nv-1,a*nv+nv-1,len(V)) for a in range(nt)],'casco',uv=np.r_[U,[[.5,1]]]); mod(c,'WELD',merge_threshold=1e-5); mod(c,'SOLIDIFY',thickness=.007,offset=-1); aplica(c); O.append(c)
    # hueco del visor: contorno de costado, cortado de lado a lado
    def rr(y0,y1,z0,z1,r,sl=0,n=8):
        q=[]
        for cy,cz,a in((y1-r,z1-r,0),(y0+r,z1-r,90),(y0+r,z0+r,180),(y1-r,z0+r,270)):
            for t in np.linspace(0,90,n): q.append((cy+r*math.cos(math.radians(a+t)),cz+r*math.sin(math.radians(a+t))))
        return [(y,z+sl*(y-.05)) for y,z in q]
    c0=rr(.040,.30,-.046,.031,.024,.0); nn=len(c0); Vb=[(x,y,z) for x in(-.2,.2) for y,z in c0]; Fb=[(i,(i+1)%nn,nn+(i+1)%nn,nn+i) for i in range(nn)]+[tuple(range(nn-1,-1,-1)),tuple(range(nn,2*nn))]
    b=obj('corte',Vb,Fb,'negro_b'); bm=bmesh.new(); bm.from_mesh(b.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(b.data); bm.free()
    m=c.modifiers.new('b','BOOLEAN'); m.object=b; m.operation='DIFFERENCE'; m.solver='EXACT'; aplica(c); D.objects.remove(b)
    # caras interiores y canto en negro
    c.data.materials.append(MATS['forro']); 
    for f in c.data.polygons:
        q=np.array(f.center); 
        if np.array(f.normal).dot(q-np.array([0,-.01,-.01]))<.004*0+.0: f.material_index=1
    suave(c,40)
    # marco del hueco
    def borde(off): # recorre el contorno sobre la superficie
        q=[]; 
        for y,z in c0:
            if y>.12: continue
            q.append((y,z))
        return q
    lados=[]; ys=[p for p in c0 if p[0]<.13]; # el orden va de arriba-adelante hacia atrás y abajo-adelante
    izq=[S(-deyz(y,z)[0],deyz(y,z)[1],.0005) for y,z in ys]; der=[S(deyz(y,z)[0],deyz(y,z)[1],.0005) for y,z in ys]
    def frente(z,a): return [S(t,z,.0005) for t in a]
    ta=float(deyz(*ys[0])[0]); tb=float(deyz(*ys[-1])[0]); L=[np.array(p) for p in izq[::1]]; aro=list(der)+frente(ys[-1][1]+.0,np.linspace(tb*.92,-tb*.92,18))+izq[::-1]+frente(ys[0][1],np.linspace(-ta*.92,ta*.92,18)); O.append(tubo('marco_visor',np.array(aro),.0035,'goma',8,False,cerr=True))
    # visor: superficie separada 4 mm, con orejas hasta el pivote
    def lam(nom,a0,a1,zb,zt,off,m,nu=70,nw=14,cola=None,gr=.002):
        a=np.linspace(a0,a1,nu); G=[]
        for t in a:
            u=abs(t)/max(abs(a0),abs(a1)); lo,hi=zb(u),zt(u); G.append([S(t,z,off) for z in np.linspace(lo,hi,nw)])
        V,F=malla(G); o=obj(nom,V,F,m); mod(o,'SOLIDIFY',thickness=gr,offset=1); mod(o,'BEVEL',width=.0007,segments=2,limit_method='ANGLE'); return aplica(o)
    a=math.radians(73); O.append(lam('visor',-a,a,lambda u:-.052+.010*max(0,(u-.86)/.14)**2,lambda u:.038-.010*max(0,(u-.86)/.14)**2,.0045,'visor'))
    for s in(1,-1):
        O.append(lam(f'pivote{s}',s*math.radians(68),s*math.radians(97),lambda u:-.034+.030*u**4,lambda u:.043-.012*u**3,.0028,'ambar',18,10))
        for y,z,r in((.010,.032,.0062),(.008,.004,.0050),(.033,-.024,.0042),(.0005,.018,.003)):
            t,v=deyz(y,z); p=S(s*t,v,.004); n=S(s*t,v,.006)-p; n/=np.linalg.norm(n); M=Vector(n).to_track_quat('X','Z').to_matrix(); O.append(torno('tornillo',[(-.002,0),(-.002,r),(.0035,r),(.0045,r*.8),(.0045,r*.45),(.002,r*.42),(.002,0)],'tornillo',lados=20,rot=M,c=p))
        # ventila del mentón y aleta superior
        P=[]
        for w in np.linspace(0,1,9): t,v=defx(.026+.036*w,-.0790+.0075*w); P.append(S(s*float(t),float(v),.0012))
        O.append(tubo('ventila',P,[.0018,.0042,.0048,.0054,.0050,.0022],'hueco',14,False)); O.append(tubo('ventila_b',[p for p in P],[.0025,.0050,.0054,.0060,.0056,.0030],'casco_o',14,False)) if 0 else None
        A=[S(s*math.radians(g),z,0) for g,z in((50,.083),(58,.095),(68,.106),(80,.114))]; Bf=[S(s*math.radians(g),z,h) for (g,z),h in zip(((52,.083),(60,.095),(71,.106),(86,.114)),(.004,.018,.024,.010))]; V,F=malla([curva(A,n=5),curva(Bf,n=5)]); o=obj('aleta',V,F,'claro'); mod(o,'SOLIDIFY',thickness=.003,offset=0); subd(o,1); O.append(aplica(o))
    # tomas transparentes de arriba y alerón trasero
    # dos tomas ahumadas al centro, una detrás de otra, con alas hacia los lados
    for y0,y1,xw,al in((.082,.050,.036,.010),(.045,.004,.047,.012)):
        G=[]
        for u in np.linspace(-1,1,25):
            q=[]
            for w in np.linspace(0,1,12):
                ya=y0-(.010*(1-abs(u)**1.5))*-1*(1-w) - .014*abs(u)**2.2*(1-w); y=ya+(y1-.010*abs(u)**2-ya)*w; x=u*xw*(.72+.28*w); th=math.atan2(x,1e-9+max(y+.0,.0)+.0) ; z=.10
                for _ in range(14): t,v=defx(abs(x),z); z=z+ (0 if 0 else 0); break
                # altura del casco sobre (x,y)
                lo,hi=.02,.1345
                for _ in range(26):
                    m_=(lo+hi)/2; yc,L,W_,n_=par(m_); d=abs(x/W_)**n_+abs((y-yc)/L)**n_
                    if d<1: lo=m_
                    else: hi=m_
                N=np.array([x*1.1,(y+.02)*.75,.10]); N/=np.linalg.norm(N); h=.0015+al*(1-abs(u)**5)*(1-w)**.55; q.append(np.array([x,y,lo])+N*h)
            G.append(q)
        V,F=malla(G); o=obj('toma',V,F,'ahumado'); mod(o,'SOLIDIFY',thickness=.0018,offset=1); O.append(aplica(suave(o,50)))
    a=np.radians(np.linspace(118,242,50)); G=[]     # alerón: techo plano hacia atrás y caída, con esquinas marcadas
    for t in a:
        u=abs(math.degrees(t)-180)/62; e=np.clip((1-u)/.16,0,1); G.append([S(t,.104,.001),S(t,.098,.002+.006*e),S(t,.090,.003+.0165*e),S(t,.074,.003+.0205*e),S(t,.052,.003+.0165*e)])
    V,F=malla(G); o=obj('aleron_casco',V,F,'claro'); mod(o,'SOLIDIFY',thickness=.002,offset=1); O.append(aplica(suave(o,40)))
    # moldura de abajo y relleno
    t=np.linspace(0,2*np.pi,90,endpoint=False); O.append(tubo('moldura',np.array([S(a,-.1245,-.001)-[0,0,.002] for a in t]),.0075,'goma',12,False,cerr=True))
    V,F=malla([[S(a,-.1245,-.004-.030*w)-[0,0,.004-.03*w*w] for w in np.linspace(0,1,6)] for a in np.r_[t,0]]); O.append(obj('acolchado',V,F,'forro'))
    # cabeza con pasamontañas
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=1); me=D.meshes.new('cabeza'); bm.to_mesh(me); bm.free(); me.materials.append(MATS['forro']); o=D.objects.new('cabeza',me); me.transform(Matrix.Translation((0,-.012,-.012))@Matrix.Diagonal((.092,.112,.118,1))); bpy.context.scene.collection.objects.link(o); O.append(o)
    e=D.objects.new('casco_grupo',None); bpy.context.scene.collection.objects.link(e)
    for q in O: q.parent=e
    return e
if __name__=='__main__':
    if sys.argv[-1]=='tex': pinta(); raise SystemExit
    limpia(); e=arma(); estudio(640,640,20,suelo=False,fondo=(.12,.13,.14)); e.rotation_euler=(math.radians(-13),0,0)
    for n,c in(('1',(-.75,1.05,.32)),('2',(-1.25,-.02,.08)),('3',(-.60,-1.10,.25)),('4',(.70,1.05,.25)),('5',(0,1.3,.1)),('6',(1.25,.05,.1))): camara(c,(0,-.005,0),105); foto(os.path.abspath(f'out/c{n}.png'))
