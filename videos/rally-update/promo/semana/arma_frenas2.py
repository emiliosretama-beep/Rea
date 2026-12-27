#!/usr/bin/env python3
"""¿Frenas o le pisas? 2: las tres curvas son un «seis» y la tercera es la primera con lluvia. arma_frenas2.py <W> <tomas>   (antes: corta_oficial.py y hueco_copiloto.py)   -> guionfrenas2.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); RO={r['r']:r for r in json.load(open(W+'/voz/rondas.json'))}; HI={i:t for b in json.load(open(H+'/frenas2.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3)
DAT={f'f_{r}_{v}':json.load(open(f'{TT}/f_{r}_{v}.datos.json')) for r in 'abc' for v in ('cab','det','fija')}
for k,d in DAT.items(): assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
CF=e('5b',0,.1); ra,rb,rc=RO['a'],RO['b'],RO['c']
def seg(k,m): return next(i for i,x in enumerate(DAT[k]) if x[0]>=m)/30

a0,b0,c0=e('2a',0,.12),e('3a',0,.12),e('4a',0,.12)
bc=next(i for i,x in enumerate(DAT['f_b_cab']) if x[0]>2385 and x[1]<170)/30; cc=next(i for i,x in enumerate(DAT['f_c_cab']) if x[0]>1990 and x[1]<149)/30
sa,sb,sc=seg('f_a_cab',1995)-(ra['res']-a0),bc-(rb['res']-b0),cc-(rc['res']-c0)   # la decisión acaba justo al llegar a la curva
L=[(0,'f_b_fija',.95,dict(golpe=1.)),(e('1a',2),'f_a_cab',.25,{}),(e('1a',4),'f_a_fija',.35,dict(golpe=.9)),(e('1a',9),'f_b_det',.2,dict(golpe=1.1)),(e('1a',10),'f_a_det',.6,dict(golpe=1.1)),
 (e('1b',0,.1),'f_b_cab',2.3,dict(tr='flash',golpe=1.2)),(e('1b',6),'f_a_det',1.2,dict(golpe=.9)),
 (a0,'f_a_cab',sa,dict(tr='franjas',osc=.4)),(e('2b',2),'f_a_det',.55,dict(golpe=1.1)),(e('2b',4),'f_a_fija',.75,dict(golpe=.9)),
 (b0,'f_b_cab',sb,dict(tr='franjas',osc=.4)),(e('3b',1),'f_b_fija',0.,dict(golpe=1.1)),(e('3c',0,.1),'f_b_det',1.05,dict(golpe=.9)),
 (c0,'f_c_cab',sc,dict(tr='franjas',osc=.4)),(e('4b',1),'f_c_fija',.1,dict(golpe=.9)),(e('4c'),'f_a_fija',.75,dict(tr='flash',golpe=1.2)),(e('4c',2),'f_c_fija',1.15,dict(tr='flash',golpe=1.4)),(e('4c',4),'f_c_det',.8,dict(golpe=.9)),
 (e('5a',0,.1),'f_a_det',.3,dict(tr='latigo'))]
TM=[]; FL=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,3); la=len(DAT[c])/30
    if s+d>la-.03: s2=round(la-.03-d,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(en,2),'dura',d,round(s,2),'->',s2); s=s2
    assert s>=0,(c,en,s); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],(1.0,1.03) if 'cab' in c else (1.0,1.06),luz=.95 if '_c_' not in c else 1.12,**x)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['5c']+TI['5c']['dur']+.12,3),e('5b',3)); FINAL=round(EN['5c']+TI['5c']['dur']+1.32,2); P[0]['dur']=round(w('5c')-CF-.12,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P.append(dict(en=round(w('5c')-.05,2),dur=round(FINAL-w('5c')+.05,2),tipo='comenta',a='¿CUÁNTAS<br><em>DE 3?</em>',b='0 · 1 · 2 · 3',y=500))
P+=[dict(en=0.,dur=round(CF-.05,3),tipo='marca',a='BORN TO RALLY',b='PARTE 2',y=214),dict(en=round(w('1b'),3),dur=round(a0-w('1b')-.05,3),tipo='escala',n=[6],y=1330)]
for n,(r,t0,txt) in enumerate(((ra,a0,'DERECHA 6'),(rb,b0,'IZQUIERDA 6'),(rc,c0,'DERECHA 6'))):
    P+=[dict(en=round(t0+.15,3),dur=round(r['copi']-t0-.2,3),tipo='paso',a=str(n+1),b='DE 3',y=1290),dict(en=r['copi'],dur=round(r['res']-r['copi']-.02,3),tipo='radio',a='COPILOTO',b=txt,y=385),
        dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿FRENAS?',b='AL FRENO',color='#d9000d',y=1130),dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿LE PISAS?',b='A FONDO',color='#12a150',y=1390),
        dict(en=r['fin'],dur=.98,tipo='cifra',a='2',b='',y=690,tam=300),dict(en=round(r['fin']+1,3),dur=.98,tipo='cifra',a='1',b='',y=690,tam=300)]
cl=lambda a,b,co,t0,t1: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='clase',a=a,b=b,color=co,y=440))
cl('¡LE PISAS!','A FONDO','#12a150',ra['res'],w('2b',2)-.03); cl('¡FRENAS!','','#d9000d',rb['res'],w('3b',1)-.03); cl('¡FRENAS!','','#d9000d',rc['res'],w('4b',1)-.03)
for q,hasta in ((ra['res'],EN['2b']+TI['2b']['dur']),(rb['res'],EN['3b']+TI['3b']['dur']),(rc['res'],e('4b',1))):   # velocímetro real de la toma, 10 veces por segundo
    while q<hasta-.05:
        en,fi,c,s=next(z for z in reversed(FL) if z[0]<=q+1e-3); n=min(q+.1,fi,hasta); v=DAT[c][min(len(DAT[c])-1,int((s+q-en)*30))][1]; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(v),b='KM/H',tam=210,y=1340)); q=n
SUB={'1a':[[0,'SEGUNDA|*PARTE*'],[2,'Y *HOY*'],[4,'LAS TRES|SON UN *6*'],[9,'*¿FRENAS...*'],[10,'O LE|*PISAS?*']],'1b':[[0,'EL *6* ES|LA MÁS ABIERTA'],[6,'PARECE *FÁCIL,*|¿NO?']],'2b':[[0,'.',-900],[2,'A *FONDO*'],[4,'A MÁS|DE *150*']],'3b':[[0,'.',-900],[1,'DE *175*...'],[6,'A *114*']],'3c':[[0,'NO TODOS|LOS *6*'],[4,'SON *IGUALES*']],'4a':[[0,'Y LA|*TERCERA*'],[3,'ES LA|*PRIMERA*'],[6,'*OTRA VEZ*']],'4b':[[0,'.',-900],[1,'¿NO HAS VISTO|LA *LLUVIA?*']],'4c':[[0,'MISMA *CURVA*'],[2,'MISMO *COCHE*'],[4,'Y A *FONDO...*'],[7,'*TE SALES*']],'5a':[[0,'¿CUÁNTAS|HABÉIS *ACERTADO?*'],[3,'SED|*SINCEROS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for en,fi,c,s in FL:
    d=fi-en; S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]
    if c=='f_b_cab' and en==b0: S+=[motor(en,rb['res']-en,.85,.95,.6,hi=2600),motor(rb['res'],fi-rb['res'],.9,.6,.8,hi=2600)]
    elif c=='f_c_cab': S+=[motor(en,rc['res']-en,.82,.92,.6,hi=2600),motor(rc['res'],fi-rc['res'],.88,.66,.8,hi=2600)]
    elif 'cab' in c: S.append(motor(en,d,.82,.95,.6,hi=2600))
    elif c.startswith('f_b'): S+=[motor(en,d,.7,.48,.85)]
    else: S+=[motor(en,d,.88,1.0,.9),grava(en+.05,max(.5,d-.05),.7)]
    if 'fija' in c: S.append(g('Fast_car_drive_by',en+max(.2,{'a':1.43,'b':1.9,'c':1.95}[c[2]]-s),1.1,v=.8,hi=3200,pan=[-.7,.8]))
    if '_c_' in c: S.append(a('Lluvia_codigo',en,d,.85 if 'cab' in c else .7,ini=1.,entra=.12,sale=.12,**({'hi':3800} if 'cab' in c else {})))
for r in (ra,rb,rc): S+=[g('Knocking_sub_bass',r['fin']+j*.5,1.5,d=.25) for j in range(4)]+[g('Big_cinematic_impact',r['res'],.75,ini=2.05)]
S+=S1+[g('Cinematic_trailer_riser',e('4c',7)-.02,.6,d=1.2,sale=.02),g('Big_cinematic_impact',e('4c',7),.9,ini=2.05),g('Cinematic_trailer_riser',CF-.05,.6,d=1.4,sale=.02),g('Deep_air_woosh',w('5c'),.9,v=1.25)]
C=[dict(ks=r['ks'],en=r['copi']) for r in (ra,rb,rc)]
guarda('frenas2',FINAL,dict(verde=e('1b',0,.1),fin=CF,click=P[1]['en']+P[1]['dur']-1.2,huecos=[[r['copi']-.05,r['res']] for r in (ra,rb,rc)]),V,[*TM,F],P,S,copiloto=C,voz_lista=True); print('dura',FINAL); [print(round(x[0],2),x[2],round(x[3],2),'dura',round(x[1]-x[0],2)) for x in FL]
