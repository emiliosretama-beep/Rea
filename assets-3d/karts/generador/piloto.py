# Piloto: cuerpo por campo de distancias (traje con volumen y arrugas), guantes, botas, cuello y calcomanías.
import sys,os; from base import *; import logos as LG
from skimage import measure
from mathutils.bvhtree import BVHTree
A=np.array
def cono(P,a,b,ra,rb):
    a,b=A(a,float),A(b,float); ab=b-a; t=np.clip(((P-a)@ab)/(ab@ab),0,1); return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def elip(P,c,r,rot=None):
    q=P-A(c,float); q=q if rot is None else q@A(rot); r=A(r,float); k=np.linalg.norm(q/r,axis=-1); return (k-1)*r.min()*.9+.0 if 0 else k*(k-1)/np.maximum(np.linalg.norm(q/r**2,axis=-1),1e-6)
def une(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ruido(P,esc,sem=0):
    r=np.random.default_rng(sem); n=0
    for _ in range(9): d=r.normal(size=3); d/=np.linalg.norm(d); n=n+np.sin(P@d*esc*r.uniform(.7,1.4)+r.uniform(0,6.3)+1.6*np.sin(P@A([d[1],d[2],-d[0]])*esc*.6))
    return n/9
def malla_sdf(nom,f,lo,hi,paso,m,suaviza=6):
    lo,hi=A(lo,float),A(hi,float); n=((hi-lo)/paso).astype(int)+1; ax=[np.linspace(lo[i],hi[i],n[i]) for i in range(3)]; V=np.empty(n,np.float32)
    for i in range(0,n[0],16): V[i:i+16]=f(np.stack(np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij'),-1))
    v,F,_,_=measure.marching_cubes(V,0); v=lo+v*[(hi[i]-lo[i])/(n[i]-1) for i in range(3)]; o=obj(nom,v,F[:,::-1],m); 
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if suaviza: mod(o,'SMOOTH',factor=.5,iterations=suaviza); aplica(o)
    o.data.polygons.foreach_set('use_smooth',np.full(len(o.data.polygons),True)); return o
# articulaciones (x derecha positiva)
J=dict(cad=(.105,-.16,.150),rod=(.205,.325,.285),tob=(.150,.735,.165),hom=(.160,-.165,.522),codo=(.285,.075,.415),mun=(.200,.292,.470),mano=(.158,.358,.505))
def cuerpo(P):
    X=np.abs(P[...,0]); Q=np.stack([X,P[...,1],P[...,2]],-1)
    t=elip(Q,(0,-.135,.375),(.160,.128,.215),R('X',-14).to_3x3()); t=une(t,elip(Q,(0,-.085,.225),(.148,.138,.125)),.09); t=une(t,elip(Q,(.0,-.075,.300),(.142,.140,.150)),.08); t=une(t,elip(Q,(0,-.125,.455),(.168,.120,.120)),.08)
    t=une(t,cono(Q,(0,-.175,.555),(.138,-.17,.530),.056,.060),.07); t=une(t,cono(Q,(0,-.16,.55),(0,-.12,.615),.085,.070),.05)
    b=cono(Q,J['hom'],J['codo'],.067,.053); b=une(b,cono(Q,J['codo'],J['mun'],.051,.034),.035); 
    e=np.linalg.norm(Q-A(J['codo']),axis=-1); u=((Q-A(J['hom']))@(A(J['mun'])-A(J['hom']))); L=np.linalg.norm(A(J['mun'])-A(J['hom'])); u=u/L
    b=b+.0050*np.sin(u*112+2.2*np.sin(X*40)+1.5*ruido(P,24,3))*np.exp(-(e/.12)**2)+.0028*np.sin(u*78+2*ruido(P,20,5))*np.exp(-((u-L*.93)/.07)**2)
    p=cono(Q,J['cad'],J['rod'],.096,.070); p=une(p,cono(Q,J['rod'],J['tob'],.068,.046),.05); k=np.linalg.norm(Q-A(J['rod']),axis=-1); c=np.linalg.norm(Q-A((.10,-.04,.21)),axis=-1)
    y=P[...,1]; p=p+.0052*np.sin(y*88+2.4*ruido(P,16,8))*np.exp(-(k/.14)**2)+.0060*np.sin(y*62+P[...,2]*30+2.5*ruido(P,14,9))*np.exp(-(c/.15)**2)+.0030*np.sin(y*105+2*ruido(P,18,4))*np.exp(-((y-.70)/.09)**2)
    d=une(une(t,p,.055),b,.045)
    z=P[...,2]; n1=ruido(P,19,1);n2=ruido(P*A([1,.55,1]),34,12); m_=np.clip((.60-z)/.05,0,1); d=d+.0050*n1-.0068*m_*np.clip(1-abs(n1)*4.2,0,1)-.0036*m_*np.clip(1-abs(n2)*4.6,0,1)+.0022*ruido(P,60,2)+.0042*np.sin(z*70+P[...,0]*9+2.6*ruido(P,13,6))*np.exp(-((z-.27)/.075)**2)*np.clip((y+.02)/.05,0,1)
    return d
def desp(q,u,v): return A(q)+0*A(u)
class Piel:
    def __init__(s,objs):
        V=[];F=[]
        for o in objs: k=len(V); V+=[v.co[:] for v in o.data.vertices]; F+=[tuple(i+k for i in f.vertices) for f in o.data.polygons]
        s.t=BVHTree.FromPolygons(V,F)
    def baja(s,o,d):
        r=s.t.ray_cast(Vector(o),Vector(d)); return (A(r[0]),A(r[1])) if r[0] else (None,None)
    def cerca(s,p): r=s.t.find_nearest(Vector(p)); return A(r[0]),A(r[1])
def calca(nom,piel,c,ex,ey,w,h,m,nx=36,ny=14,al=.0012,forma=None):   # pega una tira o logo sobre la tela
    ex=A(ex,float);ex/=np.linalg.norm(ex);ey=A(ey,float);ey-=ex*(ex@ey);ey/=np.linalg.norm(ey);n=np.cross(ex,ey); G=[];U=[]
    for i in range(nx):
        q=[]
        for j in range(ny):
            u,v=i/(nx-1)-.5,j/(ny-1)-.5; a,b=(u*w,v*h) if forma is None else forma(u,v); p=A(c)+ex*a+ey*b; s,_=piel.baja(p+n*.10,-n)
            if s is None: s,_=piel.cerca(p)
            q.append(s); U.append((u+.5,v+.5))
        G.append(q)
    G=np.array(G)
    for _ in range(2): G[1:-1]=(G[:-2]+2*G[1:-1]+G[2:])/4
    V,F=malla(G+n*al); return obj(nom,V,F,m,uv=U)
def cinta(nom,piel,C,W_,ley,m,al=.0013,nw=9):      # cinta curva: puntos centrales y ancho, proyectada al punto más cercano
    C=curva(C,True,10); W_=np.interp(np.linspace(0,1,len(C)),np.linspace(0,1,len(W_)),W_); T=np.gradient(C,axis=0); G=[]
    for p,t,w in zip(C,T,W_):
        s,n=piel.cerca(p); lado=np.cross(n,t); lado/=np.linalg.norm(lado); q=[]
        for k in np.linspace(-.5,.5,nw): a,b=piel.cerca(s+lado*w*k+n*.02); q.append(a+b*al)
        G.append(q)
    G=np.array(G)
    for _ in range(3): G[1:-1]=(G[:-2]+2*G[1:-1]+G[2:])/4
    V,F=malla(G); o=obj(nom,V,F,m); 
    k=np.mean([np.array(f.normal)@(piel.cerca(f.center)[1]) for f in o.data.polygons])
    if k<0: o.data.flip_normals()
    return o
def texturas():
    S=lambda n,w,h,c:open(f'tex/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}">'+''.join(c)+'</svg>')
    S('tela',1024,1024,['<rect width="1024" height="1024" fill="#8080ff"/>']+[f'<path d="M{x} 0 l1024 1024" stroke="#6a84f6" stroke-width="3"/>' for x in range(-1024,1024,8)]+[f'<path d="M{x+4} 0 l1024 1024" stroke="#967cf8" stroke-width="3"/>' for x in range(-1024,1024,8)])
    S('hombro',560,820,['<rect width="560" height="820" fill="#0d0f11"/><rect x="14" y="14" width="532" height="792" rx="26" fill="#191c20" stroke="#2c3036" stroke-width="7"/><path d="M14 150 H546 M14 268 H546" stroke="#e8eaed" stroke-width="44"/>',LG.pon(LG.frenazzo(),280,545,440,330)]); S('pecho',512,160,[LG.pon(LG.tx('ERAGames',0,0,60,'Kanit','#c9ced3'),256,80,480,120)])
    S('puno',512,256,['<rect width="512" height="256" fill="#dfe2e6"/>']+[f'<path d="M{x} {y} q14 -22 30 -4 q-6 18 -30 4z" fill="#f05a2a" opacity=".75"/>' for x,y in((20,40),(90,220),(180,30),(300,236),(420,40),(470,200),(30,150))]+[LG.pon(LG.tx('ERA',0,0,90,'Kanit','#1f4fc0'),262,132,330,250)])
    S('bota',512,256,[LG.pon(LG.frenazzo(),256,128,440,210)]); S('cuello',512,128,[LG.pon(LG.tx('E R A',0,0,60,'Aud','#b9bec4'),256,64,380,84)])
def mano(g):
    c=A((0,.365,.487)); eje=A((0,.25,-.145)); dn=-eje/np.linalg.norm(eje); up=A((0,-dn[2],dn[1])); up=up if up[2]>0 else -up; ex=A((1.,0,0)); th=math.radians(72); r=.150
    rad=ex*math.sin(th)+up*math.cos(th); tan=ex*math.cos(th)-up*math.sin(th); o=c+rad*r     # punto del aro
    def f(P):
        Q=P.copy(); Q[...,0]*=g; d=None; k=.010
        L=lambda ang,rr,s:o+tan*s+(rad*math.cos(ang)+dn*math.sin(ang))*rr      # alrededor del aro: 0 afuera, 90 hacia el piloto
        for i,(s,rr) in enumerate(((-.036,.0108),(-.012,.0118),(.012,.0120),(.036,.0115))):
            q=[L(math.radians(a),R_,s) for a,R_ in((58,.034),(2,.0335),(-58,.0315),(-112,.029))]; e=cono(Q,q[0],q[1],rr+.0015,rr); e=une(e,cono(Q,q[1],q[2],rr,rr*.95),.004); e=une(e,cono(Q,q[2],q[3],rr*.95,rr*.88),.004); d=e if d is None else une(d,e,.005)
        pal=cono(Q,L(math.radians(72),.040,-.034),L(math.radians(72),.040,.034),.019,.018); mu=A((J['mun'][0],J['mun'][1],J['mun'][2])); d=une(d,pal,.016); d=une(d,cono(Q,L(math.radians(84),.050,.004),mu+(L(math.radians(84),.050,.004)-mu)*.05,.031,.040),.030)
        pu=[L(math.radians(105),.036,-.030),L(math.radians(150),.032,-.044),L(math.radians(200),.029,-.040)]; e=une(cono(Q,pu[0],pu[1],.0145,.0125),cono(Q,pu[1],pu[2],.0125,.0105),.005); d=une(d,e,.010); return d+.0011*ruido(P,95,7)
    m=o+dn*.03; m=A((m[0]*g,m[1],m[2])); ob=malla_sdf('guante',f,m-.115,m+.115,.0023,'guante_n',3)
    co=ob.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); V=A([v.co[:] for v in ob.data.vertices]); Q=V.copy(); Q[:,0]*=g; a=np.degrees(np.arctan2((Q-o)@dn,(Q-o)@rad)); s=(Q-o)@tan; dist=np.linalg.norm(Q-A(J['mun']),axis=1)
    li=lambda h:A([((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(1,3,5)]+[1]); rojo,az,bl,nar=li('#d8402c'),li('#23285f'),li('#d9dce0'),li('#f0683a')
    n=ruido(V,60,11); f=np.clip((dist-.058)/.030+n*.9,0,1)[:,None]; C=np.where((n>.05)[:,None],nar,rojo); C=bl*(1-f)+C*f; e=np.clip((16-a)/10+n*1.2,0,1)[:,None]; C=C*(1-e)+az*e; C=np.where((s<-.025)[:,None],az*.6+bl*.4*(n>.2)[:,None],C); C=np.where(((a>112)&(s>-.02))[:,None],bl,C); m1=ruido(V,330,21); m2=ruido(V,300,22); C=np.where((m1>.50)[:,None]&(f<.6),li('#2b55c8'),C); C=np.where((m2>.50)[:,None]&(f<.6),li('#e8452a'),C); co.data.foreach_set('color',C.ravel()); return ob
def bota(g):
    a=A((.150,.745,.150)); t=A((.150,.868,.262)); h=A((.150,.800,.090))
    def f(P):
        Q=P.copy(); Q[...,0]*=g; d=cono(Q,a+(0,-.045,.022),a+(0,.012,-.010),.050,.046); d=une(d,cono(Q,h,A((.150,.812,.130)),.034,.036),.03); d=une(d,cono(Q,A((.150,.815,.120)),A((.150,.850,.205)),.036,.040),.03); d=une(d,cono(Q,A((.150,.850,.205)),A((.148,.880,.275)),.040,.031),.03); return d+.0014*ruido(P,60,13)
    ob=malla_sdf('bota',f,(min(g*.09,g*.21),.62,.03),(max(g*.09,g*.21),.93,.33),.003,'bota',5)
    V=A([v.co[:] for v in ob.data.vertices]); d=(V-A([0,.850,.205]))@(A([0,.45,.89])); tal=(V-A([0,.86,.18]))@A([0,.89,-.45]); w=np.where((d>.028)|(tal>.022)|(V[:,2]<.075),0,1)[:,None]*np.where(V[:,1]<.735,0,1)[:,None]; w=w*np.where(abs(abs(V[:,0])-.150)>.0335,.0,1)[:,None] if 0 else w; co=ob.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); co.data.foreach_set('color',(A([.115,.095,.080,1])*w+A([.009,.009,.010,1])*(1-w)).ravel())
    P=[(g*x,y,z) for x,y,z in((.150,.838,.066),(.150,.862,.13),(.150,.895,.205),(.149,.915,.285))]; 
    return ob
def arma():
    mat('traje',(.0135,.0145,.0165),.86); mat('panel_t',(.034,.040,.045),.7); mat('traje_gris',(.030,.033,.037),.88); mat('raya',(.60,.61,.64),.72); mat('bota',(.014,.014,.016),.62); mat('hule',(.02,.02,.022),.8); mat('collarin',(.010,.010,.011),.72); mat('blanco_t',(.62,.63,.64),.8); mat('cierre',(.03,.032,.035),.4,.5)
    b=MATS['traje'].node_tree; bs=next(x for x in b.nodes if x.type=='BSDF_PRINCIPLED'); bs.inputs['Specular IOR Level'].default_value=.3; bs.inputs['Sheen Roughness'].default_value=.5
    def vcol(m): q=m.node_tree.nodes.new('ShaderNodeVertexColor'); q.layer_name='Col'; m.node_tree.links.new(q.outputs[0],next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'])
    vcol(MATS['traje']); vcol(mat('bota',rug=.78) if 'bota' not in MATS else MATS['bota'])
    m=mat('guante_n',rug=.72); q=m.node_tree.nodes.new('ShaderNodeVertexColor'); q.layer_name='Col'; m.node_tree.links.new(q.outputs[0],next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'])
    for n in('hombro','puno'): mat(n,img=os.path.abspath(f'tex/{n}.png'),rug=.75)
    for n in('pecho','bota_l','cuello'):
        t=mat(n,img=os.path.abspath(f"tex/{n.replace('_l','')}.png"),rug=.7); im=next(x for x in t.node_tree.nodes if x.type=='TEX_IMAGE'); t.node_tree.links.new(im.outputs[1],next(x for x in t.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Alpha'])
    O=[]; c=malla_sdf('traje',cuerpo,(-.42,-.36,.04),(.42,.80,.70),.0040,'traje',3); O.append(c); p=Piel([c]); V=A([v.co[:] for v in c.data.vertices]); X=abs(V[:,0]); sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1); tor=sm(.128,.124,X)*sm(.235,.240,V[:,2])*sm(-.120,-.112,V[:,1])*sm(.565,.56,V[:,2]); an=sm(.098,.102,V[:,1])*sm(.385,.39,V[:,2])*sm(.13,.135,X); k=np.maximum(tor,an)[:,None]; co=c.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); co.data.foreach_set('color',(A([.0085,.0088,.0105,1])*(1-k)+A([.026,.030,.034,1])*k).ravel())
    # paneles: franja clara del hombro al codo, parches y cierre
    for g in(1,-1):
        O.append(cinta('raya_manga',p,[(g*.215,-.205,.560),(g*.243,-.140,.548),(g*.275,-.060,.515),(g*.298,.005,.482),(g*.290,.055,.468),(g*.255,.092,.463)],[.016,.040,.052,.050,.034,.002],None,'raya',.0014,11))
        o=calca('hombrera',p,(g*.128,-.118,.590),(-1,0,-.18*g),(0,-.80,.60),.088,.130,'hombro',22,28,.0032); mod(o,'SOLIDIFY',thickness=.003,offset=-1); O.append(aplica(o))
        O.append(cinta('panel_muslo',p,[(g*.150,.045,.285),(g*.190,.140,.335),(g*.200,.250,.372),(g*.172,.345,.372),(g*.140,.440,.325)],[.010,.050,.062,.045,.006],None,'panel_t',.0009,11))
        O.append(cinta('costura',p,[(g*.150,-.02,.565),(g*.165,.0,.46),(g*.160,.03,.34),(g*.150,.07,.24)],[.0022,.0022],None,'cierre',.0008,3))
        O.append(cinta('costura',p,[(g*.115,.10,.31),(g*.175,.25,.36),(g*.205,.36,.36),(g*.185,.55,.275),(g*.155,.70,.205)],[.002,.002],None,'cierre',.0008,3))
        O.append(mano(g)); O.append(bota(g))
        # puño blanco del guante sobre la manga
        a,b=A(J['codo']),A(J['mun']); d=(b-a)/np.linalg.norm(b-a); u=np.cross(d,(0,0,1)); u/=np.linalg.norm(u); w=np.cross(u,d); G=[];U=[]
        for i,s in enumerate(np.linspace(-.055,.030,16)):
            r=np.interp(s,[-.055,-.05,.0,.030],[.053,.055,.050,.042]); fl=[]
            for t in np.linspace(0,2*np.pi,49): q=b+d*s+(u*math.cos(t)+w*math.sin(t))*r*(1+.03*math.sin(3*t+s*60)); fl.append((g*q[0],q[1],q[2])); U.append((t/(2*np.pi)*2*(-g)+.25,(s+.055)/.085))
            G.append(fl)
        V,F=malla(G,inv=g<0); o=obj('puno',V,F,'puno',uv=[(1-(x) if 0 else x,y) for x,y in U]); mod(o,'SOLIDIFY',thickness=.0025,offset=-1); O.append(aplica(o))
    O.append(cinta('cierre',p,[(0,-.005,.575),(0,.02,.50),(0,.05,.40),(0,.075,.30),(0,.09,.23)],[.007,.007],None,'cierre',.0012,5)); O.append(cinta('solapa',p,[(-.014,-.005,.575),(-.014,.02,.50),(-.014,.05,.40),(-.014,.075,.30),(-.014,.09,.23)],[.0025,.0025],None,'traje_gris',.001,3))
    O.append(calca('logo_pecho',p,(-.090,.03,.49),(1,0,0),(0,-.25,1),.075,.024,'pecho',16,6))
    # collarín y pasamontañas
    t=np.linspace(0,2*np.pi,72,endpoint=False); pc=[(.118*math.sin(a),-.135+.112*math.cos(a)-.010,.600-.018*math.cos(a)+.006*math.sin(2*a)**2) for a in t]; sec=[(1.0,.80)]*20
    O.append(tubo('collarin',pc,[.031]*2,'collarin',20,False,cerr=True,sec=[(1,.86)]*20)); O.append(tubo('collarin_costura',[(x*1.02,(y+.145)*1.02-.145,z+.026) for x,y,z in pc],.0028,'cierre',8,False,cerr=True))
    O.append(tubo('cuello_blanco',[(.074*math.sin(a),-.105+.080*math.cos(a),.640-.010*math.cos(a)) for a in t],.018,'blanco_t',14,False,cerr=True)); O.append(torno('cuello_int',[(-.06,.066),(.05,.070)],'collarin','z',40,(0,-.10,.62)))
    q=Piel([O[-4]]); 
    for g in(1,-1): O.append(calca('logo_cuello',q,(g*.075,-.06,.605),(-1,g*.9*-1 if g<0 else .9,0) if 0 else ((-.75,-.66*g*-1,0) if g<0 else (-.75,.66,0)),(0,0,1),.060,.020,'cuello',14,5))
    for g in(1,-1):
        O.append(torno('perilla',[(0,.013),(.007,.013),(.009,.010),(.009,0)],'plastico','x',24,(g*.150,.775,.180),rot=Vector((0,-.93,.36)).to_track_quat('X','Z').to_matrix())); k=Piel([x for x in O if x.name.startswith('bota')][(0 if g>0 else 1):][:1]); O.append(calca('logo_bota',k,(g*.150,.80,.262),(-1,0,0),(0,.30,.95),.050,.028,'bota_l',12,8))
    e=D.objects.new('piloto',None); bpy.context.scene.collection.objects.link(e)
    for o in O: o.parent=e
    return e
if __name__=='__main__':
    if sys.argv[-1]=='tex': texturas(); raise SystemExit
    import kart,casco
    limpia(); kart.arma(); arma(); c=casco.arma(); c.location=(0,-.070,.728); c.rotation_euler=(math.radians(-13),0,0); c.scale=(1.10,)*3; print('TRI',sum(len(p.vertices)-2 for o in D.objects if o.type=='MESH' for p in o.data.polygons)); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('todo.blend'))
