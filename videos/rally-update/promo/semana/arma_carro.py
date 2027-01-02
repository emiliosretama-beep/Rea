#!/usr/bin/env python3
"""El próximo carro: garaje con todos los carros, la plataforma se queda vacía y la pregunta sigue en pantalla. Sin voz; vuelve al garaje para que haga bucle. arma_carro.py   -> guioncarro.json"""
from arma import *
fr=lambda x: round(round(x*30)/30,4); S=[]; V0=fr(44/30); b=.6; x=2.6   # V0: la plataforma se queda vacía
F0=8.6; FIN=fr(F0+3.6); L=[(0,'gar1',0,{}),(x,'fila',0,dict(golpe=1.,tr='flash')),(5.6,'hueco',0,dict(golpe=1.)),(F0,'gar2',0,dict(golpe=1.2,tr='flash'))]   # todo gira alrededor del lugar vacío
TM=[T(en,c,[[0,s],[round((L[k+1][0] if k+1<len(L) else FIN)-en,4),round(s+(L[k+1][0] if k+1<len(L) else FIN)-en,4)]],(1.0,1.03),luz=1.3 if c[:3]=='gar' else .97,obt=.35,**o) for k,(en,c,s,o) in enumerate(L)]
f=lambda en,fi,a,y,tam: dict(en=round(en,3),dur=round(fi-en,3),tipo='frase',a=a,y=y,tam=tam)
cl=lambda en,fi,a,b_,c,y=1390: dict(en=round(en,3),dur=round(fi-en,3),tipo='clase',a=a,b=b_,color=c,y=y)
P=[f(0,x-.02,'FALTA|*UN CARRO*',1250,180),f(V0,x-.02,'*?*',800,300),
   cl(x+.1,5.58,'YA HAY 11','CARROS EN EL JUEGO','#1f6fff',265),f(5.6,F0-.02,'AYÚDANOS A|ELEGIR *EL 12*',290,135),
   f(F0,FIN,'*?*',800,300),f(F0,FIN,'¿CUÁL *QUIERES?*',1110,150),cl(F0+.35,FIN,'COMÉNTALO','Y LO TOMAMOS EN CUENTA','#d9000d',1330)]
S+=[g('Metal_tank_gear_shift',i*4/30,.8,v=1.1+.04*i,hi=2200) for i in range(11)]+[g('Big_cinematic_impact',V0,1.2,ini=2.05),g('Drum_deep_impact',V0,1.1,v=.8,d=.8,sale=.4)]
S+=[g('Deep_air_woosh',x,.7,v=1.25),g('Drum_deep_impact',x,.9,d=.6,sale=.3),motor(x,3.,.3,.42,.45)]+[g('Deep_air_woosh',x+.35+.42*k,.35,v=1.4) for k in range(5)]+[g('Drum_deep_impact',5.61,1.1,v=.8,d=.7,sale=.4),g('Deep_air_woosh',5.6,.6,v=1.2)]
S+=[g('Cinematic_trailer_riser',F0-.02,.6,d=1.6,sale=.02),g('Big_cinematic_impact',F0,1.1,ini=2.05),g('Drum_deep_impact',F0,1.,v=.8,d=.8,sale=.4)]
V=[dict(id=i,en=en,di=di,max=9,sub=[]) for i,en,di in (('1a',.05,'Aquí falta un carro.'),('1b',1.52,'¿Cuál agregamos?'),('2a',2.85,'Ya hay once en el juego.'),('2b',5.75,'Ayúdanos a elegir el doce.'),('3a',8.85,'¿Cuál quieres?'))]
guarda('carro',FIN,dict(verde=V0,fin=F0,click=round(FIN-.6,3)),V,TM,P,S,voz_lista=True,calma=True); print('dura',FIN,'juego de',x,'a',F0)
