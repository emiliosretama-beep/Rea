# proyecta cada foto sobre la hoja de textura (solo guía para trazar): python3 calca.py puma
import sys,json,struct,importlib,numpy as np
from PIL import Image,ImageDraw
from cam import cam
K=sys.argv[1]; M=importlib.import_module('m_'+K); A=json.load(open('hojas.json'))[K]; cs=json.load(open(f'cam_{K}.json'))['cams']; W,H=2048,1600
b=open(f'{K}_blanco.glb','rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); B=b[28+l:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5120:'i1',5122:'<i2'}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    dt=np.dtype(t); o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or n*dt.itemsize
    r=np.ndarray((a['count'],n),dt,B,o,(st,dt.itemsize)).astype(float); 
    if a.get('normalized'): r/=np.iinfo(dt).max
    return r
T=[];TU=[]
for nd in j['nodes']:
    if 'mesh' not in nd: continue
    t=np.array(nd.get('translation',[0,0,0]))
    s=np.array(nd.get('scale',[1,1,1]))
    for p in j['meshes'][nd['mesh']]['primitives']:
        P=acc(p['attributes']['POSITION'])*s+t; P=np.c_[P[:,0],-P[:,2],P[:,1]]; I=acc(p['indices']).astype(int).ravel() if 'indices' in p else np.arange(len(P)); T.append(P[I].reshape(-1,3,3))
        if j['materials'][p['material']]['name']=='pintura': TU=(P[I].reshape(-1,3,3),acc(p['attributes']['TEXCOORD_0'])[I].reshape(-1,3,2))
T=np.concatenate(T); print(len(T),T.min((0,1)).round(2),T.max((0,1)).round(2))
def tri(p2,at,buf,out=None,keep=None):
    h,w=buf.shape
    for q,a in zip(p2,at):
        x0,y0=np.maximum(np.floor(q.min(0)).astype(int),0); x1,y1=np.minimum(np.ceil(q.max(0)).astype(int),[w-1,h-1])
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); (ax,ay),(bx,by),(cx,cy)=q; d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9: continue
        u=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))/d; v=((cy-ay)*(X-cx)+(ax-cx)*(Y-cy))/d; g=1-u-v; m=(u>=-1e-3)&(v>=-1e-3)&(g>=-1e-3)
        yield q,a,(slice(y0,y1+1),slice(x0,x1+1)),m,u,v,g
# hoja -> posición 3D y normal
pos=np.full((H,W,3),np.nan); nor=np.zeros((H,W,3)); dum=np.zeros((H,W))
for q,a,s,m,u,v,g in tri(TU[1]*[W,H],TU[0],dum):
    P=u[...,None]*a[0]+v[...,None]*a[1]+g[...,None]*a[2]; n=np.cross(a[1]-a[0],a[2]-a[0]); pos[s][m]=P[m]; nor[s][m]=n/(np.linalg.norm(n)+1e-12)
ok=~np.isnan(pos[...,0]); X=pos[ok]; N=nor[ok]; e=A['e']/2
for k,p in cs.items():
    im=np.array(Image.open(M.FOTOS[k]['f']).convert('RGB')); w,h=M.FOTOS[k].get('wh',(1280,720)); f,R,C=cam(np.array(p))
    q=(T-C)@R.T; z=np.full((h,w),1e9)
    ff=q[...,2].min(1)>.1; q=q[ff]; pr=np.stack([w/2+f*q[...,0]/q[...,2],h/2+f*q[...,1]/q[...,2]],-1)
    for _,a,s,m,u,v,g in tri(pr,1/q[...,2],z): d=1/(u*a[0]+v*a[1]+g*a[2]); t=z[s]; mm=m&(d<t); t[mm]=d[mm]
    Q=(X-C)@R.T; x=w/2+f*Q[:,0]/Q[:,2]; y=h/2+f*Q[:,1]/Q[:,2]; xi=np.clip(x.astype(int),0,w-1); yi=np.clip(y.astype(int),0,h-1); D=C-X; D/=np.linalg.norm(D,axis=1)[:,None]
    vis=(x>0)&(x<w)&(y>0)&(y<h)&(Q[:,2]<z[yi,xi]+.05)&((D*N).sum(1)>.12)
    sx,sy=im.shape[1]/w,im.shape[0]/h; c=im[np.clip((y*sy).astype(int),0,im.shape[0]-1),np.clip((x*sx).astype(int),0,im.shape[1]-1)]; c[~vis]=(70,70,78)
    o=np.zeros((H,W,3),np.uint8); o[ok]=c; I=Image.fromarray(o); d=ImageDraw.Draw(I); lo,hi,O=A['lo'],A['hi'],A['o']
    for t in np.arange(-2.4,2.5,.2):
        t=round(t,1); col=(255,0,255) if t==0 else (0,255,255)
        for z0 in np.arange(.2,1.5,.2):
          if lo[1]<t<hi[1] and lo[2]<z0<hi[2]:
            for X0,Y0 in((O['d'][0]/2+(t-lo[1])*e,O['d'][1]/2+(hi[2]-z0)*e),(O['i'][0]/2+(hi[1]-t)*e,O['i'][1]/2+(hi[2]-z0)*e)): d.point([(X0+i,Y0) for i in(-2,-1,0,1,2)]+[(X0,Y0+i) for i in(-2,-1,1,2)],fill=col); (abs(z0-.2)<.01 or abs(z0-1.0)<.01) and d.text((X0+2,Y0+2),f'{t}',fill=col)
          if lo[0]<t<hi[0] and lo[2]<z0<hi[2]:
            for X0,Y0 in((O['f'][0]/2+(hi[0]-t)*e,O['f'][1]/2+(hi[2]-z0)*e),(O['t'][0]/2+(t-lo[0])*e,O['t'][1]/2+(hi[2]-z0)*e)): d.point([(X0+i,Y0) for i in(-2,-1,0,1,2)]+[(X0,Y0+i) for i in(-2,-1,1,2)],fill=col); d.text((X0+2,Y0+2),f'{t}' if abs(z0-.6)<.01 else '',fill=col)
        for x0 in np.arange(-.8,.9,.2):
            if lo[1]<t<hi[1] and lo[0]<x0<hi[0]: X0,Y0=O['a'][0]/2+(t-lo[1])*e,O['a'][1]/2+(x0-lo[0])*e; d.point([(X0+i,Y0) for i in(-2,-1,0,1,2)]+[(X0,Y0+i) for i in(-2,-1,1,2)],fill=col); abs(x0)<.01 and d.text((X0+2,Y0+2),f'{t}',fill=col)
    I.save(f'guia_{K}_{k}.png'); print(K,k,vis.mean().round(2))
