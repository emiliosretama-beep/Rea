#!/usr/bin/env python3
"""Versión para poner la canción desde la app (Instagram o TikTok): sin música ni voz, solo efectos suaves, y cortes al ritmo.
   Pulso: 107.1 bpm con el primer golpe en 0.39 s; la primera palabra cantada debe entrar cerca de 0.56 s.
   La letra de la canción no se escribe (tiene derechos): el texto es una historia propia."""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); BT=60/107.1; t=lambda k: round(.39+BT*k,3); X=json.load(open(H+'/guion.json'))
def L(fin,*q): return [dict(w=w,en=round(en,3),fin=fin,x=x,y=y,s=s,c=c) for w,en,x,y,s,c in q]
a,b,c,d,e,f,h=[t(k) for k in (3,7,11,15,19,23,27)]; D=18.0
letras=[*L(a,('Last',.56,500,390,370,'blanco'),('Christmas',1.04,500,680,232,'rojo')),
 *L(b,('I hit',t(3)+.1,500,360,300,'blanco'),('a tree',t(5),500,650,310,'oro')),
 *L(c,('and kept',t(7)+.1,500,350,240,'blanco'),('going',t(9),500,620,350,'rojo')),
 *L(d,('the crowd',t(11)+.1,500,340,220,'blanco'),('loved it',t(13),500,590,270,'oro')),
 *L(e,('This year',t(15)+.1,500,340,230,'blanco'),('500',t(17),500,560,320,'oro'),('horses',t(17)+.28,500,785,240,'rojo')),
 *L(f,('and',t(19)+.1,260,330,190,'blanco'),('no',t(20),640,350,300,'oro'),('brakes',t(21),500,640,300,'rojo')),
 *L(D,('Merry',f+.1,500,390,350,'blanco'),('Christmas',t(24),500,640,232,'rojo'))]
def T(en,clip,m,z=(1.03,1.09),at=1,**k): return dict(en=en,clip=clip,t=m,z=list(z),c=[.5,.5],luz=.76,**({'atras':1} if at else {}),**k)
TM=[T(0,'n1',[[0,.0],[a,2.2]]),T(a,'danado_salida',[[0,.03],[b-a,1.14]],(1.04,1.12),0,tr='flash',golpe=1.6),T(b,'danado_salida2',[[0,.03],[c-b,1.45]],(1.06,1.02),0,tr='latigo',golpe=1.),T(c,'n7',[[0,.1],[d-c,2.1]],tr='franjas',golpe=1.),
 T(d,'n2',[[0,.05],[e-d,2.45]],tr='flash',golpe=1.6),T(e,'n3',[[0,.2],[f-e,1.93]],tr='latigo',golpe=1.),T(f,'n5',[[0,.4],[h-f,2.85]],tr='franjas',golpe=1.),T(h,'n8',[[0,1.2],[D-h,3.95]],(1.03,1.1),golpe=1.,osc=.6)]
P=[dict(en=round(h+.1,3),dur=round(D-h-.1,3),tipo='cierre',link='eragames.itch.io',y=1375)]
def pasa(t0,d,pico,v0,v1): return [dict(s='Racing_motorcycle_speeding_up',en=t0,d=round(d,2),g=.8,ini=1.6,v=v0,v1=v1,entra=.12,sale=.12,dist=.25),dict(s='Fast_car_drive_by',en=round(pico,2),g=1.,al='pico',bus='golpe',v=.66,hi=2600,pan=[-.5,.7])]
S=[dict(s='Winter_wind_loop',en=0,d=17.8,g=.35,entra=.1,sale=.8,v=1.1),*pasa(0,a,a-.25,.6,.8),dict(s='Truck_crash_with_explosion',en=a,g=1.2,al='pico',bus='golpe'),dict(s='Car_door_slam',en=a,g=1.2,al='pico',bus='golpe',v=.55),
 dict(s='Motocross_motorcycle_engine',en=a,d=2.2,g=.5,ini=1.2,v=.36,v1=.4,dist=.5,entra=.2,sale=.2),dict(s='Motocross_motorcycle_engine',en=b,d=2.2,g=1.,ini=3.2,v=.46,v1=.75,dist=.5,entra=.04,sale=.2),*pasa(c,2.2,d-.3,.6,.8),dict(s='Huge_crowd_cheering_victory',en=c,d=2.3,g=.8,ini=.9,entra=.15,sale=.4),
 *pasa(d,2.2,e-.3,.62,.85),dict(s='Motocross_motorcycle_engine',en=e,d=2.2,g=.9,ini=3.2,v=.62,v1=.7,entra=.05,sale=.2,dist=.3),*pasa(f,2.2,h-.3,.78,.5),dict(s='Racing_motorcycle_speeding_up',en=h,d=3.2,g=.4,ini=1.4,v=.5,v1=.62,entra=.3,sale=.8)]
import sys
LIMPIO='limpio' in sys.argv   # sin textos, para que la app ponga la letra encima; solo queda el cierre con el link
if LIMPIO: letras=[]
S.sort(key=lambda s:s['en']); w=lambda o: json.dumps(o,ensure_ascii=False); s='{\n "dura": 18.0,\n "golpes": %s'%w(dict(verde=.39,beat=round(BT,4),fin=h,click=t(30)))
for l,v in (('voz',[X['voz'][0]]),('letras',letras),('tomas',TM),('placas',P),('sonidos',S)): s+=',\n "%s": [\n  '%l+',\n  '.join(w(e) for e in v)+'\n ]'
open(H+('/guion_limpio.json' if LIMPIO else '/guion_app.json'),'w').write(s+'\n}\n')
