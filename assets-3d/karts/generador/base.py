# Ayudas para armar mallas en Blender. x derecha, y adelante, z arriba, en metros.
import bpy, bmesh, math, numpy as np
from mathutils import Vector, Matrix
from scipy.interpolate import PchipInterpolator, CubicSpline
D=bpy.data; MATS={}
def limpia(): bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def mat(n,color=(.5,.5,.5),rug=.5,metal=0,coat=0,alpha=1,img=None,trans=0,emi=None,ior=1.5,bump=None,norm=None,rugimg=None):
    if n in MATS: return MATS[n]
    m=D.materials.new(n); 
    try: m.use_nodes=True
    except Exception: pass
    t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); I=b.inputs
    if isinstance(color,str): c=color.lstrip('#'); color=[((int(c[i:i+2],16)/255+.055)/1.055)**2.4 if int(c[i:i+2],16)>10 else int(c[i:i+2],16)/255/12.92 for i in(0,2,4)]
    I['Base Color'].default_value=(*color,1); I['Roughness'].default_value=rug; I['Metallic'].default_value=metal; I['Alpha'].default_value=alpha; I['IOR'].default_value=ior
    I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.04; I['Transmission Weight'].default_value=trans
    if emi: I['Emission Color'].default_value=(*color,1); I['Emission Strength'].default_value=emi
    if img:
        q=t.nodes.new('ShaderNodeTexImage'); q.image=D.images.load(img,check_existing=True); t.links.new(q.outputs[0],I['Base Color'])
        if emi: t.links.new(q.outputs[0],I['Emission Color'])
    if norm:
        q=t.nodes.new('ShaderNodeTexImage'); q.image=D.images.load(norm[0],check_existing=True); q.image.colorspace_settings.name='Non-Color'; k=t.nodes.new('ShaderNodeNormalMap'); k.inputs[0].default_value=norm[1]; t.links.new(q.outputs[0],k.inputs[1]); t.links.new(k.outputs[0],I['Normal'])
    if alpha<1:
        try: m.surface_render_method='BLENDED'
        except Exception: pass
    MATS[n]=m; return m
def obj(nom,V,F,m,uv=None,liso=True,padre=None,mats=None,cara=None):
    me=D.meshes.new(nom); me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]); 
    for q in(mats or [m]): me.materials.append(MATS[q] if isinstance(q,str) else q)
    if cara is not None: me.polygons.foreach_set('material_index',np.array(cara,dtype=np.int32))
    if uv is not None:
        L=me.uv_layers.new(name='UVMap'); vi=np.zeros(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',vi); uv=np.asarray(uv,float); L.data.foreach_set('uv',(uv[vi] if len(uv)==len(V) else uv).ravel())
    me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),liso)); me.update(); o=D.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    if padre: o.parent=padre
    return o
def malla(P,cu=False,cv=False,inv=False):      # rejilla nu x nv -> vértices, caras
    P=np.asarray(P); nu,nv=P.shape[:2]; F=[]
    for i in range(nu if cu else nu-1):
        for j in range(nv if cv else nv-1):
            a,b,c,d=i*nv+j,((i+1)%nu)*nv+j,((i+1)%nu)*nv+(j+1)%nv,i*nv+(j+1)%nv; F.append((a,d,c,b) if inv else (a,b,c,d))
    return P.reshape(-1,3),F
def spl(t,y,n=None,k='p'): return (PchipInterpolator if k=='p' else CubicSpline)(t,np.asarray(y,float))
def aplica(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; return o
def mod(o,tipo,ap=False,**k):
    m=o.modifiers.new(tipo,tipo)
    for a,b in k.items(): setattr(m,a,b)
    return aplica(o) if ap else o
def subd(o,n=2): return mod(o,'SUBSURF',levels=n,render_levels=n)
def curva(P,suave=True,n=8,cerr=False):
    P=np.array(P,float)
    if not suave or len(P)<3: return P
    if cerr: P=np.r_[P,P[:1]]
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.5)]; c=CubicSpline(d,P,bc_type='periodic' if cerr else 'not-a-knot' if len(P)>3 else 'natural'); q=c(np.linspace(0,d[-1],(len(P)-1)*n+1)); return q[:-1] if cerr else q
def tubo(nom,P,r,m,lados=16,suave=True,n=8,cerr=False,tapa=True,padre=None,uvl=1,sec=None):
    C=curva(P,suave,n,cerr); N=len(C); T=np.gradient(C,axis=0) if not cerr else np.roll(C,-1,0)-np.roll(C,1,0); T/=np.linalg.norm(T,axis=1)[:,None]
    a=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0]); U=np.cross(T[0],a); U/=np.linalg.norm(U); R=np.full(N,r) if np.isscalar(r) else np.interp(np.linspace(0,1,N),np.linspace(0,1,len(r)),r); G=[]
    for i in range(N):
        U=U-T[i]*U.dot(T[i]); U/=np.linalg.norm(U); W=np.cross(T[i],U); t=np.linspace(0,2*np.pi,lados,endpoint=False); s=np.ones((lados,2)) if sec is None else np.array(sec)
        G.append(C[i]+R[i]*(np.cos(t)[:,None]*U*s[:,:1]+np.sin(t)[:,None]*W*s[:,1:]))
    V,F=malla(G,cu=cerr,cv=True); F=list(F); V=list(V)
    if tapa and not cerr: F.append(tuple(range(lados))); F.append(tuple(range(N*lados-1,(N-1)*lados-1,-1)))
    o=obj(nom,V,F,m,padre=padre); 
    if tapa and not cerr: 
        for f in o.data.polygons[-2:]: f.use_smooth=False
    return o
