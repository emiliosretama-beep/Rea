#!/usr/bin/env python3
"""La MISMA voz creada por nosotros (disena_voz.py) diciendo otro texto, en una sola toma (Qwen3-TTS Base, Apache 2.0).
   Solo con voces propias creadas por descripción o con la voz de Emilio, con su permiso. Nunca con la de otra persona, cuenta o catálogo.
   misma_voz.py <modelo_base> <ref.wav> <ref.txt> <texto.txt> <Spanish|English> <salida_prefijo> <semillas> [temperatura]"""
import sys,os,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
M,RA,RT,TX,L,O,N=sys.argv[1:8]; te=float(sys.argv[8]) if len(sys.argv)>8 else .9; torch.set_num_threads(int(os.environ.get('HILOS','4'))); t=time.time(); os.makedirs(os.path.dirname(O) or '.',exist_ok=True)
m=Qwen3TTSModel.from_pretrained(M,device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); p=m.create_voice_clone_prompt(ref_audio=RA,ref_text=open(RT).read().strip()); 
if os.environ.get('LIMPIA'):   # quién habla sale de la muestra limpia; cómo actúa, de la muestra exagerada
    q=m.create_voice_clone_prompt(ref_audio=os.environ['LIMPIA'],ref_text=open(RT).read().strip()); z=float(os.environ.get('MEZCLA','1')); p[0].ref_spk_embedding=q[0].ref_spk_embedding*z+p[0].ref_spk_embedding*(1-z)   # MEZCLA<1: entre las dos voces nuestras (la limpia pone la persona; la otra, el acento)
T=open(TX).read().strip(); print('cargado en',round(time.time()-t),flush=True)
for s in N.split(','):
    t=time.time(); torch.manual_seed(int(s)); w,sr=m.generate_voice_clone(text=T,language=L,voice_clone_prompt=p,max_new_tokens=int(len(T)*1.25)+40,temperature=te,subtalker_temperature=te); sf.write(f'{O}_{s}.wav',w[0],sr); print('ok',f'{O}_{s}',round(len(w[0])/sr,1),'s en',round(time.time()-t),flush=True)
print('FINVOZ',flush=True)
