#!/usr/bin/env python3
"""Súbito Imperio: el lugar vacío, los comentarios con la marca tachada, los faros en la noche y el carro en acción. arma_subito.py <W> <tomas>   (antes: corta_oficial.py)   -> guionsubito.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; fr=lambda x: round(round(x*30)/30,4)
TI=json.load(open(W+'/voz/tiempos.json')); E0=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/subito.json')) for i,t in b['f']}
MAS=1.75   # segundos de pura acción (el salto) entre los datos y «Hecho en veintiuna horas»
EN={k:round(v+(MAS if k[0] in '56' else 0),3) for k,v in E0.items()}; w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: fr(w(f,n)-a)
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in ('x_tierra','x_tierra2','x_nieve','x_pase','x_salto')}
for k,d in DAT.items(): assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
NOC=fr(8.76); T0,T1=.97,2.56; SU=fr(NOC+T0); IM=fr(NOC+T1)   # escena.cjs p_subito: faros en T0, segunda palabra en T1
der=lambda k: max(range(len(DAT[k])),key=lambda i: abs(DAT[k][i][6]))/30; pasa=next(i for i,x in enumerate(DAT['x_pase']) if x[0]>=762)/30; sal=next(i for i,x in enumerate(DAT['x_salto']) if x[0]>=966)/30
a4,b4,c4=e('4a',0,.1),e('4b',0,.1),e('4c',0,.1); JP=fr(EN['4c']+TI['4c']['dur']+.12); LU=e('5a',0,.12); CF=e('6a',0,.12); FINAL=fr(EN['6b']+TI['6b']['dur']+1.75); CO=e('1b'); HU=fr(5.36)
L=[(0,'fila',0.,dict(golpe=.8)),(fr(1.55),'hueco',0.,dict(golpe=1.)),(HU,'hueco',4.2,dict(golpe=.9,z=(1.22,1.3))),(NOC,'p_subito',0.,dict(luz=.34)),(SU,'p_subito',T0,dict(golpe=1.6,osc=.3,luz=1.06)),
 (a4,'x_tierra2',der('x_tierra2')-.75,dict(tr='flash',golpe=1.4)),(b4,'x_nieve',der('x_nieve')-.8,dict(golpe=1.2)),(c4,'x_pase',pasa-1.15,dict(golpe=1.2)),(JP,'x_salto',sal-1.35,dict(golpe=1.2)),
 (LU,'lugar',0.,dict(tr='flash',golpe=1.4)),(CF,'s_final',.2,dict(tr='flash',golpe=1.8,osc=.25,z=(1.13,1.2),c=(.5,.0)))]
TM=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=round(fi-en,4); assert s>=0,(c,s); x=dict(x); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],x.pop('z',(1.0,1.04)),**x)); print(round(en,2),c,round(s,2),'dura',round(d,2))
P0,S1,_=fin(CF,FINAL-1.2,e('6a',2)); P0[0]['dur']=round(w('6b')-CF-.12,3); P0[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',en=e('6a',0,.02),dur=round(FINAL-e('6a',0,.02),3))
P=P0+[dict(en=round(w('6b')-.05,3),dur=round(FINAL-w('6b')+.05,3),tipo='comenta',a='¿DÓNDE LO<br><em>ESTRENAS?</em>',b='CUÉNTALO ABAJO',y=500),dict(en=JP+.1,dur=round(LU-JP-.15,3),tipo='marca',a='PINTURA ERAGAMES 1',b='SE GANA JUGANDO',y=1440)]
P+=[dict(en=0.,dur=round(NOC-.03,3),tipo='marca',a='BORN TO RALLY',b='COCHE 12',y=214),dict(en=a4,dur=round(CF-a4-.03,3),tipo='marca',a='BORN TO RALLY',b='SÚBITO IMPERIO',y=214)]
P+=[dict(en=CO,dur=round(w('1b',3)-CO-.05,3),tipo='clase',a='73',b='COMENTARIOS EN UN DÍA',color='#1f6fff',y=960)]
# comentarios reales de TikTok; la marca va tachada y sin nombre de usuario
C=[('el [230] del 98','6 me gusta',790,-2),('[190] [230] del 98','2 me gusta',985,1.5),('[190] DEL 96 PLSSSS','',1155,-1),('el [190] [120]','2 me gusta',1310,2),('[190] [230]','',1470,-1.5)]
tc=[w('1b',3)-.02,w('1b',3)+.55,HU+.05,HU+.75,w('2b')-.02]
for (a_,b_,y,r),t in zip(C,tc): P.append(dict(en=round(t,3),dur=round(NOC-t-.04,3),tipo='coment',a=a_,b=b_,y=y,r=r)); S+=[g('Pitido_codigo',t+.05,.5),g('Drum_deep_impact',t,.8,d=.5,sale=.3)]
P.append(dict(en=round(w('5a')-.05,3),dur=round(CF-w('5a')+.0,3),tipo='marca',a='26 DIC · 20:13',b='27 DIC · 17:17',y=1440))
SUB={'1a':[[0,'AQUÍ FALTABA|*UN COCHE*']],'1b':[[0,'OS PREGUNTAMOS|*¿CUÁL?*'],[3,'Y GANÓ|*ESTE*']],'2a':[[0,'EL *NOMBRE*'],[2,'NO LO PODEMOS|*DECIR*']],'2b':[[0,'ASÍ QUE|LE PUSIMOS *OTRO*']],'4a':[[0,'*300*|CABALLOS']],'4b':[[0,'TRACCIÓN|*A LAS 4*']],'4c':[[0,'*219* KM/H|DE PUNTA']],'5a':[[0,'HECHO EN|*21 HORAS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=fi-en
    if c!='p_subito': S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]
    if c in('fila','hueco'): S.append(a('Motocross_motorcycle_engine',en,d,.32,ini=1.2,v=.36,v1=.4,dist=.4,entra=.05,sale=.1))
    if c[:2]=='x_': S+=[motor(en,d,.66,.98,1.0,dist=.35),a('Motocross_motorcycle_engine',en,d,.6,ini=1.4,v=.5,v1=.66,dist=.6,entra=.03,sale=.1)]
    if c=='x_tierra2': S.append(grava(en,d,1.1))
    if c=='x_nieve': S.append(nieve(en,d,.9))
    if c=='x_pase': S+=[g('Fast_car_drive_by',en+pasa-s,1.3,v=.9,hi=3600,pan=[-.8,.9]),grava(en,d,.7)]
    if c=='x_salto': S+=[g('Fast_air_sweep_transition',en+.95,.9,v=.8),g('Fast_car_drive_by',en+sal-s,1.0,v=.7,hi=3000,pan=[-.6,.8])]
    if c=='lugar': S.append(a('Motocross_motorcycle_engine',en,d,.6,ini=1.2,v=.4,v1=.5,dist=.5,entra=.05,sale=.2))
S+=[a('Car_ignition',NOC+.08,.85,1.2,entra=.02,sale=.05,hi=4200),g('Metal_tank_gear_shift',SU,.9,hi=1800),g('Movie_trailer_epic_impact',SU,1.1,ini=.9),motor(SU+.02,1.4,.4,.8,1.1,dist=.45,sale=.4),a('Motocross_motorcycle_engine',SU,3.1,.8,ini=1.2,v=.42,v1=.5,dist=.6,entra=.02,sale=.3),
 g('Big_cinematic_impact',IM,1.3,ini=2.05),g('Drum_deep_impact',IM,1.2,v=.8,d=.8,sale=.4),motor(IM+.05,1.5,.45,.95,1.1,dist=.45,sale=.4),g('Cinematic_trailer_riser',IM-.03,.6,d=1.3,sale=.02),g('Cinematic_trailer_riser',LU-.02,.5,d=1.,sale=.02),g('Big_cinematic_impact',w('5a',2),1.,ini=2.05),g('Deep_air_woosh',w('6b'),.9,v=1.25)]+S1
guarda('subito',FINAL,dict(verde=IM,fin=CF,click=FINAL-1.2,huecos=[[NOC-.02,SU]]),V,TM,P,S,voz_lista=True); print('dura',FINAL)
