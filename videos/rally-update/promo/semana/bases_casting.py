import glob,numpy as np,soundfile as sf; from kokoro_onnx import Kokoro
M='/home/user/artemnovitckii/claude-animation-skills/kit/models/'; k=Kokoro(M+'kokoro-v1.0.onnx',glob.glob(M+'voices*')[0]); print([v for v in k.get_voices() if v[1]=='m'])
T='El primero fue una sorpresa. Doce carreras, once pilotos y un solo ganador. Nadie lo vio venir. Cinco segundos de ventaja. Un año después, volvió con más potencia, y la cifra bajó otra vez.'
for n in ('em_alex','am_onyx','am_michael','am_fenrir','am_puck','am_adam','bm_george','bm_lewis','bm_daniel','im_nicola','pm_alex','pm_santa'):
    if n in k.get_voices(): x,sr=k.create(T,voice=n,speed=1.0,lang='es'); sf.write(n+'.wav',x,sr)
