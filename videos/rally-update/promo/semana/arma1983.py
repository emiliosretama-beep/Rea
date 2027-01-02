#!/usr/bin/env python3
"""1983 en español con la voz oficial (Gemini concierge-4). La voz es una sola toma y manda: el segundo del video es el segundo del audio, y cada escena entra con su palabra.
   arma1983.py <W>   (antes: corta_oficial.py)   -> guion1983.json"""
import sys; W=sys.argv[1]
from arma6 import *
import numpy as np
S0=[dict(s) for s in S]; TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); SUB=json.load(open(H+'/subtitulos_hablada.json')); HI={i:t for b in json.load(open(H+'/historia1983hablada.json')) for i,t in b['f']}
w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.07: round(w(f,n)-a,3)
CF=e('6a',0,.1)
L=[(0,'6_gancho',0,{}),(e('1a',13,.18),'6_c_polvo',.3,dict(golpe=1.1)),(e('1b',0,.1),'6_k_nieve',.3,dict(tr='flash',golpe=1.2)),(e('1b',6),'6_k_84',1.0,{}),(e('1c',0,.1),'6_k_salto',0,{}),
 (e('1d'),'6_k_84',.2,dict(golpe=.7)),(e('1d',2),'6_g_k',.5,dict(golpe=.7)),(e('1d',4),'6_k_84',2.4,dict(golpe=.7)),(e('1d',6),'6_k_lado',.3,dict(golpe=.7)),(e('1d',9),'6_k_84b',1.2,dict(golpe=.7)),
 (e('2a',0,.1),'6_c_frente',.2,dict(tr='latigo')),(e('2b',5),'6_c_persigue',.3,dict(golpe=.7)),(e('2b',9),'6_c_victoria',.9,dict(golpe=.9)),(e('2c',0,.1),'6_c_curva',.1,{}),
 (e('3a',0,.1),'6_c_monte',.2,dict(tr='latigo')),(e('3a',6,.1),'6_c_monte2',1.4,{}),(e('3b',0,.1),'6_tunel',.7,{}),(e('3c',0,.12),'6_para',0,dict(tr='latigo',osc=.5)),(e('3c',10),'6_para',2.3,dict(golpe=1.3,osc=.5,z=(1.32,1.45),c=(.5,.55))),
 (e('3d',0,.1),'6_c_publico',.9,dict(tr='flash',golpe=1.2)),(e('3d',3),'6_c_victoria',.3,dict(golpe=.8)),(e('4a',0,.12),'6_k_salto',1.0,{}),(e('4a',4),'6_g_k2',.75,dict(tr='franjas',golpe=1.)),(e('4a',5),'6_g_c',.4,dict(golpe=1.)),(e('4a',9),'6_k_84',1.6,dict(golpe=1.)),(e('4a',11),'6_g_c2',.35,dict(golpe=1.)),
 (e('4b',0,.1),'6_c_persigue',1.95,{}),(e('4b',6),'6_vacio',0,dict(golpe=0.,osc=.35,z=(1.0,1.2),c=(.55,.5))),(e('4c',0,.1),'6_vs',0,dict(tr='flash',golpe=1.3,z=(1.0,1.03),osc=.5)),(e('4c',7),'6_c_victoria',1.6,dict(golpe=1.)),(e('4c',10),'6_c_frente',3.2,dict(golpe=1.6)),
 (e('5a',0,.12),'6_k_lado',.6,dict(tr='latigo')),(e('5a',3),'6_k_84b',1.3,{}),(e('5b',0,.1),'6_c_polvo',.05,{}),(e('5b',8),'6_gancho',2.6,{}),
 (e('5c',0,.12),'6_n_cola',.4,dict(retro=0,tr='flash',golpe=2.)),(e('5c',5),'6_menu_es',.35,dict(retro=0,tr='latigo',osc=.3,z=(1.0,1.02))),(e('5d',0,.1),'6_n_cab',.3,dict(retro=0,tr='latigo')),(e('5d',4),'6_n_cola',2.2,dict(retro=0,tr='franjas')),(e('5d',6),'6_n_lado',.8,dict(retro=0,golpe=1.))]
import subprocess
D=H+'/../../tomas-1983/'; LAR={}
for k,(en,c,s,x) in enumerate(L):   # ninguna toma se congela: si no alcanza, avisa
    if c not in LAR: LAR[c]=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+c+'.mp4'],capture_output=True,text=True).stdout)
    d=(L[k+1][0] if k+1<len(L) else CF)-en
    if s+d>LAR[c]-.03: s2=round(LAR[c]-.03-d,3); print('ajusta' if s2>=0 else 'NO ALCANZA',c,round(en,2),'dura',round(d,2),s,'->',max(0,s2)); L[k]=(en,c,max(0,s2),x)
