#!/usr/bin/env python3
"""Casting: la misma frase con varias voces base SINTÉTICAS. casting_es.py <carpeta_salida> <base1.wav> [base2.wav...]   (vozlab)   TXT= cambia la frase"""
import sys,os,time,torch,numpy as np,soundfile as sf; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cbx_es import carga
T=os.environ.get('TXT','En mil novecientos ochenta y tres, un carro así no tenía ninguna oportunidad de ganar. Y ganó.'); O=sys.argv[1]; os.makedirs(O,exist_ok=True); torch.set_num_threads(2); m=carga()
for b in sys.argv[2:]:
    n=os.path.basename(b)[:-4]; t=time.time(); torch.manual_seed(int(os.environ.get('SEM','702'))); m.prepare_conditionals(b,exaggeration=.6); w=m.generate(T,language_id='es',exaggeration=.6,cfg_weight=.5,temperature=.75).squeeze().numpy(); sf.write(f'{O}/{n}.wav',w,m.sr); print('ok',n,round(len(w)/m.sr,1),'s en',round(time.time()-t),flush=True)
print('FINCAST',flush=True)
