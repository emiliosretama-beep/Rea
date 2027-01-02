# Cómo actúa una voz, tirada por tirada: tono, golpe, final, fuerza, velocidad y el silencio que deja antes. Luego, cuánto contrasta una frase con otra.
import sys,numpy as np,parselmouth
def tiradas(f):
    s=parselmouth.Sound(f).convert_to_mono(); p=s.to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=450,voicing_threshold=.5); h=p.selected_array['frequency']; xs=p.xs(); I=s.to_intensity(minimum_pitch=75,time_step=.01); d=np.interp(xs,I.xs(),I.values[0]); top=np.percentile(d,95); on=d>top-22; M=np.median(h[h>0]); T=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j:j+13].any(): j+=1
            if (j-i)*.01>.3: T.append((i,j))
            i=j
        else: i+=1
    R=[]; ant=None
    for a,b in T:
        z=h[a:b]; zz=z[z>0]
        if len(zz)<15: continue
        st=12*np.log2(zz/M); dd=np.convolve(d[a:b],np.ones(5)/5,'same'); pk=[k for k in range(3,len(dd)-3) if dd[k]==dd[k-3:k+4].max() and dd[k]>top-17 and z[k]>0]; n=1+sum(1 for x,y in zip(pk,pk[1:]) if y-x>7); q=int(np.argmax(np.where(z>0,z,0)))/max(1,b-a)
        R.append(dict(t=a*.01,dur=(b-a)*.01,tono=float(np.median(st)),pico=float(np.percentile(st,97)),donde=q,fin=float(np.median(st[-8:])),fuerza=float(np.percentile(d[a:b],75)-top),vel=n/((b-a)*.01),antes=0 if ant is None else (a-ant)*.01)); ant=b
    return R,M
if __name__=='__main__':
    for f in sys.argv[1:]:
        R,M=tiradas(f); v=lambda k:np.array([r[k] for r in R]); print('==',f.split('/')[-1],'normal %.0f Hz'%M,len(R),'tiradas'); print('  CONTRASTE entre frases -> tono ±%.1f st | pico ±%.1f | fuerza ±%.1f dB | velocidad ±%.1f síl/s | silencio %.2f a %.2f s'%(v('tono').std(),v('pico').std(),v('fuerza').std(),v('vel').std(),np.percentile(v('antes')[1:],10),np.percentile(v('antes')[1:],95)))
        if len(sys.argv)<4 or '-v' in sys.argv: [print('   %5.1fs dura %.1f calla antes %.2f tono %+.1f pico %+.1f (al %d%%) cierra %+.1f fuerza %+.1f vel %.1f'%(r['t'],r['dur'],r['antes'],r['tono'],r['pico'],100*r['donde'],r['fin'],r['fuerza'],r['vel'])) for r in R]
