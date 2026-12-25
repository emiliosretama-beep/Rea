#!/usr/bin/env python3
"""Video 1, versión larga (44.8 s): el daño contado con calma y con los carros a velocidad real. Todo se grabó en la versión publicada del juego."""
from arma import *
B7=json.load(open(H+'/bloques7.json')); D7={i:t for ps in B7.values() for i,t in ps}; D7['g']=DI[('F','g')]
SUB=dict(a1=[[0,'THIS IS|WHAT HAPPENS'],[4,'WHEN YOU|*CRASH*'],[7,'IN MY|*RALLY GAME*']],b1=[[0,'*EVERY HIT*'],[2,'HAS A|*PRICE*']],b2=[[0,'AND IT|DEPENDS'],[3,'ON *WHERE*|YOU HIT']],c1=[[0,'HIT THE|*FRONT*'],[3,'THE *WINDSHIELD*|CRACKS']],c2=[[0,'THEN THE|*ENGINE*'],[3,'STARTS LOSING|*POWER*']],
 d1=[[0,'HIT THE|*SIDE*'],[3,'THE *STEERING*|BENDS']],d2=[[0,'NOW THE CAR'],[3,'PULLS TO|*ONE SIDE*'],[7,'AND YOU HAVE|TO *FIGHT IT*'],[13,'ALL THE WAY'],[16,'TO THE|*FINISH*']],e1=[[0,'AND IN THE|*CHAMPIONSHIP*'],[4,'IT GETS|*WORSE*']],e2=[[0,'THE *DAMAGE*'],[3,'COMES|WITH *YOU*'],[6,'TO THE|*NEXT STAGE*']],
 f1=[[0,'YOU ONLY GET|A *SERVICE*'],[5,'EVERY|*2 STAGES*']],f2=[[0,'*30 MINUTES*'],[2,"THAT'S IT"]],i1=[[0,'THE *ENGINE*|ALONE'],[3,'CAN TAKE *25*']],i2=[[0,'THE *STEERING*'],[3,'CAN TAKE|*EVEN LONGER*']],j1=[[0,'SO YOU HAVE'],[3,'TO *CHOOSE*']],j2=[[0,'DO YOU WANT|A *FAST* CAR'],[6,'OR A CAR'],[9,'THAT GOES|*STRAIGHT?*']],g=[],k1=[],k2=[])
EN=dict(a1=.5,b1=4.15,b2=6.3,c1=8.05,c2=10.1,d1=12.35,d2=14.35,e1=18.6,e2=21.1,f1=23.95,f2=27.0,i1=28.95,i2=31.3,j1=33.45,j2=35.15,g=37.95,k1=40.45,k2=42.2)
EX=dict(a1={'ya':1},c2={'y':Y},d2={'y':Y},f1={'y':330},f2={'y':300},i1={'y':300},i2={'y':300},j1={'y':300},j2={'y':1290})
V=[dict(id=i,en=en,di=D7[i],max=9,sub=SUB[i],**EX.get(i,{})) for i,en in EN.items()]
CF,CC=37.85,43.45; P,S,F=fin(CF,CC,38.75); P[0]['dur']=2.4
P=[dict(en=23.75,dur=1.45,tipo='clase',a='STAGE 1',b='NO SERVICE',color='#5a6472',y=1400),dict(en=25.2,dur=1.6,tipo='clase',a='STAGE 2',b='NO SERVICE',color='#5a6472',y=1400),
 dict(en=35.05,dur=2.8,tipo='clase',a='ENGINE',b='FAST CAR',color='#d9000d',y=820),dict(en=36.3,dur=1.55,tipo='clase',a='STEERING',b='GOES STRAIGHT',color='#1f6fff',y=1560),*P,dict(en=40.35,dur=4.3,tipo='comenta',a='WHAT ARE YOU<br><em>FIXING FIRST?</em>',b='COMMENT BELOW',y=500)]
