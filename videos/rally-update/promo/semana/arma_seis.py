#!/usr/bin/env python3
"""Carrera de seis, cinematográfica. Cada frase aprobada se coloca donde pasa la acción (segundo real de carrera -> segundo del video). arma_seis.py <W> <tomas>   (antes: corta_oficial.py)   -> guionseis.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; TI=json.load(open(W+'/voz/tiempos.json')); HI={i:t for b in json.load(open(H+'/seis.json')) for i,t in b['f']}
EN={'1a':.05,'1b':6.55,'1c':14.40,'2a':16.05,'2b':19.72,'3a':27.6,'3b':36.35,'4a':48.35,'4b':53.45,'4c':55.85,'4d':59.6,'5a':63.85,'5b':69.05,'5b2':72.6,'5c':74.1,'6a':77.15,'6b':79.85,'6c':82.95}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; LIS={m[0]:float(m[1]) for m in __import__('re').findall(r'^(\w+):X?\(?\{t0:([-\d.]+)',open(H+'/lista_seis.cjs').read(),8)}
D=lambda k: json.load(open(f'{TT}/{k}.datos.json')); g1=lambda q=.8,**k: dict(golpe=q,**k); CF=82.9
L=[(0,'o2',.5,{}),(1.3,'morro',.3,g1(1.,tr='flash')),(3.62,'np1',.9,g1(1.)),(6.45,'par6',0,g1(1.,tr='franjas')),(14.40,'s1',.05,g1(1.6,tr='flash')),(15.7,'s2',.3,g1()),(16.55,'s3',.35,g1()),(17.35,'esp',.3,g1(.6)),(19.5,'cab0',.2,g1(.5)),
 (24.5,'c153',.75,g1(tr='latigo')),(27.3,'rued1',.6,g1()),(29.6,'c507',.88,g1()),(32.0,'c622',.0,g1(tr='latigo')),(34.0,'cab622',2.5,g1()),(36.1,'n1',1.0,g1(1.,tr='franjas')),(39.0,'n2',.6,g1()),(42.0,'dron9',.3,g1(tr='latigo')),(44.8,'rueda',.6,g1()),(46.8,'c1130',1.42,g1()),
 (49.0,'o1cab',.3,g1(1.,tr='flash')),(50.3,'o1',.8,g1()),(52.2,'o2',.1,g1(tr='latigo')),(55.5,'o3',.05,g1()),(57.9,'tele',1.0,g1()),(60.2,'o4cab',.2,g1()),(61.4,'o4',.8,g1()),(63.4,'np1',.5,g1(1.,tr='franjas')),(66.6,'f_rue',.3,g1()),(69.2,'f_cab',2.9,g1()),(71.3,'f_dron',1.6,g1(tr='latigo')),(72.7,'f_fr',.4,g1()),
 (75.45,'meta',.3,g1(1.6,tr='flash')),(78.65,'gana',0,g1()),(81.9,'f_dron',.1,g1())]
TM=[]; FL=[]
fr=lambda x: round(round(x*30)/30,4)   # cortes y tomas al cuadro exacto: así el render no mezcla dos cuadros
L=[(fr(en),c,fr(s),o) for en,c,s,o in L]; CF=fr(CF)
for k,(en,c,s,o) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,4); la=len(D(c))/30
    if s+d>la-.03: s2=fr(la-.034-d); print('ajusta',c,s,'->',s2,'dura',d); assert s2>=-.02,('NO ALCANZA',c,d,la); s=max(0,s2)
    lz={'s1':1.45,'s2':1.45,'s3':1.45,'esp':1.45,'c153':1.15,'n2':1.25,'c1130':1.15,'o3':1.12}.get(c,.97)
    TM.append(T(en,c,[[0,s],[d,round(s+d,4)]],(1.0,1.0) if 'cab' in c else (1.0,1.04),luz=lz,obt=.35,**o)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['6c']+TI['6c']['dur']-.7,3),round(w('6c',3)-.08,3)); FINAL=round(EN['6c']+TI['6c']['dur']+1.2,2); F['t'][-1][0]=round(FINAL-CF,2); P[0]['dur']=round(FINAL-CF,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',dur=round(FINAL-P[1]['en'],2))
YA=w('1c'); c0=round(YA-5.02,3)
P.append(dict(en=round(w('1b',2)-.05,3),dur=round(YA-w('1b',2),3),tipo='frase',a='ELIGE *UNO*',y=262,tam=140))
for i in range(5): P.append(dict(en=round(c0+i,3),dur=.97,tipo='cifra',a=str(5-i),b='',y=1440,tam=300))
P.append(dict(en=round(YA,3),dur=.8,tipo='frase',a='*¡YA!*',y=700,tam=300))
R=[('COYOTE','#6a35d9',w('4a',5)),('COLOSO','#ff8a00',w('4b',2)),('FIERA','#ff6a1a',w('4c',2)),('LINO','#1f6fff',w('4d',5)),('NOPAL','#12a150',w('5c'))]
CA=[53.4,55.8,59.5,63.4,75.4]
for n,(nom,c,t) in enumerate(R):   # contador de rebases
    P+=[dict(en=round(t,3),dur=round((R[n+1][2] if n<4 else 78.6)-t-.02,3),tipo='barra',a=n+1,de=5,y=285),dict(en=round(t,3),dur=round(min(CA[n],t+1.5)-t,3),tipo='clase',a=nom,b="REBASADO",color=c,y=1430)]
q=69.05   # metros reales que faltan para la meta
while q<w('5c')-.06:
    en,fi,c,s=next(z for z in reversed(FL) if z[0]<=q+1e-3); n=min(q+.1,fi); z={r[0]:r[5] for r in D(c)[min(len(D(c))-1,int((s+q-en)*30))]}; v=2261.8-z['r1']
    if v>0: P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(round(v)),b='M',tam=230,y=1400))
    q=n
P+=[dict(en=round(w('6a'),3),dur=round(78.62-w('6a'),3),tipo='cifra',a='0.13',b='S',y=1400,tam=290),dict(en=round(w('6b',5),3),dur=round(CF-w('6b',5)-.02,3),tipo='comenta',a='¿A QUIÉN<br><em>LE IBAS?</em>',b='DÍMELO ABAJO',y=520)]
Q=-900; SUB={'1a':[[0,'*6 COCHES*'],[2,'EL *TITÁN*|SALE ÚLTIMO'],[7,'*14 SEGUNDOS*|DESPUÉS']],'1b':[[0,'¿PUEDE|*GANAR?*',1400],[2,'.',Q]],'2a':[[0,'SE VAN|*TODOS*'],[3,'Y ÉL SIGUE|*PARADO*']],'2b':[[0,'AHORA.',420],[1,'*¡A FONDO!*',420]],'3a':[[0,'NO SE VE|A *NADIE*'],[6,'SOLO *CURVAS*']],'3b':[[0,'Y ARRIBA...'],[2,'EL *NOPAL*|SE LOS COME']],
 '4a':[[0,'MIRA *AHÍ*',420],[3,'.',Q],[5,'*1*',560]],'4b':[[0,'.',Q],[2,'*2*',560]],'4c':[[0,'.',Q],[2,'*3*',560]],'4d':[[0,'EL LINO,|QUE SALIÓ *1.º*',540],[5,'*4*',560]],'5a':[[0,'SOLO QUEDA|EL *NOPAL*',540],[4,'Y SE ACABA|LA *PISTA*',540]],'5c':[[0,'*¡LO TIENE!*',500],[2,'DEL *ÚLTIMO*|AL *PRIMERO*',560]],'6a':[[0,'POR *13*|CENTÉSIMAS',560]],'6b':[[0,'¿A QUIÉN|LE *IBAS* TÚ?'],[5,'.',Q]]}
V=[dict(id=i,en=EN[i],di=HI[i],max=12,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.45})) for i in HI]
MO={'s1':(.35,.7),'s2':(.45,.75),'s3':(.4,.75),'esp':(.26,.3),'par6':(.28,.3)}
for en,fi,c,s in FL:
    d=fi-en; S+=[g('Drum_deep_impact',en+.01,.7,d=.6,sale=.3),g('Deep_air_woosh',en,.4,v=1.25)]
    if c=='meta': S.append(motor(en,d,.4,.33,.55))
    elif c=='gana': S.append(motor(en,d,.6,.45,.6))
    elif c=='cab0': S+=[motor(en,.7,.3,.34,.6,hi=2600),motor(en+.7,2.2,.42,.95,1.,hi=3000),motor(en+2.9,d-2.9,.6,1.,1.,hi=3000)]
    elif 'cab' in c: S.append(motor(en,d,.72,1.0,1.,hi=2800))
    else: v=MO.get(c,(.82,1.0)); S.append(motor(en,d,*v,.45 if c in ('par6','esp') else .9))
    if c in ('s1','s2','s3','c153','c622','tele'): S.append(g('Fast_car_drive_by',en+(1.0 if c=='tele' else .2),1.,v=.8,hi=3200,pan=[-.7,.8]))
S+=[g('Knocking_sub_bass',c0+i,1.7,d=.3) for i in range(5)]+[g('Metal_tank_gear_shift',c0+i,.5,hi=1800) for i in range(5)]+[g('Knocking_sub_bass',17.5+i*.62,1.3,d=.3) for i in range(4)]
for *_,t in R: S+=[g('Big_cinematic_impact',t,.9,ini=2.05),g('Fast_car_drive_by',t-.35,1.,v=.9,hi=3200,pan=[.7,-.8])]
S+=S1+[g('Big_cinematic_impact',YA,1.,ini=2.05),g('Cinematic_trailer_riser',w('5c')-.02,.9,d=2.4,sale=.02),a('Huge_crowd_cheering_victory',75.4,3.6,.6,ini=.9,entra=.1,sale=1.4)]
G0=round(w('2b',1),3); guarda('seis',FINAL,dict(verde=G0,fin=CF,click=round(EN['6c']+TI['6c']['dur']-.7,3),huecos=[[c0,round(YA,3)],[19.45,G0]]),V,[*TM,F],P,S,voz_lista=True,calma=True); print('dura',FINAL,len(TM),'cortes')
