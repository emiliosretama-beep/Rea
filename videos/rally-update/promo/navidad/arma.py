#!/usr/bin/env python3
"""Video navideño: escribe guion.json. Letra de "Jingle Bells" (1857, dominio público) con un chiste propio en el segundo verso."""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); B=json.load(open(H+'/bloques.json')); D={ps[0][0]:ps[0][1] for ps in B.values()}; D['g']='Born to Rally! Play it free, in your browser!'
voz=[dict(id=i,en=en,di=D[i],max=3,sub=[]) for i,en in (('a1',.35),('b1',2.15),('c1',4.5),('d1',6.1),('e1',7.75),('f1',9.7),('g',11.35))]
def L(fin,*q): return [dict(w=w,en=en,fin=fin,x=x,y=y,s=s,c=c) for w,en,x,y,s,c in q]
letras=[*L(2.0,('Dashing',.35,505,390,290,'blanco'),('through the',.69,500,620,190,'linea'),('Snow',.93,500,870,410,'rojo')),
 *L(4.4,('In a',2.15,190,340,180,'blanco'),('500',2.25,610,360,350,'oro'),('Horse',2.73,500,620,310,'blanco'),('open sleigh',3.13,500,835,200,'rojo')),
 *L(6.0,('Over the',4.5,470,320,210,'linea'),('Fields',4.84,500,540,350,'blanco'),('we go',5.16,500,800,300,'oro')),
 *L(7.6,('Laughing',6.12,500,350,262,'blanco'),('all the',6.68,225,600,146,'linea'),('Way',7.08,705,590,310,'rojo')),
 *L(9.6,('Oh, what',7.75,450,310,200,'blanco'),('Fun',8.17,500,530,390,'oro'),('it is to',8.33,210,800,132,'linea'),('Ride',8.73,690,790,310,'rojo')),
 *L(14.8,('Merry',9.7,500,390,350,'blanco'),('Christmas',9.96,500,640,232,'rojo'))]
def T(en,clip,t,z=(1.03,1.08),c=(.5,.5),**k): return dict(en=en,clip=clip,t=t,z=list(z),c=list(c),atras=1,luz=.76,**k)
TM=[T(0,'n1',[[0,.05],[2.,2.2]]),T(2.0,'n2',[[0,.05],[2.4,2.48]],tr='flash',golpe=1.6),T(4.4,'n3',[[0,.35],[1.6,1.93]],tr='franjas',golpe=1.),T(6.0,'n7',[[0,.1],[1.6,2.05]],tr='latigo',golpe=1.),T(7.6,'n5',[[0,.35],[2.,2.88]],tr='franjas',golpe=1.),T(9.6,'n8',[[0,.9],[1.6,2.0],[5.2,3.95]],(1.03,1.12),tr='flash',golpe=1.6,osc=.6)]
P=[dict(en=11.35,dur=3.45,tipo='cierre',link='eragames.itch.io',y=1375)]
g=lambda s,en,g,**k: dict(s=s,en=en,g=g,al='pico',bus='golpe',**k); a=lambda s,en,d,g,**k: dict(s=s,en=en,d=d,g=g,**k)
def pasa(t,d,pico,v0,v1,s='Racing_motorcycle_speeding_up',ini=1.6): return [a(s,t,d,.75,ini=ini,v=v0,v1=v1,entra=.15,sale=.12,dist=.25),g('Fast_car_drive_by',pico,.95,v=.66,hi=2600,pan=[-.5,.7])]
S=[a('Winter_wind_loop',0,14.6,.35,entra=.1,sale=.8,v=1.1),*pasa(0,2.,1.75,.6,.8),g('Cinematic_trailer_riser',1.95,.7,d=2.,sale=.02),g('Big_cinematic_impact',2.0,.9,ini=2.05),g('Drum_deep_impact',2.01,.9),*pasa(2.,2.4,4.15,.62,.85),
 g('Meteor_whoosh',4.4,.8,v=1.15,d=1.3,sale=.8),a('Motocross_motorcycle_engine',4.4,1.6,.8,ini=3.2,v=.66,v1=.72,entra=.05,sale=.1,dist=.3),g('Deep_air_woosh',6.0,.9,v=1.25),a('Huge_crowd_cheering_victory',5.9,1.9,.85,ini=.9,entra=.2,sale=.4),*pasa(6.,1.6,7.4,.6,.8),
 g('Meteor_whoosh',7.6,.8,v=1.15,d=1.3,sale=.8),*pasa(7.6,2.,9.3,.78,.5),a('Footsteps_on_frozen_ground',8.6,.9,.5,ini=11.6,sale=.3),g('Big_cinematic_impact',9.6,.9,ini=2.05),g('Drum_deep_impact',9.61,.9),a('Stadium_joy_shouting_crowd',9.6,4.,.35,ini=1.,entra=.2,sale=1.4),a('Racing_motorcycle_speeding_up',9.6,3.4,.45,ini=1.4,v=.5,v1=.66,entra=.3,sale=.6),
 g('Deep_air_woosh',11.37,.8,v=1.25),g('Car_door_slam',11.5,.6,v=.8),g('Epic_movie_trailer_whoosh_impact',13.6,1.0,ini=3.05,d=1.2,sale=.8)]
S.sort(key=lambda s:s['en']); w=lambda o: json.dumps(o,ensure_ascii=False); s='{\n "dura": 14.8,\n "golpes": %s'%w(dict(verde=2.0,fin=11.2,click=13.6,clara=1))
for l,v in (('voz',voz),('letras',letras),('tomas',TM),('placas',P),('sonidos',S)): s+=',\n "%s": [\n  '%l+',\n  '.join(w(e) for e in v)+'\n ]'
open(H+'/guion.json','w').write(s+'\n}\n')
