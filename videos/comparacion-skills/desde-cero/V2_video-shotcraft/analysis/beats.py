import sys, json, numpy as np, librosa
from scipy.signal import butter, sosfilt
path, out = sys.argv[1], sys.argv[2]
y, sr = librosa.load(path, sr=None, mono=True)
dur = len(y)/sr
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, tightness=400, units="time")
i = np.arange(len(beats)); A = np.vstack([i, np.ones_like(i)]).T
(T, t0), *_ = np.linalg.lstsq(A, beats, rcond=None)
res = beats-(t0+i*T)
# candidates 0.5x/1x/2x coverage vs onset env
oenv = librosa.onset.onset_strength(y=y, sr=sr); ot = librosa.times_like(oenv, sr=sr)
pk = librosa.util.peak_pick(oenv, pre_max=3, post_max=3, pre_avg=5, post_avg=5, delta=0.3*oenv.std(), wait=4)
pt = ot[pk]
cands = {}
for name,f in (("0.5x",2.0),("1x",1.0),("2x",0.5)):
    Tc = T*f; n = int((dur-t0)/Tc); g = t0+np.arange(n)*Tc
    d = np.array([np.min(np.abs(pt-x)) for x in g])
    cands[name] = dict(bpm=60/Tc, match=float((d<0.03).mean()), mean_abs_ms=float(d.mean()*1000))
# kick
sos = butter(4,[40,160],btype="band",fs=sr,output="sos")
kenv = librosa.onset.onset_strength(y=sosfilt(sos,y), sr=sr); kt = librosa.times_like(kenv, sr=sr)
n = int((dur-t0)/T)
ke = [(k, float(kenv[np.argmin(abs(kt-(t0+k*T)))])) for k in range(n)]
rms = librosa.feature.rms(y=y)[0]; rt = librosa.times_like(rms, sr=sr)
sec = [float(rms[(rt>=s)&(rt<s+T*4)].mean()) for s in (t0+np.arange(0,n,4)*T)]
slope = np.polyfit(i, res, 1)[0]
json.dump(dict(file=path,duration=dur,bpm=60/T,t0=float(t0),T=float(T),resid_max_ms=float(abs(res).max()*1000),drift_ms_per_beat=float(slope*1000),candidates=cands,
  kick_top=sorted(ke,key=lambda x:-x[1])[:12], rms_per4beats=sec), open(out,"w"), indent=1)
print(path.split('/')[-1], f"dur={dur:.1f} bpm={60/T:.2f} t0={t0:.3f} resid±{abs(res).max()*1000:.0f}ms", {k:(round(v['bpm'],1),round(v['match'],2)) for k,v in cands.items()})