def torno(nom,perfil,m,eje='x',lados=64,c=(0,0,0),liso=True,padre=None,rot=None,mats=None,caras=None,uv=False,angl=None):   # perfil: [(a lo largo del eje, radio)]
    p=np.array(perfil,float); t=np.linspace(0,2*np.pi,lados,endpoint=False); G=np.stack([np.stack([np.full(lados,a),r*np.cos(t),r*np.sin(t)],1) for a,r in p])
    if eje=='y': G=G[...,[1,0,2]]*[-1,1,1]
    if eje=='z': G=G[...,[1,2,0]]
    V,F=malla(G,cv=True); ci=None
    if caras: ci=[caras[i] for i in range(len(p)-1) for _ in range(lados)]
    o=obj(nom,V,F,m,liso=liso,padre=padre,mats=mats,cara=ci)
    if rot is not None: o.data.transform(Matrix(rot).to_4x4() if len(rot)==3 else rot)
    o.data.transform(Matrix.Translation(c)); return o
def caja(nom,c,d,m,r=.004,seg=3,rot=None,padre=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts); me=D.meshes.new(nom); 
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(d)*.49),segments=seg,affect='EDGES',profile=.5)
    if rot is not None: bmesh.ops.transform(bm,matrix=rot.to_4x4(),verts=bm.verts)
    bmesh.ops.translate(bm,vec=c,verts=bm.verts); bm.to_mesh(me); bm.free(); me.materials.append(MATS[m]); me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),True)); o=D.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); mod(o,'WEIGHTED_NORMAL')
    if padre: o.parent=padre
    return o
def R(ax,g): return Matrix.Rotation(math.radians(g),3,ax)
def suave(o,ang=35):
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(ang))
    except Exception: pass
    o.select_set(False); return o
def estudio(w=1100,h=800,spp=48,cam=(2,2,1),mira=(0,0,.4),lente=50,fondo=(.32,.35,.4),suelo=True,exp=0):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.max_bounces=8; s.cycles.transparent_max_bounces=12; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.view_settings.view_transform='Khronos PBR Neutral'; 
    try: pass
    except Exception: pass
    s.view_settings.exposure=exp
    W=s.world or D.worlds.new('w'); s.world=W; W.use_nodes=True; bg=W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(*fondo,1); bg.inputs[1].default_value=.55
    if not W.node_tree.nodes.get('World Output'): W.node_tree.links.new(bg.outputs[0],W.node_tree.nodes.new('ShaderNodeOutputWorld').inputs[0])
    for n,p,e,t in(('k1',(2.2,2.6,3),130,1.6),('k2',(-3,1,2.2),90,2),('k3',(.5,-3,2.6),110,1.6),('k4',(0,.5,4),70,2.6)):
        l=D.lights.new(n,'AREA'); l.energy=e; l.size=t; o=D.objects.new(n,l); o.location=p; o.rotation_euler=(Vector((0,0,.3))-Vector(p)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    if suelo:
        mat('suelo_',(.09,.095,.105),.55); obj('suelo_',[(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],'suelo_')
    c=D.cameras.new('cam'); o=D.objects.new('cam',c); s.collection.objects.link(o); s.camera=o; camara(cam,mira,lente)
def camara(cam,mira,lente=50):
    o=bpy.context.scene.camera; o.data.lens=lente; o.data.clip_start=.01; o.location=cam; o.rotation_euler=(Vector(mira)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
def foto(f): bpy.context.scene.render.filepath=f; bpy.ops.render.render(write_still=True)
