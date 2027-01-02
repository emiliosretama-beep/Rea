#!/usr/bin/env python3
"""Video 4: con qué carro empezar (datos del menú "Choose a class" del juego). Termina pidiendo comentarios."""
import json
from arma import *
B4=json.load(open(H+'/bloques4.json')); D4={i:t for ps in B4.values() for i,t in ps}
def voz4(L): return [dict(id=i,en=en,di=D4[i],max=3.2,sub=sub,**ex) for i,en,sub,ex in L]
V=voz4([('a1',.06,[[0,'NEW TO|*RALLY?*']],{'ya':1}),('a2',.85,[[0,"DON'T START"],[2,'WITH THE'],[4,'*FASTEST*|CAR']],{}),('b1',2.46,[[2,'*LIGHT*'],[4,'*FRONT-WHEEL*|DRIVE']],{}),('c1',4.46,[[2,'*FOUR-WHEEL*|DRIVE']],{}),('c2',5.9,[[2,'THE *EASIEST*|TO START']],{'y':330}),
 ('d1',7.26,[[2,'*FAST*'],[3,'AND|*BALANCED*']],{}),('e1',9.26,[[2,'*500*|HORSEPOWER']],{}),('e2',11.2,[[0,'*EXPERTS*|ONLY']],{}),('f1',12.06,[[3,"THEY'RE JUST"],[5,'*WILD*']],{'cola':.4}),('g',14.06,[],{}),('h1',16.4,[],{}),('h2',17.8,[],{})])
P,S,F=fin(14.0,18.8,14.95); P[0]['dur']=2.3   # el logo deja su lugar al globo
P=[dict(en=2.5,dur=1.9,tipo='clase',a='RALLY 4',b='LINO 208',color='#1f6fff',y=1400),dict(en=4.5,dur=1.1,tipo='clase',a='RALLY 3',b='FIERA R3',color='#12a150',y=1400),dict(en=6.15,dur=1.05,tipo='aprobado',a='START HERE',y=1330),dict(en=7.3,dur=1.9,tipo='clase',a='RALLY 2',b='LANZA R2',color='#ffdd00',y=1400),
 dict(en=9.3,dur=1.9,tipo='clase',a='RALLY 1',b='TITÁN R1',color='#e10600',y=1400),dict(en=12.05,dur=1.15,tipo='clase',a='RALLY LEGEND',b='CENTELLA 82',color='#ff8a00',y=1400),dict(en=13.2,dur=.8,tipo='clase',a='RALLY LEGEND',b='COYOTE 84',color='#ff8a00',y=1400),*P,
 dict(en=16.35,dur=3.65,tipo='comenta',a='WHAT SHOULD I<br>EXPLAIN <em>NEXT?</em>',b='COMMENT BELOW',y=500)]
TM=[T(0,'4_rapido',[[0,.35],[2.4,2.27]],(1.08,1.14),(.5,.52)),T(2.4,'4_r4',[[0,.1],[2.,2.0]],tr='flash',golpe=1.5),T(4.4,'4_r3b',[[0,.3],[1.2,1.6]],tr='franjas',golpe=1.),T(5.6,'4_menu',[[0,.35],[1.6,1.95]],(1.0,1.02),tr='latigo',osc=.3,golpe=.5),
 T(7.2,'4_r2',[[0,.1],[2.,2.0]],tr='franjas',golpe=1.),T(9.2,'4_r1',[[0,.1],[2.,2.0]],tr='flash',golpe=1.4),T(11.2,'4_rapido',[[0,1.35],[.8,2.28]],(1.12,1.18),(.5,.55),golpe=1.2),T(12.0,'4_leg',[[0,.5],[1.2,2.3]],tr='franjas',golpe=1.),T(13.2,'4_leg2',[[0,.7],[.8,1.75]],golpe=1.),F]
S+=[motor(0,2.4,.6,.95,.95),grava(.6,1.8,.9),g('Fast_car_drive_by',2.2,1.2,v=.66,hi=2600,pan=[-.3,.8]),*corte(2.4,1.1),g('Big_cinematic_impact',2.4,.9,ini=2.05),motor(2.4,2.,.7,.85,.8,s='Sports_bike_engine',ini=9.6),*corte(4.4),motor(4.4,1.2,.58,.72,.9),grava(4.4,1.2,.7),
 *corte(5.6,.7),g('Metal_tank_gear_shift',6.12,.9,v=1.2,hi=1800),g('Car_door_slam',6.17,1.,v=.85),*corte(7.2),a('Motocross_motorcycle_engine',7.2,2.,.9,ini=3.2,v=.6,v1=.72,entra=.04,sale=.2,dist=.25),g('Fast_car_drive_by',8.6,1.,v=.66,hi=2600,pan=[-.4,.7]),
 *corte(9.2,.7),motor(9.2,2.,.7,.98,.6,dist=.2),g('Fast_car_drive_by',11.05,.9,v=.66,hi=2600,pan=[-.6,.8]),*corte(11.2,.8),motor(11.2,.8,.9,.7,.9),grava(11.2,.8,1.),*corte(12.0),a('Motocross_motorcycle_engine',12.0,2.,1.1,ini=9.8,v=.42,v1=.66,entra=.02,sale=.2,dist=.7),*corte(13.2,.7),grava(13.2,.8,.8),
 g('Cinematic_trailer_riser',13.95,.8,d=2.2,sale=.02),g('Deep_air_woosh',16.36,.9,v=1.25),g('Drum_deep_impact',16.4,.9,d=.7,sale=.35)]
guarda(4,20.0,dict(verde=2.4,fin=14.0,click=18.8,apagada=[[5.6,7.2]]),V,TM,P,S)
