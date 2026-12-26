#!/usr/bin/env python3
"""Pasa una actuación (creada con disena_voz.py) a nuestra voz B: mismas pausas, sorpresas y ritmo, dicho por B. Chatterbox VC (MIT).
   Solo voces propias o creadas por descripción, en los dos lados. pasa_actuacion.py <voz_objetivo.wav> <carpeta_salida> actuacion1.wav [...]   (vozlab)"""
import sys,os,time,torch,soundfile as sf; from pathlib import Path; from huggingface_hub import hf_hub_download; from chatterbox.vc import ChatterboxVC
obj,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True); torch.set_num_threads(int(os.environ.get('HILOS','2'))); m=ChatterboxVC.from_local(Path(hf_hub_download('ResembleAI/chatterbox','s3gen.safetensors',local_files_only=True)).parent,'cpu'); m.set_target_voice(obj)
for f in sys.argv[3:]: t=time.time(); torch.manual_seed(7); w=m.generate(f).squeeze().numpy(); g=f'{O}/{os.path.basename(f)}'; sf.write(g,w,m.sr); print('ok',g,round(len(w)/m.sr,1),'s en',round(time.time()-t),flush=True)
