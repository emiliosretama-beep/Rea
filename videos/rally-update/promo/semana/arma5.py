#!/usr/bin/env python3
"""Video 5: la historia real de 1983 (sin nombrar marca ni modelo) y por qué el juego tiene la Centella. La historia va con filtro de cinta."""
from arma import *
B5=json.load(open(H+'/bloques5.json')); D5={i:t for ps in B5.values() for i,t in ps}
def v5(L): return [dict(id=i,en=en,di=D5[i],max=4.5,sub=sub,**ex) for i,en,sub,ex in L]
V=v5([('a1',.1,[[0,'IN *1983*']],{'ya':1}),('a2',1.2,[[0,'A CAR|LIKE THIS'],[4,'WAS *NEVER*'],[6,'SUPPOSED|TO *WIN*']],{}),('b1',3.3,[[0,'*FOUR-WHEEL*|DRIVE'],[3,'WAS *TAKING*|*OVER*']],{}),('b2',5.25,[[0,'BUT|*ONE TEAM*'],[3,'KEPT|*REAR-WHEEL*']],{'y':Y}),
 ('c1',7.3,[[0,'AT *MONTE*|*CARLO*'],[3,'THEY *STOPPED*'],[7,'*MID-STAGE*'],[11,'JUST TO|CHANGE *TIRES*']],{}),('d1',10.9,[[0,'THEY FINISHED'],[3,'*1ST*'],[4,'AND *2ND*']],{'cola':.2}),('e1',12.9,[[0,'THAT YEAR'],[2,'THEY WON|THE *TITLE*']],{'y':330}),('e2',14.8,[[0,'BY *2 POINTS*']],{'y':330,'cola':.4}),
 ('f1',16.1,[[0,'NO *REAR-WHEEL*|DRIVE CAR'],[6,'HAS DONE IT|*SINCE*']],{}),('i1',18.45,[[0,"THAT'S WHY"],[2,'*OUR GAME*|HAS'],[5,'THE|*CENTELLA*']],{'y':400}),('i2',20.35,[[0,'*REAR-WHEEL*|DRIVE'],[2,'AND TOTALLY|*WILD!*']],{}),('g',22.06,[],{}),('h1',24.4,[],{}),('h2',25.7,[],{})])
P,S,F=fin(22.0,26.8,22.95); P[0]['dur']=2.25
P=[dict(en=0,dur=12.8,tipo='vhs',a='PLAY ▶ 1983',x=330,y=215),dict(en=16.0,dur=2.4,tipo='vhs',a='PLAY ▶ 1983',x=330,y=215),dict(en=12.95,dur=3.05,tipo='clase',a='4×4',b='FOUR-WHEEL DRIVE',color='#5a6472',y=880),dict(en=13.2,dur=2.8,tipo='clase',a='RWD',b='REAR-WHEEL DRIVE',color='#e10600',y=1135),
 dict(en=20.5,dur=1.5,tipo='clase',a='RALLY LEGEND',b='CENTELLA 82',color='#ff8a00',y=1400),*P,dict(en=24.3,dur=3.7,tipo='comenta',a='DO YOU KNOW<br>THE <em>REAL CAR?</em>',b='COMMENT BELOW',y=500)]
R=dict(retro=1,luz=.86)
TM=[T(0,'5_gancho',[[0,0],[3.2,1.9]],(1.06,1.2),(.52,.45),**R),T(3.2,'5_4x4',[[0,.2],[2.,2.2]],tr='flash',golpe=1.4,**R),T(5.2,'5_trasera',[[0,.6],[2.,2.75]],tr='latigo',golpe=1.,**R),T(7.2,'5_tunel',[[0,.4],[1.6,1.75]],tr='latigo',**R),T(8.8,'5_para',[[0,.1],[2.,2.4]],golpe=1.,osc=.6,**R),
 T(10.8,'5_publico',[[0,.3],[2.,2.15]],tr='flash',golpe=1.3,**R),T(12.8,'5_vs',[[0,0],[3.2,2.9]],(1.0,1.03),tr='latigo',osc=.5,**R),T(16.0,'5_wild',[[0,.3],[2.4,2.7]],(1.05,1.16),(.5,.5),golpe=1.,**R),
 T(18.4,'4_leg',[[0,.7],[.8,1.4]],(1.1,1.16),(.5,.42),tr='flash',golpe=2.),T(19.2,'5_menu',[[0,.35],[1.2,1.55]],(1.0,1.02),tr='latigo',osc=.3,golpe=.5),T(20.4,'4_leg',[[0,1.3],[1.6,2.6]],(1.12,1.2),(.5,.5),tr='franjas',golpe=1.2),F]
viejo=lambda t,d,q=.55,v0=.5,v1=.7: a('Motocross_motorcycle_engine',t,d,q,ini=3.2,v=v0,v1=v1,entra=.08,sale=.15,dist=.3,hi=3200)
S+=[viejo(0,3.2,.7,.55,.72),*corte(3.2,.9),viejo(3.2,2.,.8,.62,.85),nieve(3.2,2.,.4),*corte(5.2,.7),viejo(5.2,2.,.7,.6,.45),grava(5.6,1.6,.7),*corte(7.2,.7),viejo(7.2,1.6,.7,.55,.8),*corte(8.8,.6),viejo(8.8,2.,.35,.34,.36),g('Garage_pneumatic_screwer',10.1,.8,d=.9,sale=.2,hi=4000),
 *corte(10.8,.9),viejo(10.8,2.,.6,.66,.8),a('Huge_crowd_cheering_victory',10.8,2.2,.8,ini=.9,entra=.15,sale=.4,hi=4000),*corte(12.8,.8),g('Car_door_slam',14.85,1.,v=.85),*corte(16.0,.7),viejo(16.0,2.3,.6,.58,.75),grava(16.2,2.,.6),g('Cinematic_trailer_riser',18.36,1.,d=2.4,sale=.02),
 g('Movie_trailer_epic_impact',18.4,1.1,ini=.9),g('Big_cinematic_impact',18.4,1.1,ini=2.05),motor(18.4,.8,.6,.75,.8),g('Metal_tank_gear_shift',19.58,.9,v=1.2,hi=1800),*corte(20.4),a('Motocross_motorcycle_engine',20.4,1.6,1.1,ini=9.8,v=.42,v1=.62,entra=.02,sale=.2,dist=.7),g('Cinematic_trailer_riser',21.95,.7,d=1.4,sale=.02),g('Deep_air_woosh',24.31,.9,v=1.25),g('Drum_deep_impact',24.35,.9,d=.7,sale=.35)]
guarda(5,28.0,dict(verde=3.2,fin=22.0,click=26.8,apagada=[[3.2,18.4]],huecos=[[18.06,18.4]]),V,TM,P,S)
