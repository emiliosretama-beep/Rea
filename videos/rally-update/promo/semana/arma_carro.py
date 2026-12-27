#!/usr/bin/env python3
"""El próximo carro: garaje con todos los carros, la plataforma se queda vacía y la pregunta sigue en pantalla. Sin voz; vuelve al garaje para que haga bucle. arma_carro.py   -> guioncarro.json"""
from arma import *
fr=lambda x: round(round(x*30)/30,4); S=[]; V0=fr(44/30); b=.6; x=2.6   # V0: la plataforma se queda vacía
J=[('o2',.8),('c_nev_cur',.95),('v_coloso',None),('f_rue',1.2),('c622',.9),('c_nll_cur',.75),('o4',1.5),('c_oto_alto',.35),('c153',1.1),('f_fr',2.2)]
import sys; DESP=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
L=[(0,'gar1',0,{})]+[(fr(x+i*b),c,fr(DESP if s is None else s),dict(golpe=.8,**({'tr':'flash'} if not i else {}))) for i,(c,s) in enumerate(J)]; F0=fr(x+len(J)*b); FIN=fr(F0+3.6); L.append((F0,'gar2',0,dict(golpe=1.2,tr='flash')))
TM=[T(en,c,[[0,s],[round((L[k+1][0] if k+1<len(L) else FIN)-en,4),round(s+(L[k+1][0] if k+1<len(L) else FIN)-en,4)]],(1.0,1.03),luz=1.3 if c[:3]=='gar' else .97,obt=.35,**o) for k,(en,c,s,o) in enumerate(L)]
f=lambda en,fi,a,y,tam: dict(en=round(en,3),dur=round(fi-en,3),tipo='frase',a=a,y=y,tam=tam)
cl=lambda en,fi,a,b_,c,y=1390: dict(en=round(en,3),dur=round(fi-en,3),tipo='clase',a=a,b=b_,color=c,y=y)
P=[f(0,x-.02,'FALTA|*UN CARRO*',1160,190),f(V0,x-.02,'*?*',850,330),
   f(x,F0-.02,'¿QUÉ CARRO|*AGREGAMOS?*',420,165),cl(x+.1,x+5*b-.02,'YA HAY 11','CARROS EN EL JUEGO','#1f6fff'),cl(x+5*b,F0-.02,'AYÚDANOS','A ELEGIR EL 12','#d9000d'),
   f(F0,FIN,'*?*',850,330),f(F0,FIN,'¿CUÁL|*QUIERES?*',1130,175),cl(F0+.35,FIN,'COMÉNTALO','Y LO TOMAMOS EN CUENTA','#d9000d',1420)]
S+=[g('Metal_tank_gear_shift',i*4/30,.8,v=1.1+.04*i,hi=2200) for i in range(11)]+[g('Big_cinematic_impact',V0,1.2,ini=2.05),g('Drum_deep_impact',V0,1.1,v=.8,d=.8,sale=.4)]
for k,(en,c,s,_) in enumerate(L[1:-1]): S+=[g('Drum_deep_impact',en+.01,.8,d=.5,sale=.3),g('Deep_air_woosh',en,.45,v=1.25),motor(en,b,.8,1.0,.9)]
S+=[g('Cinematic_trailer_riser',x-.02,.6,d=1.1,sale=.02),g('Big_cinematic_impact',F0,1.1,ini=2.05),g('Drum_deep_impact',F0,1.,v=.8,d=.8,sale=.4)]
guarda('carro',FIN,dict(verde=V0,fin=F0,click=round(FIN-.6,3)),[],TM,P,S,voz_lista=True,calma=True); print('dura',FIN,'juego de',x,'a',F0)
