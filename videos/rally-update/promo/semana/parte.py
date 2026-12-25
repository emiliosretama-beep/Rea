#!/usr/bin/env python3
"""Clips derivados: 1_vs (pantalla partida motor / dirección) y 3_rew (3_mal al revés).  python3 parte.py <carpeta_tomas> vs|rew"""
import sys,subprocess,cv2,numpy as np
D,Q=sys.argv[1:3]
if Q=='rew': subprocess.run(['ffmpeg','-v','error','-y','-i',D+'/3_mal.mp4','-vf','reverse','-c:v','libx264','-preset','veryfast','-crf','14',D+'/3_rew.mp4'],check=True); sys.exit()
A,B=(cv2.VideoCapture(D+f'/{q}.mp4') for q in (('5_4x4','5_gancho') if Q=='vs5' else ('7_motor','7_tira_b') if Q=='vs7' else ('6_k_84','6_gancho') if Q=='vs6' else ('1_motor','1_tira_b'))) 
def lee(c):
    L=[]
    while True:
        ok,f=c.read()
        if not ok: return L
        L.append(f)
A,B=lee(A),lee(B)
if Q in ('vs5','vs6','vs7'):   # 4x4 arriba, tracción trasera abajo
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',D+f'/{Q[2]}_vs.mp4'],stdin=subprocess.PIPE); gx,gy=np.meshgrid(np.arange(1080),np.arange(1920)); corte=960+(gx-540)*-.16
    def mitad(f,z,cy,y): M=np.float32([[z,0,540-540*z],[0,z,y-cy*z]]); return cv2.warpAffine(f,M,(1080,1920),borderMode=cv2.BORDER_REPLICATE)
    for i in range(100 if Q=='vs6' else 92):
        if Q=='vs7':   # motor arriba, dirección abajo (se enciende cuando la voz dice "or a car that goes straight")
            b=mitad(B[4+i],1.0,960,1500).astype(np.float32); e=min(1,max(0,(i-36)/6)); b=b.mean(2,keepdims=True)*.3*(1-e)+b*e; f=np.where((gy<corte)[...,None],mitad(A[22+i],1.0,1130,500),b); f[np.abs(gy-corte)<13]=(0,221,255); p.stdin.write(f.astype(np.uint8).tobytes()); continue
        if Q=='vs6': f=np.where((gy<corte)[...,None],mitad(A[10+i],1.0,1010,600),mitad(B[40+i],1.0,960,1450)); f[np.abs(gy-corte)<13]=(0,221,255); p.stdin.write(f.astype(np.uint8).tobytes()); continue   # las dos por detrás y a velocidad real
        f=np.where((gy<corte)[...,None],mitad(A[min(len(A)-1,22+int(i*.45))],1.12,960,560),mitad(B[min(len(B)-1,24+int(i*.36))],1.5,900,1440)); f[np.abs(gy-corte)<13]=(0,221,255); p.stdin.write(f.astype(np.uint8).tobytes())
    p.stdin.close(); p.wait(); print('5_vs'); sys.exit()
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',D+'/1_vs.mp4'],stdin=subprocess.PIPE)
gx,gy=np.meshgrid(np.arange(1080),np.arange(1920)); N=86
for i in range(N):
    a=A[min(len(A)-1,8+int(i*.75))]; b=B[min(len(B)-1,10+int(i*.7))]; arriba=np.zeros_like(a); arriba[:1280]=a[640:]; abajo=np.roll(b,300,0).astype(np.float32)
    e=min(1,max(0,(i-24)/6)); gris=abajo.mean(2,keepdims=True)*.32; abajo=gris*(1-e)+abajo*e; corte=960+(gx-540)*-.16   # la mitad de abajo se enciende cuando la voz dice "steering"
    f=np.where((gy<corte)[...,None],arriba,abajo); f[np.abs(gy-corte)<13]=(0,221,255); f[(gy-corte>=13)&(gy-corte<21)]=(22,18,16); p.stdin.write(f.astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print('1_vs',N)
