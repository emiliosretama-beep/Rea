#!/usr/bin/env python3
"""Abre sitio para el copiloto y los 2 segundos de decidir: solo alarga tres silencios que ya estaban en la voz, no toca las frases. hueco_copiloto.py <W> [rondas en JSON: [[ronda, frase de antes, frase de la respuesta, [notas]]...]]  -> actualiza entradas.json y escribe rondas.json; deja <W>/audio_guia.wav para escuchar"""
import sys,json,os,subprocess,numpy as np,soundfile as sf
from scipy import signal
W=sys.argv[1]; C=os.environ['VIDEOS_TMP']+'/copi_es'; TI=json.load(open(W+'/voz/tiempos.json')); F=json.load(open(W+'/voz/entradas_0.json')) if os.path.exists(W+'/voz/entradas_0.json') else json.load(open(W+'/voz/entradas.json')); json.dump(F,open(W+'/voz/entradas_0.json','w'))
RON=json.loads(sys.argv[2]) if len(sys.argv)>2 else [('a','2a','2b',['L6']),('b','3a','3b',['R3','long']),('c','4a','4b',['caution','L6','wIce'])]; SR=48000
lee=lambda k:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{C}/{k}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
ids=list(F); d=0.; EN={}; R=[]
for i in ids:
    for n,ant,res,ks in RON:
        if i==res:
            t0=EN[ant]+TI[ant]['dur']+.3; dur=sum(len(lee(k))/SR for k in ks)+.03*len(ks); fin=t0+dur; d=fin+2.0-F[i]; R.append(dict(r=n,ks=ks,copi=round(t0,3),fin=round(fin,3),res=round(fin+2.0,3)))
    EN[i]=round(F[i]+d,3)
json.dump(EN,open(W+'/voz/entradas.json','w')); json.dump(R,open(W+'/voz/rondas.json','w')); N=int((EN[ids[-1]]+TI[ids[-1]]['dur']+.5)*SR); y=np.zeros(N)
for i in ids: a,_=sf.read(f'{W}/voz/{i}.wav'); k=int(EN[i]*SR); y[k:k+len(a)]+=a[:N-k]
for r in R:
    a=np.concatenate([np.r_[lee(k),np.zeros(int(.03*SR))] for k in r['ks']]); a=signal.sosfilt(signal.butter(2,[380,3600],'band',fs=SR,output='sos'),a/np.abs(a).max()); a=np.tanh(a*2.2)*.42; k=int(r['copi']*SR); y[k:k+len(a)]+=a
    for j in range(4): t=np.arange(int(.05*SR))/SR; b=.16*np.sin(2*np.pi*(1100 if j%2==0 else 850)*t)*np.exp(-t*60); k=int((r['fin']+j*.5)*SR); y[k:k+len(b)]+=b
sf.write(W+'/audio_guia.wav',y,SR); print(R,'dura',round(N/SR,1))
