#!/usr/bin/env python3
"""Súbito Imperio a 130 golpes por minuto, para «A Fresh Energy» de Gaskin (la pidió Emilio): todos los cortes caen en un golpe y la entrada fuerte de la canción, en «Imperio» (golpe 24 = 11.08 s).
   La canción NO va dentro del video: se añade en la app. arma_subito130.py <W130> <tomas>   (antes: corta_oficial.py con subito130.json)   -> guionsubito130.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; fr=lambda x: round(round(x*30)/30,4); PG=60/130; b=lambda n: round(n*PG,4); f_=lambda n: fr(n*PG)
TI=json.load(open(W+'/voz/tiempos.json')); HI={i:t for q in json.load(open(H+'/subito130.json')) for i,t in q['f']}
GO={'1a':0,'1b':4,'1c':8,'2a':12,'2b':16,'3a':20,'3b':24,'4a':28,'4b':32,'4c':36,'5a':44,'6a':48,'6b':52}   # en qué golpe entra cada frase
EN={k:round(max(0,b(n)-.05+(.03 if k=='1a' else 0)),3) for k,n in GO.items()}; w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: fr(w(f,n)-a)
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in ('x_tierra','x_tierra2','x_nieve','x_pase','x_pase2','x_salto','x_salto2','x_cab')}
for k,d in DAT.items(): assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
en_m=lambda k,m: next(i for i,x in enumerate(DAT[k]) if x[0]>=m)/30; pasa=en_m('x_pase',762); sal=en_m('x_salto',966); vue=next(i for i,x in enumerate(DAT['x_salto2']) if x[5])/30
NOC,SU,IM,JP,LU,CF,FINAL,HU=f_(18),f_(20),b(24),f_(40),f_(44),f_(48),f_(56),f_(12); CO=f_(4)
L=[(0,'fila',0.,dict(golpe=.8)),(f_(4),'hueco',0.,dict(golpe=1.)),(f_(8),'hueco',2.2,dict(golpe=1.1,z=(1.1,1.16))),(HU,'hueco',3.6,dict(golpe=.9)),(f_(16),'hueco',5.6,dict(golpe=1.,z=(1.12,1.18))),
 (NOC,'p_subito',0.,dict(luz=.34)),(SU,'p_subito',.9231,dict(golpe=1.6,osc=.3,luz=1.06)),
 (f_(28),'x_tierra2',23/30,dict(tr='flash',golpe=1.4)),(f_(30),'x_tierra',en_m('x_tierra',500.5),dict(golpe=1.1)),(f_(32),'x_nieve',26/30,dict(golpe=1.4)),(f_(34),'x_cab',.2,dict(golpe=1.1)),
 (f_(36),'x_pase',pasa-.5,dict(golpe=1.4)),(f_(38),'x_pase2',.5,dict(golpe=1.1)),(JP,'x_salto',sal-.62,dict(golpe=1.4)),(f_(42),'x_salto2',vue+.05,dict(golpe=1.1)),
 (LU,'lugar',0.,dict(tr='flash',golpe=1.4)),(CF,'s_final',.2,dict(tr='flash',golpe=1.8,osc=.25,z=(1.13,1.2),c=(.5,.0)))]
a4=f_(28)
TM=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=round(fi-en,4); assert s>=0,(c,s); x=dict(x); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],x.pop('z',(1.0,1.04)),**x)); print(round(en,2),c,round(s,2),'dura',round(d,2))
P0,S1,_=fin(CF,FINAL-1.2,f_(49)); P0[0]['dur']=round(w('6b')-CF-.12,3); P0[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',en=f_(49),dur=round(FINAL-f_(49),3))
P=P0+[dict(en=round(w('6b')-.05,3),dur=round(FINAL-w('6b')+.05,3),tipo='comenta',a='¿DÓNDE LO<br><em>ESTRENAS?</em>',b='CUÉNTALO ABAJO',y=500),dict(en=JP+.1,dur=round(LU-JP-.15,3),tipo='marca',a='PINTURA ERAGAMES 1',b='SE GANA JUGANDO',y=1440)]
P+=[dict(en=0.,dur=round(NOC-.03,3),tipo='marca',a='BORN TO RALLY',b='COCHE 12',y=214),dict(en=a4,dur=round(CF-a4-.03,3),tipo='marca',a='BORN TO RALLY',b='SÚBITO IMPERIO',y=214)]
P+=[dict(en=CO,dur=round(b(8)-CO-.05,3),tipo='clase',a='73',b='COMENTARIOS EN UN DÍA',color='#1f6fff',y=960)]
# comentarios reales de TikTok; la marca va tachada y sin nombre de usuario
C=[('el [230] del 98','6 me gusta',790,-2),('[190] [230] del 98','2 me gusta',985,1.5),('[190] DEL 96 PLSSSS','',1155,-1),('el [190] [120]','2 me gusta',1310,2),('[190] [230]','',1470,-1.5)]
tc=[b(8),b(10),b(12),b(14),b(16)]
for (a_,b_,y,r),t in zip(C,tc): P.append(dict(en=round(t,3),dur=round(NOC-t-.04,3),tipo='coment',a=a_,b=b_,y=y,r=r)); S+=[g('Pitido_codigo',t+.05,.5),g('Drum_deep_impact',t,.8,d=.5,sale=.3)]
P.append(dict(en=round(w('5a')-.05,3),dur=round(CF-w('5a')+.0,3),tipo='marca',a='26 DIC · 20:13',b='27 DIC · 17:17',y=1440))
SUB={'1a':[[0,'AQUÍ FALTABA|*UN COCHE*']],'1b':[[0,'OS PREGUNTAMOS|*¿CUÁL?*']],'1c':[[0,'Y GANÓ|*ESTE*']],'2a':[[0,'EL *NOMBRE*'],[2,'NO LO PODEMOS|*DECIR*']],'2b':[[0,'ASÍ QUE|LE PUSIMOS *OTRO*']],'4a':[[0,'*300*|CABALLOS']],'4b':[[0,'TRACCIÓN|*A LAS 4*']],'4c':[[0,'*219* KM/H|DE PUNTA']],'5a':[[0,'HECHO EN|*21 HORAS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=fi-en
    if c!='p_subito': S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]
    if c in('fila','hueco') and x.get('golpe')!=.0: S.append(a('Motocross_motorcycle_engine',en,d,.32,ini=1.2,v=.36,v1=.4,dist=.4,entra=.05,sale=.1))
    if c[:2]=='x_': S+=[motor(en,d,.66,.98,1.0,dist=.35),a('Motocross_motorcycle_engine',en,d,.6,ini=1.4,v=.5,v1=.66,dist=.6,entra=.03,sale=.1)]
    if c[:8]=='x_tierra' or c=='x_pase2': S.append(grava(en,d,1.1))
    if c in('x_nieve','x_cab'): S.append(nieve(en,d,.9))
    if c=='x_pase': S+=[g('Fast_car_drive_by',en+pasa-s,1.3,v=.9,hi=3600,pan=[-.8,.9]),grava(en,d,.7)]
    if c=='x_salto': S+=[g('Fast_air_sweep_transition',en+.2,.9,v=.8),g('Fast_car_drive_by',en+sal-s,1.0,v=.7,hi=3000,pan=[-.6,.8])]
    if c=='lugar': S.append(a('Motocross_motorcycle_engine',en,d,.6,ini=1.2,v=.4,v1=.5,dist=.5,entra=.05,sale=.2))
S+=[a('Car_ignition',NOC+.08,.85,1.2,entra=.02,sale=.05,hi=4200),g('Metal_tank_gear_shift',SU,.9,hi=1800),g('Movie_trailer_epic_impact',SU,1.1,ini=.9),motor(SU+.02,1.7,.4,.8,1.1,dist=.45,sale=.4),a('Motocross_motorcycle_engine',SU,3.6,.8,ini=1.2,v=.42,v1=.5,dist=.6,entra=.02,sale=.3),
 g('Big_cinematic_impact',IM,1.3,ini=2.05),g('Drum_deep_impact',IM,1.2,v=.8,d=.8,sale=.4),motor(IM+.05,1.5,.45,.95,1.1,dist=.45,sale=.4),g('Cinematic_trailer_riser',IM-.03,.6,d=1.3,sale=.02),g('Cinematic_trailer_riser',LU-.02,.5,d=1.,sale=.02),g('Big_cinematic_impact',b(46),1.,ini=2.05),g('Deep_air_woosh',w('6b'),.9,v=1.25)]+S1
guarda('subito130',FINAL,dict(verde=IM,fin=CF,click=round(FINAL-.02,3),beat=round(PG,6),huecos=[[f_(20)-.02,f_(20)+.36]]),V,TM,P,S,voz_lista=True); print('dura',FINAL)
