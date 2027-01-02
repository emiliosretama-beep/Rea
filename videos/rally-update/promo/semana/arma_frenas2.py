#!/usr/bin/env python3
"""¿Frenas o le pisas? 2: tres «seises»: en seco, la misma con lluvia y el salto grande de Grecia (frenar antes de despegar). arma_frenas2.py <W> <tomas>   (antes: corta_oficial.py y hueco_copiloto.py)   -> guionfrenas2.json"""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); RO={r['r']:r for r in json.load(open(W+'/voz/rondas.json'))}; HI={i:t for b in json.load(open(H+'/frenas2.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3)
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in ('f_a_cab','f_a_det','f_a_fija','f_c_cab','f_c_det','f_c_fija','f_j_cab','f_j_det','f_j_fija','f_k_det','f_k_fija','f_k_lado')}
for k,d in DAT.items(): assert not d[-1][3] and not sum(x[4] for x in d),('golpe o salida',k)
CF=e('5b',0,.1); ra,rb,rc=RO['a'],RO['b'],RO['c']
def seg(k,m): return next(i for i,x in enumerate(DAT[k]) if x[0]>=m)/30

a0,b0,c0=e('2a',0,.12),e('3a',0,.12),e('4a',0,.12)
cc=next(i for i,x in enumerate(DAT['f_c_cab']) if x[0]>1700 and x[2])/30; jj=next(i for i,x in enumerate(DAT['f_j_cab']) if x[0]>1175 and x[2])/30; vu=lambda k: next(i for i,x in enumerate(DAT[k]) if x[5] and x[0]>1195)/30   # vu: despegue
sa,sb,sc=seg('f_a_cab',1745)-(ra['res']-a0),cc-(rb['res']-b0),jj-(rc['res']-c0)   # la decisión acaba justo al llegar a la curva (o al último punto para frenar)
pa=lambda k,m=1785: seg(k,m)   # segundo de la toma en que pasa junto a la cámara fija
AF,CF1=pa('f_a_fija'),pa('f_c_fija'); AD=seg('f_a_det',1758)
L=[(0,'f_k_fija',vu('f_k_fija')-.05,dict(golpe=1.)),(e('1a',2),'f_a_cab',.6,{}),(e('1a',4),'f_a_fija',AF-1.15,dict(golpe=.9)),(e('1a',9),'f_j_det',.75,dict(golpe=1.1)),(e('1a',10),'f_a_det',AD-.2,dict(golpe=1.1)),
 (e('1b',0,.1),'f_a_fija',AF-1.4,dict(tr='flash',golpe=1.2)),(e('1b',6),'f_a_det',AD-.9,dict(golpe=.9)),
 (a0,'f_a_cab',sa,dict(tr='franjas',osc=.4)),(e('2b',2),'f_a_det',AD+.1,dict(golpe=1.1)),(e('2b',4),'f_a_fija',AF-1.2,dict(golpe=.9)),
 (b0,'f_c_cab',sb,dict(tr='franjas',osc=.4)),(e('3b',1),'f_c_fija',.1,dict(golpe=.9)),(e('3c'),'f_a_fija',AF-.85,dict(tr='flash',golpe=1.2)),(e('3c',2),'f_c_fija',CF1-.8,dict(tr='flash',golpe=1.4)),(e('3c',4),'f_c_det',.35,dict(golpe=.9)),
 (c0,'f_j_cab',sc,dict(tr='franjas',osc=.4)),(e('4b',1),'f_j_det',.95,dict(golpe=1.)),(e('4c',0,.1),'f_k_det',vu('f_k_det')-1.05,dict(golpe=1.1)),(e('4d',0,.1),'f_k_fija',vu('f_k_fija')-.1,dict(tr='flash',golpe=1.2)),(e('4d',4),'f_k_lado',vu('f_k_lado')+.05,dict(golpe=1.4)),
 (e('5a',0,.1),'f_j_fija',1.75,dict(tr='latigo'))]
TM=[]; FL=[]
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else CF; d=round(fi-en,3); la=len(DAT[c])/30
    if s+d>la-.03: s2=round(la-.03-d,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(en,2),'dura',d,round(s,2),'->',s2); s=s2
    assert s>=0,(c,en,s); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],(1.0,1.03) if 'cab' in c else (1.0,1.06),luz=.95 if '_c_' not in c else 1.12,**x)); FL.append((en,fi,c,s))
