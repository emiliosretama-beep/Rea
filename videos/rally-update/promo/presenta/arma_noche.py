#!/usr/bin/env python3
"""Presentación del Nopal R2, versión 2: todo de noche en Montecarlo, sin música, sin choques y rápida. Los cortes caen en los golpes de la canción que Emilio agrega desde Instagram, empezando en 0:00."""
import sys,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(AQ,'..','semana'))
from arma import *
G=1.213; h=G/4; T0=[0,G/2,G,2*G,3*G]; TM=[T(0,'n_nombre',[[0,0],[round(13*h,3),round(13*h,3)]],(1.0,1.0),osc=0.,crudo=.9)]; k=13   # k = golpes chicos (.303 s)
for c in ('n_rin','n_faro','n_cola'): TM.append(T(round(k*h,3),c,[[0,.05],[round(h,3),round(.05+h,3)]],(1.0,1.03),golpe=.9,crudo=.55,luz=1.0 if c=='n_faro' else 1.35)); k+=1
ACC=[('n_calle',.2),('n_piso',.1),('n_bengalas',.24),('n_cabina',.1),('n_frente',.1),('n_lado',.05),('n_tunel',.1),('n_salida',.2)]
for c,s in ACC: TM.append(T(round(k*h,3),c,[[0,s],[round(2*h,3),round(s+2*h,3)]],(1.01,1.04),tr='flash' if k==16 else 'latigo',golpe=1.2 if k==16 else .9,crudo=.7,luz=1.25 if c in ('n_frente','n_tunel','n_lado') else 1.0)); k+=2
F0=round(k*h,3); FIN=round(F0+4*G,2); TM.append(T(F0,'n_final',[[0,0],[round(FIN-F0,3),round(FIN-F0,3)]],(1.0,1.0),tr='flash',golpe=1.4,osc=0.,crudo=.9)); tk=lambda c: next(t['en'] for t in TM if t['clip']==c)
P=[dict(en=tk('n_lado')+.03,dur=.56,tipo='clase',a='290 HP',b='4×4',color='#1f9c54',y=1330),dict(en=round(F0+G,3),dur=round(FIN-F0-G,3),tipo='boton',a='',b='PLAY FREE IN YOUR BROWSER',link='eragames.itch.io',y=1500)]
ben=lambda t,q=1.: [g('Fast_rocket_whoosh',t,.6*q,hi=5200,d=1.0,sale=.6),g('Drum_deep_impact',t,1.1*q,v=.85),g('Big_cinematic_impact',t,.8*q,ini=2.05)]
R=lambda t,d,v0,v1,q=1.: motor(t,d,v0,v1,q); pasa=lambda t,q=1.3: g('Fast_car_drive_by',t,q,v=.95,hi=3600,pan=[-.8,.8])
S=[*ben(0),*ben(T0[1],.8),*ben(T0[2],1.1),a('Huge_crowd_cheering_victory',0,4.0,.5,ini=.9,entra=.3,sale=.4),a('Car_ignition',T0[3]-.12,1.0,1.3,sale=.1),g('Heavy_electric_shockwave_impact',T0[3],.55,hi=4200),
 R(T0[3]+.45,.34,.5,.85,.8),R(T0[3]+.82,.36,.55,.95,.9),R(T0[4],.32,.8,1.15,1.2),pasa(T0[4]+.17,1.6),a('OGA_car_tire_squeal_skid_loop_0',T0[4],.32,.3,entra=.02,sale=.15,hi=3800)]
for s in TM[1:-1]: S+=[g('Deep_air_woosh',s['en'],.55,v=1.35)]
S+=[R(13*h,3*h,.85,1.05,.9)]+[R(s['en'],2*h,*v) for s,v in zip(TM[4:-1],((.85,1.),(.9,1.05),(.75,.92),(.85,1.),(.95,1.1),(1.,1.12),(1.02,1.15),(.95,1.1)))]+[pasa(tk('n_calle')+.42),pasa(tk('n_bengalas')+.46),pasa(tk('n_salida')+.36,1.5),g('Metal_tank_gear_shift',tk('n_cabina'),.8,hi=1500),g('Metal_tank_gear_shift',tk('n_tunel'),.7,hi=1500),a('Huge_crowd_cheering_victory',tk('n_bengalas'),1.1,.45,ini=3.,entra=.1,sale=.3),
 *ben(F0,1.1),*ben(F0+G/2,1.),R(F0,1.7,.85,1.05,.9),g('Metal_tank_gear_shift',F0+1.7,.8,hi=1500),R(F0+1.72,1.5,.8,1.05,.9),g('Metal_tank_gear_shift',F0+3.2,.8,hi=1500),R(F0+3.22,FIN-F0-3.24,.85,1.1,.9),a('Huge_crowd_cheering_victory',F0,FIN-F0,.45,ini=.9,entra=.2,sale=1.),*[pasa(F0+x,.5) for x in (.9,2.1,3.0,4.1)]]
guarda('_nopal_noche',FIN,dict(verde=T0[4],fin=F0,click=FIN-.05),[],TM,P,S); os.replace(H+'/guion_nopal_noche.json',AQ+'/guion_nopal_noche.json'); print(FIN,'s')
