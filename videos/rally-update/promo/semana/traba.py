# Busca lo que hace que una voz suene "trabada": temblor del tono (jitter), del volumen (shimmer), ruido, saltos bruscos de tono y cortes de volumen dentro de la voz
import sys,numpy as np,parselmouth
from parselmouth.praat import call
def mide(f):
    s=parselmouth.Sound(f).convert_to_mono(); p=s.to_pitch_ac(time_step=.005,pitch_floor=75,pitch_ceiling=420); h=p.selected_array['frequency']; v=h>0; pp=call(s,'To PointProcess (periodic, cc)',75,420)
    j=call(pp,'Get jitter (local)',0,0,1e-4,.02,1.3)*100; sh=call([s,pp],'Get shimmer (local)',0,0,1e-4,.02,1.3,1.6)*100; hn=call(call(s,'To Harmonicity (cc)',.01,75,.1,1.),'Get mean',0,0)
    st=12*np.log2(np.where(v,h,np.nan)/100); d=np.abs(np.diff(st)); saltos=int(np.nansum(d>2.0)); rot=int(((v[:-1]!=v[1:])).sum()/2)
    # cortes: el volumen cae y vuelve en menos de 60 ms en medio de la voz
    x=s.values[0]; sr=s.sampling_frequency; n=int(.004*sr); e=20*np.log10(np.sqrt(np.convolve(x**2,np.ones(n)/n,'same'))[::n]+1e-5); top=np.percentile(e,95); c=0
    for i in range(8,len(e)-8):
        if e[i]<min(e[i-8:i-2].max(),e[i+3:i+8].max())-14 and e[i]==e[i-3:i+4].min() and e[i-8:i-2].max()>top-14 and e[i+3:i+8].max()>top-14: c+=1
    # aspereza: cuánto tiembla el volumen entre 20 y 60 veces por segundo
    E=np.sqrt(np.convolve(x**2,np.ones(int(.003*sr))/int(.003*sr),'same'))[::int(sr/500)]; E=E/E.mean(); F=np.abs(np.fft.rfft((E-E.mean())*np.hanning(len(E))))**2; fr=np.fft.rfftfreq(len(E),1/500); asp=10*np.log10(F[(fr>18)&(fr<60)].sum()/F[(fr>1)&(fr<10)].sum())
    D=s.duration; return dict(jitter=round(j,2),shimmer=round(sh,1),armonia=round(hn,1),saltos_s=round(saltos/D,1),rupturas_s=round(rot/D,1),cortes_s=round(c/D,1),aspereza=round(asp,1))
if __name__=='__main__':
    for f in sys.argv[1:]: print(f.split('/')[-1][:30].ljust(31),mide(f))