P,S1,F=fin(CF,round(EN['5c']+TI['5c']['dur']+.12,3),e('5b',3)); FINAL=round(EN['5c']+TI['5c']['dur']+1.32,2); P[0]['dur']=round(w('5c')-CF-.12,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P.append(dict(en=round(w('5c')-.05,2),dur=round(FINAL-w('5c')+.05,2),tipo='comenta',a='¿CUÁNTAS<br><em>DE 3?</em>',b='0 · 1 · 2 · 3',y=500))
P+=[dict(en=0.,dur=round(CF-.05,3),tipo='marca',a='BORN TO RALLY',b='PARTE 2',y=214),dict(en=round(w('1b'),3),dur=round(a0-w('1b')-.05,3),tipo='escala',n=[6],y=1330)]
for n,(r,t0,txt) in enumerate(((ra,a0,'DERECHA 6'),(rb,b0,'DERECHA 6'),(rc,c0,'¡SALTO GRANDE! IZQ. 6'))):
    P+=[dict(en=round(t0+.15,3),dur=round(r['copi']-t0-.2,3),tipo='paso',a=str(n+1),b='DE 3',y=1290),dict(en=r['copi'],dur=round(r['res']-r['copi']-.02,3),tipo='radio',a='COPILOTO',b=txt,y=385),
        dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿FRENAS?',b='AL FRENO',color='#d9000d',y=1130),dict(en=r['fin'],dur=round(r['res']-r['fin']-.02,3),tipo='clase',a='¿LE PISAS?',b='A FONDO',color='#12a150',y=1390),
        dict(en=r['fin'],dur=.98,tipo='cifra',a='2',b='',y=690,tam=300),dict(en=round(r['fin']+1,3),dur=.98,tipo='cifra',a='1',b='',y=690,tam=300)]
cl=lambda a,b,co,t0,t1: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='clase',a=a,b=b,color=co,y=440))
cl('¡LE PISAS!','A FONDO','#12a150',ra['res'],w('2b',2)-.03); cl('¡FRENAS!','','#d9000d',rb['res'],w('3b',1)-.03); cl('¡FRENAS!','','#d9000d',rc['res'],w('4b',1)-.03)
for q,hasta in ((ra['res'],EN['2b']+TI['2b']['dur']),(rb['res'],e('3b',1)),(rc['res'],EN['4b']+TI['4b']['dur']),(e('4c',0,.1),e('4d',0,.1))):   # velocímetro real de la toma, 10 veces por segundo
    while q<hasta-.05:
        en,fi,c,s=next(z for z in reversed(FL) if z[0]<=q+1e-3); n=min(q+.1,fi,hasta); v=DAT[c][min(len(DAT[c])-1,int((s+q-en)*30))][1]; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(v),b='KM/H',tam=210,y=1340)); q=n
