import json,struct,sys,numpy as np
b=open('../../glb/'+sys.argv[1]+'_lowpoly.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]; t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    return np.frombuffer(B,t,a['count']*k,o).reshape(-1,k)
print('doubleSided',{m['name']:m.get('doubleSided') for m in j['materials']})
for x in j['nodes']: print(x.get('name'),x.get('translation'))
nd=[x for x in j['nodes'] if x.get('name')=='carroceria'][0]; T=[];M=[]
for p in j['meshes'][nd['mesh']]['primitives']:
    P=acc(p['attributes']['POSITION']); P=P[acc(p['indices'])[:,0]] if 'indices' in p else P
    T.append(P.reshape(-1,3,3)); M+=[j['materials'][p['material']]['name']]*len(T[-1])
T=np.concatenate(T).astype(float); M=np.array(M); e1=T[:,1]-T[:,0]; e2=T[:,2]-T[:,0]
np.savez(sys.argv[2]+'_tri.npz',T=T,M=M)
def rayo(C,d):
    C=np.array(C,float);d=np.array(d,float);h=np.cross(d,e2);a=(e1*h).sum(1);a=np.where(abs(a)<1e-12,1e-12,a);s=C-T[:,0];U=(s*h).sum(1)/a;q=np.cross(s,e1);V=(q@d)/a;t=(e2*q).sum(1)/a
    k=np.where((U>=0)&(V>=0)&(U+V<=1)&(t>0))[0]
    if not len(k): return None,'-'
    k=k[t[k].argmin()]; return round(float(t[k]),3),M[k]
print('techo desde y=.9 (x=0,.36,.55) por z')
for z in np.arange(-1.3,1.7,.2): print(round(z,2),[rayo((x,.9,z),(0,1,0)) for x in(0,.36,.55)])
print('costado izq por y,z')
for y in(.35,.5,.65,.8,.9,1.0,1.1,1.2): print(y,[ (rayo((0,y,z),(-1,0,0))[0],rayo((0,y,z),(-1,0,0))[1][:3]) for z in(-1.,-.7,-.4,-.1,.2,.5,.8,1.1)])
print('frente'); 
for y in(.6,.7,.8,.85,.9,.95,1.,1.1,1.2): print(y,[rayo((x,y,.1),(0,0,-1)) for x in(0,-.36,-.6)])
print('piso',[rayo((x,.6,z),(0,-1,0)) for x in(0,.36) for z in(-1,-.5,0,.5,1,1.5)])
print('atras',[(y,rayo((0,y,.2),(0,0,1))) for y in(.4,.6,.8,.9,1.,1.1,1.2)])
v=T[M=='vidrio'].reshape(-1,3); w=v[(v[:,2]<-.1)&(abs(v[:,0])<.75)]; print('parabrisas min/max',w.min(0),w.max(0))
u=np.unique(w.round(2),axis=0); print(u[u[:,0]<=0][:60].tolist())
