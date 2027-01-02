#!/usr/bin/env python3
"""Chatterbox multilingüe en español, con una voz base SINTÉTICA (Supertonic M1). Nunca usar de base la voz de una persona ni de otra cuenta.
   cbx_es.py <base.wav> <frases.json> <carpeta> <exageracion> <cfg> <temperatura> <tomas> [ids]     frases: {"id":"texto"}"""
import sys,os,json,time,torch,soundfile as sf
from pathlib import Path
from safetensors.torch import load_file
from huggingface_hub import hf_hub_download
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C,T3,T3Config,S3Gen,VoiceEncoder,MTLTokenizer
def carga():
    d=Path(hf_hub_download('ResembleAI/chatterbox','t3_mtl23ls_v2.safetensors',local_files_only=True)).parent
    ve=VoiceEncoder(); ve.load_state_dict(load_file(d/'ve.safetensors')); ve.eval(); t3=T3(T3Config.multilingual()); s=load_file(d/'t3_mtl23ls_v2.safetensors'); t3.load_state_dict(s['model'][0] if 'model' in s else s); t3.eval()
    g=S3Gen(); g.load_state_dict(load_file(d/'s3gen.safetensors'),strict=False); g.eval(); return C(t3,g,ve,MTLTokenizer(str(d/'grapheme_mtl_merged_expanded_v1.json')),'cpu')
if __name__=='__main__':
    base,fr,O,ex,cfg,te,n=sys.argv[1:8]; ids=sys.argv[8:]; torch.set_num_threads(int(os.environ.get('HILOS','2'))); os.makedirs(O,exist_ok=True); m=carga(); m.prepare_conditionals(base,exaggeration=float(ex)); D=json.load(open(fr))
    for i,x in D.items():
        if ids and i not in ids: continue
        for k in range(int(n)):
            t=time.time(); torch.manual_seed(100+k); w=m.generate(x,language_id='es',exaggeration=float(ex),cfg_weight=float(cfg),temperature=float(te)); f=f'{O}/{i}_{ex}-{cfg}-{k}.wav'; sf.write(f,w.squeeze().numpy(),m.sr); print('ok',f.split('/')[-1],round(w.shape[-1]/m.sr,1),'s en',round(time.time()-t),flush=True)
    print('FINCBX',flush=True)