SUB={'1a':[[0,'SEGUNDA|*PARTE*'],[2,'Y *HOY*'],[4,'LAS TRES|SON UN *6*'],[9,'*¿FRENAS...*'],[10,'O LE|*PISAS?*']],'1b':[[0,'EL *6* ES|LA MÁS ABIERTA'],[6,'PARECE *FÁCIL,*|¿NO?']],'2b':[[0,'.',-900],[2,'A *FONDO*'],[4,'A MÁS|DE *150*']],'3a':[[1,'ES LA|*MISMA*'],[4,'*OTRA VEZ*']],'3b':[[0,'.',-900],[1,'¿NO HAS VISTO|LA *LLUVIA?*']],'3c':[[0,'MISMA *CURVA*'],[2,'MISMO *COCHE*'],[4,'Y A *FONDO...*'],[7,'*TE SALES*']],'4a':[[0,'Y LA|*TERCERA*'],[3,'SOLO PARA|*PILOTOS*']],'4b':[[0,'.',-900],[1,'Y *ANTES*|DEL SALTO']],'4c':[[0,'A *FONDO*'],[2,'CAES YA DENTRO|DE LA *CURVA*']],'4d':[[0,'Y EN EL *AIRE...*'],[4,'NO HAY|*FRENOS*']],'5a':[[0,'¿CUÁNTAS|HABÉIS *ACERTADO?*'],[3,'SED|*SINCEROS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3})) for i in EN]
for en,fi,c,s in FL:
    d=fi-en; S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.5,v=1.25)]; res={'f_c_cab':rb,'f_j_cab':rc}.get(c)
    if res: S+=[motor(en,res['res']-en,.82,.94,.6,hi=2600),motor(res['res'],fi-res['res'],.9,.66,.8,hi=2600)]
    elif 'cab' in c: S.append(motor(en,d,.82,.95,.6,hi=2600))
    elif c[2] in 'jk':   # en el aire el motor sube de vueltas; al caer, golpe de suspensión y tierra
        va=en+vu(c)-s; ca=en+(next((i for i,x in enumerate(DAT[c]) if i/30>vu(c) and not x[5]),999))/30-s; S+=[motor(en,d,.72 if c[2]=='j' else .92,1.05,.85)]
        if va-en>.25: S.append(grava(en,min(d,va-en),.8))
        if en<ca<fi-.1: S+=[g('Body_impact_falling_into_the_sand',ca,1.1,v=.7,hi=2600),a('Dirt_debris_falling',ca+.03,min(1.2,fi-ca),.8,ini=.2,hi=4200,sale=.4)]
        if en<=va+.06<fi: S.append(g('Fast_air_sweep_transition',max(va,en)+.05,.7,v=.8))
    else: S.append(motor(en,d,.88,1.0,.9))   # asfalto: sin piedras
    if 'fija' in c: S.append(g('Fast_car_drive_by',en+max(.2,{'a':AF-.35,'c':CF1-.35,'k':2.55,'j':3.65}[c[2]]-s),1.1,v=.8,hi=3200,pan=[-.7,.8]))
    if '_c_' in c: S.append(a('Lluvia_codigo',en,d,.85 if 'cab' in c else .7,ini=1.,entra=.12,sale=.12,**({'hi':3800} if 'cab' in c else {})))
S.append(a('Stadium_joy_shouting_crowd',e('4c',2),2.8,.35,ini=5.2,entra=.3,sale=.8))
for r in (ra,rb,rc): S+=[g('Knocking_sub_bass',r['fin']+j*.5,1.5,d=.25) for j in range(4)]+[g('Big_cinematic_impact',r['res'],.75,ini=2.05)]
S+=S1+[g('Cinematic_trailer_riser',e('4d',4)-.02,.6,d=1.2,sale=.02),g('Big_cinematic_impact',e('4d',4),.9,ini=2.05),g('Cinematic_trailer_riser',CF-.05,.6,d=1.4,sale=.02),g('Deep_air_woosh',w('5c'),.9,v=1.25)]
C=[dict(ks=r['ks'],en=r['copi']) for r in (ra,rb,rc)]
guarda('frenas2',FINAL,dict(verde=e('1b',0,.1),fin=CF,click=P[1]['en']+P[1]['dur']-1.2,huecos=[[r['copi']-.05,r['res']] for r in (ra,rb,rc)]),V,[*TM,F],P,S,copiloto=C,voz_lista=True); print('dura',FINAL); [print(round(x[0],2),x[2],round(x[3],2),'dura',round(x[1]-x[0],2)) for x in FL]
