#!/usr/bin/env python3
"""Voz en español que reemplaza a Alex (se oía tartamuda): Supertonic 3, voz M1, sin retocar el tono. Hace varias tomas de cada frase con la duración que cabe en el montaje.
   python3 voz_es2.py <frases.json> <tiempos.json de la versión anterior | -> <carpeta> [tomas]     entorno: supertonic, soundfile
   Licencia OpenRAIL: se puede usar en los videos, pero hay que decir que la voz está hecha con IA."""
import sys,os,json,numpy as np,soundfile as sf
from supertonic import TTS
D=json.load(open(sys.argv[1])); V=json.load(open(sys.argv[2])) if sys.argv[2]!='-' else {}; O=sys.argv[3]; N=int(sys.argv[4]) if len(sys.argv)>4 else 4; os.makedirs(O,exist_ok=True)
t=TTS(auto_download=False); st=t.get_voice_style(voice_name='M1'); sr=t.sample_rate
def corta(w): w=np.asarray(w,np.float32).reshape(-1); i=np.where(np.abs(w)>.012*np.abs(w).max()/.8)[0]; return w[max(0,i[0]-int(.012*sr)):i[-1]+int(.05*sr)]
def di(x,v,lang='es',p=14): w,_=t.synthesize(x,voice_style=st,lang=lang,total_steps=p,speed=float(v),silence_duration=.1); return corta(w)
def frase(x,v):   # "Born to Rally" se dice en inglés con la misma voz
    if 'Born to Rally' not in x: return di(x,v)
    a,b=x.split('Born to Rally!'); return np.concatenate([di('Born to Rally!',v,'en'),np.zeros(int(.09*sr),np.float32),di(b.strip(' !'),v)])
for k,x in D.items():
    np.random.seed(1); d0=len(frase(x,1.05))/sr; ob=V.get(k,{}).get('dur',d0)-.03; v=float(np.clip(1.05*d0/ob,.95,1.32))
    for n in range(N):
        np.random.seed(100+n); w=frase(x,v); d=len(w)/sr
        if abs(d/ob-1)>.06: np.random.seed(100+n); w=frase(x,np.clip(v*d/ob,.92,1.36))
        sf.write(f'{O}/{k}_{n}.wav',w/np.abs(w).max()*.8,sr)
    print(k,f'pide {ob:.2f}s velocidad {v:.2f} sale {len(w)/sr:.2f}s',flush=True)
print('FIN')
