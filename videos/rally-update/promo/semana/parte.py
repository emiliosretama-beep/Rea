#!/usr/bin/env python3
"""Clips derivados: 1_vs (pantalla partida motor / dirección) y 3_rew (3_mal al revés).  python3 parte.py <carpeta_tomas> vs|rew"""
import sys,subprocess,cv2,numpy as np
D,Q=sys.argv[1:3]
if Q=='rew': subprocess.run(['ffmpeg','-v','error','-y','-i',D+'/3_mal.mp4','-vf','reverse','-c:v','libx264','-preset','veryfast','-crf','14',D+'/3_rew.mp4'],check=True); sys.exit()
A,B=cv2.VideoCapture(D+'/1_motor.mp4'),cv2.VideoCapture(D+'/1_tira_b.mp4'); 
def lee(c):
    L=[]
    while True:
        ok,f=c.read()
        if not ok: return L
        L.append(f)
A,B=lee(A),lee(B)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',D+'/1_vs.mp4'],stdin=subprocess.PIPE)
gx,gy=np.meshgrid(np.arange(1080),np.arange(1920)); N=86
for i in range(N):
    a=A[min(len(A)-1,8+int(i*.75))]; b=B[min(len(B)-1,10+int(i*.7))]; arriba=np.zeros_like(a); arriba[:1280]=a[640:]; abajo=np.roll(b,300,0).astype(np.float32)
    e=min(1,max(0,(i-24)/6)); gris=abajo.mean(2,keepdims=True)*.32; abajo=gris*(1-e)+abajo*e; corte=960+(gx-540)*-.16   # la mitad de abajo se enciende cuando la voz dice "steering"
    f=np.where((gy<corte)[...,None],arriba,abajo); f[np.abs(gy-corte)<13]=(0,221,255); f[(gy-corte>=13)&(gy-corte<21)]=(22,18,16); p.stdin.write(f.astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print('1_vs',N)
