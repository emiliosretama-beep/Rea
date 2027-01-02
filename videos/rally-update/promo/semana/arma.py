#!/usr/bin/env python3
"""Escribe guion1.json, guion2.json y guion3.json (mismo formato que ../guion.json) con cortes cada .4 s desde la caída (verde = 2.0)."""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); B=json.load(open(H+'/bloques.json')); DI={}
for b,ps in B.items():
    for i,t in ps: DI[(b[0],i)]=t
def voz(v,L): return [dict(id=i,en=en,di=DI[(v,i) if i!='g' else ('F','g')],max=mx,sub=sub,**ex) for i,en,mx,sub,ex in L]
def T(en,clip,t,z=(1.02,1.06),c=(.5,.5),**k): return dict(en=en,clip=clip,t=t,z=list(z),c=list(c),**k)
g=lambda s,en,g,**k: dict(s=s,en=round(en,3),g=g,al='pico',bus='golpe',**k)
a=lambda s,en,d,g,**k: dict(s=s,en=round(en,3),d=round(d,2),g=g,**k)
corte=lambda t,q=.95: [g('Deep_air_woosh',t,q,v=1.25),g('Drum_deep_impact',t+.01,q*.8,d=.7,sale=.35,v=1.1)]
def motor(t,d,v0=.6,v1=.75,q=.85,ini=1.6,s='Racing_motorcycle_speeding_up',**k): return a(s,t,d,q,ini=ini,v=v0,v1=v1,**{'entra':.03,'sale':.08,'dist':.25,**k})
grava=lambda t,d,q=.7: a('Stones_and_rocks_falling',t,d,q,ini=.6,hi=4200,entra=.08,sale=.25)
nieve=lambda t,d,q=.45: a('Winter_wind_loop',t,d,q,ini=3.2,entra=.1,sale=.3,v=1.2)
def fin(f,click,boton):   # cierre igual al del reel
    P=[dict(en=f,dur=round(click+1.2-f,2),tipo='logo',y=520),dict(en=boton,dur=round(click+1.2-boton,2),tipo='boton',a='PLAY FREE',b='IN YOUR BROWSER',link='eragames.itch.io/born-to-rally',y=1040)]
    S=[a('Stadium_joy_shouting_crowd',f-.1,2.2,.4,ini=5.2,entra=.1,sale=1.4),g('Movie_trailer_epic_impact',f,1.35,ini=.9),g('Big_cinematic_impact',f+.02,.8,ini=2.05),g('Deep_air_woosh',boton+.02,.8,v=1.25),g('Car_door_slam',boton+.2,.6,v=.8),g('Metal_tank_gear_shift',click,.7,hi=1300),g('Epic_movie_trailer_whoosh_impact',click,1.1,ini=3.05,d=1.2,sale=.8),motor(click+.05,1.15,.6,1.,1.15,ini=1.5,sale=.7,pan=[0,.8])]
    return P,S,T(f,'21_final',[[0,0],[round(click+1.2-f,2),4.0]],(1.08,1.3),tr='flash',golpe=1.8,osc=.25)
def guarda(n,dura,gol,V,TM,P,S,**k):
    S.sort(key=lambda s:s['en']); G=dict(dura=dura,golpes=gol,voz=V,tomas=TM,placas=P,sonidos=S,**k); w=lambda o: json.dumps(o,ensure_ascii=False)
    s='{\n "dura": %s,\n "golpes": %s'%(dura,w(gol))
    if G.get('calma'): s+=',\n "calma": true'
    if G.get('cine'): s+=',\n "cine": true,\n "dobles": '+w(G.get('dobles',{}))
    if G.get('voz_lista'): s+=',\n "voz_lista": true'   # la voz ya viene tratada (pule_voz.sh)
    for l in ('voz','tomas','placas','copiloto','sonidos'):
        if l in G: s+=',\n "%s": [\n  '%l+',\n  '.join(w(e) for e in G[l])+'\n ]'
    open(f'{H}/guion{n}.json','w').write(s+'\n}\n')
Y=1390   # textos abajo cuando arriba está el aviso o la tarjeta del juego

