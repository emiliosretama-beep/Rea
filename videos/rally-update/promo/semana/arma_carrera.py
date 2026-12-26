#!/usr/bin/env python3
"""Carrera con ventaja: cada toma va anclada a la voz; los rebases y la meta caen en su frase. arma_carrera.py <W> <tomas>   (antes: corta_oficial.py)   -> guioncarrera.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/carrera.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3); CF=e('5c'); D=lambda k: json.load(open(f'{TT}/{k}.datos.json'))
ya=w('1b',2); x=e('3a'); b=(e('3b')-x)/3; g1=lambda q=.8,**k: dict(golpe=q,**k); PAR=e('1a',8,.12)
L=[(0,'h2',.35,{}),(e('1a',2),'h1',.3,g1(1.,tr='flash')),(PAR,'par',0,g1(1.,tr='franjas')),(round(ya-.03,3),'s_lino',.02,g1(1.6,tr='flash')),(e('2b'),'s_r2',.05,g1()),(e('2c'),'s_col',.05,g1()),(e('2d'),'s_r1a',.05,g1()),(e('2d',4,.12),'s_r1b',.0,g1(1.2,tr='flash')),
 (x,'p1',.1,g1(1.,tr='latigo')),(round(x+b,3),'p2',.1,g1()),(round(x+2*b,3),'p3',.1,g1()),(e('3b'),'r_a',.1,g1()),(e('3b',5,.12),'r_b',.0,g1(1.2,tr='flash')),(e('4a'),'f1',.05,g1(1.2,tr='franjas')),(e('4b'),'f2',.1,g1(1.,tr='flash')),
 (round(w('4c')-.04,3),'m1',.45,g1(1.6,tr='flash')),(e('5a'),'t1',.2,g1()),(e('5a',4),'t2',.1,g1(tr='latigo')),(e('5b'),'g1',.1,g1(tr='flash'))]
TM=[]; FL=[]
for k,(en,c,s,o) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,3); la=len(D(c))/30
    if s+d>la-.03: s2=round(la-.03-d,3); print('ajusta',c,s,'->',s2,'dura',d); assert s2>=-.001,('NO ALCANZA',c,d,la); s=max(0,s2)
    TM.append(T(en,c,[[0,s],[d,round(s+d,3)]],(1.0,1.04) if c!='par' else (1.0,1.06),luz=1.25 if c[:2]=='s_' else .95,**o)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['5c']+TI['5c']['dur']-.75,3),e('5c',3)); FINAL=round(EN['5c']+TI['5c']['dur']+1.1,2); F['t'][-1][0]=round(FINAL-CF,2); P[0]['dur']=round(FINAL-CF,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',dur=round(FINAL-P[1]['en'],2))
# cinco segundos para elegir
c0=round(ya-5.02,3)
P.append(dict(en=round(w('1b')-.05,3),dur=round(ya-w('1b')-.0,3),tipo='frase',a='ELIGE *UNO*',y=300,tam=190))
for i in range(5): P.append(dict(en=round(c0+i,3),dur=.97,tipo='cifra',a=str(5-i),b='',y=1400,tam=300))
P.append(dict(en=round(ya,3),dur=round(w('2a')-ya-.08,3),tipo='frase',a='*¡YA!*',y=700,tam=300))
V0=dict(lino=17,r2=8,coloso=3,r1=0); cl=lambda en,fi,a,b,c,y=1400: P.append(dict(en=round(en,3),dur=round(fi-en,3),tipo='clase',a=a,b=b,color=c,y=y))
cl(e('2a',1),e('2b')-.02,'LINO','SALE PRIMERO','#1f6fff'); cl(e('2b',3),e('2c')-.02,'NOPAL','9 SEGUNDOS DESPUÉS','#12a150'); cl(e('2c',1),e('2d')-.02,'COLOSO','5 SEGUNDOS DESPUÉS','#ff8a00'); cl(e('2d',4),e('3a')-.02,'TITÁN','EL MÁS RÁPIDO · SALE ÚLTIMO','#d9000d')
for en,fi,c,s in FL:   # metros reales que le faltan al Titán para alcanzar al líder
    if c in ('p1','p2','p3'):
        q=en; d=D(c)
        while q<fi-.02: n=min(fi,q+.1); z={r[0]:r[5] for r in d[min(len(d)-1,int((s+q-en)*30))]}; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a='−'+str(round(max(z.values())-z['r1'])),b='M',tam=230,y=1330)); q=n
P+=[dict(en=round(w('4c',1),3),dur=round(e('5a')-w('4c',1)-.02,3),tipo='cifra',a='0.03',b='S',y=1330,tam=300),
    dict(en=e('5a',4),dur=round(e('5b')-e('5a',4)-.02,3),tipo='tabla',u='s',filas=[['TITÁN','97.9'],['COLOSO','100.8'],['NOPAL','105.6'],['LINO','114.6']],y=1180),
    dict(en=e('5b',1),dur=round(CF-e('5b',1)-.02,3),tipo='comenta',a='¿A CUÁL<br><em>LE IBAS?</em>',b='DÍMELO ABAJO',y=520)]
Q=-900; SUB={'1a':[[0,'4 *COCHES*'],[2,'MÁS *RÁPIDO*'],[5,'SALE MÁS|*TARDE*'],[8,'¿QUIÉN|*GANA?*',330]],'3a':[[0,'MIRA CÓMO|SE LOS *COME*']],'3b':[[0,'CAZA AL|*COLOSO*'],[5,'*¡Y LO PASA!*']],'4a':[[0,'*ÚLTIMA* RECTA',330],[2,'EL COLOSO|*CORRE MÁS*',330],[6,'*¡SE LO DEVUELVE!*',330]],
 '4b':[[0,'EL LINO|*AGUANTA...*',400],[3,'EL *NOPAL* SE LE|ECHA ENCIMA',400]],'4c':[[0,'*¡NOPAL!*',480],[1,'3 *CENTÉSIMAS*',480]],'5a':[[0,'¿Y EL *TITÁN?*'],[3,'*ÚLTIMO*'],[4,'SIN DAR *VENTAJA*...'],[7,'GANABA POR|CASI *3 SEGUNDOS*']],'5b':[[0,'*¿ACERTASTE?*'],[1,'.',Q]]}
V=[dict(id=i,en=EN[i],di=HI[i],max=12,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.25})) for i in EN]
MO={'s_lino':(.35,.7),'s_r2':(.35,.75),'s_col':(.35,.7),'s_r1b':(.4,.95),'s_r1a':(.3,.36),'par':(.3,.32)}
for en,fi,c,s in FL:
    d=fi-en; v0,v1=MO.get(c,(.85,1.0)); S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.45,v=1.25)]
    if c in ('m1','t1'): S.append(motor(en,d,.42,.34,.6))
    else: S.append(motor(en,d,v0,v1,.5 if c=='par' else .9,s='Motocross_motorcycle_engine' if c=='s_col' else 'Racing_motorcycle_speeding_up',ini=3.2 if c=='s_col' else 1.6))
    if c in ('s_lino','s_r2','s_col'): S.append(g('Fast_car_drive_by',en+.3,.9,v=.8,hi=3200,pan=[-.7,.8]))
S+=[g('Knocking_sub_bass',c0+i,1.7,d=.3) for i in range(5)]+[g('Metal_tank_gear_shift',c0+i,.5,hi=1800) for i in range(5)]
S+=S1+[g('Big_cinematic_impact',ya,1.,ini=2.05),g('Cinematic_trailer_riser',ya-.05,.6,d=1.6,sale=.02),g('Cinematic_trailer_riser',w('4c')-.02,.9,d=2.2,sale=.02),g('Big_cinematic_impact',w('4c'),1.1,ini=2.05),a('Huge_crowd_cheering_victory',w('4c')+.1,3.2,.6,ini=.9,entra=.1,sale=1.2),g('Drum_deep_impact',w('5a',3),1.1,v=.8,d=.7,sale=.4)]
guarda('carrera',FINAL,dict(verde=round(ya,3),fin=CF,click=round(EN['5c']+TI['5c']['dur']-.75,3),huecos=[[c0,round(ya,3)]]),V,[*TM,F],P,S,voz_lista=True); print('dura',FINAL,[(z[2],z[0]) for z in FL])
