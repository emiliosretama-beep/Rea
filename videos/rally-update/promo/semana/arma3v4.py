#!/usr/bin/env python3
"""Horquilla con la voz oficial en inglés (Gemini en-us-commercial-6) y tomas a velocidad real (lista3.cjs). arma3v4.py <W>   (antes: corta_oficial.py)   -> guion3v4.json"""
import sys; W=sys.argv[1]
from arma import *
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/horquilla4.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: round(w(f,n)-a,3); fv=lambda f: EN[f]+TI[f]['dur']
CF=e('g',0,.1); vd=e('b1'); rew=round(fv('b1')+.12,3); c0=e('c1',0,.1)
SUB=dict(a1=[[0,'*THIS* CORNER'],[2,'IS GOING TO'],[5,'*CATCH YOU*|OUT']],b1=[[0,'GO IN|*TOO FAST*'],[4,'THE CAR JUST'],[8,'GOES|*STRAIGHT ON*']],c1=[[0,'SO...'],[1,'*BRAKE EARLY*'],[3,'IN A|*STRAIGHT LINE*']],d1=[[0,'*TURN IN*'],[2,'PULL THE|*HANDBRAKE*'],[5,'JUST FOR|A *MOMENT*']],e1=[[0,'*LET GO*'],[2,'AND'],[3,'*FULL GAS*']],f1=[[0,'NOW *YOU*|TRY!']],g=[])
EX=dict(a1={'ya':1,'y':Y,'cola':.3},c1={'y':Y,'cola':.15},d1={'y':Y,'cola':.4},e1={'y':Y,'cola':.4},f1={'cola':.4})
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB[i],**EX.get(i,{})) for i in EN]
CC=round(fv('g')+.15,3); FINAL=round(CC+1.2,2); P,S,F=fin(CF,CC,e('g',3))
L=[(0,'h_ent',.35,dict(z=(1.0,1.05))),(vd,'h_rapido',.2,dict(tr='flash',golpe=1.4)),(e('b1',4),'h_mal',.6,dict(z=(1.04,1.1),golpe=.8)),(rew,'h_rew',.05,dict(z=(1.1,1.04),gris=.75,golpe=.5)),(c0,'h_freno',.2,dict(tr='franjas')),(e('d1'),'h_arriba',.35,dict(tr='latigo')),(e('d1',2),'h_mano',.2,dict(golpe=1.2)),(e('d1',5),'h_arriba',1.15,dict(golpe=.7)),(round(fv('d1')+.05,3),'h_mano',1.6,{}),
 (e('e1'),'h_gas',.05,dict(tr='flash',golpe=1.4)),(round(w('e1',4)+.42,3),'h_bien',1.3,dict(z=(1.08,1.16),tr='latigo',golpe=1.))]
LAR=dict(h_ent=95/30,h_rapido=1.5,h_mal=2.5,h_rew=2.5,h_freno=3.,h_arriba=2.5,h_mano=80/30,h_gas=2.5,h_bien=130/30); TM=[]
for k,(en,c,s,x) in enumerate(L):
    d=round((L[k+1][0] if k+1<len(L) else CF)-en,3); v=3. if c=='h_rew' else 1.
    if s+d*v>LAR[c]-.03: s2=round(LAR[c]-.03-d*v,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(d,2),s,'->',s2); s=max(0,s2)
    TM.append(T(en,c,[[0,s],[d,round(s+d*v,3)]],x.pop('z',(1.02,1.08)),**x))
t=lambda c,n=0:[q[0] for q in L if q[1]==c][n]; fr,ar,ma,ga,bi,ml=t('h_freno'),t('h_arriba'),t('h_mano'),t('h_gas'),t('h_bien'),t('h_mal')
P=[dict(en=rew,dur=round(c0-rew,2),a='REWIND',b="LET'S FIX THAT",y=455),dict(en=round(w('c1',1),2),dur=round(ar-w('c1',1)-.05,2),tipo='paso',a='1',b='BRAKE',y=430),dict(en=round(w('d1',4)-.2,2),dur=round(ga-w('d1',4)+.1,2),tipo='paso',a='2',b='HANDBRAKE',y=430),dict(en=round(w('e1',3),2),dur=round(bi-w('e1',3)+.35,2),tipo='paso',a='3',b='FULL GAS',y=430)]+P
S+=[motor(0,vd,.6,.85,.75,hi=2600),*corte(vd,1.1),g('Big_cinematic_impact',vd,.9,ini=2.05),motor(vd,rew-vd,.75,1.0,1.0),grava(ml,rew-ml,1.0),g('Fast_car_drive_by',rew-.25,1.3,v=.7,hi=2600,pan=[-.2,.8]),g('Drum_deep_impact',rew,1.,v=.7),a('Racing_motorcycle_speeding_up',rew,round(c0-rew,2),.8,ini=1.2,v=1.8,v1=1.2,rev=1,entra=.02,sale=.1,hi=3500),
 *corte(fr),motor(fr,ar-fr,.8,.45,.85),grava(fr+.3,ar-fr-.4,.9),*corte(ar,.8),motor(ar,ga-ar,.5,.42,.6),grava(ma,ga-ma,1.2),*corte(ma,.7),*corte(ga),motor(ga,bi-ga,.5,1.0,1.15,dist=.4),a('Dirt_debris_falling',ga+.1,1.4,1.0,ini=.2,hi=4200,sale=.4),*corte(bi),motor(bi,CF-bi,.65,1.0,1.),grava(bi+.3,1.6,1.),a('Huge_crowd_cheering_victory',bi+.1,round(CF-bi,2),.6,ini=.9,entra=.3,sale=.6),g('Cinematic_trailer_riser',CF-.05,.8,d=2.2,sale=.02)]
guarda('3v4',FINAL,dict(verde=vd,fin=CF,click=CC),V,[*TM,F],P,S,voz_lista=True); print('dura',FINAL)
