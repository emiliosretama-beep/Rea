# Base SINTÉTICA para la voz estilo Corvette: Kokoro em_santa con acento de España. Después:
# ffmpeg -i santa.wav -af "asetrate=24000*0.93,aresample=24000,atempo=1.08" base_esp.wav   (queda en 124 Hz)
import sys,glob,numpy as np,soundfile as sf; from kokoro_onnx import Kokoro
M='/home/user/artemnovitckii/claude-animation-skills/kit/models/'; k=Kokoro(M+'kokoro-v1.0.onnx',glob.glob(M+'voices*')[0]); a,b=k.get_voice_style('em_alex'),k.get_voice_style('em_santa')
T='¡El primero fue una sorpresa! Doce carreras, once pilotos, y un solo ganador. ¿Quién lo iba a decir? Nadie. Cinco segundos, eso fue todo. Volvió con más fuerza, y lo hizo pedazos.'
for n,v in dict(santa=b).items(): x,sr=k.create(T,voice=v.astype(np.float32),speed=1.0,lang='es'); sf.write(n+'.wav',x,sr); print(n,round(len(x)/sr,1))
