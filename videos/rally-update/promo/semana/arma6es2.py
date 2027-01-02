#!/usr/bin/env python3
"""1983 en español, tercera versión: las escenas siguen a la voz (monta_voz_es.py), con sus pausas. arma6es2.py <W>   -> guion6es2.json"""
import sys; W=sys.argv[1]
from arma6 import *
import numpy as np
S0=[dict(s) for s in S]; TI=json.load(open(W+'/voz/tiempos.json')); BL=json.load(open(W+'/voz/bloques.json')); HI={i:t for b in json.load(open(H+'/historia1983es.json')) for i,t in b['f']}
ANTES=dict(A=.12,B=.6,C=.5,D=.65,E=.55,F=.7,I=.55,J=.5,K=.7,L=.6,M=1.2,N=.65,O=.65,G=.75,H=.5); EN={}; t=0.; prev=None   # silencio antes de cada bloque
for i,f,g_ in BL:
    if i!=prev: t+=ANTES[i]
    EN[f]=round(t,3); t+=TI[f]['dur']+(g_ if g_ else 0); prev=i
    FN={**(FN if 'FN' in dir() else {}),f:EN[f]+TI[f]['dur']}
w=lambda f,n=0: EN[f]+(TI[f]['palabras'][n][1] if n else 0)
LAR={'6_gancho':5.00,'6_k_nieve':2.80,'6_k_84':4.00,'6_k_salto':3.00,'6_g_k':1.66,'6_k_lado':2.33,'6_c_frente':5.00,'6_c_curva':3.06,'6_c_monte':4.00,'6_c_monte2':4.00,'6_tunel':3.00,'6_para':3.66,'6_c_publico':2.66,'6_c_victoria':3.66,'6_g_k2':1.66,'6_g_c':1.66,'6_g_c2':1.66,'6_c_persigue':4.00,'6_vacio':3.66,'6_vs':3.33,'6_k_84b':3.33,'6_c_polvo':3.66,'6_n_cola':4.00,'6_menu_es':2.33,'6_n_cab':3.33,'6_n_lado':3.66}
CF=round(FN['o2']+.55,3); k2m=w('k2',4)
L=[(0,'6_gancho',0,{}),(w('b1')-.1,'6_k_nieve',.3,dict(tr='flash',golpe=1.2)),(w('b1')+min(2.2,TI['b1']['dur']*.68),'6_k_84',1.0,{}),(w('b2')-.12,'6_k_salto',.3,{}),(w('c1')-.06,'6_k_84',.2,dict(golpe=.7)),(w('c1',2)-.06,'6_g_k',.5,dict(golpe=.7)),(w('c1',4)-.06,'6_k_84',2.4,dict(golpe=.7)),(w('c1',6)-.06,'6_k_lado',.4,dict(golpe=.7)),(w('d1')-.1,'6_c_frente',.2,dict(tr='latigo')),(w('e1')-.5,'6_c_curva',.35,{}),
 (w('f1')-.12,'6_c_monte',.2,dict(tr='latigo')),(w('f2',4)-.1,'6_c_monte2',1.6,{}),(w('i1')-.12,'6_tunel',.25,{}),(w('i2')-.12,'6_para',.0,dict(tr='latigo',osc=.5)),(w('j1')-.1,'6_c_publico',.6,dict(tr='flash',golpe=1.2)),(w('j2',1)-.05,'6_c_victoria',.3,{}),(w('k1')-.12,'6_g_k2',.4,dict(tr='franjas',golpe=1.)),(w('k2')-.1,'6_g_c',.35,dict(golpe=1.)),(k2m-.05,'6_k_salto',1.0,dict(golpe=1.)),(w('k2',7)-.05,'6_g_c2',.4,dict(golpe=1.)),
 (w('l1')-.12,'6_c_persigue',.3,{}),(w('l2')-.1,'6_vacio',.0,dict(golpe=0.,osc=.12,z=(1.0,1.06))),(w('m1')-.1,'6_vs',0,dict(tr='flash',golpe=1.3,z=(1.0,1.03),osc=.5)),(w('n1')-.12,'6_k_lado',1.2,dict(tr='latigo')),(w('n1',3)-.05,'6_k_84b',1.2,{}),(w('n2')-.15,'6_c_polvo',.05,{}),(w('n2',6)-.05,'6_c_victoria',2.0,{}),(w('o1')-.1,'6_n_cola',.4,dict(retro=0,tr='flash',golpe=2.)),(w('o1',4)-.05,'6_menu_es',.35,dict(retro=0,tr='latigo',osc=.3,z=(1.0,1.02))),(w('o2')-.15,'6_n_cab',.3,dict(retro=0,tr='latigo')),(w('o2',4)-.1,'6_n_cola',2.0,dict(retro=0,tr='franjas')),(w('o2',6)-.08,'6_n_lado',.55,dict(retro=0,golpe=1.))]
