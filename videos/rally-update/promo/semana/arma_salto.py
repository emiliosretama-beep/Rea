#!/usr/bin/env python3
"""¿Quién salta más lejos? La voz manda; el contador de metros sale de la propia toma (cuadros de despegue y aterrizaje que imprime tomas.cjs).
   arma_salto.py <W> <tomas.log>   (antes: corta_oficial.py)   -> guionsalto.json"""
import sys,re; W,LOG=sys.argv[1:3]
from arma import *
ruido_=a; S=[]   # arma.py deja efectos de otro video
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/salto.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3)
DA={}; LAR={}
for l in open(LOG):
    m=re.match(r'(\w_\w+) (\d+) cuadros.*?(?:DESPEGA (\d+))?(?:\|ATERRIZA (\d+) ([\d.]+) m golpes (\d+))?\s*$',l)
    if m: LAR[m[1]]=int(m[2])/30; DA[m[1]]=(int(m[3])/30 if m[3] else None,int(m[4])/30 if m[4] else None); assert not int(m[6] or 0),('choca',m[1])
MET=dict(lino=48.9,r2=58.1,centella=63.3,r1=67.4,coloso=74.9)   # salto_fondo.cjs portugal 1200 1377
NOM=dict(lino=('LINO 208','RALLY 4 · 210 CV','#1f6fff'),r2=('NOPAL R2','RALLY 2 · 290 CV','#12a150'),centella=('CENTELLA 82','LEGEND · TRASERA','#ff8a00'),r1=('TITÁN R1','RALLY 1 · 520 CV','#d9000d'),coloso=('COLOSO 85','LEGEND · 4×4','#ff8a00'))
CO=list(MET); v0=e('2a',0,.1); CF=e('7b',0,.1)
def cae(c,t): return round(DA['v_'+c][1]-t,3)   # segundo de la toma de lado para que el coche aterrice t segundos después del corte
L=[]; paso=(e('1b',0)-0)/5
for k,c in enumerate(CO): L.append((round(k*paso,3),'g_'+c,None,dict(golpe=1.0,**(dict(tr='flash') if k==4 else {}))))
L+=[(e('1b'),'p_coloso',1.0,dict(tr='flash',golpe=1.4)),(e('1b',4),'p_r1',1.9,dict(golpe=.9))]
t=round(w('2b')+.05-(DA['v_lino'][1]-.2),3)   # el primero se ve volar entero
L+=[(v0,'p_lino',1.9,dict(tr='franjas')),(t,'v_lino',.2,dict(golpe=.9)),(round(t+2.05,3),'g_lino','r',{}),(xr:=round(w('2b',6)+.14,3),'p_r2',.5,dict(tr='franjas'))]
x=e('3a',0,.1); L+=[(x,'v_r2',cae('r2',w('3b')+.05-x),dict(golpe=1.)),(round(w('3b')+.65,3),'g_r2','r',{})]
x=e('4a',3); L+=[(e('4a',0,.1),'p_centella',1.9,dict(tr='franjas')),(x,'v_centella',cae('centella',w('4b')+.05-x),dict(golpe=.9)),(round(w('4b')+.65,3),'g_centella','r',{})]
x=e('5a',7); L+=[(e('5a',0,.1),'p_r1',.55,dict(tr='franjas')),(x,'v_r1',cae('r1',w('5b')+.05-x),dict(golpe=.9)),(round(w('5b')+.65,3),'g_r1','r',{})]
x=e('6a',3); L+=[(e('6a',0,.1),'p_coloso',2.2,dict(tr='latigo')),(x,'v_coloso',cae('coloso',w('6b')+.05-x),dict(golpe=1.1)),(round(w('6b')+.57,3),'g_coloso','r',dict(tr='flash',golpe=1.6))]
x6=e('6c',0,.45); L+=[(x6,'v_coloso',round(DA['v_coloso'][0]-.1,3),dict(golpe=.8))]
tb=round(w('6c',4)+.58,3); L+=[(tb,'p_centella',.6,dict(tr='latigo'))]
FL=[]; TM=[]
for k,(en,c,s,x) in enumerate(L):
    fin_=L[k+1][0] if k+1<len(L) else CF; d=round(fin_-en,3)
    if s is None: s=DA[c][0]+.12          # presentación: justo cuando pasa por encima
    if s=='r': s=min(DA[c][0]-.05,LAR[c]-.05-d)
    if s+d>LAR[c]-.03: s2=round(LAR[c]-.03-d,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(en,2),'dura',d,round(s,2),'->',s2); s=s2
    assert s>=0,(c,en,s); TM.append(T(en,c,[[0,round(s,3)],[d,round(s+d,3)]],(1.0,1.05),luz=.92,**x)); FL.append((en,fin_,c,s))
