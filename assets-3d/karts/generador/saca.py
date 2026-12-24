# Agrupa por pieza móvil, une por material y exporta. python saca.py salida.glb triángulos lado_textura [juego]
import sys,os; from base import *; from PIL import Image
sal,meta,lado=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); bpy.ops.wm.open_mainfile(filepath=os.path.abspath('todo.blend')); esc=bpy.context.scene
ce=Vector((0,.365,.487)); dn=-Vector((0,.25,-.145)).normalized(); up=Vector((0,-dn[2],dn[1])); up=up if up[2]>0 else -up; ex=Vector((1,0,0)); Mv=Matrix((ex,-dn,up)).transposed().to_4x4(); Mv.translation=ce
bpy.context.view_layer.update(); G={}
for o in list(D.objects):
    if o.type!='MESH': continue
    p=o.parent.name if o.parent else ''; b=o.name.split('.')[0]; g=p if p.startswith('rueda_') else 'volante' if p=='volante' or b in('guante','puno') else 'casco' if p=='casco_grupo' else 'piloto' if p=='piloto' else 'carroceria'
    o.data=o.data.copy() if o.data.users>1 else o.data; o.modifiers.clear() if 0 else None; aplica(o); o.data.transform(o.matrix_world); o.parent=None; o.matrix_world=Matrix(); G.setdefault(g,[]).append(o)
for q in list(D.objects):
    if q.type=='EMPTY': D.objects.remove(q)
# brazos aparte: giran desde el hombro para seguir al volante; se enciman 4 cm con el torso para que no se abra la costura
HO,CO,MU=(np.array(q) for q in((.160,-.165,.522),(.285,.075,.415),(.200,.292,.470)))
def parte(o,g,brazo):
    q=o.copy(); q.data=o.data.copy(); esc.collection.objects.link(q); bm=bmesh.new(); bm.from_mesh(q.data); L=np.linalg.norm(CO-HO); fuera=[]
    for f in bm.faces:
        c=np.array(f.calc_center_median()); en=False
        if (c[0]*g>0):
            c[0]*=g; u=(c-HO)@(CO-HO)/L; d=min(np.linalg.norm(c-HO-(CO-HO)/L*np.clip(u,0,L)),np.linalg.norm(c-CO-(MU-CO)*np.clip((c-CO)@(MU-CO)/((MU-CO)@(MU-CO)),0,1.15))); en=d<.090 and c[2]>.335 and u>(.020 if brazo else .062) and c[0]>.115
        if en!=brazo: fuera.append(f)
    bmesh.ops.delete(bm,geom=fuera,context='FACES'); bm.to_mesh(q.data); bm.free(); q.name=o.name.split('.')[0]; return q
P_=G['piloto']
for o in[x for x in P_ if x.name.split('.')[0]=='traje']:
    for g,n in((1,'brazo_D'),(-1,'brazo_I')): G.setdefault(n,[]).append(parte(o,g,True))
    a=parte(o,1,False); 
    # quitar también el izquierdo
    b=o; q=a; bm=bmesh.new(); bm.from_mesh(q.data); L=np.linalg.norm(CO-HO); F_=[]
    for f in bm.faces:
        c=np.array(f.calc_center_median())
        if c[0]<0:
            c[0]*=-1; u=(c-HO)@(CO-HO)/L; d=min(np.linalg.norm(c-HO-(CO-HO)/L*np.clip(u,0,L)),np.linalg.norm(c-CO-(MU-CO)*np.clip((c-CO)@(MU-CO)/((MU-CO)@(MU-CO)),0,1.15)))
            if d<.090 and c[2]>.335 and u>.062 and c[0]>.115: F_.append(f)
    bmesh.ops.delete(bm,geom=F_,context='FACES'); bm.to_mesh(q.data); bm.free(); P_.remove(o); P_.append(a); D.objects.remove(b)
for o in[x for x in P_ if x.name.split('.')[0]=='raya_manga']: P_.remove(o); G['brazo_D' if np.mean([v.co.x for v in o.data.vertices])>0 else 'brazo_I'].append(o)
nt=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons); T=[(o,nt(o)) for q in G.values() for o in q]; tot=sum(n for _,n in T)
imp=lambda o:{'traje':1.5,'casco':1.7,'ponton':1.5,'trompa':1.6,'lateral1':1.4,'lateral-1':1.4,'guante':1.5,'visor':1.2,'llanta':1.5,'escape':2,'panza':1.8,'tapa':1.8,'bota':1.1}.get(o.name.split('.')[0],.8)
if meta<tot:
    lo,hi=0,4000
    for _ in range(40):
        K=(lo+hi)/2; s=sum(min(n,max(8,K*imp(o)*n**.5)) for o,n in T); lo,hi=(K,hi) if s<meta else (lo,K)
    for o,n in T:
        q=min(1,max(8,K*imp(o)*n**.5)/n)
        if q<.97:
            bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); mod(o,'DECIMATE',ratio=q,use_collapse_triangulate=True); aplica(o)
        if o.name.split('.')[0] not in('traje','guante','bota'): suave(o,42); aplica(o)
os.makedirs(f'tx{lado}',exist_ok=True)
for im in list(D.images):
    f=bpy.path.abspath(im.filepath); 
    if not f or not os.path.exists(f): continue
    q=Image.open(f); al=q.mode=='RGBA' and q.getextrema()[3][0]<250; z=min(1,lado/max(q.size)); q=q.resize((max(1,round(q.width*z)),max(1,round(q.height*z))),Image.LANCZOS); n=os.path.abspath(f"tx{lado}/{os.path.basename(f)[:-4]}.{'png' if al else 'jpg'}")
    if al: q.save(n,optimize=True)
    else:
        b=Image.new('RGB',q.size,(248,191,23)); b.paste(q,(0,0),q.getchannel('A') if q.mode=='RGBA' else None); b.save(n,quality=90)
    im.filepath=n; im.reload()
raiz=D.objects.new('kart_711',None); esc.collection.objects.link(raiz); C={}
for g,L in G.items():
    e=D.objects.new(g+'_',None) if 0 else None; piv=Matrix()
    if g.startswith('rueda_'): x=1 if g[-1]=='D' else -1; t=g[-2]=='T'; piv=Matrix.Translation((x*(.592 if t else .548),-.525 if t else .525,.139 if t else .128))
    if g.startswith('brazo'): piv=Matrix.Translation((HO[0]*(1 if g[-1]=='D' else -1),HO[1],HO[2]))
    if g=='volante': piv=Mv
    if g=='casco': piv=Matrix.Translation((0,-.070,.728))
    for o in L:
        for l in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(l)
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        o.data.uv_layers[0].name='UVMap'
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    a=L[0]; bpy.context.view_layer.objects.active=a; bpy.ops.object.join(); a.name=g; a.data.transform(piv.inverted()); a.matrix_world=piv; bpy.context.view_layer.objects.active=a; bpy.ops.object.material_slot_remove_unused(); a.parent=raiz; C[g]=nt(a)
c=D.objects.new('camara_piloto',None); esc.collection.objects.link(c); c.location=(0,.02,.735); c.parent=raiz
for a in list(D.objects):
    if a.type in('LIGHT','CAMERA'): D.objects.remove(a)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sal),export_format='GLB',export_yup=True,export_apply=True,export_image_format='AUTO',export_materials='EXPORT',export_animations=False,export_cameras=False,export_lights=False)
print('LISTO',sal,C,sum(C.values()),'de',tot,round(os.path.getsize(sal)/1e6,2),'MB')
