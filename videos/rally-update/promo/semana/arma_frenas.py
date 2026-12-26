#!/usr/bin/env python3
"""¿Frenas o le pisas?: en cabina el copiloto canta, 2 s para decidir (sin música, solo tic-tac) y luego la respuesta. arma_frenas.py <W> <tomas>   (antes: corta_oficial.py y hueco_copiloto.py)   -> guionfrenas.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); RO={r['r']:r for r in json.load(open(W+'/voz/rondas.json'))}; HI={i:t for b in json.load(open(H+'/frenas.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3)
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in ('f_a_cab','f_b_cab','f_c_cab','f_a_det','f_b_det','f_c_det','f_a_fija','f_b_fija','f_c_fija')}
for k,d in DAT.items(): assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
CF=e('5b',0,.1); ra,rb,rc=RO['a'],RO['b'],RO['c']
def seg(k,m): return next(i for i,x in enumerate(DAT[k]) if x[0]>=m)/30   # segundo de la toma en que pasa por el metro m
freno=next(i for i,x in enumerate(DAT['f_b_cab']) if x[0]>1500 and x[1]<152)/30
a0,b0,c0=e('2a',0,.12),e('3a',0,.12),e('4a',0,.12)
sa,sb,sc=seg('f_a_cab',1220)-(ra['res']-a0),freno-(rb['res']-b0),seg('f_c_cab',1448)-(rc['res']-c0)   # la decisión acaba justo al llegar a la curva
L=[(0,'f_c_fija',.95,dict(golpe=1.)),(e('1a',2),'f_b_cab',4.6,{}),(e('1a',6),'f_a_cab',5.4,dict(golpe=.7)),(e('1a',10),'f_b_det',1.0,dict(golpe=1.1)),(e('1a',11),'f_a_det',.6,dict(golpe=1.1)),
 (e('1b',0,.1),'f_b_fija',.75,dict(tr='flash',golpe=1.2)),(e('1b',8),'f_a_fija',.4,dict(golpe=.9)),
 (a0,'f_a_cab',sa,dict(tr='franjas',osc=.4)),(round(ra['res']+.75,3),'f_a_det',.9,dict(golpe=1.1)),(e('2b',7),'f_a_fija',.75,dict(golpe=.9)),
 (b0,'f_b_cab',sb,dict(tr='franjas',osc=.4)),(round(rb['res']+.3,3),'f_b_det',1.0,dict(golpe=1.1)),(xf:=round(rb['res']+3.25,3),'f_b_fija',1.38,dict(golpe=.9)),
 (c0,'f_c_cab',sc,dict(tr='franjas',osc=.4)),(round(rc['res']+.8,3),'f_c_fija',.3,dict(golpe=.8)),(e('4c'),'f_c_det',.2,dict(tr='flash',golpe=1.6)),(e('4c',4),'f_c_fija',.75,dict(golpe=1.)),(e('4c',7),'f_c_det',1.8,dict(golpe=.9)),
 (e('5a',0,.1),'f_a_det',.3,dict(tr='latigo'))]
TM=[]; FL=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,3); la=len(DAT[c])/30
    if s+d>la-.03: s2=round(la-.03-d,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(en,2),'dura',d,round(s,2),'->',s2); s=s2
    assert s>=0,(c,en,s); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],(1.0,1.03) if 'cab' in c else (1.0,1.06),luz=.95 if '_c_' not in c else .7,**x)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['5c']+TI['5c']['dur']+.12,3),e('5b',3)); FINAL=round(EN['5c']+TI['5c']['dur']+1.32,2); P[0]['dur']=round(w('5c')-CF-.12,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P.append(dict(en=round(w('5c')-.05,2),dur=round(FINAL-w('5c')+.05,2),tipo='comenta',a='¿CUÁNTAS<br><em>DE 3?</em>',b='0 · 1 · 2 · 3',y=500))
P+=[dict(en=round(w('1b',2),3),dur=round(w('1b',8)-w('1b',2)-.05,3),tipo='escala',n=[1],y=1330),dict(en=round(w('1b',8),3),dur=round(a0-w('1b',8)-.05,3),tipo='escala',n=[6],y=1330)]
for n,(r,t0,txt) in enumerate(((ra,a0,'IZQUIERDA 6'),(rb,b0,'DERECHA 3 LARGA'),(rc,c0,'¡OJO! IZQ. 6 HIELO'))):
    P+=[dict(en=round(t0+.15,3),dur=round(r['copi']-t0-.2,3),tipo='paso',a=str(n+1),b='DE 3',y=1290),dict(en=r['copi'],dur=round(r['res']-r['copi']-.02,3),tipo='radio',a='COPILOTO',b=txt,y=370),
        dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿FRENAS?',b='AL FRENO',color='#d9000d',y=1130),dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿LE PISAS?',b='A FONDO',color='#12a150',y=1390),
        dict(en=r['fin'],dur=.98,tipo='cifra',a='2',b='',y=690,tam=300),dict(en=round(r['fin']+1,3),dur=.98,tipo='cifra',a='1',b='',y=690,tam=300)]
cl=lambda a,b,co,t0,t1: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='clase',a=a,b=b,color=co,y=440))
cl('¡LE PISAS!','A FONDO','#12a150',ra['res'],w('2b',2)-.03); cl('¡FRENAS!','','#d9000d',rb['res'],w('3b',1)-.03)
for r,fr in ((ra,'2b'),(rb,'3b'),(rc,'4c')):   # velocímetro real de la toma, 10 veces por segundo
    q=r['res'] if fr!='4c' else e('4c'); hasta=min(EN[fr]+TI[fr]['dur'],xf if fr=='3b' else 99)   # al cambiar de cámara la toma repite la frenada: sin velocímetro
    while q<hasta-.05:
        en,fi,c,s=next(z for z in reversed(FL) if z[0]<=q+1e-3); n=min(q+.1,fi,hasta); v=DAT[c][min(len(DAT[c])-1,int((s+q-en)*30))][1]; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(v),b='KM/H',tam=210,y=1340)); q=n
SUB={'1a':[[0,'TU *COPILOTO*'],[2,'CANTA LA|*CURVA*'],[6,'TIENES|*2 SEGUNDOS*'],[10,'*¿FRENAS...*'],[11,'O LE|*PISAS?*']],'1b':[[0,'UNA *PISTA*'],[2,'EL *1*|LA MÁS CERRADA'],[8,'EL *6*|LA MÁS ABIERTA']],'2b':[[0,'.',-900],[2,'CASI *170*'],[7,'Y NI ROZAS|EL *FRENO*']],'3b':[[0,'.',-900],[1,'Y *FUERTE*'],[3,'DE *160*...'],[6,'A *60*']],'3c':[[0,'SI NO...'],[2,'TE VAS|AL *CAMPO*']],'4a':[[0,'Y LA|*TERCERA*'],[3,'TIENE|*TRAMPA*']],'4b':[[0,'*HIELO*'],[1,'FRENAS,|*¿NO?*']],'4c':[[0,'*¡PUES NO!*'],[2,'A *FONDO*'],[4,'CASI *150*'],[7,'SOBRE|*HIELO*']],'5a':[[0,'¿CUÁNTAS|HABÉIS *ACERTADO?*'],[3,'SED|*SINCEROS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for en,fi,c,s in FL:
    d=fi-en; S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]
    if c=='f_b_cab' and en==b0: S+=[motor(en,rb['res']-en,.85,.95,.6,hi=2600),motor(rb['res'],fi-rb['res'],.9,.6,.8,hi=2600)]
    elif 'cab' in c: S.append(motor(en,d,.82,.95,.6,hi=2600))
    elif c=='f_b_det' or c=='f_b_fija': S+=[motor(en,d,.7,.48,.85),grava(en+.05,max(.5,d-.05),1.1)]
    else: S+=[motor(en,d,.88,1.0,.9),nieve(en,d,.8) if '_c_' in c else grava(en+.05,max(.5,d-.05),.7)]
    if 'fija' in c: S.append(g('Fast_car_drive_by',en+max(.2,1.66-s),1.1,v=.8,hi=3200,pan=[-.7,.8]))
for r in (ra,rb,rc): S+=[g('Knocking_sub_bass',r['fin']+j*.5,1.5,d=.25) for j in range(4)]+[g('Big_cinematic_impact',r['res'],.75,ini=2.05)]
S+=S1+[g('Cinematic_trailer_riser',e('4c')-.02,.7,d=1.2,sale=.02),g('Big_cinematic_impact',e('4c'),1.,ini=2.05),g('Cinematic_trailer_riser',CF-.05,.6,d=1.4,sale=.02),g('Deep_air_woosh',w('5c'),.9,v=1.25)]
C=[dict(ks=r['ks'],en=r['copi']) for r in (ra,rb,rc)]
guarda('frenas',FINAL,dict(verde=e('1b',0,.1),fin=CF,click=P[1]['en']+P[1]['dur']-1.2,huecos=[[r['copi']-.05,r['res']] for r in (ra,rb,rc)]+[[EN['4b'],e('4c')]]),V,[*TM,F],P,S,copiloto=C,voz_lista=True); print('dura',FINAL)
