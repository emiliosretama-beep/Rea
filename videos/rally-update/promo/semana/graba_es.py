#!/usr/bin/env python3
"""Graba la historia por bloques seguidos (para que la emoción y las pausas fluyan): graba_es.py <historia.json> <carpeta> <tomas> [ids...]   entorno: supertonic"""
import sys,os,json,numpy as np,soundfile as sf
from supertonic import TTS
H=json.load(open(sys.argv[1])); O=sys.argv[2]; N=int(sys.argv[3]); IDS=sys.argv[4:]; os.makedirs(O,exist_ok=True); t=TTS(auto_download=False); st=t.get_voice_style(voice_name='M1'); sr=t.sample_rate
V=dict(suspenso=.98,normal=1.05,fuerza=1.08,sorpresa=1.1,euforia=1.13)
def corta(w): w=np.asarray(w,np.float32).reshape(-1); i=np.where(np.abs(w)>.012)[0]; return w[max(0,i[0]-int(.015*sr)):i[-1]+int(.07*sr)]
def di(x,v,l='es'): w,_=t.synthesize(x,voice_style=st,lang=l,total_steps=16,speed=float(v),silence_duration=.3); return corta(w)
for b in H:
    if IDS and b['id'] not in IDS: continue
    x=' '.join(q for _,q in b['f'])
    for n in range(N):
        np.random.seed(1000+37*n+ord(b['id'])); v=V[b['emo']]*(1,.96,1.04)[n%3]
        if 'Born to Rally' in x: w=np.concatenate([di('Born to Rally!',v,'en'),np.zeros(int(.22*sr),np.float32),di(x.split('Rally! ')[1],v)])
        else: w=di(x,v)
        sf.write(f'{O}/{b["id"]}_{n}.wav',w,sr)
    print(b['id'],round(len(w)/sr,2),flush=True)
print('FIN')
