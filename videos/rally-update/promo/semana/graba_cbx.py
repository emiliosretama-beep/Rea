#!/usr/bin/env python3
"""Graba la historia por bloques con el motor expresivo (ver cbx_es.py): graba_cbx.py <base_sintetica.wav> <historia.json> <carpeta> <toma_ini> <toma_fin> [ids]   entorno: vozlab"""
import sys,os,json,time,numpy as np,torch,soundfile as sf; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cbx_es import carga
base,HF,O,n0,n1=sys.argv[1:6]; ids=sys.argv[6:]; torch.set_num_threads(2); os.makedirs(O,exist_ok=True); m=carga(); m.prepare_conditionals(base,exaggeration=1.4)
EX=dict(suspenso=(1.1,.4,.85),normal=(1.2,.4,.85),fuerza=(1.4,.4,.9),sorpresa=(1.4,.4,.9),euforia=(1.5,.4,.9))
if os.environ.get('EXA'): EX={k:(float(os.environ['EXA']),float(os.environ.get('CBCFG','.5')),float(os.environ.get('CBTEMP','.75'))) for k in EX}   # misma intensidad en todo: narrador serio
def corta(w): w=np.asarray(w,np.float32).reshape(-1); i=np.where(np.abs(w)>.012*np.abs(w).max()/.5)[0]; return w[max(0,i[0]-int(.015*m.sr)):i[-1]+int(.08*m.sr)]
def di(x,e,l='es'): ex,c,t=EX[e]; return corta(m.generate(x,language_id=l,exaggeration=ex,cfg_weight=c,temperature=t).squeeze().numpy())
for n in range(int(n0),int(n1)):
    for b in json.load(open(HF)):
        if ids and b['id'] not in ids: continue
        t=time.time(); torch.manual_seed(500+31*n+ord(b['id'])); x=' '.join(q for _,q in b['f'])
        if 'Born to Rally' in x: w=np.concatenate([di('Born to Rally!',b['emo'],'en'),np.zeros(int(.22*m.sr),np.float32),di(x.split('Rally! ')[1],b['emo'])])
        else: w=di(x,b['emo'])
        sf.write(f'{O}/{b["id"]}_{n}.wav',w,m.sr); print('ok',b['id'],n,round(len(w)/m.sr,1),'s en',round(time.time()-t),flush=True)
print('FINCBX',flush=True)