TM=[R(en,(L[k+1][0] if k+1<len(L) else CF),c,s,**x) for k,(en,c,s,x) in enumerate(L)]
en=lambda c,n=0: [q[0] for q in L if q[1]==c][n]
VI=(0,4.6,7.0,9.0,9.8,10.6,11.4,12.6,16.2,18.6,22.2,23.8,25.8,29.0,31.0,33.0,34.2,35.4,36.6,37.8,39.8,43.0,46.2,48.2,51.8,53.0,54.2,56.2,57.4,59.0)   # escenas de la versión en inglés -> lugar nuevo, para mover sus efectos
NV=[0,*[L[j][0] for j in (2,4,5,6,7,8,10,13,14,15,16,17,19,20,22,23,24,25,26,27,28,31,33,35,36,37,38,39)],CF]; assert len(VI)==len(NV); f=lambda t: round(float(np.interp(t,VI,NV)),3)
S=[]
for s in S0:
    if s['en']>=58.8: continue
    q=dict(s,en=f(s['en']))
    if s.get('entra') and s.get('d',0)>=.8: q['d']=round(max(.3,f(s['en']+s['d'])-q['en']),3)
    if s['s']=='Garage_pneumatic_screwer': q['en']=round(w('3c',10)-.2,3)   # la pistola suena en el hueco entre las dos frases
    if s['s']=='Metal_tank_gear_shift': q['hi']=1300
    S.append(q)
EX={'1a':{'ya':1},'4c':{'y':330,'cola':.45},'4b':{'cola':.5},'5c':{'y':400},'5d':{'cola':.4}}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB[i],**EX.get(i,{})) for i in EN]
FV=EN['6b']+TI['6b']['dur']; CC=round(FV+.12,3); FINAL=round(CC+1.2,2); BO=e('6a',3); h=w('6b'); SF=len(S)
P,S1,F=fin(CF,CC,BO); S+=S1   # fin() devuelve logo + botón, sus sonidos y la toma final
P[0]['dur']=round(h-CF-.15,2); P[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR'); t83=e('4c',0,.1); t84=e('5a',0,.12); neo=e('5c',0,.12); d2=round(e('4c',7)-t83,2)
P=[dict(en=0,dur=round(t83,2),tipo='vhs',a='PLAY ▶ 1983',x=330,y=215),dict(en=round(t84,2),dur=round(neo-t84,2),tipo='vhs',a='PLAY ▶ 1984',x=330,y=215),dict(en=round(t83,2),dur=d2,tipo='clase',a='4×4',b='TRACCIÓN EN LAS 4',color='#5a6472',y=880),dict(en=round(t83,2),dur=d2,tipo='clase',a='4×2',b='TRACCIÓN TRASERA',color='#e10600',y=1135),
 dict(en=round(w('5d',4),2),dur=round(CF-w('5d',4)-.05,2),tipo='clase',a='RALLY LEGEND',b='CENTELLA 82',color='#ff8a00',y=1400),*P,dict(en=round(h-.05,2),dur=round(FINAL-h+.05,2),tipo='comenta',a='¿SABÉIS QUÉ COCHE<br>ES EL <em>DE VERDAD?</em>',b='OS LEO ABAJO',y=500)]
S+=[g('Drum_deep_impact',w('1a',13),.9,d=.6,sale=.3),g('Drum_deep_impact',w('3c',10),.9,d=.6,sale=.3),g('Drum_deep_impact',w('4c',10),1.1,d=.7,sale=.35),C4(e('4a',0,.12),1.1,.8),CE(e('5b',8),1.7,.6),g('Cinematic_trailer_riser',CF-.05,.7,d=1.4,sale=.02),g('Deep_air_woosh',h,.9,v=1.25),g('Drum_deep_impact',h+.04,.9,d=.7,sale=.35)]
guarda('1983',FINAL,dict(verde=en('6_k_nieve'),fin=CF,click=CC,apagada=[[en('6_c_monte'),en('6_c_publico')]],huecos=[[en('6_vacio'),t83],[round(neo-.4,3),neo]]),V,[*TM,F],P,S,voz_lista=True); print('dura',FINAL)
