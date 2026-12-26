#!/usr/bin/env python3
"""Could you drive blind? (18 s, sin música): cabina de noche en Montecarlo; se apagan los faros y solo queda la voz real del copiloto. Tres destellos enseñan el camino.
Los tiempos de las llamadas son los del juego (carrera: 75.3 s + tiempo de la toma). Se salta del segundo 7.4 al 10.6 de la toma, donde no hay llamadas."""
import sys,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(AQ,'..','semana'))
from arma import *
TM=[]; SAL=3.2
def c(en,fin,clip,s,v=1.,**k): k.setdefault('luz',1.9 if clip=='c_osc' else 1.); TM.append(T(en,clip,[[0,round(s,3)],[round(fin-en,3),round(s+(fin-en)*v,3)]],k.pop('z',(1.0,1.0)),k.pop('c',(.5,.42)),osc=k.pop('osc',.25),crudo=k.pop('crudo',.88),**k))
c(0,4.45,'c_luz',0,z=(1.0,1.05),luz=1.12); c(4.45,6.2,'c_osc',4.45,golpe=.8); c(6.2,6.62,'c_luz',6.2,golpe=.7,luz=1.3); c(6.62,7.4,'c_osc',6.62)
c(7.4,8.9,'c_osc',10.6); c(8.9,9.32,'c_luz',12.1,golpe=.7,luz=1.3); c(9.32,11.85,'c_osc',12.52); c(11.85,12.27,'c_luz',15.05,golpe=.7,luz=1.3); c(12.27,13.1,'c_osc',15.47)
c(13.1,13.8,'c_luz',16.3,tr='flash',golpe=1.6,luz=1.2); c(13.8,14.5,'n_salida',.15,tr='latigo',golpe=1.,crudo=.8,c=(.5,.5)); c(14.5,18.1,'n_final',0,tr='flash',golpe=1.3,osc=0.,c=(.5,.5))
N=[(.76,['R6','chain','snow'],'“RIGHT 6, INTO SNOW!”',1.5),(2.39,['caution','L4','wIce'],'“LEFT 4, ON ICE!”',1.95),(4.66,['R3'],'“RIGHT 3”',1.5),(10.92-SAL,['L6','d40'],'“LEFT 6”',1.4),(14.32-SAL,['R5','chain','ice'],'“RIGHT 5, INTO ICE!”',1.95)]   # la siguiente (L3) se encima con ésta: no se pone
C=[dict(ks=k,en=round(t,3)) for t,k,_,_ in N]
P=[dict(en=0,dur=2.25,tipo='frase',a='COULD YOU|DRIVE *BLIND?*',y=455),dict(en=4.5,dur=1.6,tipo='frase',a='LIGHTS *OFF*',y=455),dict(en=6.65,dur=1.0,tipo='frase',a='JUST *LISTEN*',y=455),dict(en=9.4,dur=1.6,tipo='frase',a='STILL ON|THE *ROAD?*',y=455),dict(en=13.12,dur=1.36,tipo='frase',a='HOW FAR|WOULD YOU *GET?*',y=455),*[dict(en=round(t,3),dur=d,tipo='radio',a='CO-DRIVER',b=x,y=1290) for t,_,x,d in N],dict(en=15.5,dur=2.6,tipo='boton',a='',b='PLAY FREE IN YOUR BROWSER',link='eragames.itch.io',y=1500)]
dentro=lambda t,d,v0,v1,q=.7: motor(t,d,v0,v1,q,hi=1500,sale=.12); lat=lambda t: [g('Knocking_sub_bass',t,1.0,d=.3),g('Knocking_sub_bass',t+.24,.7,d=.25)]
S=[dentro(0,4.45,.95,1.08,.75),g('Deep_air_woosh',.02,.6,v=1.2),g('Drum_deep_impact',.02,.8,d=.6,sale=.3),g('Heavy_electric_shockwave_impact',4.45,.7,hi=3500),g('Big_cinematic_impact',4.47,1.,ini=2.05),dentro(4.45,2.95,1.0,.72,.45),dentro(7.4,5.7,.62,.95,.42),nieve(4.5,8.5,.35),*[x for t in (5.35,6.75,8.1,9.6,10.5,11.35,12.55) for x in lat(t)],
 *[x for t in (6.2,8.9,11.85) for x in (g('Fast_rocket_whoosh',t,.5,hi=5200,d=.7,sale=.4),g('Drum_deep_impact',t,.9,d=.5,sale=.3))],g('Cinematic_trailer_riser',13.08,.8,d=1.9,sale=.02),g('Movie_trailer_epic_impact',13.1,1.,ini=.9),g('Car_ignition',13.1,.5,d=.6,sale=.2),dentro(13.1,.7,1.,1.1,.9),
 motor(13.8,.7,.95,1.12,1.1),g('Fast_car_drive_by',14.2,1.4,v=.95,hi=3600,pan=[-.8,.8]),g('Fast_rocket_whoosh',14.5,.6,hi=5200,d=1.,sale=.6),g('Big_cinematic_impact',14.5,1.,ini=2.05),g('Drum_deep_impact',15.1,1.),motor(14.5,1.8,.85,1.05,.9),g('Metal_tank_gear_shift',16.3,.8,hi=1500),motor(16.32,1.78,.8,1.05,.9),a('Huge_crowd_cheering_victory',13.9,4.2,.5,ini=.9,entra=.2,sale=1.)]
guarda('_ciegas',18.1,dict(verde=4.45,fin=14.5,click=18.05),[],TM,P,S,copiloto=C); os.replace(H+'/guion_ciegas.json',AQ+'/guion_ciegas.json'); print('18.1 s',len(TM))