P,S1,F=fin(CF,round(EN['7c']+TI['7c']['dur']+.12,3),e('7b',3)); FINAL=round(EN['7c']+TI['7c']['dur']+1.32,2); P[0]['dur']=round(w('7c')-CF-.12,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P.append(dict(en=round(w('7c')-.05,2),dur=round(FINAL-w('7c')+.05,2),tipo='comenta',a='¿QUÉ PROBAMOS<br><em>AHORA?</em>',b='OS LEO ABAJO',y=500))
lab=lambda c,a,b,y=1400: P.append(dict(en=round(a,3),dur=round(b-a,3),tipo='clase',a=NOM[c][0],b=NOM[c][1],color=NOM[c][2],y=y))
for k,c in enumerate(CO): lab(c,k*paso,(k+1)*paso-.01,1330)
IN={}
for en,fi,c,s in FL:
    if c[0]=='v' and en!=x6: IN[c[2:]]=(en,fi,s)
vis={'lino':(v0,xr),'r2':(xr,e('4a',0,.1)),'centella':(e('4a',0,.1),e('5a',0,.1)),'r1':(e('5a',0,.1),e('6a',0,.1)),'coloso':(IN['coloso'][0],tb)}
for c,(a,b) in vis.items(): lab(c,a,b-.01)
ATE={}
for c,(en,fi,s) in IN.items():   # contador en vivo y cifra final al aterrizar
    d0,d1=en+DA['v_'+c][0]-s,en+DA['v_'+c][1]-s; ATE[c]=d1; a=max(en,d0); q=a
    while q<d1-.02: n=min(d1,q+1/15); m=int(MET[c]*(q-d0)/(d1-d0)); P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(m),b='M',y=470)); q=n
    P.append(dict(en=round(d1,3),dur=round((x6 if c=='coloso' else vis[c][1] if c!='lino' else e('2b',4,.15))-d1-.02,3),tipo='cifra',a=str(round(MET[c])),b='M',y=470))
s=[q[3] for q in FL if q[0]==x6][0]; d0,d1=x6+DA['v_coloso'][0]-s,x6+DA['v_coloso'][1]-s; q=d0; print('en el aire',round(d1-d0,2),'s; la tabla entra en',tb,'y aterriza en',round(d1,2))
while q<min(d1,tb)-.02: n=min(d1,tb,q+1/15); P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a='%.1f'%(min(n,d1)-d0+.02),b='S',y=470)); q=n
P.append(dict(en=tb,dur=round(CF-tb-.02,3),tipo='tabla',filas=[[NOM[c][0],round(MET[c])] for c in reversed(CO)],y=1000))
Q=-900; SUB={'1a':[[0,'¿CUÁL SALTA|*MÁS LEJOS?*'],[7,'ELIGE *UNO*'],[9,'*¡YA!*']],'1b':[[0,'MISMO *SALTO*'],[2,'A *FONDO*'],[4,'SIN *FRENAR*']],'2a':[[0,'EMPIEZA|EL *PEQUEÑO*'],[3,'.',Q]],'2b':[[0,'.',Q],[4,'OYE,|*NADA MAL*']],'4a':[[0,'AHORA UNA|*LEYENDA*'],[3,'.',Q]],'5a':[[0,'Y EL *RALLY 1*'],[4,'*520* CABALLOS'],[7,'ESTE *GANA FIJO*',1180],[10,'*¿NO?*',1180]],'6a':[[0,'PUES QUEDA|*UNO*'],[3,'DE LOS *80*',1180]],'6c':[[0,'EN EL *AIRE*',1180]],'7a':[[0,'¿HABÉIS|*ACERTADO?*',420]]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB.get(i,[]),**({'ya':1} if i=='1a' else {'cola':.3} if i=='7a' else {})) for i in EN]
for en,fi,c,s in FL:
    k,car=c.split('_',1); d=fi-en; m='Racing_motorcycle_speeding_up' if car!='coloso' else 'Motocross_motorcycle_engine'; ini=1.6 if car!='coloso' else 3.2
    S+=[g('Drum_deep_impact',en+.01,.8,d=.6,sale=.3),g('Deep_air_woosh',en,.55,v=1.25)]
    if k=='p': S+=[motor(en,d,.68,.98,.9,ini=ini,s=m),grava(en+.1,max(.4,d-.1),.6)]
    else:
        a0,a1=(en+DA[c][0]-s,en+DA[c][1]-s); S.append(motor(en,d,.95,.8,.55,ini=ini,s=m))
        if k=='v': S.append(nieve(max(en,a0),max(.4,min(fi,a1)-max(en,a0)),.8))
        if k=='v' and a1<fi: S+=[g('Body_impact_falling_into_the_sand',a1,1.3,v=.8,hi=2800),g('Drum_deep_impact',a1,1.1,d=.7,sale=.35),grava(a1,max(.4,fi-a1),1.2),ruido_('Huge_crowd_cheering_victory',a1-.15,min(2.2,41-a1),.45 if car!='coloso' else .8,ini=.9,entra=.1,sale=.7)]
        if k=='g': S.append(g('Fast_car_drive_by',en+min(d*.5,max(.1,a0-en+.35)),.9,v=.8,hi=3200,pan=[-.7,.8]))
S+=S1+[g('Cinematic_trailer_riser',ATE['coloso']-.02,.8,d=2.,sale=.02),g('Big_cinematic_impact',ATE['coloso'],.9,ini=2.05),g('Cinematic_trailer_riser',CF-.05,.6,d=1.4,sale=.02),g('Deep_air_woosh',w('7c'),.9,v=1.25)]
guarda('salto',FINAL,dict(verde=e('1b'),fin=CF,click=P[1]['en']+P[1]['dur']-1.2,huecos=[[round(ATE['coloso']-.32,3),round(ATE['coloso'],3)]]),V,[*TM,F],P,S,voz_lista=True); print('dura',FINAL,'aterrizajes',{c:round(x,2) for c,x in ATE.items()},'cifras de la voz',[round(w(f),2) for f in ('2b','3b','4b','5b','6b')])
