#!/usr/bin/env python3
"""Presentación del Nopal R2 (20.4 s, sin voz): NO - PAL - R2 con bengalas, faros, detalles, acción y logo. Todo cae en los golpes de la música."""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','semana'))
from arma import *
B=60/140.04; b=lambda n: round(n*B,3); A0,A1,A2=12,20,32; FINAL=round(b(A2)+15*B+.25,2)
TM=[T(0,'p_nombre',[[0,0],[b(12),b(12)]],(1.0,1.0),osc=0.,crudo=.9)]
det=[('d_rin',2),('d_faro',1),('d_cofre',1),('d_aleron',1),('d_frente',1),('d_lado',2)]; acc=[('a_salto',2),('a_rueda',2),('a_pueblo',2),('a_nieve',2),('a_mina',2),('a_noche',2)]; n=A0; cor=[]
for i,(c,g_) in enumerate(det+acc):
    TM.append(T(b(n),c,[[0,.05],[b(g_),round(.05+b(g_),3)]],(1.0,1.03) if i<6 else (1.02,1.05),tr='flash' if n in (A0,A1) else 'latigo' if i>=6 else None,golpe=1.4 if n in (A0,A1) else .5 if i<6 else .9,crudo=.7 if c=='a_noche' else None)); cor.append((n,c,g_)); n+=g_
TM=[{k:v for k,v in t.items() if v is not None} for t in TM]
TM.append(T(b(A2),'p_final',[[0,0],[round(FINAL-b(A2),3),round(FINAL-b(A2),3)]],(1.0,1.0),tr='flash',golpe=1.2,osc=0.,crudo=.9))
P=[dict(en=b(18)+.05,dur=b(2)-.1,tipo='clase',a='290 HP',b='4×4',color='#1f9c54',y=1330),dict(en=b(A2+5),dur=round(FINAL-b(A2+5),2),tipo='boton',a='',b='PLAY FREE IN YOUR BROWSER',link='eragames.itch.io',y=1500)]
ben=lambda t,q=1.: [g('Fast_rocket_whoosh',t,.55*q,hi=5200,d=1.1,sale=.6),g('Drum_deep_impact',t,1.15*q,v=.85),g('Big_cinematic_impact',t,.95*q,ini=2.05),g('Knocking_sub_bass',t,.9*q,d=.5)]
R2=lambda t,d,v0=.62,v1=.95,q=.85: motor(t,d,v0,v1,q)
S=[*ben(0,1.),*ben(b(3),1.),*ben(b(6),1.25),a('Huge_crowd_cheering_victory',0,b(12),.35,ini=.9,entra=.6,sale=.5),a('Huge_crowd_cheering_victory',b(6),b(6)-.5,.55,ini=3.,entra=.1,sale=.4),
 a('Car_ignition',b(9)-.1,1.25,1.5,sale=.2),g('Heavy_electric_shockwave_impact',b(9),.6,hi=4200),g('Drum_deep_impact',b(9),1.1),g('Cinematic_trailer_riser',b(A0)-.04,1.,d=2.0,sale=.02),
 g('Movie_trailer_epic_impact',b(A0),1.1,ini=.9),g('Big_cinematic_impact',b(A0),1.,ini=2.05)]
for n_,c,g_ in cor:
    t=b(n_)
    if c[0]=='d': S+=[g('Drum_deep_impact',t+.01,.8,d=.4,sale=.2),g('Quick_zoom_impact',t,.5,hi=5000)]
    else: S+=[*corte(t,.8),R2(t,b(g_)-.02,.7,1.)]
S+=[g('Garage_pneumatic_screwer',b(12)+.1,.45,d=.6,sale=.2,hi=4000),a('Motocross_motorcycle_engine',b(14),b(6),.35,ini=1.2,v=.36,v1=.44,dist=.5,entra=.1,sale=.1),g('Fast_car_drive_by',b(25.6),1.,v=.8,hi=3200,pan=[-.7,.8]),g('Fast_car_drive_by',b(29.6),1.,v=.85,hi=3200,pan=[.7,-.8]),grava(b(22),b(2),.8),nieve(b(26),b(2),.5),grava(b(28),b(2),.8),
 g('Movie_trailer_epic_impact',b(A2),1.2,ini=.9),*ben(b(A2),1.1),*ben(b(A2+2),1.3),R2(b(A2),2.7,.95,.62),R2(b(A2)+2.6,3.6,.7,.9,.6),a('OGA_car_tire_squeal_skid_loop_0',b(A2)+.3,2.2,.28,entra=.1,sale=.5,hi=3800),a('Huge_crowd_cheering_victory',b(A2),FINAL-b(A2),.5,ini=.9,entra=.2,sale=1.2),g('Metal_tank_gear_shift',b(A2+5),.8,hi=1400),g('Deep_air_woosh',b(A2+5),.9,v=1.25)]
guarda('_nopal',FINAL,dict(verde=b(A0),fin=b(A2),click=b(A2+13),huecos=[[b(A0)-.42,b(A0)],[b(A2)-.4,b(A2)]]),[],TM,P,S)
os.replace(H+'/guion_nopal.json',os.path.join(os.path.dirname(os.path.abspath(__file__)),'guion_nopal.json')); print(FINAL,'s',len(TM),'tomas')
