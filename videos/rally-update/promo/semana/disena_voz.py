#!/usr/bin/env python3
"""Crea una voz ORIGINAL a partir de una descripción (Qwen3-TTS VoiceDesign, Apache 2.0). No usa audio de nadie.
   disena_voz.py <modelo> <salida> <disenos.json> <texto.txt> <Spanish|English> <semillas> [ids...]"""
import sys,os,json,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
M,O,DJ,TX,L,N=sys.argv[1:7]; ids=sys.argv[7:]; os.makedirs(O,exist_ok=True); torch.set_num_threads(int(os.environ.get('HILOS','4'))); t=time.time()
m=Qwen3TTSModel.from_pretrained(M,device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); print('cargado en',round(time.time()-t),flush=True); T=open(TX).read().strip()
for k,d in json.load(open(DJ)).items():
    if ids and k not in ids: continue
    for s in N.split(','):
        t=time.time(); torch.manual_seed(int(s)); w,sr=m.generate_voice_design(text=T,language=L,instruct=d,max_new_tokens=int(len(T)*1.25)+40,temperature=float(os.environ.get('CBTEMP','.8'))); f=f'{O}/{k}_{s}.wav'; sf.write(f,w[0],sr); print('ok',f.split('/')[-1],round(len(w[0])/sr,1),'s en',round(time.time()-t),flush=True)
print('FINDIS',flush=True)
