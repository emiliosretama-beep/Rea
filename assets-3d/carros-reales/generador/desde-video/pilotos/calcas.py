# pega sobre los vidrios la franja, los números y los nombres (material "calcas", con su propia textura)
import json,struct,io,sys,base64,numpy as np
from PIL import Image
def lee(f): b=open(f,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+l]),bytearray(b[28+l:])
def acc(j,B,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]); n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    return np.ndarray((a['count'],n),dt,bytes(B),v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride') or n*dt.itemsize,dt.itemsize)).copy()
def vidrio(j,B):
    for p in j['meshes'][0]['primitives']:
        if j['materials'][p['material']]['name']=='vidrio': P=acc(j,B,p['attributes']['POSITION']).astype(float); P=np.stack([P[:,0],-P[:,2],P[:,1]],-1); return P[acc(j,B,p['indices']).ravel()].reshape(-1,3,3)
def corta(t,uv,eje,v,s):
    o=[]
    for i in range(len(t)):
        a,b=t[i],t[(i+1)%len(t)]; da,db=(a[eje]-v)*s,(b[eje]-v)*s
        if da>=0:o.append(a)
        if da*db<0:o.append(a+(b-a)*da/(da-db))
    return o
def pega(G,cond,u,w,r,cel,out,d):
    """r=(u0,u1,w0,w1) en metros sobre los ejes u,w; cel=(x0,y0,x1,y1) de la textura 0..1; u0->x0, w1->y0"""
    n=np.cross(G[:,1]-G[:,0],G[:,2]-G[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
    lo,hi=min(r[0],r[1]),max(r[0],r[1]); k=0
    for t,m in zip(G,n):
        if not cond(m): continue
        p=list(t)
        for e,v,s in((u,lo,1),(u,hi,-1),(w,r[2],1),(w,r[3],-1)):
            if len(p)>2: p=corta(p,0,e,v,s)
        for i in range(1,len(p)-1):
            T=[p[0],p[i],p[i+1]]; k+=1
            for q in T: out.append((*(q+np.array(d)),*m,cel[0]+(q[u]-r[0])/(r[1]-r[0])*(cel[2]-cel[0]),cel[1]+(r[3]-q[w])/(r[3]-r[2])*(cel[3]-cel[1])))
    return k
def arma(src,dst,tex):
    j,B=lee(src); G=vidrio(j,B); O=[]
    print('parabrisas',pega(G,lambda n:n[1]>.3 and abs(n[0])<.75,0,2,(.62,-.62,1.235,1.395),(0,0,1,.25),O,(0,.004,.006)),
     'trasero',pega(G,lambda n:n[1]<-.35,0,2,(-.5,.5,.995,1.205),(0,.5,.5,1),O,(0,-.006,.003)),
     'der',pega(G,lambda n:n[0]>.6,1,2,(-1.02,-.50,1.03,1.25),(.5,.5,1,.75),O,(.006,0,.002)),'izq',pega(G,lambda n:n[0]<-.6,1,2,(-.50,-1.02,1.03,1.25),(.5,.75,1,1),O,(-.006,0,.002)))
    O=np.array(O); P=np.stack([O[:,0],O[:,2],-O[:,1]],-1).astype('<f4'); N=np.stack([O[:,3],O[:,5],-O[:,4]],-1).astype('<f4'); U=O[:,6:8].astype('<f4')
    def add(b,**k):
        while len(B)%4:B.append(0)
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**k)); B.extend(b); return len(j['bufferViews'])-1
    ix=[]
    for a,t in((P,'VEC3'),(N,'VEC3'),(U,'VEC2')): c=dict(bufferView=add(a.tobytes(),target=34962),componentType=5126,count=len(a),type=t); (t=='VEC3' and a is P) and c.update(min=a.min(0).tolist(),max=a.max(0).tolist()); j['accessors'].append(c); ix.append(len(j['accessors'])-1)
    j.setdefault('images',[]).append(dict(name='calcas',mimeType='image/png',bufferView=add(open(tex,'rb').read()))); j.setdefault('samplers',[]) or j['samplers'].append(dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071))
    j.setdefault('textures',[]).append(dict(source=len(j['images'])-1,sampler=0)); j['materials'].append(dict(name='calcas',alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(j['textures'])-1),metallicFactor=0,roughnessFactor=.5)))
    j['meshes'][0]['primitives'].append(dict(attributes=dict(POSITION=ix[0],NORMAL=ix[1],TEXCOORD_0=ix[2]),material=len(j['materials'])-1))
    while len(B)%4:B.append(0)
    j['buffers'][0]['byteLength']=len(B); t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(dst,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(B))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(B),0x004E4942)+bytes(B)); return j,B
if __name__=='__main__': arma(*sys.argv[1:4])
