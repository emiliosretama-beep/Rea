"""Voz de fábrica en español (Kokoro) dicha con más emoción: sube el tono, abre el rango y quita las pausas. No imita el timbre de nadie."""
import sys,glob,numpy as np,soundfile as sf,parselmouth
from parselmouth.praat import call
def anima(f,o,tono=160,k=1.4,lim=9):
    s=parselmouth.Sound(f); m=call(s,'To Manipulation',.01,75,420); pt=call(m,'Extract pitch tier'); n=call(pt,'Get number of points'); P=[(call(pt,'Get time from index',i+1),call(pt,'Get value at index',i+1)) for i in range(n)]
    med=np.median([v for _,v in P]); call(pt,'Remove points between',0,s.duration)
    for t,v in P:
        d=np.clip(12*np.log2(v/med)*k,-lim,lim+3); call(pt,'Add point',t,float(np.clip(tono*2**(d/12),80,400)))
    call([pt,m],'Replace pitch tier'); r=call(m,'Get resynthesis (overlap-add)'); sf.write(o,r.values[0],int(r.sampling_frequency))
if __name__=='__main__': anima(sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]))
