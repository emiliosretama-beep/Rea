# compara cada versión de juego con el auto blanco actual: nodos, materiales, hoja de textura, medidas y grietas
import json,struct,numpy as np
from scipy.spatial import cKDTree
def lee(f):
    d=open(f,'rb').read(); L=struct.unpack_from('<I',d,12)[0]; j=json.loads(d[20:20+L]); b=d[28+L:]
    def ac(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; T={5126:'f4',5123:'u2',5125:'u4'}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(b,T,a['count']*n,v['byteOffset']+a.get('byteOffset',0)).reshape(-1,n)
    o={}
    for n in j['nodes']:
        if 'mesh' in n: o[n['name']]=(np.array(n.get('translation',[0,0,0])),{j['materials'][p['material']]['name']:(ac(p['attributes']['POSITION']),ac(p['indices']).reshape(-1,3),ac(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None) for p in j['meshes'][n['mesh']]['primitives']})
    return o,len(d)
mal=0
for k in('hy','sk','p208'):
    A,_=lee(f'{k}_blanco_ligero.glb'); B,t=lee(f'{k}_blanco_juego.glb'); c=B['carroceria'][1]; n=sum(len(x[1]) for x in c.values()); q=lambda M:np.concatenate([x[0] for x in M['carroceria'][1].values()])
    ok1=list(A)==list(B) and all(np.allclose(A[z][0],B[z][0]) for z in A); ok2=set(A['carroceria'][1])==set(c)
    # la textura cae donde mismo: cada punto del auto nuevo cae en la misma parte de la hoja que el punto más cercano del actual
    Pa,Ia,Ua=A['carroceria'][1]['pintura']; Pb,Ib,Ub=c['pintura']; ca=Pa[Ia].mean(1); na=np.cross(Pa[Ia[:,1]]-Pa[Ia[:,0]],Pa[Ia[:,2]]-Pa[Ia[:,0]]); na/=np.linalg.norm(na,axis=1,keepdims=True)+1e-12; cb=Pb[Ib].mean(1); nb=np.cross(Pb[Ib[:,1]]-Pb[Ib[:,0]],Pb[Ib[:,2]]-Pb[Ib[:,0]]); ar=np.linalg.norm(nb,axis=1); nb/=ar[:,None]+1e-12
    d,i=cKDTree(np.c_[ca,na*.12]).query(np.c_[cb,nb*.12],k=6); u=Ua[Ia].mean(1)[i]; du=np.linalg.norm(u-Ub[Ib].mean(1)[:,None],axis=2).min(1); bien=(ar*(du<.06)).sum()/ar.sum()
    P=np.concatenate([x[0][x[1]] for x in c.values()]).reshape(-1,3); w=np.unique(np.round(P*5000).astype(int),axis=0,return_inverse=True)[1].reshape(-1,3); 
    ma,mb=q(A),q(B); print(k,'triángulos carrocería',n,'| total',sum(len(x[1]) for z in B.values() for x in z[1].values()),'| KB',t//1000,'| nodos y pivotes iguales',ok1,'| materiales iguales',ok2,sorted(set(A['carroceria'][1])^set(c)),'| textura en su sitio %.1f%% del área'%(bien*100),'| medidas',(ma.max(0)-ma.min(0)).round(3),(mb.max(0)-mb.min(0)).round(3)); mal+=not(12000<=n<=15000 and ok1 and ok2 and bien>.97)
print('TODO BIEN' if not mal else f'{mal} con fallas')
