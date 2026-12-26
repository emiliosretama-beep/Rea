#!/usr/bin/env python3
"""Misma curva, otro mundo: al cambiar de clima el coche sigue en el mismo metro de la curva. arma_curva.py <W> <tomas>   (antes: corta_oficial.py)   -> guioncurva.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/curva.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.1: round(w(f,n)-a,3)
MU=dict(ver=('VERANO','TIERRA SECA','#12a150'),llu=('LLUVIA','EL MISMO SITIO','#1f6fff'),oto=('OTOÑO','HOJAS CAÍDAS','#ff8a00'),inv=('INVIERNO','TODO BLANCO','#1f6fff'),nev=('NEVANDO','NO PARA DE CAER','#5b6b86'),noc=('DE NOCHE','SOLO TUS FAROS','#6a35d9'),nll=('NOCHE','Y LLOVIENDO','#d9000d'))
DAT={}
for m in MU:
    for c in ('cur','det','alto'):
        k=f'c_{m}_{c}'; DAT[k]=d=json.load(open(f'{TT}/{k}.datos.json')); assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
def seg(k,m):   # segundo exacto de la toma en que el coche pasa por el metro m
    d=DAT[k]; i=next(i for i,x in enumerate(d) if x[0]>=m); return 0 if not i else (i-1+(m-d[i-1][0])/max(.01,d[i][0]-d[i-1][0]))/30
def met(k,s): d=DAT[k]; i=min(len(d)-2,int(s*30)); return d[i][0]+(d[i+1][0]-d[i][0])*(s*30-i)
CF=e('6b'); L=[]
def pase(cam,m0,cortes,fin_):   # un solo pase del coche; en cada corte cambia el mundo y se conserva el metro
    m=m0
    for j,(t,mu,x) in enumerate(cortes):
        k=f'c_{mu}_{cam}'; s=seg(k,m); L.append((round(t,3),k,round(s,3),x)); m=met(k,s+(cortes[j+1][0] if j+1<len(cortes) else fin_)-t)
g1=lambda q=.8,**k: dict(golpe=q,**k)
a4,v0=e('1a',4),e('2a')
pase('cur',459,[(0,'ver',{}),(a4,'llu',g1(tr='flash')),(a4+.42,'oto',g1()),(a4+.84,'inv',g1()),(a4+1.26,'nev',g1())],e('1a',10)); b=(v0-e('1a',10))/4
pase('alto',472.5,[(e('1a',10)+j*b,m,g1(tr='flash') if not j else g1()) for j,m in enumerate(('noc','nll','oto','inv'))],v0)
t=e('2a',1); pase('det',468,[(v0,'ver',g1(1.2,tr='franjas'))],t); pase('cur',461,[(t,'ver',g1())],e('2b'))
t=e('2b',5); pase('cur',462,[(e('2b'),'llu',g1(1.2,tr='flash'))],t); pase('det',484,[(t,'llu',g1())],e('3a'))
pase('alto',482,[(e('3a'),'oto',g1(1.2,tr='flash'))],e('3b')); t=e('3b',1)
pase('cur',473,[(e('3b'),'inv',g1(1.2,tr='flash'))],t); pase('det',478,[(t,'inv',g1())],e('3c'))
pase('cur',472,[(e('3c'),'nev',g1(1.2,tr='flash'))],e('4a')); t=e('4a',2)
pase('cur',468,[(e('4a'),'noc',g1(1.2,tr='flash'))],t); pase('det',476,[(t,'noc',g1())],e('4b'))
pase('cur',464,[(e('4b'),'nll',g1(1.2,tr='flash'))],e('5a')); t,u=e('5a',2),e('5a',4)
pase('det',472,[(e('5a'),'ver',g1(tr='latigo')),(t,'nev',g1(tr='flash'))],u); b=(e('5b')-u)/4
pase('alto',471,[(u+j*b,m,g1()) for j,m in enumerate(('ver','nev','ver','nev'))],e('5b'))
t=e('5b',7,.35); pase('cur',459,[(e('5b'),'nev',g1(1.2,tr='flash')),(t,'ver',g1())],e('5b',8)); pase('alto',477,[(e('5b',8),'nev',g1(1.6,tr='flash'))],e('6a'))
b=(CF-e('6a'))/7; pase('cur',474,[(e('6a')+j*b,m,g1(.7,**({'tr':'flash'} if not j else {}))) for j,m in enumerate(MU)],CF)
TM=[]; FL=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,3); la=len(DAT[c])/30; assert s+d<=la-.03,('NO ALCANZA',c,en,s,d,la); mu=c.split('_')[1]
    TM.append(T(en,c,[[0,s],[d,round(s+d,3)]],(1.0,1.0) if d<.6 else (1.0,1.03),luz={'inv':.85,'noc':1.25,'nll':1.35}.get(mu,.95),**x)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['6c']+TI['6c']['dur']+.12,3),e('6b',3)); FINAL=round(EN['6c']+TI['6c']['dur']+1.32,2); P[0]['dur']=round(w('6c')-CF-.12,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P.append(dict(en=round(w('6c')-.05,2),dur=round(FINAL-w('6c')+.05,2),tipo='comenta',a='COMENTA<br><em>TU CLIMA</em>',b='TE LEO ABAJO',y=500))
SEC=[('ver',v0),('llu',e('2b')),('oto',e('3a')),('inv',e('3b')),('nev',e('3c')),('noc',e('4a')),('nll',e('4b')),(None,e('5a'))]
for n,((m,a0),(_,a1)) in enumerate(zip(SEC,SEC[1:])):
    P+=[dict(en=a0,dur=round(a1-a0-.01,3),tipo='barra',a=n+1,de=7,y=285),dict(en=round(a0+.04,3),dur=round(a1-a0-.06,3),tipo='clase',a=MU[m][0],b=MU[m][1],color=MU[m][2],y=1420)]
P+=[dict(en=e('5b',1),dur=round(e('5b',8)-e('5b',1)-.02,3),tipo='clase',a='2:16.9',b='NEVANDO',color='#5b6b86',y=1200),dict(en=e('5b',7,.35),dur=round(e('5b',8)-e('5b',7,.35)-.02,3),tipo='clase',a='2:02.8',b='EN VERANO',color='#12a150',y=1430),
    dict(en=round(w('5b',8),3),dur=round(e('6a')-w('5b',8)-.02,3),tipo='cifra',a='+14',b='S',y=500,tam=360)]
Q=-900; SUB={'1a':[[0,'MIRA BIEN|*ESTA CURVA*'],[4,'LA VAS A VER'],[8,'*7 VECES*'],[10,'Y NUNCA|*IGUAL*',350]],'2a':[[0,'.',Q],[3,'EL COCHE|*AGARRA*',560]],'2b':[[0,'.',Q],[5,'Y YA|*RESBALA*',560]],'3c':[[0,'¿Y SI ENCIMA|*NIEVA?*',560]],'4b':[[0,'.',Q],[2,'.',Q]],
 '5a':[[0,'MISMO *COCHE*'],[2,'MISMO *TRAMO*'],[4,'¿CUÁNTO|*CAMBIA?*',350]],'5b':[[0,'*NEVANDO*'],[2,'*14 SEGUNDOS*|MÁS'],[8,'.',Q]],'6a':[[0,'¿EN CUÁL|*CORRERÍAS TÚ?*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for en,fi,c,s in FL:
    d=fi-en; _,mu,cam=c.split('_'); S+=[g('Drum_deep_impact',en+.01,.8 if d>.6 else .6,d=.6,sale=.3),g('Deep_air_woosh',en,.5 if d>.6 else .3,v=1.25)]
for a0,a1 in [(0,e('1a',10)),(e('1a',10),v0)]+[(x[1],y[1]) for x,y in zip(SEC,SEC[1:])]+[(e('5a'),e('5b')),(e('5b'),e('5b',8)),(e('5b',8),e('6a')),(e('6a'),CF)]:
    S.append(motor(a0,a1-a0,.9,.62,.85))
    mu=next((c.split('_')[1] for en,fi,c,s in FL if abs(en-a0)<.01),'ver'); S.append(nieve(a0,a1-a0,.8) if mu in ('inv','nev') else grava(a0+.05,max(.5,a1-a0-.05),.8))
S+=S1+[g('Big_cinematic_impact',w('5b',8),1.,ini=2.05),g('Cinematic_trailer_riser',w('5b',8)-.02,.7,d=1.2,sale=.02),g('Cinematic_trailer_riser',CF-.05,.6,d=1.4,sale=.02),g('Deep_air_woosh',w('6c'),.9,v=1.25)]
guarda('curva',FINAL,dict(verde=v0,fin=CF,click=P[1]['en']+P[1]['dur']-1.2),V,[*TM,F],P,S,voz_lista=True); print('dura',FINAL,len(TM),'cortes'); print([x[0] for x in FL])
