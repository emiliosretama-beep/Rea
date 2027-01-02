#!/usr/bin/env python3
"""Video 6 en español (voz: Alex). Mismo montaje que arma6.py con los tiempos movidos para que quepa la narración en español."""
from arma6 import *
import numpy as np
S0=[dict(s) for s in S]; DES=json.load(open(H+'/bloques6es.json'))
#        escena en inglés -> escena en español
NUD=[(0,0),(4.6,5.0),(7.0,8.2),(9.0,10.9),(9.8,11.55),(10.6,12.05),(11.4,12.95),(12.6,14.0),(16.2,18.0),(18.6,20.6),(22.2,24.0),(23.8,25.6),(25.8,27.6),(29.0,31.1),(31.0,33.0),(33.0,34.8),(34.2,36.0),(35.4,37.25),(36.6,38.6),(37.8,39.85),(39.8,42.1),(43.0,45.5),(44.65,47.4),(46.2,48.8),(48.2,51.9),(51.8,55.9),(53.0,57.4),(54.2,59.2),(56.2,61.0),(57.4,62.4),(59.0,64.3),(60.0,65.3),(61.5,67.5),(64.2,71.0),(65.4,72.2)]
X,Y=zip(*NUD); f=lambda t: round(float(np.interp(t,X,Y)),3)
SUB=dict(a1=[[0,'EN *1983*'],[6,'UN CARRO|*ASÍ*'],[9,'NO TENÍA|*OPORTUNIDAD*'],[13,'DE *GANAR*']],b1=[[0,'LA TRACCIÓN EN|LAS *4 RUEDAS*'],[6,'HABÍA CAMBIADO|*TODO*']],b2=[[0,'UN AÑO|ANTES'],[3,'YA HABÍA|GANADO'],[6,'EL *TÍTULO*']],c1=[[0,'EN *NIEVE*'],[2,'EN *TIERRA*'],[4,'EN *HIELO*'],[6,'SIEMPRE|*AGARRABA MÁS*']],
 d1=[[0,'PERO|*UN EQUIPO*'],[3,'DIJO|QUE *NO*']],d2=[[0,'Y *ARMÓ*'],[2,'UN CARRO|*LIGERO*'],[5,'CON TRACCIÓN|*TRASERA*']],e1=[[0,'EN EL PAPEL'],[3,'ESTABAN|*PERDIDOS*']],f1=[[0,'ENTONCES|LLEGÓ'],[2,'*MONTECARLO*']],f2=[[0,'HABÍA PARTES|*SECAS*'],[3,'Y PARTES'],[5,'LLENAS|DE *NIEVE*']],
 i1=[[0,'Y SE LES|OCURRIÓ'],[4,'UNA *LOCURA*']],i2=[[0,'*PARARSE*'],[1,'A LA MITAD|DEL TRAMO'],[6,'SOLO PARA'],[8,'CAMBIAR|LAS *LLANTAS*']],j1=[[0,'¡Y *FUNCIONÓ!*']],j2=[[0,'QUEDARON'],[1,'*PRIMERO*'],[2,'Y *SEGUNDO*']],k1=[[0,'DESPUÉS|DE ESO'],[3,'FUE LA|*GUERRA*']],k2=[[0,'ENTRE LOS|*DOS EQUIPOS*'],[4,'GANARON *10*'],[6,'DE LOS *12*|RALLIES']],
 l1=[[0,'Y CUANDO|FALTABAN'],[3,'*2 RALLIES*']],l2=[[0,'EL DE TRACCIÓN|*TRASERA*'],[4,'YA NI SE|*PRESENTÓ*']],m1=[[0,'¡Y AUN ASÍ'],[3,'GANÓ|*EL TÍTULO!*']],m2=[[0,'POR *2 PUNTOS*']],n1=[[0,'AL AÑO|SIGUIENTE'],[3,'EL *4×4*'],[7,'SE LLEVÓ|*TODO*']],n2=[[0,'Y NINGÚN|CARRO'],[3,'DE TRACCIÓN|*TRASERA*'],[6,'HA VUELTO|A GANAR'],[10,'ESE *TÍTULO*']],
 o1=[[0,'*POR ESO*'],[2,'EN *NUESTRO*|JUEGO'],[5,'ESTÁ LA|*CENTELLA*']],o2=[[0,'MÁS DE *300*|CABALLOS'],[4,'TRACCIÓN|*TRASERA*'],[6,'Y LE ENCANTA'],[9,'IRSE|*DE LADO*']],g=[],h1=[],h2=[])
