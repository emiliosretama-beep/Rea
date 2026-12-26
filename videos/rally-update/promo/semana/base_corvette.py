# Base SINTÉTICA y seria para la voz estilo Corvette: Kokoro em_santa con acento de España. Después:
# ffmpeg -i serio.wav -af "asetrate=24000*0.935,aresample=24000,atempo=1.07" base_seria.wav   (125 Hz)
import sys,glob,numpy as np,soundfile as sf; from kokoro_onnx import Kokoro
M='/home/user/artemnovitckii/claude-animation-skills/kit/models/'; k=Kokoro(M+'kokoro-v1.0.onnx',glob.glob(M+'voices*')[0]); a,b=k.get_voice_style('em_alex'),k.get_voice_style('em_santa')
T='El primero fue una sorpresa. Doce carreras, once pilotos y un solo ganador. Nadie lo vio venir. Cinco segundos de ventaja. Un año después, volvió con más potencia, y la cifra bajó otra vez.'
for n,v in dict(santa=b).items(): x,sr=k.create(T,voice=v.astype(np.float32),speed=1.0,lang='es'); sf.write('serio.wav',x,sr); print(n,round(len(x)/sr,1))
