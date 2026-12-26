#!/usr/bin/env python3
"""Pone luces de Navidad en los pinos y saca la silueta del carro.   python3 luces.py <carpeta_grabada> <salida> <clip> [cuadro_de_muestra]
   Usa <clip>.mp4, <clip>_fondo.mp4 (sin carro) y <clip>.json (dirección de la cámara). La cámara no se mueve, solo gira: cada luz es una
   dirección fija en el cielo, y así queda pegada a su pino. Escribe <salida>/<clip>.mp4 y <salida>/<clip>_m.mp4 (silueta)."""
import sys,json,subprocess,cv2,numpy as np
D,O,K=sys.argv[1:4]; X,Y=1080,1920; J=np.array(json.load(open(f'{D}/{K}.json')))
def lee(f):
    c=cv2.VideoCapture(f); L=[]
    while True:
        ok,a=c.read()
        if not ok: return L
        L.append(a)
A,B=lee(f'{D}/{K}.mp4'),lee(f'{D}/{K}_fondo.mp4'); N=min(len(A),len(B),len(J))
def base(q): f=q[:3]/np.linalg.norm(q[:3]); r=np.array([-f[2],0,f[0]]); r/=np.linalg.norm(r); return f,r,np.cross(r,f),np.tan(q[3]/2)
def pinos(b):   # verde de los pinos, con sus franjas de nieve incluidas
    h,s,v=cv2.split(cv2.cvtColor(b,cv2.COLOR_BGR2HSV)); m=(((h>33)&(h<92)&(s>75)&(v>22)&(v<215))|((h>=60)&(h<108)&(s>70)&(v<92))).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); return cv2.erode(cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,61))),np.ones((9,9),np.uint8))
f0,_,_,_=base(J[0]); yaw=np.unwrap(np.arctan2(J[:,2],J[:,0])); pit=np.arctan2(J[:,1],np.hypot(J[:,0],J[:,2])); rng=np.random.default_rng(4)
dy,dp=.0155,.03; ys=np.arange(yaw.min()-.35,yaw.max()+.35,dy); P=[]
for j in range(-22,36):   # guirnaldas en diagonal
    p=pit.mean()+j*dp+.33*(ys-ys[0]); P.append(np.stack([ys+rng.uniform(-.002,.002,len(ys)),p+.0035*np.sin(ys*60+j)+rng.uniform(-.0015,.0015,len(ys))],1))
P=np.concatenate(P); V=np.stack([np.cos(P[:,1])*np.cos(P[:,0]),np.sin(P[:,1]),np.cos(P[:,1])*np.sin(P[:,0])],1)
def pantalla(q): f,r,u,T=base(q); z=V@f; z=np.where(z>.05,z,1e9); return (V@r/(z*T*X/Y)*.5+.5)*X,(.5-V@u/(z*T)*.5)*Y
si,tot=np.zeros(len(P)),np.zeros(len(P))
for i in range(0,N,5):
    m=pinos(B[i]); x,y=pantalla(J[i]); d=(x>4)&(x<X-4)&(y>4)&(y<Y-4); tot+=d; si[d]+=m[y[d].astype(int),x[d].astype(int)]
ok=(tot>0)&(si>.62*np.maximum(tot,1)); V=V[ok]; n=len(V); COL=np.array([[60,70,255],[90,255,120],[70,215,255],[255,170,70],[190,110,255]],np.float32)[np.arange(n)%5]; fz=rng.uniform(0,6.28,n); print(K,N,'cuadros',n,'luces')
R=36; gy,gx=np.mgrid[-R:R+1,-R:R+1]; d2=gx**2+gy**2; SP=(np.exp(-d2/2/4.2**2)[...,None]*np.array([1,1,1])*.9,np.exp(-d2/2/12.**2)*.6)
def silueta(a,b,q):
    d=(np.abs(a.astype(np.int16)-b).max(2)>20).astype(np.uint8); d=cv2.morphologyEx(cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),cv2.MORPH_CLOSE,np.ones((17,17),np.uint8)); c,_=cv2.findContours(d,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros((Y,X),np.uint8)
    def cerca(q): x,y,w,h=cv2.boundingRect(q); return cv2.contourArea(q)>700 and x<X/2+110 and x+w>X/2-110 and y<Y/2+90 and y+h>Y/2-130   # la cámara siempre apunta al carro: lo demás son sombras
    cv2.drawContours(m,[q for q in c if cerca(q)],-1,255,-1)
    e=Y/2/(np.linalg.norm(q[:3])*np.tan(q[3]/2)); x0,x1,y0,y1=[int(v) for v in (X/2-3.1*e,X/2+3.1*e,Y/2-1.25*e,Y/2+1.7*e)]; r=np.zeros_like(m); r[max(0,y0):max(0,y1),max(0,x0):max(0,x1)]=1; m*=r   # nada más grande que un carro a esa distancia
    return cv2.GaussianBlur(m,(0,0),1.6)
def pinta(i):
    m=silueta(A[i],B[i],J[i]); x,y=pantalla(J[i]); L=np.zeros((Y,X,3),np.float32); t=i/30
    for k in np.where((x>-R)&(x<X+R)&(y>-R)&(y<Y+R))[0]:
        cx,cy=int(round(x[k])),int(round(y[k])); x0,x1,y0,y1=max(0,cx-R),min(X,cx+R+1),max(0,cy-R),min(Y,cy+R+1)
        if x1<=x0 or y1<=y0: continue
        g=.62+.38*np.sin(t*5.2+fz[k]); s=slice(y0-cy+R,y1-cy+R),slice(x0-cx+R,x1-cx+R); L[y0:y1,x0:x1]+=(SP[0][s]*235+SP[1][s][...,None]*COL[k]*1.25)*g
    q=1-m[...,None].astype(np.float32)/255; f=A[i].astype(np.float32); return np.clip(255-(255-f)*(1-np.clip(L*q/255,0,1)),0,255).astype(np.uint8),m
if len(sys.argv)>4: a,m=pinta(int(sys.argv[4])); cv2.imwrite(f'{O}/{K}_muestra.jpg',np.hstack([a,cv2.cvtColor(m,cv2.COLOR_GRAY2BGR)])); sys.exit()
S=[subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt',pf,'-s',f'{X}x{Y}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',f'{O}/{K}{e}.mp4'],stdin=subprocess.PIPE) for pf,e in (('bgr24',''),('gray','_m'))]
for i in range(N):
    a,m=pinta(i); S[0].stdin.write(a.tobytes()); S[1].stdin.write(m.tobytes())
for p in S: p.stdin.close(); p.wait()
