# ¿algo de la cabina atraviesa la carrocería? Rayo desde varios puntos interiores a cada vértice
import json,struct,sys,numpy as np
K=sys.argv[1]
b=open(f'{K}_cabina.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(B,'<f4',a['count']*3,o).reshape(-1,3).astype(float)
def q2m(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
P=[];N=[]
def anda(i,R,t):
    x=j['nodes'][i]
    if x.get('name')=='forro': return
    if 'matrix' in x: m=np.array(x['matrix']).reshape(4,4).T; t=R@m[:3,3]+t; R=R@m[:3,:3]
    S=np.diag(x.get('scale',[1,1,1])); r=q2m(x.get('rotation',[0,0,0,1])); t=R@np.array(x.get('translation',[0,0,0]))+t; R=R@r@S
    if 'mesh' in x:
        for p in j['meshes'][x['mesh']]['primitives']: v=acc(p['attributes']['POSITION'])@R.T+t; P.append(v); N.extend([x['name']]*len(v))
    for c in x.get('children',[]): anda(c,R,t)
for i in j['scenes'][0]['nodes']: anda(i,np.eye(3),np.zeros(3))
P=np.concatenate(P);N=np.array(N); d=np.load(f'../rc/{K}_tri.npz');T=d['T']; k=(T[...,2].max(1)>-1.4); T=T[k]; e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0]
u,inv=np.unique(P.round(3),axis=0,return_inverse=True); f=np.full(len(u),9.)
for C in [(-.36,.9,.0),(.36,.9,.0),(0,.7,-.3),(0,.8,.8)]:
    C=np.array(C);s=C-T[:,0];q=np.cross(s,e1);tn=(e2*q).sum(1); D=u-C; L=np.linalg.norm(D,axis=1)
    for ii in np.array_split(np.arange(len(u)),60):
        c=D[ii];h=np.cross(c[:,None],e2[None]);a=(e1*h).sum(-1);a=np.where(abs(a)<1e-12,1e-12,a);U=(s*h).sum(-1)/a;V=(c@q.T)/a;t=tn/a
        t=np.where((U>=0)&(V>=0)&(U+V<=1)&(t>1e-6),t,9e9).min(1); f[ii]=np.minimum(f[ii],np.where(t<1,(1-t)*L[ii],0))
g=f[inv.ravel()]; m=g>.008; print('vértices',len(P),'fuera >8 mm:',m.sum())
from collections import defaultdict; q=defaultdict(list)
for x,y,z in zip(N[m],g[m],P[m].round(2).tolist()): q[x].append((round(y,3),z))
for x,l in q.items(): l.sort(reverse=True,key=lambda a:a[0]); print(x,len(l),l[:4])