# ===== 1: 30 minutos =====
V=voz('1',[('a1',.06,1.95,[[0,'IN MY|*RALLY* GAME'],[5,'IF YOU|*CRASH*']],{'ya':1}),('a2',2.2,.75,[[0,'YOU|*FEEL* IT']],{}),('b1',2.96,1.85,[[0,'BEND THE|*STEERING*'],[4,'THE CAR'],[6,'PULLS TO|*ONE SIDE*']],{'y':Y}),('c1',4.86,1.9,[[0,'SMASH|THE *FRONT*'],[4,'THE *ENGINE*'],[6,'LOSES|*POWER*']],{'y':Y}),
 ('d1',6.84,2.0,[[0,'IN THE|CHAMPIONSHIP'],[5,'*30 MINUTES*'],[7,'TO *FIX IT*']],{'y':300}),('d2',8.76,2.4,[[0,'AND SOMETIMES'],[3,'*NOT ENOUGH*'],[5,'FOR|*EVERYTHING*']],{'y':300}),('e1',11.16,1.5,[],{}),('e2',12.72,.9,[[0,'WHAT ARE|YOU *SAVING?*']],{'y':330,'cola':.5}),('g',14.06,2.2,[],{})])
P,S,F=fin(14.0,16.4,14.9)
TM=[T(0,'1_va',[[0,0],[1.,1.35]],(1.1,1.04),obt=.7,luz=.8),T(1.0,'1_golpe',[[0,.42],[1.,1.13],[1.12,1.23],[1.8,2.1]],(1.14,1.24),(.46,.42),tr='latigo',golpe=1.0,impacto=1,luz=.85),
 T(2.8,'1_tira',[[0,.35],[1.2,1.55]],(1.0,1.03),tr='latigo'),T(4.0,'1_tira_b',[[0,1.3],[.8,2.3]],(1.0,1.03),golpe=1.0),T(4.8,'1_motor',[[0,.2],[2.,2.35]],(1.0,1.05),tr='flash',golpe=1.4),
 T(6.8,'1_asist',[[0,.4],[4.4,5.08]],(1.0,1.02),tr='latigo',osc=.3,golpe=.4),T(11.2,'1_vs',[[0,0],[2.8,2.75]],(1.0,1.03),tr='franjas',osc=.5),F]
P=[dict(en=11.5,dur=2.5,tipo='clase',a='ENGINE',b='LESS POWER',color='#d9000d',y=850),dict(en=12.13,dur=1.87,tipo='clase',a='STEERING',b='PULLS TO ONE SIDE',color='#1f6fff',y=1420)]+P
S+=[motor(0,1.95,.58,.82,.95),grava(0,1.9,.8),g('Fast_car_drive_by',1.0,1.0,v=.66,hi=2600,pan=[-.3,.8]),
 g('Car_door_slam',1.98,1.5,v=.55),g('Punch_through_air',1.98,1.1,v=.8),g('Dramatic_metal_explosion_impact',1.98,.9),g('Big_cinematic_impact',1.98,.9,ini=2.05),g('Truck_crash_with_explosion',2.0,1.5),dict(s='Car_window_breaking',en=2.02,g=.8,bus='golpe',hi=7500),a('Collapsing_structure',2.15,1.4,.5,ini=1.3,sale=1.),a('Dirt_debris_falling',2.2,1.2,.6,ini=.2,sale=.8,hi=5500),g('Body_impact_falling_into_the_sand',2.35,1.0,v=.7,hi=2600),
 *corte(2.8),motor(2.8,1.2,.62,.72),g('Metal_tank_gear_shift',2.98,.7,v=.8,hi=1300),*corte(4.0,.7),motor(4.0,.8,.72,.6,.9),grava(4.1,.7,1.0),*corte(4.8),a('Motocross_motorcycle_engine',4.8,2.0,1.0,ini=1.2,v=.36,v1=.42,dist=.7,entra=.03,sale=.2),*[g('Knocking_sub_bass',x,.6,d=.25) for x in (5.3,5.75,6.05)],
 *corte(6.8,.8),*[g('Metal_tank_gear_shift',6.8+(f/30-.4)/1.0636,.85,v=1.2+.06*i,hi=1800) for i,f in enumerate((30,42,54,68,79,90))],*[g('Drum_deep_impact',6.8+(f/30-.4)/1.0636,1.0,v=.8,d=.5,sale=.3) for f in (108,122)],
 *corte(11.2),g('Car_door_slam',11.5,1.0,v=.9),g('Car_door_slam',12.13,1.0,v=.8),a('Motocross_motorcycle_engine',11.2,2.7,.5,ini=1.2,v=.4,v1=.5,dist=.5,entra=.1,sale=.2),g('Cinematic_trailer_riser',13.95,.8,d=2.2,sale=.02)]
guarda(1,17.6,dict(verde=2.0,choque=2.0,vuelve=2.0,fin=14.0,click=16.4,apagada=[[6.8,11.2]]),V,TM,P,S)

