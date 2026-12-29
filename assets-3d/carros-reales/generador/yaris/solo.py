# cámara sola con puntos conocidos (rápido)
import json,numpy as np; from scipy.optimize import least_squares; from cam import proj,cam
def sola(X,o,az):
    P=np.array([np.array(X[n])*[s,1,1] for n,s,_ in o]); U=np.array([u for *_,u in o]); b=None
    for da in(-.25,.1):
        f=lambda v:np.r_[np.clip(proj(v,P,1280,720)-U,-3000,3000).ravel()/4,(v[0]-7.6)*4]
        r=least_squares(f,[7.5,az+da,.08,0,np.log(np.exp(7.5)*4/1000),0,0],loss='soft_l1',f_scale=2.5,max_nfev=150)
        if b is None or r.cost<b.cost:b=r
    print(round(b.cost,1),np.degrees(b.x[1]).round(),np.hypot(*(proj(b.x,P,1280,720)-U).T).round()); return b.x.tolist()
def rect(img,v,x0,ys,zs,e=300):   # plano x=x0 a metros
    from PIL import Image; from scipy.ndimage import map_coordinates
    A=np.asarray(Image.open(img).convert('RGB').resize((1280,720)),float); Y,Z=np.meshgrid(np.arange(ys[1],ys[0],-1/e) if x0>0 else np.arange(ys[0],ys[1],1/e),np.arange(zs[1],zs[0],-1/e))
    q=proj(v,np.c_[np.full(Y.size,x0),Y.ravel(),Z.ravel()],1280,720); return Image.fromarray(np.stack([map_coordinates(A[...,c],[q[:,1],q[:,0]],order=1,cval=90).reshape(Y.shape) for c in range(3)],-1).astype('u1'))
def grid(im,x0,ys,zs,e=300):
    from PIL import ImageDraw; d=ImageDraw.Draw(im)
    for i in range(int(np.ceil(ys[0]*10)),int(ys[1]*10)+1):
        y=i/10; u=(ys[1]-y)*e if x0>0 else (y-ys[0])*e; d.line([(u,0),(u,im.height)],fill=(255,255,0) if i%5==0 else (120,170,120),width=1); d.text((u+2,2),f'{y:.1f}',fill='cyan')
    for i in range(int(np.ceil(zs[0]*10)),int(zs[1]*10)+1): z=i/10; w=(zs[1]-z)*e; d.line([(0,w),(im.width,w)],fill=(255,255,0) if i%5==0 else (120,170,120),width=1); d.text((2,w+1),f'{z:.1f}',fill='cyan')
    return im
