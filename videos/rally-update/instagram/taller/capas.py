#!/usr/bin/env python3
"""Recorta cada foto en capas con transparencia exacta: X-escena.png (todo menos el cielo) y X-carro.png (solo el carro).
   Compara la misma foto con el cielo negro y con el cielo blanco. python3 capas.py <carpeta> [filtro]"""
import sys,glob,os,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
D=sys.argv[1]; F=sys.argv[2] if len(sys.argv)>2 else ''
def alfa(n,b):   # b: foto con cielo blanco; n: con cielo negro. La viñeta oscurece el blanco: se mide donde solo hay cielo y se completa
    d=(b.astype(np.float32)-n.astype(np.float32)).mean(2)/255; h,w=d.shape; y,x=np.mgrid[0:h,0:w].astype(np.float32); u=(x/w-.5)*2; v=(y/h-.5)*2; X=np.stack([np.ones_like(u),u*u,v*v,u*u*v*v,u**4,v**4],-1)
    cielo=(n.max(2)<4)&(d>.45); s=max(1,h//240); m=cielo[::s,::s]; k,*_=np.linalg.lstsq(X[::s,::s][m],d[::s,::s][m],rcond=None); V=np.clip(X@k,.3,1.02); return np.clip(1-d/V,0,1)
def una(f):
    b=f[:-8]; L=lambda q:cv2.imread(f'{b}_{q}.png'); foto=cv2.imread(b+'.png')
    for q,o in (('ca','carro'),('ci','escena')):
        n,w=L(q+'0'),L(q+'1'); a=alfa(n,w); a=np.where(a<.07,0,np.where(a>.985,1,a))
        if o=='carro':   # solo la mancha más grande es el carro; lo demás son nubes tenues que se colaron
            k,m,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8)); j=1+st[1:,4].argmax(); a=a*cv2.dilate((m==j).astype(np.uint8),np.ones((5,5),np.uint8))
        c=n.astype(np.float32)/np.maximum(a,.02)[...,None]; c=np.where((a>.97)[...,None],foto,np.clip(c,0,255)); cv2.imwrite(f'{b}-{o}.png',np.dstack([c,a*255]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,2])
    print(os.path.basename(b),foto.shape[:2],flush=True)
if __name__=='__main__':
    with ThreadPoolExecutor(3) as p: list(p.map(una,[f for f in sorted(glob.glob(D+'/*_ca0.png')) if F in f]))