EN=dict(a1=.12,b1=5.1,b2=8.35,c1=10.85,d1=14.1,d2=15.85,e1=18.6,f1=20.75,f2=22.75,i1=25.75,i2=27.75,j1=31.2,j2=32.35,k1=34.9,k2=36.8,l1=40.1,l2=42.25,m1=45.6,m2=47.42,n1=48.95,n2=52.05,o1=56.0,o2=59.4,g=64.4,h1=67.6,h2=69.75)
EX=dict(a1={'ya':1},m1={'y':330},m2={'y':330,'cola':.4},l2={'cola':.7},o1={'y':400},o2={'cola':.7})
V=[dict(id=i,en=en,di=DES[i],max=9,sub=SUB[i],**EX.get(i,{})) for i,en in EN.items()]
CF,CC=64.3,71.0; P,S,F=fin(CF,CC,65.3); P[0]['dur']=2.9; P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR')
P=[dict(en=0,dur=45.5,tipo='vhs',a='PLAY ▶ 1983',x=330,y=215),dict(en=48.8,dur=7.1,tipo='vhs',a='PLAY ▶ 1984',x=330,y=215),dict(en=45.6,dur=3.1,tipo='clase',a='4×4',b='TRACCIÓN EN LAS 4',color='#5a6472',y=880),dict(en=45.6,dur=3.1,tipo='clase',a='4×2',b='TRACCIÓN TRASERA',color='#e10600',y=1135),
 dict(en=61.1,dur=3.1,tipo='clase',a='RALLY LEGEND',b='CENTELLA 82',color='#ff8a00',y=1400),*P,dict(en=67.5,dur=4.7,tipo='comenta',a='¿SABES CUÁL ES<br>EL <em>CARRO REAL?</em>',b='COMÉNTALO ABAJO',y=500)]
L=[(0,'6_gancho',0,{}),(5.0,'6_k_nieve',.3,dict(tr='flash',golpe=1.2)),(7.2,'6_k_84',1.0,{}),(8.2,'6_k_salto',.3,{}),(10.9,'6_k_84',.2,dict(golpe=.7)),(11.55,'6_g_k',.5,dict(golpe=.7)),(12.05,'6_k_84',2.4,dict(golpe=.7)),(12.95,'6_k_lado',.4,dict(golpe=.7)),(14.0,'6_c_frente',.2,dict(tr='latigo')),(18.0,'6_c_curva',.45,{}),
 (20.6,'6_c_monte',.2,dict(tr='latigo')),(24.0,'6_c_monte2',1.6,{}),(25.6,'6_tunel',.25,{}),(27.6,'6_para',.1,dict(tr='latigo',osc=.5)),(31.1,'6_c_publico',.6,dict(tr='flash',golpe=1.2)),(33.0,'6_c_victoria',.3,{}),(34.8,'6_g_k2',.4,dict(tr='franjas',golpe=1.)),(36.0,'6_g_c',.4,dict(golpe=1.)),(37.25,'6_k_salto',1.0,dict(golpe=1.)),(38.6,'6_g_c2',.4,dict(golpe=1.)),
 (39.85,'6_c_persigue',.3,{}),(42.1,'6_vacio',.1,dict(golpe=0.,osc=.12,z=(1.0,1.06))),(45.5,'6_vs',0,dict(tr='flash',golpe=1.3,z=(1.0,1.03),osc=.5)),(48.8,'6_k_lado',1.2,dict(tr='latigo')),(49.9,'6_k_84b',1.3,{}),(51.9,'6_c_polvo',.05,{}),(54.5,'6_c_victoria',2.1,{}),(55.9,'6_n_cola',.4,dict(retro=0,tr='flash',golpe=2.)),(57.4,'6_menu_es',.35,dict(retro=0,tr='latigo',osc=.3,z=(1.0,1.02))),(59.2,'6_n_cab',.3,dict(retro=0,tr='latigo')),(61.0,'6_n_cola',2.0,dict(retro=0,tr='franjas')),(62.4,'6_n_lado',.55,dict(retro=0,golpe=1.))]
TM=[R(en,(L[k+1][0] if k+1<len(L) else CF),c,s,**e) for k,(en,c,s,e) in enumerate(L)]+[F]
for s in S0:   # efectos de la versión en inglés, en su lugar nuevo; los motores se estiran con su escena
    if s['en']>=58.8: continue
    q=dict(s,en=f(s['en']))
    if s.get('d',0)>=.8 and s['s'] in ('Racing_motorcycle_speeding_up','Motocross_motorcycle_engine','Winter_wind_loop','Huge_crowd_cheering_victory') or s.get('entra') and s.get('d',0)>=.8: q['d']=round(f(s['en']+s['d'])-q['en'],3)
    S.append(q)
S+=[g('Cinematic_trailer_riser',CF-.05,.7,d=1.4,sale=.02),g('Deep_air_woosh',67.51,.9,v=1.25),g('Drum_deep_impact',67.55,.9,d=.7,sale=.35)]
guarda('6es',72.2,dict(verde=5.0,fin=CF,click=CC,apagada=[[20.6,31.1]],huecos=[[42.1,45.5],[55.5,55.9]]),V,TM,P,S)
