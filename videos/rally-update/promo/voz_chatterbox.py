#!/usr/bin/env python3
"""Voz actuada con Chatterbox (Resemble AI, licencia MIT; añade una marca de agua inaudible). Usa su voz de fábrica, no copia a nadie.
   Entorno aparte: pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu ; pip install chatterbox-tts 'setuptools<81'
   python3 voz_chatterbox.py <emocion 0-1.5> <cfg> <carpeta_salida> [ids]      luego: voz.py <trabajo> <carpeta_salida>"""
import sys,json,time,torch,torchaudio as ta,os
torch.set_num_threads(4)
from chatterbox.tts import ChatterboxTTS
m=ChatterboxTTS.from_pretrained(device='cpu'); G=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/guion.json'))['voz']; ex=float(sys.argv[1]); cfg=float(sys.argv[2]); out=sys.argv[3]; ids=sys.argv[4].split(',') if len(sys.argv)>4 else [g['id'] for g in G]; os.makedirs(out,exist_ok=True)
for g in G:
    if g['id'] not in ids or os.path.exists(f'{out}/{g["id"]}.wav'): continue
    torch.manual_seed(11); t=time.time(); w=m.generate(g['di'],exaggeration=ex,cfg_weight=cfg,temperature=.8); ta.save(f'{out}/{g["id"]}.wav',w,m.sr); print(g['id'],'dur %.1f tardo %.0f'%(w.shape[1]/m.sr,time.time()-t),flush=True)
print('FIN',flush=True)