def Q(en,sig,clip,s,v=1.,**k): d=round(sig-en,3); return T(en,clip,[[0,s],[d,round(s+d*v,3)]],k.pop('z',(1.02,1.05)),k.pop('c',(.5,.5)),luz=k.pop('luz',.9),**k)   # v: 1 = lo que se grabó; q:2 a velocidad real = 2.5, q:4 = 1.25
TM=[Q(0,1.22,'7_va',.3),T(1.22,'7_golpe3',[[0,.25],[.42,1.3],[.6,1.42],[2.78,2.95]],(1.1,1.24),(.45,.46),tr='latigo',golpe=1.,impacto=1,luz=.88),T(4.0,'7_golpe2',[[0,.18],[.45,1.3],[.62,1.42],[2.2,2.6]],(1.06,1.2),(.42,.46),tr='latigo',golpe=1.,luz=.88),Q(6.2,8.0,'7_meta',0,tr='latigo'),
 Q(8.0,10.0,'7_vidrio',.23,tr='flash',golpe=.4,z=(1.0,1.03)),Q(10.0,12.25,'7_motor',.4,tr='flash',golpe=1.2,z=(1.0,1.04)),Q(12.25,13.2,'7_lado',1.6,1.25,tr='latigo'),Q(13.2,14.25,'7_lado_b',2.05,.85,golpe=.6),Q(14.25,16.0,'7_tira_b',.1,tr='latigo'),Q(16.0,17.05,'7_tira',1.0,z=(1.0,1.03)),Q(17.05,18.45,'7_meta',2.55),
 Q(18.45,20.95,'7_sig2',.2,tr='flash',golpe=1.2),Q(20.95,23.75,'7_sig',.3,tr='latigo'),Q(23.75,25.2,'7_vidrio',2.15,golpe=.6,z=(1.0,1.03)),Q(25.2,26.8,'7_tira_b',2.3,golpe=.6),Q(26.8,34.95,'7_asist',0,z=(1.0,1.03),tr='latigo',osc=.3,golpe=.4,luz=1.),Q(34.95,CF,'7_vs',0,tr='franjas',osc=.5,z=(1.0,1.02)),F]
ENG=lambda t,d,v0=.6,v1=.9,q=.8: motor(t,d,v0,v1,q)
MAL=lambda t,d,q=.95: a('Motocross_motorcycle_engine',t,d,q,ini=1.2,v=.36,v1=.42,dist=.7,entra=.03,sale=.2)
def choque(t,q=1.): return [g('Car_door_slam',t,1.5*q,v=.55),g('Punch_through_air',t,1.1*q,v=.8),g('Dramatic_metal_explosion_impact',t,.9*q),g('Big_cinematic_impact',t,.9*q,ini=2.05),g('Truck_crash_with_explosion',t+.02,1.5*q),a('Collapsing_structure',t+.17,1.4,.5*q,ini=1.3,sale=1.),a('Dirt_debris_falling',t+.22,1.2,.6*q,ini=.2,sale=.8,hi=5500)]
AS=lambda f: 26.8+f/30
S+=[ENG(0,1.24,.72,.98,.95),grava(0,1.5,.8),g('Fast_car_drive_by',1.2,1.,v=.66,hi=2600,pan=[.8,-.3]),*choque(1.64),dict(s='Car_window_breaking',en=1.68,g=.8,bus='golpe',hi=7500),g('Body_impact_falling_into_the_sand',2.0,1.,v=.7,hi=2600),
 *corte(4.0,.7),ENG(3.95,.5,.8,.9,.9),*choque(4.45,.8),*corte(6.2,.7),ENG(6.2,1.8,.7,.95,.7),
 *corte(8.0,.6),ENG(8.0,2.,.8,.62,.7),g('Punch_through_air',8.3,1.,v=.8),g('Car_door_slam',8.3,1.2,v=.6),dict(s='Car_window_breaking',en=8.32,g=1.2,bus='golpe',hi=8000),*corte(10.0),MAL(10.0,2.25,.85),*[g('Knocking_sub_bass',x,.6,d=.25) for x in (10.5,11.1,11.6)],
 *corte(12.25,.7),ENG(12.25,.8,.8,.95,.8),*choque(12.85,.75),a('Stones_and_rocks_falling',12.95,1.2,.9,ini=.6,hi=5000,entra=.02,sale=.4),*corte(14.25,.7),ENG(14.25,1.75,.7,.85,.7),grava(14.9,1.2,1.),ENG(16.0,1.05,.7,.82,.65),ENG(17.05,1.4,.8,1.,.8),g('Fast_car_drive_by',18.3,.9,v=.8,hi=3200),
 *corte(18.45),MAL(18.45,2.5,.7),nieve(18.45,2.5,.5),*corte(20.95,.8),MAL(20.95,2.8,.75),nieve(20.95,2.8,.45),*corte(23.75,.6),ENG(23.75,1.45,.7,.8,.55),*corte(25.2,.6),ENG(25.2,1.6,.6,.85,.55),grava(25.2,1.5,.7),
 *corte(26.8,.8),*[g('Metal_tank_gear_shift',AS(f),.85,v=1.2+.06*i,hi=1800) for i,f in enumerate((72,82,92,102,112,144))],*[g('Drum_deep_impact',AS(f),1.,v=.8,d=.5,sale=.3) for f in (171,188,214)],
 *corte(34.95,.9),MAL(34.95,2.8,.5),g('Car_door_slam',35.05,1.,v=.9),g('Car_door_slam',36.3,1.,v=.8),g('Cinematic_trailer_riser',CF-.05,.8,d=2.2,sale=.02),g('Deep_air_woosh',40.36,.9,v=1.25),g('Drum_deep_impact',40.4,.9,d=.7,sale=.35)]
guarda(7,44.7,dict(verde=1.64,choque=1.64,vuelve=1.64,fin=CF,click=CC,apagada=[[26.8,34.95]]),V,TM,P,S)
