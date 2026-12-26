#!/usr/bin/env python3
"""Narración de corrido con Chatterbox (voz de fábrica): varias tomas por bloque de bloques.json; se detiene al tener 2 buenas.
   python3 voz_bloques.py <bloques.json> <carpeta>     entorno: chatterbox-tts + sherpa-onnx (Parakeet comprueba cada toma)"""
import os,sys; os.environ['HF_HUB_OFFLINE']='1'
import re,glob,json,difflib,torch,torchaudio as ta,numpy as np,sherpa_onnx
torch.set_num_threads(4)
from chatterbox.tts import ChatterboxTTS
B=json.load(open(sys.argv[1])); O=sys.argv[2]; os.makedirs(O,exist_ok=True)
M=glob.glob('/home/user/artemnovitckii/claude-animation-skills/kit/models/sherpa-onnx-nemo-parakeet*/')[0]; r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=2)
N={'break':'brake','1':'one','2':'two','3':'three','4':'four','10':'ten','12':'twelve','5':'five','30':'thirty'}; lim=lambda s:[N.get(w,w) for w in re.sub(r"[^a-z0-9' ]",' ',s.lower().replace('500','five hundred').replace('300','three hundred').replace('25','twenty five').replace('1983','nineteen eighty three').replace("manufacturers'",'manufacturers').replace("manufacturer's",'manufacturers')).split()]
m=ChatterboxTTS.from_pretrained(device='cpu'); bien={b:0 for b in B}
for k,(sem,ex,cfg) in enumerate([(917,.65,.35),(934,.75,.35),(951,.6,.4),(968,.8,.35)] if os.environ.get('CALMA') else [(934,1.0,.35),(917,.9,.4),(951,1.0,.4),(968,.8,.45),(985,1.05,.35)]):
    for b,ps in B.items():
        if bien[b]>=2: continue
        x=' '.join(t for _,t in ps); torch.manual_seed(sem); w=m.generate(x,exaggeration=ex,cfg_weight=cfg,temperature=.8); a=ta.functional.resample(w,m.sr,16000)[0].numpy(); s=r.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4000,np.float32),a,np.zeros(4000,np.float32)]); r.decode_stream(s)
        ok=difflib.SequenceMatcher(None,lim(x),lim(s.result.text)).ratio(); bien[b]+=ok>.97; ta.save(f'{O}/{b}_{k}.wav',w,m.sr); print(f'{b}_{k} ok {ok:.2f} {w.shape[1]/m.sr:.1f}s | {s.result.text}',flush=True)
print('FIN',{b:n for b,n in bien.items() if n<1},flush=True)
