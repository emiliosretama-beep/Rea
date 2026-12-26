#!/usr/bin/env python3
"""Narración de corrido con Chatterbox: 6 bloques, 4 tomas cada uno, en corr/. Se usa la toma 2 (la más emocionada).
   Mismo entorno que voz_chatterbox.py más sherpa-onnx."""
import os; os.environ['HF_HUB_OFFLINE']='1'
import re,glob,difflib,json,time,torch,torchaudio as ta,numpy as np,sherpa_onnx
torch.set_num_threads(4)
from chatterbox.tts import ChatterboxTTS
M=glob.glob('/home/user/artemnovitckii/claude-animation-skills/kit/models/sherpa-onnx-nemo-parakeet*/')[0]; r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=2)
N={'11':'eleven','3':'three'}; lim=lambda s:[N.get(w,w) for w in re.sub(r"[^a-z0-9' ]",' ',s.lower()).split()]
m=ChatterboxTTS.from_pretrained(device='cpu'); os.makedirs('corr',exist_ok=True)
C={'A':"So, I made a rally game, and it just got its biggest update ever!",
 'B':"Brand new look, eleven cars, and it used to be three!",
 'C':"Race on gravel, it comes out filthy, race on snow, it comes out white!",
 'D':"And if you crash, the damage follows you to the next stage!",
 'E':"There's a crowd now, no pressure, and every Monday, a new weekly challenge!",
 'F':"Born to Rally! Play it right now, in your browser!"}
for k in range(4):
    for i,x in C.items():
        torch.manual_seed(900+k*17); ex=(.7,.85,1.0,.8)[k]; w=m.generate(x,exaggeration=ex,cfg_weight=(.45,.4,.35,.5)[k],temperature=.8); a=ta.functional.resample(w,m.sr,16000)[0].numpy(); s=r.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4000,np.float32),a,np.zeros(4000,np.float32)]); r.decode_stream(s); ok=difflib.SequenceMatcher(None,lim(x),lim(s.result.text)).ratio(); ta.save(f'corr/{i}_{k}.wav',w,m.sr); print(f'{i}{k} ok {ok:.2f} {w.shape[1]/m.sr:.1f}s | {s.result.text}',flush=True)
print('FIN',flush=True)