L=[(round(max(0,q[0]),3),*q[1:]) for q in L]; M=[]   # si una escena dura más que su toma, se empieza antes o entra una toma libre
LIBRE=iter([('6_c_polvo',2.68),('6_c_monte',2.9),('6_tunel',2.2),('6_c_curva',1.0),('6_c_persigue',2.7)])
for k,(en,c,s,e) in enumerate(L):
    sig=L[k+1][0] if k+1<len(L) else CF; d=sig-en
    if c=='6_vacio': M.append((en,c,0,dict(e,_v=round(min(1,(LAR[c]-.05)/d),3)))); continue   # nadie llega: la carretera se queda vacía toda la frase (un poco más lenta), sin otra toma
    if s+d>LAR[c]: s=max(0,round(LAR[c]-d-.02,3))
    M.append((en,c,s,e))
    if d>LAR[c]-s+.01: c2,s2=next(LIBRE); x=round(sig-min(.95,d-LAR[c]+s+.12),3); print('entra',c2,'en',x,'porque',c,'no alcanza',round(d,2)); M.append((x,c2,s2,{}))
VI=(0,4.6,7.0,9.0,9.8,10.6,11.4,12.6,16.2,18.6,22.2,23.8,25.8,29.0,31.0,33.0,34.2,35.4,36.6,37.8,39.8,43.0,46.2,48.2,51.8,53.0,54.2,56.2,57.4); q=dict((c,None) for c in ()); NV=[L[j][0] for j in (0,1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,25,27,28,29,30,31)]
X=[*VI,59.0]; Y=[*NV,CF]; f=lambda t: round(float(np.interp(t,X,Y)),3)
exec(open(H+'/arma6es.py').read().split("SUB=dict(")[0].split("X,Y=")[0] if False else "SUB=dict("+open(H+'/arma6es.py').read().split("SUB=dict(")[1].split("\nEN=dict(")[0]); SUB['k2']=[[0,'ENTRE LOS|*DOS EQUIPOS*'],[4,'GANARON *10*'],[6,'DE LAS *12*|CARRERAS']]; SUB['l1']=[[0,'Y CUANDO|FALTABAN'],[3,'*2* CARRERAS']]; SUB['l2']=[[0,'EL DE TRACCIÓN|*TRASERA*'],[4,'YA NI|SIQUIERA'],[7,'SE *PRESENTÓ*']]
EX=dict(a1={'ya':1},m1={'y':330},m2={'y':330,'cola':.4},l2={'cola':.7},o1={'y':400},o2={'cola':.6}); V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB[i],**EX.get(i,{})) for i in EN]
CC=round(FN['h2']+.25,3); FINAL=round(CC+1.2,2); P,S,F=fin(CF,CC,round(CF+1.0,3)); P[0]['dur']=round(w('h1')-CF-.15,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR'); d1984=w('n1')-.1
P=[dict(en=0,dur=round(w('m1')-.1,2),tipo='vhs',a='PLAY ▶ 1983',x=330,y=215),dict(en=round(d1984,2),dur=round(w('o1')-.1-d1984,2),tipo='vhs',a='PLAY ▶ 1984',x=330,y=215),dict(en=w('m1'),dur=round(w('n1')-.22-w('m1'),2),tipo='clase',a='4×4',b='TRACCIÓN EN LAS 4',color='#5a6472',y=880),dict(en=w('m1'),dur=round(w('n1')-.22-w('m1'),2),tipo='clase',a='4×2',b='TRACCIÓN TRASERA',color='#e10600',y=1135),
 dict(en=round(w('o2',4),2),dur=round(CF-w('o2',4)-.05,2),tipo='clase',a='RALLY LEGEND',b='CENTELLA 82',color='#ff8a00',y=1400),*P,dict(en=round(w('h1')-.05,2),dur=round(FINAL-w('h1')+.05,2),tipo='comenta',a='¿SABES CUÁL ES<br>EL <em>CARRO REAL?</em>',b='COMÉNTALO ABAJO',y=500)]
TM=[]
for k,(en,c,s,e) in enumerate(M):
    e=dict(e); v=e.pop('_v',1); q=R(en,(M[k+1][0] if k+1<len(M) else CF),c,s,**e); q['t']=[[x,round(s+(y-s)*v,3)] for x,y in q['t']]; TM.append(q)
TM.append(F)
for s in S0:
    if s['en']>=58.8: continue
    q=dict(s,en=f(s['en']))
    if s.get('entra') and s.get('d',0)>=.8: q['d']=round(max(.3,f(s['en']+s['d'])-q['en']),3)
    S.append(q)
S+=[g('Cinematic_trailer_riser',CF-.05,.7,d=1.4,sale=.02),g('Deep_air_woosh',w('h1'),.9,v=1.25),g('Drum_deep_impact',w('h1')+.04,.9,d=.7,sale=.35)]
guarda('6es2',FINAL,dict(verde=L[1][0],fin=CF,click=CC,apagada=[[L[10][0],L[14][0]]],huecos=[[L[21][0],L[22][0]],[round(L[27][0]-.4,3),L[27][0]]]),V,TM,P,S,voz_lista=True); print('dura',FINAL)
