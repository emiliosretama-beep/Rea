#!/usr/bin/env python3
"""Reel 1, «Tu amigo frena 10 metros tarde»: dos frenadas en la misma curva. arma_tarde2.py <W> <tomas>   (antes: corta_oficial.py)   -> guiontarde2.json
Versión 2 (28/12, con las notas de Muse que Emilio mandó aplicar): mismas frases y tomas, con las pausas apretadas; no se acelera la voz."""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; fr=lambda x: round(round(x*30)/30,4)
TI=json.load(open(W+'/voz/tiempos.json')); E0=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/tarde2.json')) for i,t in b['f']}
# aire entre el final de una frase y el principio de la siguiente (en la v1 había de .65 a .9 s, y 1.9 para decidir)
AIRE={'1b':.30,'2a':1.10,'2b':.30,'2c':.52,'3a':.42,'3b':.36,'4a':1.50,'5a':.50,'5b':.30,'6a':.42,'6b':.36}; EN={}; q=0.
for f in E0: EN[f]=round(q+AIRE.get(f,0) if EN else E0[f],3); q=EN[f]+TI[f]['dur']
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: fr(w(f,n)-a); fin_=lambda f: EN[f]+TI[f]['dur']
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in ('t_llega','t_lado','t_cab','t_fija','t_det','b_fija','b_det','b_cab','b_sigue','dos')}
for k,d in DAT.items(): assert not d[-1][3],('golpe',k); assert k in('t_fija','t_det','dos') or not sum(x[4] for x in d),('salida',k)
en_m=lambda k,m: next(i for i,x in enumerate(DAT[k]) if x[0]>=m)/30; sale=lambda k: next(i for i,x in enumerate(DAT[k]) if x[4])/30; frena=lambda k,d=None: next(i for i,x in enumerate(DAT[k]) if x[2])/30
CP=fr(fin_('1b')+.02); TU=e('2a',0,.1); AQ=w('2a',2); FM=e('2b',0,.1); AM=e('3a',0,.12); PR=e('3b',0,.12); FU=w('4a'); PB=e('5a',0,.12); CI=e('6a',0,.1); LG=e('6b',0,.12); CLK=fr(fin_('6b')+.12); FINAL=fr(fin_('6b')+.5)
D1=fr(FU-(sale('t_det')-frena('t_det'))-.12); DQ=round(FU-D1,3)   # el amigo pisa el freno en pantalla y se sale justo en «¡Fuera!»
s_det=round(sale('t_det')-DQ,3); s_fre=round(frena('b_det')-(AQ-TU),3); s_man=round(en_m('b_fija',1217)-.05,3); fD=len(DAT['t_det'])/30; NP=e('5b',0,.1); s_dos=.95; s_fij=round(sale('t_fija')-.35,3)   # la toma de arriba empieza con los coches ya en cuadro; «Ninguna pasó» repite la salida desde fuera
L=[(0,'t_llega',0.,dict(golpe=.9)),(CP,'b_cab',en_m('b_cab',1204)-(TU-CP),dict(golpe=1.)),(TU,'b_det',max(0,s_fre),dict(golpe=1.2)),(FM,'b_fija',s_man,dict(golpe=1.)),
 (AM,'t_lado',.1,dict(tr='flash',golpe=1.3)),(PR,'t_cab',en_m('t_cab',1213)-(D1-PR),dict(golpe=1.)),(D1,'t_det',s_det,dict(golpe=1.3)),
 (PB,'dos',s_dos,dict(tr='flash',golpe=1.3,z=(1.0,1.12),c=(.45,.45))),(NP,'t_fija',s_fij,dict(golpe=1.2)),(CI,'b_sigue',0.,dict(golpe=1.2)),(LG,'b_sigue',LG-CI-.1,dict(tr='flash',golpe=1.7,osc=.22,z=(1.3,1.36),c=(.5,.0)))]
TM=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=round(fi-en,4); la=len(DAT[c])/30; s=max(0,round(s,3))
    if s+d>la-.02: print('AJUSTA',c,round(s,2),'->',round(la-.02-d,2)); s=round(la-.02-d,3); L[k]=(en,c,s,x)
    assert s>=0,(c,s,d,la); L[k]=(en,c,s,x); x=dict(x); TM.append(T(en,c,[[0,s],[d,round(s+d,3)]],x.pop('z',(1.0,1.03)),**x)); print(f'{en:6.2f} {c:8} desde {s:.2f} dura {d:.2f} de {la:.2f}')