# ===== 2: el copiloto =====
V=voz('2',[('a1',.06,1.85,[[0,'*THIS GUY*'],[2,'SEES THE|*ROAD*'],[5,'BEFORE|*YOU DO*']],{'ya':1,'y':Y}),('b1',2.06,1.2,[[0,'*LOW* NUMBER'],[2,'*SLOW* CORNER']],{'y':Y}),('b2',3.3,1.35,[[0,'*HIGH* NUMBER'],[2,'*FAST* CORNER']],{'y':Y}),
 ('c1',5.86,.95,[[0,'LEFT TWO?'],[2,'*BRAKE!*']],{'y':Y}),('c2',7.96,1.2,[[0,'RIGHT FIVE?'],[2,'KEEP YOUR|*FOOT IN!*']],{'y':Y}),('d1',9.26,1.4,[[0,'HE EVEN|*WARNS* YOU'],[4,'ABOUT *JUMPS*']],{'y':Y}),('d2',10.86,.8,[[0,'AND *ICE*']],{'y':Y}),
 ('e1',12.44,1.9,[[0,'COULD YOU'],[3,'DRIVE AT|*NIGHT*'],[6,'JUST *LISTENING*|TO HIM?']],{'y':455}),('g',17.26,2.2,[],{})])
P,S,F=fin(17.2,19.6,18.1)
TM=[T(0,'2_cab',[[0,.2],[2.,2.4]],(1.0,1.04)),T(2.0,'2_izq2',[[0,1.35],[1.2,2.4]],(1.02,1.06),luz=.74,tr='flash',golpe=1.5),T(3.2,'2_der5',[[0,.9],[1.6,2.55]],(1.02,1.06),luz=.74,golpe=1.0),T(4.8,'2_izq2',[[0,.3],[2.,2.5]],(1.0,1.05),luz=.74,tr='franjas'),T(6.8,'2_der5',[[0,.1],[2.4,2.6]],(1.0,1.05),luz=.74,tr='latigo'),
 T(9.2,'2_salto',[[0,.05],[1.6,1.95]],(1.02,1.08),tr='latigo',golpe=1.2),T(10.8,'2_hielo',[[0,.4],[1.6,2.4]],(1.0,1.05),luz=.74,tr='flash',golpe=1.0),T(12.4,'2_noche',[[0,.1],[4.8,4.4]],(1.0,1.06),tr='latigo',osc=.5),F]
P=[dict(en=.3,dur=1.65,a='CO-DRIVER',b='READS YOU THE ROAD',y=610),dict(en=2.06,dur=1.14,tipo='escala',n=[1,2],y=640),dict(en=3.2,dur=1.5,tipo='escala',n=[5,6],y=640),dict(en=4.88,dur=.95,tipo='radio',a='CO-DRIVER',b='“LEFT 2”',y=Y),dict(en=6.92,dur=1.0,tipo='radio',a='CO-DRIVER',b='“RIGHT 5”',y=Y),dict(en=11.72,dur=.68,tipo='radio',a='CO-DRIVER',b='“ICE!”',y=Y),dict(en=14.42,dur=1.0,tipo='radio',a='CO-DRIVER',b='“RIGHT 5...',y=1330),dict(en=15.42,dur=1.6,tipo='radio',a='CO-DRIVER',b='...INTO LEFT 5”',y=1330)]+P
S+=[motor(0,2.,.66,.8,.7,hi=2600),*corte(2.0,1.1),g('Big_cinematic_impact',2.0,.9,ini=2.05),motor(2.0,1.2,.6,.5,.8),nieve(2.0,7.2),*corte(3.2,.8),motor(3.2,1.6,.62,.85,.9),*corte(4.8),motor(4.8,2.,.72,.5,.75),grava(5.9,.8,.5),*corte(6.8),motor(6.8,2.4,.62,.9,.85),
 *corte(9.2),motor(9.2,1.6,.72,.92,.9),g('Body_impact_falling_into_the_sand',10.55,.9,v=.7,hi=2600),*corte(10.8),nieve(10.8,1.6,.8),motor(10.8,1.6,.6,.66,.7),*corte(12.4,.8),motor(12.4,4.7,.5,.62,.5,hi=1800,sale=.4),g('Cinematic_trailer_riser',17.15,.9,d=2.4,sale=.02)]
