#!/usr/bin/env python3
"""¿Tiene acento de España? Compara el silbido de la c/z con el de la s, palabra por palabra. En España la c/z es bastante más floja (varios dB); en América suenan igual (cerca de 0). acento_espana.py audio...  (kit)"""
import sys,os,re,unicodedata,numpy as np,soundfile as sf,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from estricto_es import oye
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32)
def silbido(x,sr=24000):
    n=int(.024*sr); m=-99
    for i in range(0,len(x)-n,n//3):
        F=np.abs(np.fft.rfft(x[i:i+n]*np.hanning(n)))**2; w=np.fft.rfftfreq(n,1/sr); m=max(m,10*np.log10(F[(w>4500)&(w<9500)].sum()+1e-9))
    return m
for f in sys.argv[1:]:
    a=lee(f); a=a/np.sqrt((a[np.abs(a)>.02]**2).mean()); Z=[]; Q=[]; t=f'/tmp/_ae{os.getpid()}.wav'
    for x in np.arange(0,len(a)/24000,11):
        sf.write(t,a[int(x*24000):int((x+11)*24000)],24000); W,_,d=oye(t)
        for i,(w,s) in enumerate(W):
            u=''.join(c for c in unicodedata.normalize('NFD',w.lower()) if unicodedata.category(c)!='Mn'); u=re.sub('[^a-z]','',u); e=W[i+1][1] if i+1<len(W) else s+.5; e=min(e,s+.8)
            if e-s<.12: continue
            cz=bool(re.search('z|c[ei]',u)); ss='s' in u or 'x' in u
            if cz and not ss: Z.append((u,silbido(a[int((x+max(0,s-.03))*24000):int((x+e)*24000)])))
            elif u.count('s')>=1 and not cz and re.search('^s|[aeiou]s[aeiou]|^s[eiu]',u): Q.append((u,silbido(a[int((x+max(0,s-.03))*24000):int((x+e)*24000)])))
    if len(Z)<2 or len(Q)<2: print(f.split('/')[-1].ljust(26),'pocas palabras',len(Z),len(Q)); continue
    d=np.percentile([q for _,q in Q],75)-np.median([z for _,z in Z])
    # la s se mide con el cuartil alto, porque a veces la ventana cae fuera del silbido
    print(f.split('/')[-1].ljust(26),'la c/z es %.1f dB más floja que la s'%d,'->','ESPAÑA' if d>5 else 'dudoso' if d>2.5 else 'latino','| c/z',[f'{u} {v:.0f}' for u,v in Z][:7],'| s',[f'{u} {v:.0f}' for u,v in Q][:7])