P,S1,_=fin(LG,CLK,e('6b',1)); P[0]['dur']=round(FINAL-LG,3); S1=S1[:5]; P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',en=e('6b',0,.0),dur=round(FINAL-e('6b',0,.0),3))
marca=lambda a_,b_,t0,t1,y: P.append(dict(en=round(t0,3),dur=round(t1-t0-.03,3),tipo='marca',a=a_,b=b_,y=y)); clase=lambda a_,b_,co,t0,t1,y: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='clase',a=a_,b=b_,color=co,y=y))
marca('IZQUIERDA 3','150 KM/H',0.,CP,214); marca('BORN TO RALLY','IZQUIERDA 3',TU,LG,214)
P.append(dict(en=round(CP+.05,3),dur=round(TU-CP-.08,3),tipo='radio',a='COPILOTO',b='IZQUIERDA 3',y=370))
clase('TÚ','20 M ANTES','#12a150',AQ,AM-.05,1330); clase('TU AMIGO','10 M MÁS TARDE','#d9000d',w('3a',2),PR-.05,1330)
clase('PASA','A','#12a150',w('3b',0),D1-.04,1090); clase('SE SALE','B','#d9000d',w('3b',1),D1-.04,1370)
t2=fin_('3b')+.08; m2=(FU-.06-t2)/2; P+=[dict(en=round(t2,3),dur=round(m2-.02,3),tipo='cifra',a='2',b='',y=640,tam=300),dict(en=round(t2+m2,3),dur=round(m2-.02,3),tipo='cifra',a='1',b='',y=640,tam=300)]
q=CP   # velocímetro real de la toma, 10 veces por segundo
while q<TU-.05:
    s0=next(s for en,c,s,_ in L if en==CP); n=min(q+.1,TU); v=DAT['b_cab'][min(len(DAT['b_cab'])-1,int((s0+q-CP)*30))][1]; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(v),b='KM/H',tam=210,y=1340)); q=n
SUB={'1a':[[0,'TU AMIGO FRENA|*10 METROS*|TARDE',545]],'1b':[[0,'MIRA|LO QUE *PASA*']],'2a':[[0,'TÚ FRENAS|*AQUÍ*']],'2b':[[0,'FRENO|DE *MANO*']],'2c':[[0,'...Y|*PASAS*']],'3a':[[0,'TU AMIGO'],[2,'*10 METROS*|MÁS TARDE']],'3b':[[0,'¿PASA...'],[1,'O SE|*SALE?*']],'4a':[[0,'*¡FUERA!*']],'5a':[[0,'LO PROBAMOS|*336 VECES*']],'5b':[[0,'*NINGUNA*|PASÓ']],'6a':[[0,'*MÁNDASELO*'],[1,'YA SABE|*QUIÉN ES*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,y=505,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':0 if i=='1b' else .45 if i in('4a','2b','2c') else .3})) for i in EN]
chirr=lambda t,d,q_=.9: a('Chirrido_codigo',t,d,q_*.62,entra=.02,sale=.15,hi=5200)
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=fi-en; S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]
    if 'cab' in c: S.append(motor(en,d,.86,.98,.6,hi=2600))
    elif c in('t_llega','t_lado'): S+=[motor(en,d,.9,1.02,.9)]
    elif c=='b_det': S+=[motor(en,max(.1,AQ-en),.95,.98,.9),motor(AQ,max(.2,fi-AQ),.8,.55,.8),chirr(AQ+.02,fi-AQ,.7)]
    elif c=='b_fija': S+=[motor(en,.9,.55,.5,.8),motor(en+.9,d-.9,.55,.9,.95),chirr(en,1.25,1.),g('Fast_car_drive_by',en+en_m('b_fija',1253)-s,1.1,v=.8,hi=3200,pan=[-.7,.8])]
    elif c=='t_det': S+=[chirr(en,FU-en,1.1),motor(en,FU-en,.9,.55,.8),a('Dirt_debris_falling',FU,.9,1.1,sale=.3),grava(FU,.8,1.2)]
    elif c=='t_fija': S+=[grava(en,min(.7,d),1.),a('Motocross_motorcycle_engine',en,d,.3,ini=1.2,v=.36,v1=.34,dist=.4,entra=.05,sale=.2)]
    elif c=='dos': f0=en+frena('dos')-s; S+=[motor(en,max(.2,f0-en),.95,1.0,.8),chirr(f0-.25,1.5,.9),grava(f0+.8,.9,.9),motor(f0+1.2,max(.3,fi-f0-1.2),.6,.95,.8)]
    elif c=='b_sigue' and en==CI: S+=[motor(en,FINAL-en,.62,1.0,.9,dist=.3)]
S+=[g('Knocking_sub_bass',t2+j*m2/2,1.4,d=.25) for j in range(4)]+[g('Big_cinematic_impact',FU,1.2,ini=2.05),g('Movie_trailer_epic_impact',FU,1.,ini=.9),g('Cinematic_trailer_riser',D1-.02,.6,d=1.2,sale=.02),g('Big_cinematic_impact',w('5b'),.9,ini=2.05),g('Cinematic_trailer_riser',LG-.03,.5,d=1.,sale=.02)]+S1
guarda('tarde2',FINAL,dict(verde=TU,fin=LG,click=CLK,entra=1.2,clara=1,huecos=[[CP+.02,TU-.02],[t2-.02,D1]]),V,TM,P,S,copiloto=[dict(ks=['L3'],en=round(CP+.1,3))],voz_lista=True); print('dura',FINAL,'| sale en',round(FU,2),'decide',round(t2,2),'a',round(t2+2*m2,2))