C=[dict(ks=['L2'],en=4.88),dict(ks=['R5'],en=6.92),dict(ks=['ice'],en=11.72),dict(ks=['R5','chain','L5'],en=14.42)]
guarda(2,20.8,dict(verde=2.0,fin=17.2,click=19.6,apagada=[[12.4,17.2]]),V,TM,P,S,copiloto=C)

# ===== 3: la horquilla =====
V=voz('3',[('a1',.06,1.85,[[0,'*THIS* CORNER'],[2,'IS GOING TO'],[5,'*CATCH YOU*|OUT']],{'ya':1,'y':Y}),('b1',2.06,1.9,[[0,'GO IN|*TOO FAST*'],[5,'THE CAR JUST'],[8,'GOES|*STRAIGHT ON*']],{}),('c1',4.86,1.8,[[2,'*EARLY!*'],[3,'IN A|*STRAIGHT LINE*']],{'y':Y}),('d1',6.86,2.2,[[0,'*TURN IN*'],[2,'.',-900],[5,'JUST FOR|A *MOMENT*']],{'y':Y}),
 ('e1',9.26,1.2,[[0,'*LET GO*']],{'y':Y}),('f1',12.44,.8,[[0,'NOW *YOU*|TRY!']],{'cola':.0}),('g',13.26,2.2,[],{})])
P,S,F=fin(13.2,15.6,14.1)
TM=[T(0,'3_ent',[[0,.1],[2.,1.9]],(1.0,1.05)),T(2.0,'3_mal',[[0,.55],[1.7,2.4],[2.,2.44]],(1.08,1.16),(.5,.52),tr='flash',golpe=1.6),T(4.0,'3_rew',[[0,.1],[.8,2.3]],(1.12,1.08),(.5,.52),gris=.75,golpe=.5),T(4.8,'3_freno',[[0,.1],[2.,1.9]],(1.02,1.07),tr='franjas'),
 T(6.8,'3_arriba',[[0,.45],[1.6,3.0]],(1.02,1.1),tr='latigo'),T(8.4,'3_mano',[[0,.7],[.8,1.9]],(1.02,1.08),golpe=1.2),T(9.2,'3_gas',[[0,.1],[1.6,2.4]],(1.02,1.08),tr='flash',golpe=1.4),T(10.8,'3_bien',[[0,.95],[2.4,3.15]],(1.1,1.16),(.5,.52),tr='latigo',golpe=1.),F]
P=[dict(en=4.0,dur=.8,a='REWIND',b='LET\'S FIX THAT',y=455),dict(en=4.9,dur=1.85,tipo='paso',a='1',b='BRAKE',y=430),dict(en=7.36,dur=.88,tipo='paso',a='2',b='HANDBRAKE',y=Y),dict(en=9.6,dur=1.15,tipo='paso',a='3',b='FULL GAS',y=430)]+P
S+=[motor(0,2.,.6,.8,.75,hi=2600),*corte(2.0,1.1),g('Big_cinematic_impact',2.0,.9,ini=2.05),motor(2.0,1.7,.75,.98,1.0),grava(2.4,1.5,1.0),g('Fast_car_drive_by',3.75,1.4,v=.66,hi=2600,pan=[-.2,.8]),g('Drum_deep_impact',3.98,1.,v=.7),
 a('Racing_motorcycle_speeding_up',4.0,.8,.8,ini=1.2,v=1.8,v1=1.2,rev=1,entra=.02,sale=.1,hi=3500),*corte(4.8),motor(4.8,2.,.8,.45,.85),grava(5.2,1.5,.9),g('Car_door_slam',4.92,.9,v=.9),*corte(6.8,.8),motor(6.8,2.4,.48,.42,.6),g('Metal_tank_gear_shift',7.36,1.0,v=.7,hi=1500),g('Car_door_slam',7.32,.9,v=.85),grava(7.4,1.8,1.25),*corte(8.4,.7),
 *corte(9.2),motor(9.2,1.6,.55,1.0,1.15,dist=.4),a('Dirt_debris_falling',9.3,1.4,1.0,ini=.2,hi=4200,sale=.4),g('Car_door_slam',9.62,.9,v=.8),*corte(10.8),motor(10.8,1.3,.8,.45,.9),motor(12.1,1.1,.5,.95,1.1),grava(11.4,1.6,1.1),a('Huge_crowd_cheering_victory',10.9,2.4,.6,ini=.9,entra=.3,sale=.6),g('Cinematic_trailer_riser',13.15,.8,d=2.2,sale=.02)]
C=[]
guarda(3,16.8,dict(verde=2.0,fin=13.2,click=15.6),V,TM,P,S)
