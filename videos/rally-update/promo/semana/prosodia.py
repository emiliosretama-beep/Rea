# Mide cómo habla una voz: tono, cuánto sube y baja, sílabas por segundo, pausas y brillo.
import sys,numpy as np,parselmouth
from parselmouth.praat import call
def mide(f):
    s=parselmouth.Sound(f); s=s.convert_to_mono(); D=s.duration; p=s.to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=420,voicing_threshold=.5); h=p.selected_array['frequency']; v=h>0; st=12*np.log2(h[v]/100)
    I=s.to_intensity(minimum_pitch=75,time_step=.01); d=I.values[0]; t=I.xs(); top=np.percentile(d,95); hab=d>top-22; ini,fin=t[hab][0],t[hab][-1]
    pausas=[]; k=0
    for x in hab[(t>=ini)&(t<=fin)]:
        if not x: k+=1
        else:
            if k>=12: pausas.append(k*.01)
            k=0
    sua=np.convolve(d,np.ones(5)/5,'same'); pk=[i for i in range(4,len(sua)-4) if sua[i]==sua[i-4:i+5].max() and sua[i]>top-17 and np.interp(t[i],p.xs(),h)>0]; q=[]
    for i in pk:
        if not q or (sua[i]-sua[q[-1]:i].min()>1.6 and i-q[-1]>7): q.append(i)
    x=s.resample(24000).values[0]; F=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/24000); b=lambda a,c:F[(fr>=a)&(fr<c)].sum()
    # cuánto se mueve el tono dentro de cada medio segundo
    loc=[]; xs=p.xs()
    for a in np.arange(ini,fin-.6,.3):
        z=h[(xs>=a)&(xs<a+.6)]; z=z[z>0]
        if len(z)>15: loc.append(12*np.log2(np.percentile(z,90)/np.percentile(z,10)))
    act=(fin-ini)-sum(pausas)
    return dict(dur=round(D,1),tono=round(float(np.median(h[v]))),rango=round(float(np.percentile(st,95)-np.percentile(st,5)),1),mov=round(float(np.median(loc)),1),sil=round(len(q)/act,1),sil_tot=round(len(q)/(fin-ini),1),pausas=len(pausas),pmed=round(float(np.mean(pausas)) if pausas else 0,2),callado=round(100*sum(pausas)/(fin-ini)),brillo=round(float(10*np.log10(b(2000,6000)/b(150,1000))),1),din=round(float(np.percentile(d[hab],90)-np.percentile(d[hab],15)),1))
for f in sys.argv[1:]: print(f.split('/')[-1][:26].ljust(27),mide(f))
