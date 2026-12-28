#!/usr/bin/env python3
"""Reel 2, duelo de clásicos estilo cine: Saeta 74 (A) contra Coyote 84 (B). Sin narrador: motor del juego, música, textos y copiloto.
   python3 arma_duelo.py <W> <tomas>   -> guionduelo.json     (antes: cine.cjs, cine_post.py, junta_dos.py y motor_juego.cjs; después: PROF=<tomas> render.py)"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; P=[]; TM=[]; B=60/140.04; fr=lambda x: round(round(x*30)/30,4)
# golpes de música de cada plano: toma, desde qué segundo, golpes, opciones
PL=[('s_pasa',.67,3,dict(obt=.6)),('s_rueda',.25,2,dict(obt=.6)),('s_frente',.2,3,dict(obt=.6)),('s_aereo',.25,2,dict(obt=.6)),('s_volante',.3,2,dict(obt=.6)),('s_relojes',.3,2,dict(luz=1.12)),('s_palanca',.35,2,dict(luz=1.12)),('s_atras',.3,3,dict(obt=.6)),
 ('c_pasa',.67,3,dict(obt=.6)),('c_rueda',.25,2,dict(obt=.6)),('c_frente',.3,3,dict(obt=.6)),('c_lado',.3,2,dict(obt=.6)),('c_volante',.3,2,dict(obt=.6,luz=1.2)),('c_relojes',.3,2,dict(luz=1.35)),('dos_hq',.5,7,dict(obt=.6,quieta=1)),('dos_fin',.2,3,dict(obt=.6,quieta=1)),('fin',.25,5,dict(obt=.6))]
t=0; C={}; EN=[]
for c,s,n,x in PL: EN.append((fr(t),c,fr(s),x)); C.setdefault(c,fr(t)); t+=n*B
FINAL=fr(t)
for k,(en,c,s,x) in enumerate(EN):
    f=EN[k+1][0] if k+1<len(EN) else FINAL; d=round(f-en,4); DT=json.load(open(f"{TT}/{c.replace('dos_','s_')}.datos.json")); la=len(DT)/30
    assert s+d<=la-.02,(c,s,d,la); assert not DT[-1][2] and not sum(q[3] for q in DT),('golpe o salida',c); TM.append(T(en,c,[[0,s],[d,round(s+d,3)]],(1.0,1.035),golpe=.35,**x)); print(f'{en:6.2f} {c:9} desde {s:.2f} dura {d:.2f} de {la:.2f}')
cine=lambda a_,t0,t1,y,**k: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='cine',a=a_,y=y,**k))
Q=C['dos_hq']; Z=C['dos_fin']; U=C['fin']; TR=.03
cine('¿TE SUENA|*ESTE COCHE?*',0,C['s_frente']-TR,470,tam=215)
cine('SAETA *74*',C['s_frente'],C['s_volante']-TR,400,tam=250)
cine('TRACCIÓN|*TRASERA*',C['s_volante'],C['s_relojes']-TR,430,tam=215); cine('*280* CV',C['s_relojes'],C['s_palanca']-TR,430,tam=300)
cine('PERO|*ESPERA…*',C['c_pasa']+.12,C['c_rueda']-TR,470,tam=235)
cine('COYOTE *84*',C['c_rueda'],C['c_lado']-TR,400,tam=250)
cine('TRACCIÓN|*TRASERA*',C['c_volante'],C['c_relojes']-TR,430,tam=215); cine('*255* CV',C['c_relojes'],Q-TR,430,tam=300)
# pantalla partida: los dos, misma curva y misma cámara; los nombres no se mueven y la pregunta va en un renglón sobre la raya
P.append(dict(en=Q,dur=round(U-Q,3),tipo='raya',a='',b='',y=960,x=540))
P+=[dict(en=Q,dur=round(U-Q,3),tipo='lado',a='A',b='SAETA 74',y=335,x=370),dict(en=Q,dur=round(U-Q,3),tipo='lado',a='B',b='COYOTE 84',y=1140,x=388)]
q2=fr(Q+3*B); cine('TE PRESTO *UNO*',Q+.05,q2-TR,960,tam=170); cine('¿CUÁL *MANEJAS?*',q2,Z-TR,960,tam=170); cine('COMENTA *A* O *B*',Z,U-TR,960,tam=170)
P.append(dict(en=round(Q+.35,3),dur=round(Z-Q-.4,3),tipo='marca',a='COPILOTO',b='HORQUILLA IZQUIERDA',y=214,x=490))
cine('COMENTA|*A* O *B*',U,FINAL,395,tam=205); cl=fr(U+B); cine('JUÉGALO GRATIS EN ITCH.IO',cl,FINAL,690,tam=92); P.append(dict(en=cl,dur=round(FINAL-cl,3),tipo='link',a='',b='',link='eragames.itch.io/born-to-rally',y=870))   # arriba, para que se vean los dos coches
# sonido: el motor del juego en cada plano, con entrada y salida cortas
import numpy as np,soundfile as sf
from scipy import signal
NIV={'s_pasa':0,'c_pasa':0,'s_rueda':-1,'c_rueda':-1,'s_frente':-1,'c_frente':-1,'c_lado':-1,'s_aereo':-3,'s_atras':0,'s_volante':-2.5,'c_volante':-2.5,'s_relojes':-2,'c_relojes':-2,'s_palanca':-3,'s_hq':-2,'c_hq':-2,'s_fin':-2.5,'c_fin':-2.5,'fin':0}   # dB de cada motor respecto a la primera pasada
def ganancia(m,s0,d):   # audio.py iguala el pico de cada archivo: aquí se compensa para que mande el nivel elegido
    q,sr=sf.read(f"{os.environ['VIDEOS_TMP']}/sfx/motor_{m}.wav"); q=q.T; e=np.sqrt(signal.fftconvolve((q**2).mean(0),np.ones(2400)/2400,'same').clip(0)).max(); z=q[:,int(s0*sr):int((s0+d)*sr)]; return round(.42*10**(NIV[m]/20)/(np.sqrt((z**2).mean())*.25/e),2)
for k,(en,c,s,x) in enumerate(EN):
    f=EN[k+1][0] if k+1<len(EN) else FINAL; d=f-en
    for j,m in enumerate([c] if not c.startswith('dos_') else [c.replace('dos_','s_'),c.replace('dos_','c_')]): S.append(a('motor_'+m,en,d+.07,ganancia(m,s,d),ini=s,entra=.012,sale=.07,**({'pan':[-.35,-.35] if j==0 else [.35,.35]} if c.startswith('dos_') else {})))
    if k and c not in ('c_pasa',): S.append(g('Deep_air_woosh',en,.3,v=1.35))
S+=[g('Drum_deep_impact',C['s_frente'],.9,d=.8,sale=.4),g('Big_cinematic_impact',C['s_frente'],.7,ini=2.05),g('Drum_deep_impact',C['c_rueda'],.9,d=.8,sale=.4),g('Big_cinematic_impact',C['c_rueda'],.7,ini=2.05),g('Movie_trailer_epic_impact',Q,.7,ini=.9),g('Drum_deep_impact',q2,.8,d=.6,sale=.3),g('Drum_deep_impact',Z,.9,d=.8,sale=.4),g('Big_cinematic_impact',U,.8,ini=2.05),g('Drum_deep_impact',U,.9,d=.8,sale=.4),g('Epic_movie_trailer_whoosh_impact',cl,.7,ini=3.05,d=1.2,sale=.8),g('Cinematic_trailer_riser',C['s_frente']-.03,.45,d=1.4,sale=.02),g('Cinematic_trailer_riser',C['c_rueda']-.03,.45,d=1.1,sale=.02)]
guarda('duelo',FINAL,dict(verde=C['s_frente'],fin=Z,click=fr(FINAL-.5),beat=round(B,5),clara=1,mus_db=-1.5,huecos=[[C['c_pasa']-.02,C['c_rueda']-.02]]),[],TM,P,S,copiloto=[dict(ks=['HL'],en=round(Q+.38,3))],voz_lista=True,calma=True,cine=True,dobles=dict(dos_hq=['s_hq','c_hq',370,500],dos_fin=['s_fin','c_fin',370,500])); print('dura',FINAL,'| split',Q,'cierre',Z,'link',cl)
