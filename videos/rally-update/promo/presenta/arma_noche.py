#!/usr/bin/env python3
"""Presentación del Nopal R2, versión 2: todo de noche en Montecarlo, sin música, sin choques y rápida. PASO = segundos entre cortes (.5 = 120 golpes por minuto)."""
import sys,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(AQ,'..','semana'))
from arma import *
T0=[0,.5,1.0,1.75,2.5]; TM=[T(0,'n_nombre',[[0,0],[3.0,3.0]],(1.0,1.0),osc=0.,crudo=.9)]; t=3.0
for c,d in (('n_rin',.5),('n_faro',.5),('n_lado',.5),('n_cola',.5)): TM.append(T(t,c,[[0,0],[d,d]],(1.0,1.03),golpe=.8,crudo=.55,luz=1.0 if c=='n_faro' else 1.35)); t=round(t+d,3)
ACC=['n_calle','n_frente','n_bengalas','n_cabina','n_tunel','n_salida']
for c in ACC: TM.append(T(t,c,[[0,0],[.75,.75]],(1.01,1.04),tr='latigo',golpe=1.,crudo=.7,luz=1.2 if c in ('n_frente','n_tunel') else 1.0)); t=round(t+.75,3)
F0=t; FIN=round(F0+5.0,2); TM.append(T(F0,'n_final',[[0,0],[5.0,5.0]],(1.0,1.0),tr='flash',golpe=1.2,osc=0.,crudo=.9))
P=[dict(en=4.05,dur=.95,tipo='clase',a='290 HP',b='4×4',color='#1f9c54',y=1330),dict(en=F0+1.5,dur=3.5,tipo='boton',a='',b='PLAY FREE IN YOUR BROWSER',link='eragames.itch.io',y=1500)]
ben=lambda t,q=1.: [g('Fast_rocket_whoosh',t,.6*q,hi=5200,d=1.0,sale=.6),g('Drum_deep_impact',t,1.1*q,v=.85),g('Big_cinematic_impact',t,.8*q,ini=2.05)]
R=lambda t,d,v0,v1,q=1.: motor(t,d,v0,v1,q); pasa=lambda t,q=1.3: g('Fast_car_drive_by',t,q,v=.95,hi=3600,pan=[-.8,.8])
S=[*ben(0),*ben(T0[1]),*ben(T0[2],1.2),a('Huge_crowd_cheering_victory',0,3.2,.55,ini=.9,entra=.3,sale=.5),a('Car_ignition',T0[3]-.12,.8,1.4,sale=.1),g('Heavy_electric_shockwave_impact',T0[3],.6,hi=4200),
 R(T0[3]+.25,.5,.5,.8,.8),R(T0[4],.55,.8,1.15,1.2),pasa(T0[4]+.16,1.6),a('OGA_car_tire_squeal_skid_loop_0',T0[4],.4,.3,entra=.02,sale=.2,hi=3800)]
for i,s in enumerate(TM[1:-1]): S+=[g('Deep_air_woosh',s['en'],.7,v=1.35),g('Drum_deep_impact',s['en']+.01,.6,d=.4,sale=.2)]
S+=[R(3.0,1.0,.8,.95,.9),R(4.0,1.0,.9,1.05,.9),R(5.0,.75,.8,1.0),pasa(5.6),R(5.75,.75,.95,1.1),R(6.5,.75,.75,.95),pasa(7.15),R(7.25,.75,.85,1.,.9),R(8.0,.75,1.0,1.15,1.1),R(8.75,.75,.95,1.1),pasa(9.4,1.5),g('Metal_tank_gear_shift',5.75,.8,hi=1500),g('Metal_tank_gear_shift',8.0,.8,hi=1500),a('Huge_crowd_cheering_victory',6.4,1.7,.5,ini=3.,entra=.1,sale=.4),
 *ben(F0,1.2),*ben(F0+.45,1.3),R(F0,1.7,.85,1.05,.9),g('Metal_tank_gear_shift',F0+1.7,.8,hi=1500),R(F0+1.72,1.6,.8,1.05,.9),g('Metal_tank_gear_shift',F0+3.3,.8,hi=1500),R(F0+3.32,1.68,.85,1.1,.9),a('Huge_crowd_cheering_victory',F0,5.0,.5,ini=.9,entra=.2,sale=1.),g('Deep_air_woosh',F0+1.5,.8,v=1.25),*[pasa(F0+x,.5) for x in (.9,2.1,3.0,4.1)]]
guarda('_nopal_noche',FIN,dict(verde=3.0,fin=F0,click=FIN-.05),[],TM,P,S); os.replace(H+'/guion_nopal_noche.json',AQ+'/guion_nopal_noche.json'); print(FIN,'s')
