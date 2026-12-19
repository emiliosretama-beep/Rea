# Musica de atardecer generada en codigo (numpy). NO la hizo la skill de Remotion.
import numpy as np, wave, subprocess, sys
SR=44100; DUR=40.0; N=int(SR*DUR)
rng=np.random.default_rng(7)
BPM=90; BEAT=60/BPM; BAR=BEAT*4
L=np.zeros(N); R=np.zeros(N)
def mid(m): return 440*2**((m-69)/12)
def add(sig,t0,pan=0.0,g=1.0):
    i=int(t0*SR); 
    if i>=N: return
    s=sig[:N-i]
    L[i:i+len(s)]+=s*g*(1-max(pan,0)); R[i:i+len(s)]+=s*g*(1+min(pan,0))
def env(n,a,r):
    e=np.ones(n); na=max(1,int(a*SR)); nr=max(1,int(r*SR))
    e[:na]=np.linspace(0,1,na)[:n]; e[-nr:]*=np.linspace(1,0,nr)[:n] if n>=nr else 1
    return e
def pad(notes,dur,g=0.05):
    n=int((dur+1.2)*SR); t=np.arange(n)/SR; out=np.zeros(n)
    for m in notes:
        f=mid(m)
        for det in (-0.004,0,0.004):
            for h,a in ((1,1),(2,.5),(3,.28),(4,.14),(5,.07)):
                out+=a*np.sin(2*np.pi*f*h*(1+det)*t+h*det*40)
    out*=env(n,0.9,1.2)/ (len(notes)*3)
    # leve movimiento de brillo
    return out*g
def bass(m,dur,g=0.22):
    n=int((dur+0.3)*SR); t=np.arange(n)/SR; f=mid(m)
    s=np.sin(2*np.pi*f*t)+0.25*np.sin(2*np.pi*2*f*t)
    return s*env(n,0.02,0.25)*g
def ks(f,dur,decay=0.996,bright=0.5):
    n=int(dur*SR); p=int(SR/f); buf=rng.uniform(-1,1,p)*np.hanning(p)**0.2
    out=np.zeros(n)
    for i in range(n):
        out[i]=buf[i%p]; buf[i%p]=decay*(bright*buf[i%p]+(1-bright)*buf[(i+1)%p])
    return out
def pluck(m,dur=1.6,g=0.30,decay=0.997): return ks(mid(m),dur,decay)*g
def bell(m,dur=2.2,g=0.07):
    n=int(dur*SR); t=np.arange(n)/SR; f=mid(m)
    return (np.sin(2*np.pi*f*t)+0.4*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*2.2)*g
def kick(g=0.35):
    n=int(0.35*SR); t=np.arange(n)/SR; f=110*np.exp(-t*22)+42
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9)*g
def hat(g=0.05):
    n=int(0.06*SR); x=rng.standard_normal(n); x=np.diff(x,prepend=0)
    return x*np.exp(-np.arange(n)/SR*90)*g
# (acordes MIDI, raiz bajo, escala para melodia)  3 compases por pais
sections=[
 # Monaco: lounge, Cmaj9 Fmaj7 Am9
 dict(ch=[[60,64,67,71,74],[53,60,64,67,72],[57,60,64,67,71]],bass=[36,41,45],scale=[72,74,76,79,81,84],style='bell'),
 # Italia: C  G/B  Am con mandolina
 dict(ch=[[55,60,64,67,72],[59,62,67,71,74],[57,60,64,69,72]],bass=[36,43,45],scale=[72,74,76,77,79,81,84],style='mando'),
 # Francia: F  Dm  Gm7 valsecito suave
 dict(ch=[[53,57,60,65,69],[50,57,62,65,69],[55,58,62,65,70]],bass=[41,38,43],scale=[74,76,77,81,84,86],style='bell'),
 # Espana: Am G F (E) frigia, guitarra
 dict(ch=[[57,60,64,69,72],[55,59,62,67,71],[53,57,60,65,69]],bass=[45,43,41],scale=[69,72,73,76,77,81,84],style='guitar'),
 # Portugal: Dm Bb Gm -> cierre amplio
 dict(ch=[[50,57,62,65,69],[46,53,58,62,65],[55,58,62,65,70]],bass=[38,34,43],scale=[69,72,74,77,79,81,84],style='fado'),
]
def seq(style,k,sec,beat8):
    s=sec['scale']; 
    pat={'bell':[0,2,4,2,1,3,5,3],'mando':[0,0,2,0,4,4,2,0],'guitar':[0,1,3,1,4,3,1,0],'fado':[0,2,3,5,3,2,1,2]}[style]
    return s[pat[beat8%8]%len(s)]
for si,sec in enumerate(sections):
    t0=si*8.0
    for bi in range(3):
        tb=t0+bi*BAR
        # El ultimo compas de Portugal se alarga para el cierre
        dur=BAR+(2.5 if (si==4 and bi==2) else 0.4)
        add(pad(sec['ch'][bi],dur),tb,0,1.0)
        add(bass(sec['bass'][bi],BAR*0.95),tb,0,1.0)
        if si>=1:
            for b in (0,2): add(kick(0.28),tb+b*BEAT)
        for e in range(8):
            te=tb+e*BEAT/2
            if si>=1: add(hat(0.035 if e%2==0 else 0.05),te+BEAT/4*0,0.3 if e%2 else -0.3)
            m=seq(sec['style'],bi,sec,e+bi*3)
            # nota de acorde en arpegio
            ch=sec['ch'][bi]; m2=ch[e%len(ch)]+12
            st=sec['style']
            if st=='bell':
                if e%2==0: add(bell(m if e%4==0 else m2),te,(-0.4 if e%4 else 0.4),1.0)
            elif st=='mando':
                for k in range(3): add(pluck(m,0.5,0.14,0.994),te+k*BEAT/6,0.2)
            elif st=='guitar':
                add(pluck(m2-12 if e%2 else m,1.4,0.30),te,-0.2 if e%2 else 0.2)
            else:
                if e%2==0: add(pluck(m,2.0,0.26,0.998),te,0.0); 
                if e%4==0: add(bell(m+12,2.8,0.05),te+0.02,0.5)
# reverb: ecos con realimentacion + low pass simple
def verb(x,delays,fb=0.42,mix=0.38):
    y=x.copy()
    for d in delays:
        n=int(d*SR); tap=np.zeros_like(x); tap[n:]=x[:-n]
        for r in range(1,5):
            m=int(d*SR*r)
            if m<len(x): y[m:]+= x[:-m]*(fb**r)
    return x*(1-mix)+y*mix
L2=verb(L,[0.173,0.297,0.431]); R2=verb(R,[0.191,0.313,0.457])
# filtro paso bajo suave (calidez)
def lp(x,a=0.45):
    y=np.zeros_like(x); acc=0
    for i in range(len(x)): acc+=a*(x[i]-acc); y[i]=acc
    return y
L2=lp(L2); R2=lp(R2)
t=np.arange(N)/SR
fade=np.minimum(1,t/1.5)*np.minimum(1,(DUR-t)/2.6)
L2*=fade; R2*=fade
peak=max(abs(L2).max(),abs(R2).max()); g=0.89/peak
st=np.stack([L2*g,R2*g],1)
pcm=(st*32767).astype('<i2')
with wave.open('public/music.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','public/music.wav','-b:a','192k','public/music.mp3'],check=True)
print('ok',peak)
